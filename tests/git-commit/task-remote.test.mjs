import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { taskBranch } from "../../ai-plugins/common-tools/skills/git-commit/scripts/task-remote.mjs";
const cli = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/git-commit/scripts/task-worktree.mjs");
const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe" }).trim();
function call(cwd, expect, ...args) {
	const r = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: "utf8" });
	assert.equal(r.status, expect === "BLOCKED" ? 1 : 0, r.stdout + r.stderr);
	const data = JSON.parse(r.stdout);
	assert.equal(data.status, expect);
	return data;
}
function lab(t) {
	const dir = mkdtempSync(join(tmpdir(), "handoff-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const origin = join(dir, "origin.git"),
		a = join(dir, "one"),
		b = join(dir, "two");
	git(dir, "init", "--bare", "-b", "dev", origin);
	function clone(path) {
		git(dir, "clone", origin, path);
		git(path, "config", "user.name", "test");
		git(path, "config", "user.email", "test@example.invalid");
	}
	clone(a);
	edit(a, "seed");
	git(a, "push", "origin", "dev");
	clone(b);
	return { a, b, origin };
}
function edit(path, file) {
	writeFileSync(join(path, file), file + "\n");
	git(path, "add", "--", file);
	git(path, "commit", "-m", file);
	return git(path, "rev-parse", "HEAD");
}
const at = (w, tip) => ["--task", w.task, "--tip", tip];
test("短名不接受路径，旧任务保持兼容", () => {
	const id = "abcd1234abcd1234";
	assert.equal(taskBranch(id), "task-" + id);
	for (const label of ["", "../dev", "--dev", "dev/abc", "a b", "a".repeat(33)])
		assert.throws(() => taskBranch(id, label));
});
test("两台电脑接力同一远端任务，拒绝过期写入并保留远端分支", (t) => {
	const { a, b, origin } = lab(t);
	const one = call(a, "STARTED", "start", "--target", "dev", "--label", "docus-search");
	assert.match(one.branch, /^task-docus-search-[0-9a-f]{8}$/);
	assert.ok(one.path.endsWith("one-" + one.branch));
	const first = edit(one.path, "first");
	const initial = git(origin, "rev-parse", "dev");
	const result = call(a, "PUBLISHED", "publish", ...at(one, first));
	assert.equal(result.remote, "origin/" + one.branch);
	const two = call(b, "STARTED", "start", "--target", "dev", "--label", "docus-search", "--from", one.branch);
	assert.equal(two.tip, first);
	assert.equal(readFileSync(join(two.path, "first"), "utf8").trim(), "first");
	const next = edit(two.path, "second");
	call(b, "PUBLISHED", "publish", ...at(two, next));
	assert.equal(git(origin, "rev-parse", "dev"), initial);
	call(a, "BLOCKED", "integrate", ...at(one, first));
	const stale = edit(one.path, "stale");
	call(a, "BLOCKED", "publish", ...at(one, stale));
	assert.equal(git(origin, "rev-parse", one.branch), next);
	call(b, "INTEGRATED", "integrate", ...at(two, next));
	call(b, "COMPLETED", "finish", ...at(two, next));
	assert.equal(git(origin, "rev-parse", one.branch), next);
	assert.ok(existsSync(one.path));
});
test("保护未发布基线、已有远端分支及共享分叉", (t) => {
	const { a, origin } = lab(t);
	const w = call(a, "STARTED", "start", "--target", "dev", "--label", "review");
	const tip = edit(w.path, "data");
	git(a, "push", "origin", "dev:refs/heads/" + w.branch);
	call(a, "BLOCKED", "publish", ...at(w, tip));
	const legacy = call(a, "STARTED", "start", "--target", "dev");
	const v = edit(legacy.path, "legacy");
	call(a, "PUBLISHED", "publish", ...at(legacy, v), "--label", "readable");
	edit(a, "private");
	call(a, "BLOCKED", "integrate", ...at(legacy, v));
	assert.equal(git(legacy.path, "rev-parse", "HEAD"), v);
	const newer = call(a, "STARTED", "start", "--target", "dev", "--label", "test");
	call(a, "BLOCKED", "publish", ...at(newer, edit(newer.path, "more")));
	assert.equal(git(origin, "branch", "--list", newer.branch), "");
});
