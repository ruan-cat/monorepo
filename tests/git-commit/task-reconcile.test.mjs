import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const cli = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/git-worktree/scripts/task-worktree.mjs");
const task = "1234567890abcdef";
const owner = "8c4fc330-44cb-41a6-a7fa-fbb91f232f4d";
const other = "ed3a86ba-9db6-4414-86ea-f285e9792c24";

function lab(t) {
	const dir = realpathSync(mkdtempSync(join(tmpdir(), "task-reconcile-")));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const home = join(dir, "home"),
		hooks = join(dir, "hooks");
	mkdirSync(join(home, ".agents"), { recursive: true });
	mkdirSync(hooks);
	writeFileSync(join(home, ".gitconfig"), "");
	const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
	Object.assign(env, {
		HOME: home,
		USERPROFILE: home,
		CODEX_HOME: join(home, ".codex"),
		CODEX_THREAD_ID: owner,
		GIT_CONFIG_NOSYSTEM: "1",
		GIT_CONFIG_GLOBAL: join(home, ".gitconfig"),
		GIT_TERMINAL_PROMPT: "0",
	});
	const git = (cwd, ...args) => execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: "pipe" }).trim();
	const root = join(dir, "repo");
	git(dir, "init", "-b", "dev", root);
	git(root, "config", "user.name", "reconcile-test");
	git(root, "config", "user.email", "test@example.invalid");
	git(root, "config", "core.hooksPath", hooks);
	git(root, "config", "core.autocrlf", "false");
	writeFileSync(join(root, "base.txt"), "base\n");
	git(root, "add", "base.txt");
	git(root, "commit", "-m", "base");
	const primary = realpathSync(root),
		base = git(root, "rev-parse", "dev");
	const branch = "task-" + task,
		nextBranch = "experiment/other";
	const oldPath = join(dir, "repo-" + branch),
		newPath = join(dir, "moved");
	git(root, "worktree", "add", "-b", branch, oldPath, base);
	const gitDir = realpathSync(git(oldPath, "rev-parse", "--absolute-git-dir"));
	git(root, "worktree", "move", oldPath, newPath);
	git(newPath, "switch", "-c", nextBranch);
	writeFileSync(join(newPath, "unique.txt"), "experiment\n");
	git(newPath, "add", "unique.txt");
	git(newPath, "commit", "-m", "experiment");
	const tip = git(newPath, "rev-parse", "HEAD");
	const record = join(primary, ".git", "task-worktree-" + task + ".json");
	const original = JSON.stringify({ task, branch, path: oldPath, root: primary, target: "dev", base, gitDir });
	writeFileSync(record, original);
	const labels = join(home, ".agents", "worktree-labels.json");
	const hint = { gitDir, branch: nextBranch, thread: owner, title: "实验" };
	const setLabels = (value) => writeFileSync(labels, JSON.stringify(value));
	setLabels([hint]);
	function call(args, thread = owner) {
		const result = spawnSync(process.execPath, [cli, ...args], {
			cwd: root,
			env: { ...env, CODEX_THREAD_ID: thread },
			encoding: "utf8",
		});
		assert.ok(result.stdout, result.stderr);
		return { code: result.status, data: JSON.parse(result.stdout), stderr: result.stderr };
	}
	const args = ["reconcile", "--task", task, "--tip", tip];
	const refs = () => git(root, "for-each-ref", "--format=%(refname) %(objectname)", "refs/heads");
	return {
		dir,
		root: primary,
		git,
		base,
		branch,
		nextBranch,
		oldPath,
		newPath,
		gitDir,
		tip,
		record,
		original,
		labels,
		hint,
		setLabels,
		call,
		args,
		refs,
	};
}

test("过期登记只读诊断与预演，应用留存原记录及关联，重复执行幂等", (t) => {
	const x = lab(t);
	x.git(x.root, "commit", "--allow-empty", "-m", "target advances");
	const beforeRefs = x.refs(),
		beforeLabels = readFileSync(x.labels);
	const status = x.call(["status"]);
	assert.equal(status.code, 0);
	const tree = status.data.worktrees.find((w) => w.path === x.newPath);
	const row = status.data.tasks.find((w) => w.task === task);
	for (const item of [tree, row]) {
		assert.ok(item);
		assert.equal(item.state, "CHECK");
		assert.match(item.issue, /登记过期/);
		const diagnosis = JSON.stringify(item.diagnosis);
		for (const value of [x.oldPath, x.newPath, x.branch, x.nextBranch])
			assert.ok(diagnosis.includes(JSON.stringify(value).slice(1, -1)), diagnosis);
	}
	assert.equal(readFileSync(x.record, "utf8"), x.original);
	assert.deepEqual(readFileSync(x.labels), beforeLabels);
	assert.equal(x.refs(), beforeRefs);
	assert.equal(row.next, "reconcile");
	assert.equal(row.actualTip, x.tip);
	writeFileSync(join(x.newPath, "draft.txt"), "untouched");
	const preview = x.call(x.args);
	assert.equal(preview.code, 0, JSON.stringify(preview.data));
	assert.equal(preview.data.status, "PREVIEW");
	assert.equal(readFileSync(x.record, "utf8"), x.original);
	assert.equal(existsSync(join(x.root, ".git", "worktree-retired-" + task)), false);
	assert.equal(x.refs(), beforeRefs);
	const applied = x.call([...x.args, "--apply"]);
	assert.equal(applied.code, 0, JSON.stringify(applied.data));
	assert.equal(applied.data.status, "RECONCILED");
	const backup = join(x.root, ".git", "worktree-retired-" + task);
	assert.equal(readFileSync(join(backup, "original.json"), "utf8"), x.original);
	assert.ok(existsSync(join(backup, "link.json")));
	assert.equal(x.refs(), beforeRefs);
	assert.equal(x.git(x.root, "rev-parse", x.branch), x.base);
	assert.equal(x.git(x.root, "rev-parse", x.nextBranch), x.tip);
	assert.equal(readFileSync(join(x.newPath, "unique.txt"), "utf8"), "experiment\n");
	const after = x.call(["status"]).data.worktrees.find((w) => w.path === x.newPath);
	assert.equal(after.state, "EXTERNAL");
	assert.equal(readFileSync(join(x.newPath, "draft.txt"), "utf8"), "untouched");
	assert.equal(after.relatedThread, owner);
	assert.equal(after.retiredTask, task);
	assert.equal(after.owner, undefined);
	assert.equal(existsSync(join(x.root, ".git", "rebase2main.lock")), false);
	const again = x.call([...x.args, "--apply"]);
	assert.equal(again.code, 0, JSON.stringify(again.data));
	assert.equal(again.data.status, "ALREADY_RECONCILED");
	assert.equal(x.refs(), beforeRefs);
});

