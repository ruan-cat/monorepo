import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync, execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const entry = resolve(
	import.meta.dirname,
	"../../ai-plugins/common-tools/skills/git-worktree/scripts/task-worktree.mjs",
);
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
		const r = spawnSync(process.execPath, [entry, action, ...args], {
			cwd: root,
			encoding: "utf8",
		});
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
	const inventory = JSON.parse(execFileSync(process.execPath, [entry, "status"], { cwd: root, encoding: "utf8" }));
	for (const result of results) {
		const row = inventory.tasks.find((item) => item.task === result.task);
		assert.equal(row.creationBase, base);
		assert.equal(row.base, result.before);
		assert.equal(row.tip, result.tip);
		assert.equal(git(root, "rev-list", "--count", row.base + ".." + row.tip), "1");
	}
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

test("旧入口兼容，跨检出只读列出已整合待回收任务", (t) => {
	const { root, git, call } = setup(t);
	const legacy = resolve(
		import.meta.dirname,
		"../../ai-plugins/common-tools/skills/git-commit/scripts/task-worktree.mjs",
	);
	const read = (cwd, script, ...args) =>
		JSON.parse(
			execFileSync(process.execPath, [script, ...args], {
				cwd,
				encoding: "utf8",
			}),
		);
	const w = read(root, legacy, "start", "--label", "note");
	assert.equal(w.target, "dev");
	const status = () => read(w.path, entry, "status").tasks.find((x) => x.task === w.task);
	assert.equal(status().state, "ACTIVE");
	writeFileSync(join(w.path, "note"), "test");
	git(w.path, "add", "note");
	git(w.path, "commit", "-m", "test");
	w.tip = git(w.path, "rev-parse", "HEAD");
	call("integrate", w);
	assert.equal(status().state, "CLEANUP_PENDING");
	const other = call("start");
	assert.equal(other.pending[0].task, w.task);
	assert.ok(existsSync(w.path));
	assert.ok(existsSync(other.path));
	call("finish", w);
	assert.equal(read(root, legacy, "status").tasks.length, 1);
});

test("跨线程拒绝、暂停和显式交接；无成果任务自动回收", (t) => {
	const { root, git, base } = setup(t);
	const call = (owner, ...args) =>
		JSON.parse(
			spawnSync(process.execPath, [entry, ...args], {
				cwd: root,
				encoding: "utf8",
				env: { ...process.env, CODEX_THREAD_ID: owner },
			}).stdout,
		);
	const w = call("first", "start", "--label", "small", "--title", "小任务");
	const args = ["--task", w.task, "--tip", base];
	assert.equal(call("other", "wrap", ...args).status, "BLOCKED");
	assert.equal(
		call(
			"first",
			"update",
			...args,
			"--phase",
			"paused",
			"--reason",
			"等评审",
			"--resumeWhen",
			"通过后",
			"--transfer",
			"other",
		).status,
		"UPDATED",
	);
	assert.equal(call("other", "wrap", ...args).status, "BLOCKED");
	assert.equal(call("first", "update", ...args, "--phase", "active").status, "BLOCKED");
	assert.equal(
		call("other", "update", ...args, "--phase", "active", "--title", "正式研发", "--kind", "long").title,
		"正式研发",
	);
	assert.equal(call("other", "wrap", ...args).status, "COMPLETED");
	assert.equal(git(root, "branch", "--list", w.branch), "");
});
test("实验保留可恢复分支，拒绝无证据、脏文件、未交付误删", (t) => {
	const { root, commit, git } = setup(t);
	const call = (...args) =>
		JSON.parse(
			spawnSync(process.execPath, [entry, ...args], {
				cwd: root,
				encoding: "utf8",
				env: { ...process.env, CODEX_THREAD_ID: "experiment" },
			}).stdout,
		);
	const w = call("start", "--label", "probe", "--kind", "experiment");
	const tip = commit(w.path, "result.md", "proof");
	const args = ["wrap", "--task", w.task, "--tip", tip];
	assert.equal(call(...args).status, "RETAINED");
	assert.equal(call(...args, "--evidence", "missing").status, "BLOCKED");
	writeFileSync(join(w.path, "draft"), "tmp");
	assert.equal(call(...args, "--evidence", "result.md").status, "BLOCKED");
	rmSync(join(w.path, "draft"));
	const end = call(...args, "--evidence", "result.md");
	assert.equal(end.status, "ARCHIVED", JSON.stringify(end));
	assert.equal(git(root, "rev-parse", w.branch), tip);
	assert(!existsSync(w.path) && existsSync(end.receipt));
});
test("Git 实际登记覆盖外部工作树、改名和分支漂移", (t) => {
	const { root, git, call } = setup(t);
	const w = call("start");
	const changed = w.path + "-moved";
	git(root, "worktree", "move", w.path, changed);
	git(changed, "branch", "-m", "experiment/changed");
	git(root, "worktree", "add", "--detach", w.path + "-external", "HEAD");
	const rows = JSON.parse(
		execFileSync(process.execPath, [entry, "status"], {
			cwd: root,
			encoding: "utf8",
		}),
	).worktrees;
	assert.equal(rows.length, 3);
	assert.equal(rows.find((x) => x.task === w.task).branch, "experiment/changed");
	assert.equal(rows.find((x) => x.task === w.task).state, "CHECK");
	assert(rows.some((x) => x.state === "EXTERNAL"));
});

