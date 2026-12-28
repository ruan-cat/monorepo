#!/usr/bin/env node
// 仅处理已确认的远端写入。操作号先落盘，正文和设备凭据不进入恢复文件。
import { spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, isAbsolute, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";

class RecoveryError extends Error {}
function check(ok, message) {
	if (!ok) throw new RecoveryError(message);
}
const hash = (v) => createHash("sha256").update(JSON.stringify(v)).digest("hex");

// Windows 的 pnpm shim 交给 cmd.exe 会二次解释正文。只读取入口路径，直接启动 Node。
function command(cli) {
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
	throw new RecoveryError("找不到可用的 memorix.cmd，请用 --cli 指定 Memorix JS 入口");
}

// 只根据当前仓库的完整 Git 来源分区，设备的不同检出路径可以接续。
function projectOrigin(cwd) {
	const git = (...args) => {
		const result = spawnSync("git", ["-C", cwd, ...args], { encoding: "utf8", timeout: 5000, windowsHide: true });
		check(result.status === 0, "需要有 origin 的 Git 工作区。");
		return result.stdout.trim();
	};
	check(!relative(cwd, realpathSync(git("rev-parse", "--show-toplevel"))), "--cwd 必须指向 Git 根目录。");
	const origin = git("remote", "get-url", "origin");
	const m =
		/^(?:https:\/\/([a-z0-9.-]+)(?::443)?\/|ssh:\/\/git@([a-z0-9.-]+)(?::22)?\/|git@([a-z0-9.-]+):)([a-z0-9_.-]+(?:\/[a-z0-9_.-]+)+)$/i.exec(
			origin,
		);
	check(m, "不能确认当前仓库的远程来源。");
	return (m[1] || m[2] || m[3]).toLowerCase() + "/" + m[4].replace(/\.git$/, "");
}

function readPrivate(file) {
	const st = lstatSync(file);
	check(st.isFile() && st.size <= 4096, "配置或恢复记录异常，停止写入。");
	return JSON.parse(readFileSync(file, "utf8"));
}

function main() {
	const [op, ...raw] = process.argv.slice(2);
	const recover = op === "recover";
	check(recover || ["store", "resolve", "archive"].includes(op), "使用 store、resolve、archive 或 recover。");
	const fields = recover
		? []
		: op === "store"
			? ["entity", "type", "title", "text", "topic-key", "facts", "concepts", "visibility", "expected-revision"]
			: ["id", "ids", "status", "expected-revision"];
	const options = Object.fromEntries(["cwd", "cli", ...fields].map((k) => [k, { type: "string" }]));
	const { values, tokens } = parseArgs({
		args: raw,
		options: { ...options, confirmed: { type: "boolean" } },
		tokens: true,
	});
	check(tokens.length === new Set(tokens.map((t) => t.name)).size, "参数不可重复。");
	check(recover ? !values.confirmed : values.confirmed === true, "只允许已确认的写操作。recover 只查询。");
	check(values.cwd && isAbsolute(values.cwd), "需要绝对路径 --cwd。");
	const cwd = realpathSync(values.cwd);
	const home = join(homedir(), ".memorix");
	check(lstatSync(home).isDirectory(), "无法核对用户目录。");
	const profile = readPrivate(join(home, "remote.json"));
	check(
		profile.enabled === true && profile.write === true && typeof profile.endpoint === "string",
		"当前用户没有明确启用远端写入，停止操作。",
	);
	const target = hash(profile.endpoint);
	const scope = hash(projectOrigin(cwd));
	const dir = join(home, "remote-pending");
	const file = join(dir, scope + ".json");
	const [exe, ...prefix] = command(values.cli);
	function call(args) {
		return spawnSync(exe, [...prefix, ...args], {
			cwd,
			encoding: "utf8",
			timeout: 30000,
			windowsHide: true,
			maxBuffer: 1024 * 1024,
		});
	}
	const help = call(["memory", "--help"]);
	check(
		help.status === 0 &&
			help.stdout.includes("memory operation --operation-id") &&
			help.stdout.includes("--expected-revision"),
		"此 CLI 未声明远端恢复能力，不得降级重发。",
	);
	if (existsSync(dir)) check(lstatSync(dir).isDirectory(), "恢复目录异常。");
	const payload = fields.filter((k) => values[k] !== undefined).flatMap((k) => ["--" + k, values[k]]);
	if (!recover) {
		if (op === "store") check(values.text?.trim(), "缺少正文。");
		else check(Boolean(values.id) !== Boolean(values.ids), "请给出一组明确的记忆编号。");
		check(!values.visibility || values.visibility === "project", "只接受项目级远端写入。");
		if (values.status !== undefined)
			check(values.status === "archived" || (op === "resolve" && values.status === "resolved"), "状态与动作不匹配。");
		if (values["expected-revision"] !== undefined) {
			const rev = values["expected-revision"];
			check(/^(0|[1-9]\d*)$/.test(rev) && Number.isSafeInteger(Number(rev)), "修订条件无效。");
		}
		if (op !== "store") {
			const ids = (values.id ?? values.ids).split(",").map((s) => s.trim());
			check(
				ids.length <= 100 &&
					ids.every((id) => /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id))) &&
					new Set(ids).size === ids.length,
				"记忆编号列表无效。",
			);
		}
	}
	const action = op === "resolve" && values.status === "archived" ? "archive" : op;
	const digest = hash([action, payload]);
	const pending = existsSync(file);
	if (!pending && recover) {
		console.log(JSON.stringify({ pending: false }));
		return;
	}
	// 只核对授权项目。历史 ID 可能与 Git 路径不同，不能靠仓库名推算。
	const binding = call(["memory", "search", "--query", "*", "--limit", "1", "--cwd", cwd, "--json"]);
	check(binding.status === 0, "远端项目不可核实，停止写入并保留已有记录。");
	const { project, entries } = JSON.parse(binding.stdout);
	check(
		typeof project?.id === "string" &&
			project.id.trim() &&
			Array.isArray(entries) &&
			project.rootPath &&
			!relative(cwd, realpathSync(project.rootPath)),
		"远端项目与工作区不符。",
	);
	const projectHash = hash(project.id);
	const record = pending
		? readPrivate(file)
		: {
				operationId: randomUUID(),
				target,
				digest,
				action,
				projectHash,
				targetsHash: action === "store" ? undefined : hash((values.id ?? values.ids).split(",").map(Number)),
			};
	check(
		record.target === target &&
			record.projectHash === projectHash &&
			/^[a-f0-9]{64}$/.test(record.digest) &&
			/^[a-f0-9-]{36}$/.test(record.operationId) &&
			["store", "resolve", "archive"].includes(record.action),
		"连接目标或恢复记录有变化，保留原记录并停止。",
	);
	const { operationId } = record;
	const execute = (args) => {
		const r = call(["memory", ...args, "--cwd", cwd, "--operation-id", operationId, "--json"]);
		let page;
		try {
			page = JSON.parse(r.status === 0 ? r.stdout : r.stderr);
		} catch {
			return { state: "unknown" };
		}
		if (r.status !== 0) {
			if (page?.operationId !== operationId) return { state: "unknown" };
			if (page.outcome === "not_found" && page.error === "not_found") return { state: "not_found" };
			return { state: page.outcome === "rejected" ? "rejected" : "unknown" };
		}
		const receipt = page?.receipt;
		const status = record.action === "store" ? "active" : record.action === "resolve" ? "resolved" : "archived";
		if (
			page?.project?.id !== project.id ||
			!page.project.rootPath ||
			relative(cwd, realpathSync(page.project.rootPath)) ||
			receipt?.operationId !== operationId ||
			receipt.action !== record.action ||
			!Array.isArray(receipt.changes) ||
			!receipt.changes.length ||
			receipt.changes.length > 100 ||
			(record.action === "store" && receipt.changes.length !== 1) ||
			new Set(receipt.changes.map((c) => c?.id)).size !== receipt.changes.length ||
			!receipt.changes.every(
				(c) =>
					Number.isSafeInteger(c?.id) &&
					c.id > 0 &&
					Number.isSafeInteger(c.revisionCount) &&
					c.revisionCount > 0 &&
					c.status === status &&
					typeof c.changed === "boolean" &&
					Number.isSafeInteger(c.historyRemoved) &&
					c.historyRemoved >= 0,
			) ||
			(record.action !== "store" && hash(receipt.changes.map((c) => c.id)) !== record.targetsHash) ||
			typeof page.replayed !== "boolean"
		)
			return { state: "unknown" };
		return { state: "committed", page };
	};
	const finish = (result) => {
		if (result.state === "committed") {
			if (existsSync(file) && readPrivate(file).operationId === operationId) unlinkSync(file);
			console.log(JSON.stringify(result.page));
			return;
		}
		process.exitCode = 1;
		console.error(
			JSON.stringify({
				outcome: result.state,
				pending: existsSync(file),
				error:
					result.state === "rejected"
						? "远端已拒绝，检查权限和版本。"
						: "结果尚未确认，保留操作号，稍后用 recover 查询。",
			}),
		);
	};
	const lookup = () => execute(["operation"]);
	if (pending) {
		check(recover || record.digest === digest, "同一来源还有另一项未确认的操作。先运行 recover，禁止替换原请求。");
		const found = lookup();
		if (recover || found.state !== "not_found") return finish(found);
	} else {
		mkdirSync(dir, { recursive: true, mode: 0o700 });
		writeFileSync(file, JSON.stringify(record), { flag: "wx", mode: 0o600, flush: true });
	}
	const result = execute([op, ...payload]);
	if (!pending && result.state === "rejected" && existsSync(file) && readPrivate(file).operationId === operationId)
		unlinkSync(file);
	if (result.state === "unknown") return finish(lookup());
	return finish(result);
}
try {
	main();
} catch (error) {
	console.error(
		JSON.stringify({
			error: error instanceof RecoveryError ? error.message : "参数、环境或回执无法核实。停止写入，不切回本地。",
		}),
	);
	process.exitCode = 1;
}
