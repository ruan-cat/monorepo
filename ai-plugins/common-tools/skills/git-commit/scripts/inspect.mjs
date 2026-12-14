import { execFileSync } from "node:child_process";
import { win32 } from "node:path";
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

try {
	const { values } = parseArgs({
		options: {
			target: { type: "string" },
			expect: { type: "string", multiple: true },
		},
	});
	if (!values.target) throw new Error("用法：node inspect.mjs --target DIR [--expect 仓库相对路径 ...]");
	const expected = values.expect && new Set(values.expect);
	for (const path of expected ?? []) {
		if (
			path.split("/").some((part) => part === "" || part === "." || part === "..") ||
			(process.platform === "win32" && (win32.parse(path).root || path.includes("\\")))
		) {
			throw new Error(`--expect 必须使用仓库相对路径及 Git 的 / 分隔形式：${JSON.stringify(path)}`);
		}
	}

	// 以 --target 指定的工作树和真实索引为准，忽略调用方的仓库级 Git 环境覆盖。
	const localKeys = new Set(git(["rev-parse", "--local-env-vars"]).trim().split(/\r?\n/));
	const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !localKeys.has(key.toUpperCase())));
	env.GIT_NO_LAZY_FETCH = "1";
	const root = git(["rev-parse", "--show-toplevel"], { cwd: values.target, env }).replace(/\n$/, "");
	const output = git(
		["status", "--porcelain=v2", "-z", "--branch", "--untracked-files=all", "--ignore-submodules=none", "--renames"],
		{ cwd: root, env },
	);
	const report = readStatus(output, root);
	const expectation = expected ? compareStaged(report.staged, expected) : null;
	console.log(JSON.stringify({ ...report, expectation }, null, 2));
	if (report.conflicts.length || expectation?.missing.length || expectation?.unexpected.length) process.exitCode = 1;
} catch (error) {
	console.error(error.stderr?.toString().trim() || error.message);
	process.exitCode = 2;
}
