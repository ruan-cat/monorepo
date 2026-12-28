import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

export function check(ok, message) {
	if (!ok) throw Error(message);
}
export function run(cwd, args, allowed = [0]) {
	const r = spawnSync("git", args, {
		cwd,
		encoding: "utf8",
		windowsHide: true,
		maxBuffer: 16 * 1024 * 1024,
		env: {
			...process.env,
			GIT_TERMINAL_PROMPT: "0",
			GIT_NO_REPLACE_OBJECTS: "1",
		},
	});
	check(
		allowed.includes(r.status),
		"git " + args[0] + " 失败，保留现场。" + (r.stderr || r.error || "").toString().slice(0, 480),
	);
	return r;
}
export const git = (cwd, ...args) => run(cwd, args).stdout.trimEnd();
export const head = (cwd) => git(cwd, "rev-parse", "--verify", "HEAD");
export const current = (cwd) => git(cwd, "symbolic-ref", "--short", "HEAD");
export function idle(cwd) {
	const dir = git(cwd, "rev-parse", "--absolute-git-dir");
	for (const marker of [
		"MERGE_HEAD",
		"rebase-merge",
		"rebase-apply",
		"CHERRY_PICK_HEAD",
		"REVERT_HEAD",
		"sequencer",
		"BISECT_START",
		"index.lock",
	])
		check(!existsSync(join(dir, marker)), "Git 操作尚未结束 " + marker);
}
export function clean(cwd, ignored = false) {
	check(
		!git(cwd, "status", "--porcelain", "-z", "-uall", ...(ignored ? ["--ignored=matching"] : [])),
		ignored ? "有未交付或忽略文件，保留检出" : "任务目录有未提交修改",
	);
}
export function ancestor(root, a, b) {
	run(root, ["merge-base", "--is-ancestor", a, b]);
}
export function linear(root, a, b) {
	ancestor(root, a, b);
	check(!git(root, "rev-list", "--merges", a + ".." + b), "新增区间含合并提交");
}
