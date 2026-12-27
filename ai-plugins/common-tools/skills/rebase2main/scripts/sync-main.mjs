import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

function git(args, input) {
	const r = spawnSync("git", args, {
		input,
		encoding: "utf8",
		windowsHide: true,
		timeout: 60000,
		env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
	});
	if (r.status !== 0) throw Error("git " + args[0] + " 未通过，请核对本地和远端引用，禁止自动重试");
	return r.stdout.trim();
}

export async function withSyncLock(task, waitMs = 0) {
	const dir = resolve(git(["rev-parse", "--git-common-dir"]), "rebase2main.lock");
	const deadline = Date.now() + waitMs;
	let waiting = false;
	for (;;) {
		try {
			mkdirSync(dir);
			break;
		} catch (error) {
			if (error.code !== "EEXIST" || Date.now() >= deadline)
				throw Error("同步锁不可用，请先核对发布进程，勿抢锁 " + dir);
			if (!waiting) console.log("等待上一轮同步结束，取得锁后重新预检", dir);
			waiting = true;
			await delay(Math.min(2000, deadline - Date.now()));
		}
	}
	try {
		return await task();
	} finally {
		rmdirSync(dir);
	}
}

export function syncMain(sha, expected, apply, source = "dev", requireRemote = true, { release = false } = {}) {
	if (release && (source !== "dev" || (apply && !requireRemote))) throw Error("发布同步必须核对远端 dev");
	if (!/^[a-f0-9]{40}$/.test(sha) || !/^[a-f0-9]{40}$/.test(expected) || source === "main")
		throw Error("请提供已审阅的源提交与 main 基线");
	const ref = "refs/heads/" + source;
	git(["check-ref-format", ref]);
	const read = (name) => git(["rev-parse", "--verify", name]);
	const remote = (name) => git(["ls-remote", "--exit-code", "--heads", "origin", "refs/heads/" + name]).split(/\s/)[0];
	const ensure = (ok, msg) => {
		if (!ok) throw Error(msg + "，交回模型核对 " + source + "=" + sha + " main基线=" + expected);
	};
	const url = git(["remote", "get-url", "--all", "origin"]);
	ensure(!url.includes("\n") && git(["remote", "get-url", "--push", "--all", "origin"]) === url, "远端读写地址不一致");
	function inspect() {
		ensure(git(["symbolic-ref", "HEAD"]) === ref, "源分支已变化");
		if (release) git(["merge-base", "--is-ancestor", sha, ref]);
		else ensure(read(ref) === sha, "源提交已变化");
		ensure(read("refs/heads/main") === expected, "本地 main 已变化");
		ensure(!git(["worktree", "list", "--porcelain"]).split("\n").includes("branch refs/heads/main"), "main 正被使用");
		for (const flag of [
			"MERGE_HEAD",
			"CHERRY_PICK_HEAD",
			"REVERT_HEAD",
			"rebase-apply",
			"rebase-merge",
			"REBASE_HEAD",
			"sequencer",
		])
			ensure(!existsSync(git(["rev-parse", "--git-path", flag])), "存在进行中的 Git 操作 " + flag);
		ensure(
			!(release ? git(["ls-files", "--unmerged"]) : git(["diff", "--cached", "--name-only"])) &&
				!/gcq\||rebase2main\|/.test(git(["stash", "list", "--format=%s"])),
			"索引冲突、暂存或队列占用",
		);
	}
	inspect();
	const ancestor = git(["merge-base", expected, sha]);
	ensure(ancestor === expected, "分支已分叉或 main 领先");
	// 可快进只证明旧提交可达，待交付链中仍可能包含合并节点。
	function verifyLinear(tip) {
		ensure(git(["rev-list", "--count", "--merges", expected + ".." + tip]) === "0", "本次 main 新增区间含合并提交");
	}
	verifyLinear(sha);
	const transaction = (write) =>
		git(
			["update-ref", "--no-deref", "--stdin"],
			[
				"start",
				"symref-verify HEAD " + ref,
				write ? "update refs/heads/main " + sha + " " + expected : "verify refs/heads/main " + expected,
				"prepare",
				write ? "commit" : "abort",
				"",
			].join("\n"),
		);
	transaction(false);
	if (requireRemote) ensure(remote(source) === sha, "远端源分支变化");
	ensure(remote("main") === expected, "远端 main 已移动");
	inspect();
	if (!apply || sha === expected) return;
	console.log("同步 main", expected, "→", sha);
	git(["push", "origin", sha + ":refs/heads/main"]);
	ensure(remote("main") === sha, "远端 main 回读异常");
	console.log("远端 main 已确认，准备更新本地引用", sha);
	inspect();
	if (requireRemote) ensure(remote(source) === sha, "推送后源分支变化");
	transaction(true);
	ensure(
		read("refs/heads/main") === sha && git(["symbolic-ref", "HEAD"]) === ref && (release || read(ref) === sha),
		"同步后本地引用变化",
	);
	if (release) git(["merge-base", "--is-ancestor", sha, ref]);
	verifyLinear(read("refs/heads/main"));
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
	const [source, sha, main, flag, ...extra] = process.argv.slice(2);
	try {
		if (!source || extra.length || (flag && flag !== "--apply")) throw Error("参数：源分支 源SHA main基线 [--apply]");
		const task = () => syncMain(sha, main, flag === "--apply", source, false);
		if (flag) await withSyncLock(task);
		else task();
		console.log(flag ? "已核对 main" : "预检通过", sha);
	} catch (e) {
		console.error("停止自动同步，请模型核对现场", e.message);
		process.exitCode = 1;
	}
}
