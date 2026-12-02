/**
 * init-prettier-git-hooks 自带的 post-commit 判别。
 * 在目标项目根目录执行。当前目录必须能解析到 simple-git-hooks。
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isLinkedWorktree, linkedWorktreeMessage } from "./install-simple-git-hooks.mjs";

const projectRoot = process.cwd();
const installScript = new URL("./install-simple-git-hooks.mjs", import.meta.url);
const require = createRequire(path.join(projectRoot, "package.json"));
const lib = require("simple-git-hooks/simple-git-hooks.js");
const unsafeCommand =
	'COMMITTED=$(git diff HEAD~1..HEAD --diff-filter=ACMR --name-only 2>/dev/null); [ -n "$COMMITTED" ] && echo "$COMMITTED" | xargs git restore --worktree -- 2>/dev/null || true';

function git(cwd, args) {
	const result = spawnSync("git", args, { cwd, encoding: "utf8" });
	if (result.error) {
		throw result.error;
	}
	return result;
}

function gitOk(cwd, args) {
	const result = git(cwd, args);
	if (result.status !== 0) {
		throw new Error(`git ${args.join(" ")} failed: ${result.stderr || result.stdout}`);
	}
	return result;
}

function initRepo(directory) {
	fs.mkdirSync(directory, { recursive: true });
	gitOk(directory, ["init", "-b", "main"]);
	gitOk(directory, ["config", "user.email", "proof@example.com"]);
	gitOk(directory, ["config", "user.name", "proof"]);
	gitOk(directory, ["config", "commit.gpgsign", "false"]);
	gitOk(directory, ["config", "core.autocrlf", "false"]);
}

async function installHook(directory, command) {
	fs.writeFileSync(
		path.join(directory, "simple-git-hooks.mjs"),
		`export default { "post-commit": ${JSON.stringify(command)} };\n`,
	);
	fs.writeFileSync(path.join(directory, "README.md"), "base\n");
	gitOk(directory, ["add", "simple-git-hooks.mjs", "README.md"]);
	gitOk(directory, ["commit", "-m", "init"]);
	await lib.setHooksFromConfig(directory);
}

function hookPath(directory) {
	return path.join(directory, ".git", "hooks", "post-commit");
}

async function loadLiveCommand() {
	const config = await import(pathToFileURL(path.join(projectRoot, "simple-git-hooks.mjs")).href);
	const command = config.default["post-commit"];
	if (!command || !command.includes("--ignore-cr-at-eol") || !command.includes("skip(含未提交改动)")) {
		throw new Error("目标项目的 post-commit 还不是只还原行尾幽灵的命令");
	}
	if (/xargs( -0)? git restore --worktree/.test(command)) {
		throw new Error("目标项目的 post-commit 仍包含无条件 git restore");
	}
	return command;
}

async function proveRealEdit(command, mustKeepUnstaged) {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), "hook-edit-"));
	try {
		initRepo(directory);
		await installHook(directory, command);
		fs.writeFileSync(path.join(directory, "a.txt"), "committed\n");
		gitOk(directory, ["add", "a.txt"]);
		fs.appendFileSync(path.join(directory, "a.txt"), "unstaged\n");
		const commit = git(directory, ["commit", "-m", "edit"]);
		if (commit.status !== 0) {
			throw new Error(commit.stderr || commit.stdout);
		}
		const body = fs.readFileSync(path.join(directory, "a.txt"), "utf8");
		const kept = body.includes("unstaged");
		if (kept !== mustKeepUnstaged) {
			throw new Error(`真实未暂存改动保留=${kept}，期望=${mustKeepUnstaged}。文件内容：${JSON.stringify(body)}`);
		}
		if (mustKeepUnstaged && !`${commit.stderr}${commit.stdout}`.includes("skip(含未提交改动): a.txt")) {
			throw new Error(`提交输出里没有 skip 警告：${commit.stderr}\n${commit.stdout}`);
		}
	} finally {
		fs.rmSync(directory, { recursive: true, force: true });
	}
}

async function provePhantom(command) {
	const directory = fs.mkdtempSync(path.join(os.tmpdir(), "hook-eol-"));
	try {
		initRepo(directory);
		fs.writeFileSync(path.join(directory, ".gitattributes"), "* text=auto eol=lf\n");
		await installHook(directory, command);
		fs.writeFileSync(path.join(directory, "a.txt"), "hello\n");
		gitOk(directory, ["add", ".gitattributes", "a.txt"]);
		gitOk(directory, ["commit", "-m", "base"]);
		fs.writeFileSync(path.join(directory, "a.txt"), "hello\r\n");
		const phantom = git(directory, ["diff", "--ignore-cr-at-eol", "--quiet", "--", "a.txt"]);
		if (phantom.status !== 0) {
			throw new Error(`CRLF-only 差异应退出 0，实际 ${phantom.status}`);
		}
		fs.writeFileSync(path.join(directory, "a.txt"), "hello world\r\n");
		const real = git(directory, ["diff", "--ignore-cr-at-eol", "--quiet", "--", "a.txt"]);
		if (real.status !== 1) {
			throw new Error(`真实内容差异应退出 1，实际 ${real.status}`);
		}
		fs.writeFileSync(path.join(directory, "a.txt"), "next\r\n");
		gitOk(directory, ["add", "a.txt"]);
		gitOk(directory, ["commit", "-m", "next"]);
		const body = fs.readFileSync(path.join(directory, "a.txt"), "utf8");
		if (body !== "next\n") {
			throw new Error(`行尾幽灵没有被还原为 LF：${JSON.stringify(body)}`);
		}
		const status = gitOk(directory, ["status", "--short", "--", "a.txt"]);
		if (status.stdout.trim() !== "") {
			throw new Error(`还原后 a.txt 仍是脏文件：${status.stdout}`);
		}
	} finally {
		fs.rmSync(directory, { recursive: true, force: true });
	}
}

async function proveWorktree(liveCommand) {
	const base = fs.mkdtempSync(path.join(os.tmpdir(), "hook-wt-"));
	const main = path.join(base, "main");
	const worktree = path.join(base, "wt");
	try {
		initRepo(main);
		await installHook(main, "echo MAIN_MARKER");
		gitOk(main, ["worktree", "add", "-b", "other", worktree, "HEAD"]);
		const pointer = fs.readFileSync(path.join(worktree, ".git"), "utf8");
		if (!pointer.startsWith("gitdir:") || !isLinkedWorktree(worktree)) {
			throw new Error(`worktree .git 不是指针文件：${pointer}`);
		}
		fs.writeFileSync(
			path.join(worktree, "simple-git-hooks.mjs"),
			'export default { "post-commit": "echo WORKTREE_MARKER" };\n',
		);
		await lib.setHooksFromConfig(worktree);
		const overwritten = fs.readFileSync(hookPath(main), "utf8");
		if (!overwritten.includes("WORKTREE_MARKER")) {
			throw new Error("worktree 安装没有覆盖共享钩子，当前库行为与复核不一致");
		}
		fs.writeFileSync(hookPath(main), `${lib.PREPEND_SCRIPT}echo MAIN_MARKER\n`);
		const skipped = spawnSync(process.execPath, [fileURLToPath(installScript)], {
			cwd: worktree,
			encoding: "utf8",
		});
		if (skipped.status !== 0 || !skipped.stderr.includes(linkedWorktreeMessage)) {
			throw new Error(`worktree 安装入口没有跳过：${skipped.status}\n${skipped.stderr}\n${skipped.stdout}`);
		}
		if (!fs.readFileSync(hookPath(main), "utf8").includes("MAIN_MARKER")) {
			throw new Error("跳过安装后共享钩子仍被改写");
		}
		fs.writeFileSync(hookPath(main), `${lib.PREPEND_SCRIPT}${liveCommand}\nbroken\n`);
		const mismatch = hookMatches(main, liveCommand);
		if (mismatch.ok) {
			throw new Error("篡改钩子后一致性校验仍然通过");
		}
		if (!mismatch.diff) {
			throw new Error("一致性校验失败时没有打印差异");
		}
		console.error(mismatch.diff);
	} finally {
		fs.rmSync(base, { recursive: true, force: true });
	}
}

function hookMatches(directory, command) {
	const actual = fs.readFileSync(hookPath(directory), "utf8");
	const expected = `${lib.PREPEND_SCRIPT}${command}`;
	if (actual === expected) {
		return { ok: true, diff: "" };
	}
	return { ok: false, diff: `hook mismatch\n--- expected\n${expected}\n--- actual\n${actual}` };
}

async function checkLive(command) {
	const result = hookMatches(projectRoot, command);
	if (!result.ok) {
		throw new Error(result.diff);
	}
}

const liveCommand = await loadLiveCommand();
await proveRealEdit(unsafeCommand, false);
await proveRealEdit(liveCommand, true);
await provePhantom(liveCommand);
await proveWorktree(liveCommand);
if (!linkedWorktreeMessage.includes("请到主工作区运行 pnpm exec simple-git-hooks")) {
	throw new Error("安装提示缺少主工作区命令");
}
if (process.argv.includes("--check-live")) {
	await checkLive(liveCommand);
}
console.log("verify-post-commit-hook: ok");