test("未登记的其他检出仍为 EXTERNAL，不从分支名推断任务归属", (t) => {
	const x = lab(t);
	const external = join(x.dir, "external");
	x.git(x.root, "worktree", "add", "-b", "task-fedcba9876543210", external, x.base);
	const find = () => x.call(["status"]).data.worktrees.find((w) => w.path === external);
	const before = find();
	assert.equal(before.state, "EXTERNAL");
	assert.equal(before.task, undefined);
	assert.equal(before.relatedThread, undefined);
	const applied = x.call([...x.args, "--apply"]);
	assert.equal(applied.data.status, "RECONCILED", JSON.stringify(applied.data));
	const after = find();
	assert.equal(after.state, "EXTERNAL");
	assert.equal(after.task, undefined);
	assert.equal(after.relatedThread, undefined);
	assert.equal(after.retiredTask, undefined);
});

test("不确定归属或存在独有数据时阻止修复且原记录保持原字节", async (t) => {
	const cases = [
		[
			"其他任务复用相同管理目录",
			(x) =>
				writeFileSync(
					join(x.root, ".git", "task-worktree-aaaaaaaaaaaaaaaa.json"),
					JSON.stringify({ ...JSON.parse(x.original), task: "aaaaaaaaaaaaaaaa" }),
				),
		],
		["主检出已非原目标", (x) => x.git(x.root, "switch", "-c", "other-main")],
		[
			"已存在未完成的备份",
			(x) => {
				const dir = join(x.root, ".git", "worktree-retired-" + task);
				mkdirSync(dir);
				writeFileSync(join(dir, "link.json"), "keep");
			},
		],
		["缺少标签", (x) => x.setLabels([])],
		["重复标签", (x) => x.setLabels([x.hint, { ...x.hint, thread: other }])],
		["旧任务仍有归属标记", (x) => writeFileSync(join(x.gitDir, "task-owner.json"), JSON.stringify({ task }))],
		["仓库正在整合", (x) => mkdirSync(join(x.root, ".git", "rebase2main.lock"))],
		["旧分支有远端跟踪记录", (x) => x.git(x.root, "update-ref", "refs/remotes/origin/" + x.branch, x.base)],
		[
			"原分支有独有提交",
			(x) => {
				const unique = x.git(x.root, "commit-tree", x.base + "^{tree}", "-p", x.base, "-m", "unique-old");
				x.git(x.root, "update-ref", "refs/heads/" + x.branch, unique, x.base);
			},
		],
		["SHA 漂移", () => {}, owner, (x) => x.base],
		["检出被锁定", (x) => x.git(x.root, "worktree", "lock", x.newPath)],
		["原路径被重新占用", (x) => mkdirSync(x.oldPath)],
	];
	for (const [name, change, thread = owner, tipFor] of cases) {
		await t.test(name, (st) => {
			const x = lab(st);
			change(x);
			const before = x.refs(),
				labels = readFileSync(x.labels);
			const args = tipFor ? ["reconcile", "--task", task, "--tip", tipFor(x)] : x.args;
			const result = x.call([...args, "--apply"], thread);
			assert.notEqual(result.code, 0, JSON.stringify(result.data));
			assert.equal(result.data.status, "BLOCKED");
			assert.equal(readFileSync(x.record, "utf8"), x.original);
			assert.deepEqual(readFileSync(x.labels), labels);
			assert.equal(x.refs(), before);
			assert.ok(existsSync(x.newPath));
			if (name === "已存在未完成的备份")
				assert.equal(readFileSync(join(x.root, ".git", "worktree-retired-" + task, "link.json"), "utf8"), "keep");
			else assert.equal(existsSync(join(x.root, ".git", "worktree-retired-" + task)), false);
		});
	}
});
