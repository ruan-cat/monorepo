#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { delimiter, isAbsolute, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";

class SearchError extends Error {}

function check(ok, message) {
	if (!ok) throw new SearchError(message);
}

// Windows 的 pnpm shim 交给 cmd.exe 会二次解释查询文本。只读取入口路径，直接启动 Node。
export function command(cli) {
	if (cli !== undefined) {
		check(isAbsolute(cli) && /\.m?js$/i.test(cli) && existsSync(cli), "--cli 需要现有的绝对 .js 或 .mjs 路径");
		return [process.execPath, cli];
	}
	if (process.platform !== "win32") return ["memorix"];
	for (const dir of (process.env.PATH ?? "").split(delimiter)) {
		if (!isAbsolute(dir)) continue;
		const shim = join(dir, "memorix.cmd");
		if (!existsSync(shim)) continue;
		const match = readFileSync(shim, "utf8").match(/"%~dp0[\\/]([^"\r\n]*[\\/]memorix[\\/][^"\r\n]+\.m?js)"/i);
		if (match && existsSync(resolve(dir, match[1]))) return [process.execPath, resolve(dir, match[1])];
	}
	throw new SearchError("找不到可用的 memorix.cmd，请用 --cli 指定 Memorix JS 入口");
}

// 直接执行 JS 时没有 pnpm 启动器的 NODE_PATH。只认该入口所在安装目录的已验证依赖。
export function lanceRoot(cli) {
	if (!cli || !isAbsolute(cli)) return;
	if (process.platform === "win32") {
		try {
			const [, installed] = command();
			if (realpathSync(installed) === realpathSync(cli)) cli = installed;
		} catch {
			// Explicit --cli can still identify an installation without a shim.
		}
	}
	const modules = resolve(cli, "../../../..");
	if (cli !== join(modules, "memorix", "dist", "cli", "index.js")) return;
	const root = join(modules, ".pnpm", "node_modules");
	const file = join(root, "@lancedb", "lancedb", "package.json");
	if (!existsSync(file)) return;
	const pkg = JSON.parse(readFileSync(file, "utf8"));
	if (pkg.name === "@lancedb/lancedb" && pkg.version === "0.40.0") return root;
}

export function cliEnv(cli) {
	const root = lanceRoot(cli);
	return root
		? { ...process.env, NODE_PATH: [root, process.env.NODE_PATH].filter(Boolean).join(delimiter) }
		: process.env;
}