function relay(t) {
	const { root, base, git } = setup(t);
	const home = join(root, "..", "mock-codex");
	const archive = join(home, "archived_sessions");
	mkdirSync(archive, { recursive: true });
	const ids = ["1", "2", "3", "4"].map((n) => "00000000-0000-4000-8000-" + n.repeat(12));
	const options = (id) => ({
		cwd: root,
		encoding: "utf8",
		env: { ...process.env, CODEX_HOME: home, CODEX_THREAD_ID: id },
	});
	const run = (id, ...args) => JSON.parse(spawnSync(process.execPath, [entry, ...args], options(id)).stdout);
	const w = run(ids[0], "start", "--label", "relay", "--title", "跨对话续接");
	const args = ["--task", w.task, "--tip", base];
	const proof = (id, rev, ended = "archived", runtime = "notLoaded") => [
		"--previous",
		id,
		"--revision",
		String(rev),
		"--ended",
		ended,
		"--runtime",
		runtime,
		"--observed",
		new Date().toISOString(),
		"--confirmed",
	];
	return {
		root,
		git,
		ids,
		options,
		run,
		w,
		args,
		proof,
		archive: (id) => writeFileSync(join(archive, "rollout-test-" + id + ".jsonl"), ""),
	};
}
test("归档接力只改归属，草稿、审核关系、历史和暂停状态保留", (t) => {
	const {
		run,
		w,
		ids: [a, b, c, d],
		args,
		proof,
		archive,
	} = relay(t);
	const draft = join(w.path, "draft.txt");
	writeFileSync(draft, "existing changes");
	assert.equal(
		run(a, "update", ...args, "--reviewer", d, "--phase", "paused", "--reason", "等回复", "--resumeWhen", "确认后")
			.revision,
		1,
	);
	const take = (...e) => run(b, "recover", ...args, ...e);
	assert.equal(take(...proof(a, 1)).status, "BLOCKED");
	archive(a);
	assert.equal(take(...proof(a, 0)).status, "BLOCKED");
	assert.equal(take(...proof(a, 1, "archived", "active")).status, "BLOCKED");
	assert.equal(take(...proof(a, 1).slice(0, -1)).status, "BLOCKED");
	const stale = proof(a, 1);
	stale[9] = "2000-01-01T00:00:00Z";
	assert.equal(take(...stale).status, "BLOCKED");
	assert.equal(take(...proof(a, 1)).status, "RECOVERED");
	assert.equal(run(a, "update", ...args, "--phase", "active").status, "BLOCKED");
	assert.equal(run(b, "wrap", ...args).status, "BLOCKED");
	assert.equal(run(b, "update", ...args, "--phase", "active", "--transfer", c).status, "UPDATED");
	const row = run(c, "status").worktrees.find((i) => i.task === w.task);
	assert.equal(row.owner, c);
	assert.equal(row.createdBy, a);
	assert.deepEqual(
		row.history.map((h) => h.id),
		[a, b],
	);
	assert.deepEqual(row.reviewers, [d]);
	assert.equal(readFileSync(draft, "utf8"), "existing changes");
});
test("两线程争抢同一个归档任务时只有一个获准", async (t) => {
	const {
		run,
		ids: [a, b, c],
		options,
		args,
		proof,
		archive,
	} = relay(t);
	archive(a);
	const results = await Promise.all(
		[b, c].map(async (id) => {
			try {
				return JSON.parse(
					(await promisify(execFile)(process.execPath, [entry, "recover", ...args, ...proof(a, 0)], options(id)))
						.stdout,
				);
			} catch (e) {
				return JSON.parse(e.stdout);
			}
		}),
	);
	assert.deepEqual(results.map((r) => r.status).sort(), ["BLOCKED", "RECOVERED"]);
	const row = run(a, "status").worktrees[1];
	assert.equal(row.owner, results.find((r) => r.status === "RECOVERED").owner);
	assert.equal(row.history.length, 1);
});
test("意外中断须有空闲状态和末轮证据，工作树锁定时禁止接管", (t) => {
	const {
		run,
		w,
		git,
		root,
		ids: [a, b, c],
		args,
		proof,
	} = relay(t);
	const take = (...tail) => run(b, "recover", ...args, ...proof(a, 0, "interrupted", "idle"), ...tail);
	assert.equal(take().status, "BLOCKED");
	git(root, "worktree", "lock", w.path);
	assert.equal(take("--interruptedTurn", c).status, "BLOCKED");
	git(root, "worktree", "unlock", w.path);
	assert.equal(take("--interruptedTurn", c).status, "RECOVERED");
});
test("旧版外部工作树仅更新跳转，不能取得管理权限", (t) => {
	const { root, base, git } = setup(t);
	const home = join(root, "..", "home");
	const folder = join(root, "..", "external");
	const from = "00000000-0000-4000-8000-111111111111",
		to = "00000000-0000-4000-8000-222222222222";
	git(root, "worktree", "add", "-b", "old", folder, "HEAD");
	const gitDir = git(folder, "rev-parse", "--absolute-git-dir");
	mkdirSync(join(home, ".agents"), { recursive: true });
	mkdirSync(join(home, ".codex", "archived_sessions"), { recursive: true });
	writeFileSync(join(home, ".codex", "archived_sessions", "rollout-" + from + ".jsonl"), "");
	writeFileSync(
		join(home, ".agents", "worktree-labels.json"),
		JSON.stringify([{ gitDir, branch: "old", thread: from, title: "历史任务" }]),
	);
	const run = (...args) =>
		JSON.parse(
			spawnSync(process.execPath, [entry, ...args], {
				cwd: root,
				encoding: "utf8",
				env: { ...process.env, HOME: home, USERPROFILE: home, CODEX_HOME: join(home, ".codex"), CODEX_THREAD_ID: to },
			}).stdout,
		);
	const args = [
		"relink",
		"--path",
		folder,
		"--tip",
		base,
		"--previous",
		from,
		"--revision",
		"0",
		"--ended",
		"archived",
		"--runtime",
		"notLoaded",
		"--confirmed",
		"--observed",
		new Date().toISOString(),
	];
	assert.equal(run(...args).status, "RELINKED");
	assert.equal(run(...args).status, "BLOCKED");
	const row = run("status").worktrees[1];
	assert.equal(row.relatedThread, to);
	assert.equal(row.owner, undefined);
	assert.equal(row.state, "EXTERNAL");
	assert.equal(row.history[0].id, from);
	assert.equal(git(folder, "rev-parse", "HEAD"), base);
});

