import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, relative, win32 } from "node:path";
import { parseArgs } from "node:util";

const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const statusPatterns = {
	1: /^1 (..) (?:[^ ]+ ){6}(.+)$/s,
	2: /^2 (..) (?:[^ ]+ ){7}(.+)$/s,
	u: /^u (..) (?:[^ ]+ ){8}(.+)$/s,
};

function git(args, options = {}) {
	const output = execFileSync("git", ["--no-optional-locks", "-c", "core.fsmonitor=false", ...args], {
		maxBuffer: 32 * 1024 * 1024,
		stdio: ["ignore", "pipe", "pipe"],
		...options,
	});
	return decoder.decode(output);
}

function readStatus(output, root) {
	const report = { root, branch: null, head: null, staged: [], unstaged: [], untracked: [], conflicts: [] };
	const records = output.split("\0");
	if (records.pop() !== "") throw new Error("Git 状态输出缺少 NUL 终止符");

	for (let i = 0; i < records.length; i++) {
		const record = records[i];
		if (record.startsWith("# branch.head ")) {
			report.branch = record.slice(14);
			if (report.branch === "(detached)") report.branch = null;
			continue;
		}
		if (record.startsWith("# branch.oid ")) {
			report.head = record.slice(13);
			if (report.head === "(initial)") report.head = null;
			continue;
		}
		if (record.startsWith("# ")) continue;
		if (record.startsWith("? ")) {
			report.untracked.push(record.slice(2));
			continue;
		}

		const kind = record[0];
		const match = statusPatterns[kind]?.exec(record);
		if (!match) throw new Error("无法解析 Git 状态记录");
		const [, status, path] = match;
		if (kind === "u") {
			report.conflicts.push({ path, status });
			continue;
		}

		const originalPath = kind === "2" ? records[++i] : undefined;
		if (kind === "2" && !originalPath) throw new Error("Git 重命名或复制记录缺少原路径");
		const [indexStatus, worktreeStatus] = status;
		if (indexStatus !== ".") {
			report.staged.push({
				path,
				status: indexStatus,
				originalPath: /[RC]/.test(indexStatus) ? originalPath : undefined,
			});
		}
		if (worktreeStatus !== ".") {
			report.unstaged.push({
				path,
				status: worktreeStatus,
				originalPath: /[RC]/.test(worktreeStatus) ? originalPath : undefined,
			});
		}
	}

	return report;
}

function compareStaged(staged, expected) {
	const actual = new Set();
	for (const entry of staged) {
		actual.add(entry.path);
		if (entry.status === "R") actual.add(entry.originalPath);
	}

	return {
		missing: [...expected].filter((path) => !actual.has(path)),
		unexpected: [...actual].filter((path) => !expected.has(path)),
	};
}

function verifyIndex(path, root, env) {
	// 索引本身不记录仓库身份。只接受调用方与当前工作树同时确认的私有文件。
	if (!isAbsolute(path) || path !== process.env.GIT_INDEX_FILE) {
		throw new Error("临时索引必须与本次 GIT_INDEX_FILE 指向同一绝对路径");
	}
	const overrides = git(["rev-parse", "--local-env-vars"], { cwd: root, env }).trim().split(/\r?\n/);
	if (overrides.some((key) => key !== "GIT_INDEX_FILE" && process.env[key] !== undefined)) {
		throw new Error("临时索引不能与其他仓库定位变量混用");
	}
	const gitDir = git(["rev-parse", "--absolute-git-dir"], { cwd: root, env }).replace(/\n$/, "");
	try {
		const info = lstatSync(path);
		const file = realpathSync.native(path);
		const sameDir = relative(realpathSync.native(gitDir), dirname(file)) === "";
		if (sameDir && info.isFile() && info.nlink === 1 && basename(file).toLowerCase() !== "index") return file;
	} catch {
		// 不把未经信任的索引路径写入日志。
	}
	throw new Error("临时索引必须是当前工作树 Git 目录直属的独立普通文件");
}