function preserveErrors(query, rewrite) {
	const diagnostic =
		/\b(?:\w*error|\w*exception|failed|cannot|denied|not found|invalid|unexpected|timeout|is not (?:a |an )?(?:function|constructor|defined|iterable|object))\b/i;
	for (const part of query.match(/[ -~]+/g) ?? []) {
		const line = part.trim().replace(/^[\x60"](.+)[\x60"]$/, "$1");
		if (!diagnostic.test(line) && !/\bE[A-Z_]{3,}\b/.test(line)) continue;
		const quoted = line.match(/[\x60"]([^\x60"]+)[\x60"]/g)?.find((s) => diagnostic.test(s));
		const message = quoted ? quoted.slice(1, -1) : line;
		if (message.endsWith("?") || rewrite.includes(message)) continue;
		const fragment = rewrite
			.match(/[ -~]+/g)
			?.map((s) => s.trim())
			.find((s) => s.includes(" ") && message.includes(s));
		rewrite = fragment ? rewrite.replace(fragment, () => message) : rewrite + " " + message;
	}
	return rewrite;
}

function ref({ id, projectId }) {
	check(Number.isSafeInteger(id) && id > 0, "无效的 observation id");
	check(typeof projectId === "string" && /^[^\s,@]+$/.test(projectId), "无效的 projectId");
	return "obs:" + id + "@" + projectId;
}

function main() {
	const { values } = parseArgs({
		options: {
			cwd: { type: "string" },
			query: { type: "string" },
			rewrite: { type: "string" },
			thorough: { type: "boolean" },
			cli: { type: "string" },
		},
	});
	const { cwd, query, rewrite } = values;
	check(cwd && isAbsolute(cwd) && query?.trim(), "需要 --cwd <Git 根绝对路径> --query <原问>");
	check(rewrite === undefined || rewrite.trim(), "--rewrite 不能为空");
	const opts = { cwd, encoding: "utf8", windowsHide: true, timeout: 60000, maxBuffer: 8 * 1024 * 1024 };
	const git = spawnSync("git", ["rev-parse", "--show-toplevel"], opts);
	const sameRoot = (path) => path && isAbsolute(path) && relative(realpathSync(cwd), realpathSync(path)) === "";
	check(git.status === 0 && sameRoot(git.stdout.trim()), "--cwd 必须是 Git 根目录");
	const [bin, ...prefix] = command(values.cli);
	opts.env = cliEnv(prefix[0]);
	let project;
	function run(...args) {
		const child = spawnSync(bin, [...prefix, ...args, "--cwd", cwd, "--json"], opts);
		check(
			child.status === 0,
			"Memorix " + args[0] + " 执行失败，退出码 " + (child.status ?? child.error?.code ?? "未知"),
		);
		let result;
		try {
			result = JSON.parse(child.stdout);
		} catch {
			throw new SearchError("Memorix 未返回有效 JSON");
		}
		const current = result?.project;
		check(
			typeof current?.id === "string" && current.id.trim() && sameRoot(current.rootPath),
			"Memorix project 或根目录不匹配",
		);
		project ??= current;
		check(current.id === project.id, "Memorix project.id 发生变化");
		return result;
	}

	const queries = [];
	function search(text, source, quality = "balanced") {
		const extra = quality === "thorough" ? ["--quality", quality] : [];
		const { entries, retrieval } = run("search", "--query", text, "--limit", "10", ...extra);
		check(Array.isArray(entries), "search 缺少 entries");
		function valid(page) {
			return page
				.filter(
					({ matchedFields }) =>
						!(
							Array.isArray(matchedFields) &&
							matchedFields.length &&
							matchedFields.every((field) => field === "fuzzy")
						),
				)
				.map(({ id, projectId, title, matchedFields }) => {
					ref({ id, projectId });
					return { id, projectId, title, matchedFields, source, quality };
				});
		}
		const top = valid(entries.slice(0, 5));
		queries.push({ query: text, source, quality, retrieval, entries: top, remaining: valid(entries.slice(5, 10)) });
		return top;
	}

	const original = [...search(query, "original")];
	if (!original.length || values.thorough) original.push(...search(query, "original", "thorough"));
	const alternate = rewrite && rewrite.trim() !== query.trim() ? preserveErrors(query, rewrite) : "";
	const rewritten = alternate && alternate.trim() !== query.trim() ? search(alternate, "rewrite") : [];

	// 保留每个来源首次出现的排名，不能用不同查询的分数混排。
	const selected = new Map();
	function add(entries, limit) {
		for (const entry of entries) {
			if (selected.size >= limit) break;
			if (!selected.has(ref(entry))) selected.set(ref(entry), entry);
		}
	}
	add(original, 3);
	add(rewritten, 5);
	add(original, 5);
	const candidates = [...selected.values()];
	const found = new Map();
	if (candidates.length) {
		const ids = candidates.map((entry) => (entry.projectId === project.id ? entry.id : ref(entry)));
		const { documents } = run("memory", "detail", "--ids", ids.join(","));
		check(Array.isArray(documents), "memory detail 缺少 documents");
		for (const { id, observationId, projectId, title, narrative, facts, status, createdAt } of documents) {
			const detail = { id: observationId ?? id, projectId, title, narrative, facts, status, createdAt };
			const key = ref(detail);
			check(selected.has(key) && !found.has(key), "详情项目或编号与候选不匹配，或详情重复");
			found.set(key, detail);
		}
	}
	const details = candidates.map((entry) => found.get(ref(entry))).filter(Boolean);
	const missingRefs = candidates
		.filter((entry) => !found.has(ref(entry)))
		.map(({ projectId, id }) => ({ projectId, id }));
	return { project, details, missingRefs, missingIds: missingRefs.map(({ id }) => id), candidates, queries };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
	try {
		console.log(JSON.stringify(main()));
	} catch (error) {
		console.error(error instanceof SearchError ? error.message : "请检查参数、路径及 Memorix JSON 格式");
		process.exitCode = 1;
	}
}
