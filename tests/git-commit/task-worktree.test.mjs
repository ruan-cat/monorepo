import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync, execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const entry = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/git-commit/scripts/task-worktree.mjs");
function setup(t) {
	const dir = mkdtempSync(join(tmpdir(), "task-wt-")),
		root = join(dir, "sample");
	t.after(() => rmSync(dir, { force: true, recursive: true }));
	const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe" }).trim();
	git(dir, "init", "-b", "dev", root);
	git(root, "config", "user.email", "test@example.invalid");
	git(root, "config", "user.name", "Worktree");
	const commit = (cwd, file, value) => {
		writeFileSync(join(cwd, file), value + "\n");
		git(cwd, "add", "--", file);
		git(cwd, "commit", "-m", value);
		return git(cwd, "rev-parse", "HEAD");
	};
	const base = commit(root, "a.md", "base");
	const call = (action, item, fail = false) => {
		const args = item ? ["--task", item.task, "--tip", item.tip] : ["--target", "dev"];
		const r = spawnSync(process.execPath, [entry, action, ...args], { cwd: root, encoding: "utf8" });
		assert.equal(r.status, fail ? 1 : 0, r.stdout + r.stderr);
		return JSON.parse(r.stdout);
	};
	const start = (file, value) => {
		const w = call("start");
		assert.equal(w.messageFile, join(w.gitDir, "commit-message.txt"));
		return { ...w, tip: commit(w.path, file, value) };
	};
	return { root, git, base, call, start, commit };
}
test("并行创建和并发整合串行复核，保留主检出草稿和暂存内容", async (t) => {
	const { root, git, base, call, start } = setup(t);
	writeFileSync(join(root, "draft"), "unchanged");
	writeFileSync(join(root, "staged"), "staged");
	git(root, "add", "staged");
	const jobs = [start("one.md", "one"), start("two.md", "two")];
	const results = await Promise.all(
		jobs.map(async (w) =>
			JSON.parse(
				(
					await promisify(execFile)(process.execPath, [entry, "integrate", "--task", w.task, "--tip", w.tip], {
						cwd: root,
					})
				).stdout,
			),
		),
	);
	assert.equal(results.filter((x) => x.rebased).length, 1);
	assert.equal(git(root, "rev-list", "--count", base + "..dev"), "2");
	assert.equal(git(root, "rev-list", "--merges", base + "..dev"), "");
	for (const w of results) {
		assert.equal(call("finish", w).status, "COMPLETED");
		assert.equal(existsSync(w.path), false);
		assert.equal(git(root, "branch", "--list", w.branch), "");
	}
	assert.equal(git(root, "diff", "--cached", "--name-only"), "staged");
	for (const f of ["one", "two"]) assert.equal(readFileSync(join(root, f + ".md"), "utf8").trim(), f);
	assert.equal(readFileSync(join(root, "draft"), "utf8"), "unchanged");
});
test("未交付、漂移、上游、锁定和重叠改动均保留", (t) => {
	const { root, git, base, call, start } = setup(t);
	const w = start("doc", "task");
	call("finish", w, true);
	call("integrate", { ...w, tip: base }, true);
	git(root, "worktree", "lock", w.path);
	call("integrate", w, true);
	git(root, "worktree", "unlock", w.path);
	git(root, "branch", "--set-upstream-to=dev", w.branch);
	call("integrate", w, true);
	git(root, "branch", "--unset-upstream", w.branch);
	writeFileSync(join(root, "doc"), "draft");
	call("integrate", w, true);
	assert.equal(git(root, "rev-parse", "dev"), base);
	assert.equal(git(w.path, "rev-parse", "HEAD"), w.tip);
});
test("内容冲突保留变基现场，禁止继续回收", (t) => {
	const { root, git, call, start, commit } = setup(t);
	const w = start("a.md", "task");
	const peer = commit(root, "a.md", "peer");
	call("integrate", w, true);
	call("finish", w, true);
	assert.equal(git(root, "rev-parse", "dev"), peer);
	assert.match(git(w.path, "status", "--porcelain"), /UU/);
});
test("合并节点和交付后的独有文件都不允许自动清理", (t) => {
	const { root, git, call, start, commit } = setup(t);
	const w = start("new", "new");
	git(w.path, "switch", "-c", "side");
	commit(w.path, "side", "side");
	git(w.path, "switch", w.branch);
	git(w.path, "merge", "--no-ff", "side", "-m", "merge");
	w.tip = git(w.path, "rev-parse", "HEAD");
	call("integrate", w, true);
	const x = start("ok", "ok");
	call("integrate", x);
	writeFileSync(x.messageFile, "pending");
	call("finish", x, true);
	rmSync(x.messageFile);
	writeFileSync(join(x.path, "unique"), "do not remove");
	call("finish", x, true);
	assert.ok(existsSync(x.path));
});