function readPlan(file, number, root, target) {
	let packet;
	try {
		if (!lstatSync(file).isFile()) throw new Error();
		packet = JSON.parse(decoder.decode(readFileSync(file)));
	} catch {
		throw new Error("无法读取 JSON 封包");
	}
	const plan = packet?.git_commit_plan === undefined ? packet : packet.git_commit_plan;
	if (plan !== packet && ["allowedPaths", "scope", "groups", "exclude"].some((field) => Object.hasOwn(packet, field))) {
		throw new Error("封包内外存在两套提交计划");
	}
	if (!/^[1-9]\d*$/.test(number) || !Array.isArray(plan?.groups) || Number(number) > plan.groups.length) {
		throw new Error("封包组号必须从 1 起且对应已有组");
	}
	const text = (value) => typeof value === "string" && value.trim() && !value.includes("\0");
	function strings(values, field, allowEmpty = false) {
		if (!Array.isArray(values) || (!allowEmpty && !values.length) || !values.every(text)) {
			throw new Error(`封包缺少有效的 ${field}`);
		}
		return values;
	}
	// Git 会展开 Windows 短路径。只接受经文件系统确认指向同一根的目标别名。
	// 不解析具体文件，删除或移动后的旧路径可能已经不存在。
	const alias = realpathSync.native(target) === realpathSync.native(root) ? target : root;
	function paths(list, field, allowEmpty = false) {
		return strings(list, field, allowEmpty).map((input) => {
			let local = input;
			if (isAbsolute(input)) {
				local = relative(root, input);
				if (isAbsolute(local) || local.split(/[\\/]/)[0] === "..") local = relative(alias, input);
			}
			const path = local.replaceAll("\\", "/").replace(/\/$/, "");
			if (
				/[*?]/.test(path) ||
				(field === "forbidden_paths" && /[\[\]{}]/.test(path)) ||
				input.split(/[\\/]/).includes("..") ||
				win32.parse(path).root ||
				path.split("/").some((p) => !p || p === "." || p === "..")
			) {
				throw new Error(`封包 ${field} 必须是当前仓库内的路径`);
			}
			return path;
		});
	}
	const matches = (list, file) => list.some((path) => file === path || file.startsWith(path + "/"));
	const allowed = paths(plan.allowedPaths === undefined ? plan.scope : plan.allowedPaths, "allowedPaths");
	if (plan.scope !== undefined && plan.allowedPaths !== undefined) {
		const legacy = paths(plan.scope, "scope");
		if (JSON.stringify(allowed.sort()) !== JSON.stringify(legacy.sort())) throw new Error("封包文件授权冲突");
	}
	const excluded = paths(plan.exclude, "exclude", true);
	const writable = packet.write_allowlist === undefined ? allowed : paths(packet.write_allowlist, "write_allowlist");
	if (packet.forbidden_paths !== undefined) excluded.push(...paths(packet.forbidden_paths, "forbidden_paths", true));
	strings(plan.verification, "verification");
	const identity = plan.identityCheck;
	if (![identity?.client, identity?.model, identity?.trailer].every(text)) {
		throw new Error("封包缺少身份或 trailer 结论");
	}

	const group = plan.groups[Number(number) - 1];
	if (![group?.type, group?.emoji, group?.summary].every(text)) throw new Error("封包缺少组内类型、emoji 或摘要");
	const files = paths(group.files, "files");
	if (files.some((path) => !matches(allowed, path) || !matches(writable, path) || matches(excluded, path))) {
		throw new Error("封包组内文件越权或被排除");
	}
	if (group.scope !== undefined && !text(group.scope)) throw new Error("封包旧标题范围无效");
	const legacy = group.scope?.split(",").map((s) => s.trim());
	const commitScopes = strings(group.commitScopes === undefined ? legacy : group.commitScopes, "commitScopes", true);
	if (
		commitScopes.some((s) => /[\s,()]/.test(s)) ||
		(legacy && JSON.stringify(legacy) !== JSON.stringify(commitScopes))
	) {
		throw new Error("封包标题范围无效或冲突");
	}
	return { files, commitScopes };
}

try {
	const { values } = parseArgs({
		options: {
			target: { type: "string" },
			expect: { type: "string", multiple: true },
			"index-file": { type: "string" },
			"expect-head": { type: "string" },
			plan: { type: "string" },
			group: { type: "string" },
		},
	});
	if (!values.target) {
		throw new Error(
			"用法：node inspect.mjs --target DIR [--expect 路径 ... | --plan 封包 --group 组号] [--expect-head HASH|unborn] [--index-file FILE]",
		);
	}
	if ((values.plan === undefined) !== (values.group === undefined) || (values.plan !== undefined && values.expect)) {
		throw new Error("封包 --plan 和 --group 必须一起使用，不能与 --expect 混用");
	}
	const expectedHead = values["expect-head"];
	if (expectedHead !== undefined && !/^(?:unborn|[0-9a-f]{40}|[0-9a-f]{64})$/.test(expectedHead)) {
		throw new Error("--expect-head 必须是完整的 HEAD 哈希或 unborn");
	}
	for (const path of values.expect ?? []) {
		if (
			path.split("/").some((part) => part === "" || part === "." || part === "..") ||
			(process.platform === "win32" && (win32.parse(path).root || path.includes("\\")))
		) {
			throw new Error(`--expect 必须使用仓库相对路径及 Git 的 / 分隔形式：${JSON.stringify(path)}`);
		}
	}

	// 先隔离继承的仓库环境，从 --target 确认根后才处理显式索引。
	const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
	env.GIT_NO_LAZY_FETCH = "1";
	const root = git(["rev-parse", "--show-toplevel"], { cwd: values.target, env }).replace(/\n$/, "");
	const group = values.plan !== undefined ? readPlan(values.plan, values.group, root, values.target) : undefined;
	const paths = group?.files ?? values.expect;
	if (values["index-file"] !== undefined) {
		if (!expectedHead) throw new Error("选择临时索引时必须提供 --expect-head");
		env.GIT_INDEX_FILE = verifyIndex(values["index-file"], root, env);
		// 外仓索引即使被复制进 Git 目录，status 也可能只读文件名就成功。先让 Git 实读本仓暂存对象。
		try {
			git(
				[
					"diff",
					"--cached",
					"--numstat",
					"-z",
					"--no-renames",
					"--no-ext-diff",
					"--no-textconv",
					"--ignore-submodules=all",
				],
				{
					cwd: root,
					env,
				},
			);
		} catch {
			throw new Error("临时索引或暂存对象不能由目标仓库读取");
		}
	}
	const output = git(
		["status", "--porcelain=v2", "-z", "--branch", "--untracked-files=all", "--ignore-submodules=none", "--renames"],
		{ cwd: root, env },
	);
	const report = readStatus(output, root);
	if (expectedHead && expectedHead !== (report.head ?? "unborn")) {
		console.error("HEAD 已改变，请重新核对分支和暂存内容");
		process.exitCode = 1;
	}
	const expectation = paths ? compareStaged(report.staged, new Set(paths)) : null;
	console.log(JSON.stringify({ ...report, expectation, commitScopes: group?.commitScopes }, null, 2));
	if (report.conflicts.length || expectation?.missing.length || expectation?.unexpected.length) process.exitCode = 1;
} catch (error) {
	console.error(error.stderr?.toString().trim() || error.message);
	process.exitCode = 2;
}