test("PR 179 旧检出只核验交付事实，不授予清理权或接管其他任务", (t) => {
	const { root, git, base, commit, call } = setup(t);
	const path = join(root, "..", "legacy");
	git(root, "worktree", "add", "-b", "task-pr179", path, "dev");
	function inspect(tip = base, branch = "task-pr179", dir = path) {
		const out = spawnSync(
			process.execPath,
			[entry, "inspect-legacy", "--path", dir, "--branch", branch, "--target", "dev", "--tip", tip],
			{ cwd: root, encoding: "utf8" },
		);
		return JSON.parse(out.stdout);
	}
	const result = inspect();
	assert.equal(result.status, "REVIEW");
	assert.ok(result.required.includes("task-ownership"));
	assert.equal(inspect(base, "other").status, "BLOCKED");
	git(root, "worktree", "lock", path);
	assert.equal(inspect().status, "BLOCKED");
	git(root, "worktree", "unlock", path);
	writeFileSync(join(path, "draft"), "mine");
	assert.equal(inspect().status, "BLOCKED");
	const tip = commit(path, "draft", "unique");
	assert.equal(inspect().status, "BLOCKED");
	assert.equal(inspect(tip).status, "BLOCKED");
	git(root, "merge", "--ff-only", "task-pr179");
	writeFileSync(join(root, ".git", "info", "exclude"), "local-only\n");
	writeFileSync(join(path, "local-only"), "preserve");
	assert.deepEqual(inspect(tip).ignored, ["local-only"]);
	assert.ok(existsSync(join(path, "local-only")));
	const managed = call("start");
	assert.equal(inspect(managed.tip, managed.branch, managed.path).status, "BLOCKED");
	assert.ok(existsSync(managed.path));
	rmSync(join(path, "local-only"));
	assert.deepEqual(inspect(tip).ignored, []);
	git(root, "worktree", "remove", "--", path);
	git(root, "branch", "-d", "--", "task-pr179");
	assert.equal(existsSync(path), false);
	assert.ok(existsSync(managed.path));
	assert.equal(git(root, "branch", "--list", "task-pr179"), "");
});
