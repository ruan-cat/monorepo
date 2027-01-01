import { test } from "node:test";
import assert from "node:assert/strict";
import childProcess, { spawnSync, execFileSync } from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import {
	checkPullRequests,
	publish,
	retire,
	taskBranch,
} from "../../ai-plugins/common-tools/skills/git-worktree/scripts/task-remote.mjs";
const cli = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/git-worktree/scripts/task-worktree.mjs");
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

test("发布时同时提示未登记的忽略目录和提交说明，保留文件且不改变发布结果", (t) => {
	const { a } = lab(t);
	const w = call(a, "STARTED", "start", "--label", "residue", "--owner", process.env.CODEX_THREAD_ID || "worker");
	assert.deepEqual(w.artifactSetup, ["artifacts", ...at(w, w.tip), "--before", "<absentPath>"]);
	writeFileSync(join(w.path, ".gitignore"), "node_modules/\n");
	git(w.path, "add", ".gitignore");
	const tip = edit(w.path, "feature");
	const publishTask = () => call(a, "PUBLISHED", "publish", ...at(w, tip));
	assert.deepEqual(publishTask().cleanupReview, []);
	mkdirSync(join(w.path, "node_modules"));
	writeFileSync(w.messageFile, "draft");
	const report = publishTask();
	assert.deepEqual(report.cleanupReview, ["message-file", "unregistered-ignored"]);
	assert.equal(readFileSync(w.messageFile, "utf8"), "draft");
	assert.ok(existsSync(join(w.path, "node_modules")));
});

test("发布预警识别正常登记和登记后漂移，不跟随清理", (t) => {
	const { a } = lab(t);
	const w = call(a, "STARTED", "start", "--label", "registered", "--owner", process.env.CODEX_THREAD_ID || "worker");
	writeFileSync(join(w.path, ".gitignore"), "node_modules/\n");
	git(w.path, "add", ".gitignore");
	const tip = edit(w.path, "feature");
	call(a, "BLOCKED", ...w.artifactSetup.slice(0, -1), "node_modules");
	call(a, "ARTIFACT_RESERVED", "artifacts", ...at(w, tip), "--before", "node_modules");
	mkdirSync(join(w.path, "node_modules"));
	const result = join(w.path, "node_modules/results.json");
	writeFileSync(result, "{}");
	call(a, "ARTIFACT_RECORDED", "artifacts", ...at(w, tip), "--record", "node_modules/results.json");
	const review = () => call(a, "PUBLISHED", "publish", ...at(w, tip)).cleanupReview;
	assert.deepEqual(review(), []);
	writeFileSync(result, "changed");
	assert.deepEqual(review(), ["artifact-check-incomplete"]);
	assert.equal(readFileSync(result, "utf8"), "changed");
});

function retainedLab(t, changes) {
	const { a, b, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--label", "retained", "--owner", owner);
	const originals = changes.map((change) => change(w.path));
	const tip = originals.at(-1);
	const args = [...at(w, tip), "--owner", owner];
	call(a, "PUBLISHED", "publish", ...args);
	const file = join(a, "..", "review.json");
	const wrap = (expected, proof) => {
		if (proof) writeFileSync(file, JSON.stringify(proof));
		return call(a, expected, "wrap", ...args, ...(proof ? ["--review-file", file] : []));
	};
	const inspect = (...extra) => call(a, "REVIEW", "inspect-retained", ...at(w, tip), ...extra);
	return { a, b, origin, w, originals, tip, args, file, wrap, inspect };
}

test("等价交付须精确复核并显式归档，只移除检出，保留两端原始分支", (t) => {
	const { a, origin, w, tip, file, wrap, inspect } = retainedLab(t, [(path) => edit(path, "roster")]);
	edit(a, "other");
	const equivalent = edit(a, "roster");
	git(a, "push", "origin", "dev");
	const retained = wrap("RETAINED");
	assert.equal(retained.next, "inspect-retained");
	const report = inspect();
	assert.equal(report.assessment, "PATCH_CANDIDATE");
	assert.equal(report.commits[0].patch, "-");
	assert.deepEqual(report.changedPaths, []);
	const proof = report.reviewTemplate;
	proof.mode = "equivalent";
	proof.validation = "核实路径修正已发布";
	proof.commits[0].replacements = [equivalent];
	proof.commits[0].reason = "名册条目逐项一致";
	writeFileSync(file, JSON.stringify(proof));
	assert.equal(inspect("--review-file", file).evidenceVerified, true);
	assert.ok(existsSync(w.path));
	wrap("BLOCKED", { ...proof, targetTip: w.base });
	wrap("BLOCKED", { ...proof, tip: w.base });
	writeFileSync(join(w.path, "only-here"), "do not remove");
	wrap("BLOCKED", proof);
	rmSync(join(w.path, "only-here"));
	const done = wrap("ARCHIVED", proof);
	assert.equal(done.localBranchRemoved, false);
	assert.equal(done.remoteBranchRemoved, false);
	assert.equal(done.disposition, "equivalent");
	assert.equal(done.sourceContained, false);
	assert.equal(existsSync(w.path), false);
	assert.equal(git(a, "rev-parse", w.branch), tip);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(git(origin, "rev-parse", "dev"), equivalent);
	assert.deepEqual(JSON.parse(readFileSync(done.receipt, "utf8")).review, proof);
	const archived = call(a, "STATUS", "status", "--remote").closed[0];
	assert.equal(archived.disposition, "equivalent");
	assert.equal(archived.remoteState, "RETAINED");
	assert.equal(archived.localTip, tip);
	assert.equal(archived.deliveredTip, undefined);
});

test("目标撤回等价改动后既不能凭 cherry 也不能凭旧审阅移除检出", (t) => {
	const { a, w, wrap, inspect } = retainedLab(t, [(path) => edit(path, "roster")]);
	edit(a, "other");
	const equivalent = edit(a, "roster");
	git(a, "revert", "--no-edit", equivalent);
	git(a, "push", "origin", "dev");
	const report = inspect();
	assert.equal(report.commits[0].patch, "-");
	assert.equal(report.assessment, "TARGET_CHANGED");
	assert.deepEqual(report.changedPaths, ["roster"]);
	const proof = report.reviewTemplate;
	proof.mode = "equivalent";
	proof.validation = "旧对照";
	proof.commits[0].replacements = [equivalent];
	proof.commits[0].reason = "曾经等价";
	assert.match(wrap("BLOCKED", proof).reason, /最终|目标内容/);
	assert.ok(existsSync(w.path));
});

test("取代旧规划须逐提交与路径举证，归档不重放旧范围，不把原提交标为已合入", (t) => {
	const plan = (count) => (path) => {
		writeFileSync(join(path, "plan.md"), count + "\n");
		git(path, "add", "plan.md");
		git(path, "commit", "-m", "plan " + count);
		return git(path, "rev-parse", "HEAD");
	};
	const { a, origin, w, tip, wrap, inspect } = retainedLab(t, [
		plan(27),
		plan(25),
		(p) => edit(p, "rules"),
		(p) => edit(p, "stop"),
	]);
	const takeover = plan(23)(a);
	writeFileSync(join(a, "rules"), "verified rules\n");
	writeFileSync(join(a, "stop"), "new stop\n");
	git(a, "add", "rules", "stop");
	git(a, "commit", "-m", "complete checks");
	const checks = git(a, "rev-parse", "HEAD");
	git(a, "mv", "plan.md", "archive.md");
	git(a, "commit", "-m", "archive");
	const archive = git(a, "rev-parse", "HEAD");
	git(a, "push", "origin", "dev");
	const report = inspect();
	assert.equal(report.assessment, "NEEDS_REVIEW");
	assert.deepEqual(
		report.commits.map((x) => x.patch),
		["+", "+", "+", "+"],
	);
	const proof = report.reviewTemplate;
	proof.mode = "superseded";
	proof.validation = "已按用户决定收缩为 23 仓，验收和停止条件移交完成";
	for (const [i, entry] of proof.commits.entries()) {
		entry.replacements = i < 2 ? [takeover, archive] : [checks];
		entry.reason = i < 2 ? "原范围已获准收缩并归档" : "规则已由新方案落实";
	}
	proof.files.find((x) => x.source === "plan.md").result = "archive.md";
	wrap("BLOCKED", { ...proof, commits: proof.commits.slice(1) });
	wrap("BLOCKED", { ...proof, files: proof.files.slice(1) });
	wrap("BLOCKED", { ...proof, validation: "" });
	const invalid = structuredClone(proof);
	invalid.commits[0].replacements = [checks];
	wrap("BLOCKED", invalid);
	const invalidFile = structuredClone(proof);
	invalidFile.files[0].result = "seed";
	wrap("BLOCKED", invalidFile);
	const crossed = structuredClone(proof);
	crossed.files.find((x) => x.source === "plan.md").result = "rules";
	assert.match(wrap("BLOCKED", crossed).reason, /本笔|无关/);
	assert.ok(existsSync(w.path));
	const done = wrap("ARCHIVED", proof);
	assert.equal(done.disposition, "superseded");
	assert.equal(done.sourceContained, false);
	assert.equal(done.localBranchRemoved, false);
	assert.equal(done.remoteBranchRemoved, false);
	assert.equal(git(a, "rev-parse", w.branch), tip);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(git(origin, "rev-parse", "dev"), archive);
	assert.equal(git(a, "show", "dev:archive.md"), "23");
	assert.ok(!existsSync(w.path));
});

test("本地独有提交、非负责人和远端新进度不能使用人工收尾", (t) => {
	const { a, b, origin, w, args, tip, wrap, inspect, file } = retainedLab(t, [(path) => edit(path, "file")]);
	edit(a, "unrelated");
	const replacement = edit(a, "file");
	git(a, "push", "origin", "dev");
	const proof = inspect().reviewTemplate;
	proof.mode = "equivalent";
	proof.commits[0].reason = "对照";
	proof.commits[0].replacements = [replacement];
	proof.validation = "核实文件";
	writeFileSync(file, JSON.stringify(proof));
	const other = spawnSync(process.execPath, [cli, "wrap", ...at(w, tip), "--review-file", file], {
		cwd: a,
		encoding: "utf8",
		env: { ...process.env, CODEX_THREAD_ID: "someone-else" },
	});
	assert.match(JSON.parse(other.stdout).reason, /非负责/);
	call(a, "BLOCKED", "wrap", ...args, "--review-file", file, "--cleanup-remote");
	git(b, "fetch", "origin");
	git(b, "switch", w.branch);
	const peer = edit(b, "later");
	git(b, "push", "origin", w.branch);
	call(a, "BLOCKED", "wrap", ...args, "--review-file", file, "--remove-reviewed-branches");
	assert.match(wrap("BLOCKED", proof).reason, /远端任务已变化/);
	assert.equal(git(origin, "rev-parse", w.branch), peer);
	assert.ok(existsSync(w.path));
	const local = call(a, "STARTED", "start", "--label", "local", "--owner", process.env.CODEX_THREAD_ID || "worker");
	const localTip = edit(local.path, "private");
	const localArgs = [...at(local, localTip), "--owner", process.env.CODEX_THREAD_ID || "worker"];
	call(a, "BLOCKED", "wrap", ...localArgs, "--review-file", file);
	call(a, "BLOCKED", "wrap", ...localArgs, "--review-file", file, "--remove-reviewed-branches");
	assert.ok(existsSync(local.path));
});

for (const mode of ["equivalent", "superseded", "archived"]) {
	test(`审阅收尾 ${mode} 显式授权后回收三处，保留审阅记录和目标历史`, (t) => {
		const { a, origin, w, tip, args, file, wrap, inspect } = retainedLab(t, [(path) => edit(path, "roster")]);
		edit(a, "other");
		if (mode === "superseded") {
			writeFileSync(join(a, "roster"), "new scope\n");
			git(a, "add", "roster");
			git(a, "commit", "-m", "approved scope");
		} else {
			edit(a, "roster");
		}
		const target = git(a, "rev-parse", "dev");
		git(a, "push", "origin", "dev");
		const proof = inspect().reviewTemplate;
		proof.mode = mode === "archived" ? "equivalent" : mode;
		proof.validation = "核对已发布清单";
		proof.commits[0].replacements = [target];
		proof.commits[0].reason = mode === "superseded" ? "用户已批准新范围" : "清单内容一致";
		let done;
		if (mode === "archived") {
			wrap("ARCHIVED", proof);
			rmSync(file);
			done = call(a, "COMPLETED", "wrap", ...args, "--remove-reviewed-branches");
		} else {
			writeFileSync(file, JSON.stringify(proof));
			done = call(a, "COMPLETED", "wrap", ...args, "--review-file", file, "--remove-reviewed-branches");
		}
		assert.equal(done.disposition, proof.mode);
		assert.equal(done.sourceContained, false);
		assert.equal(done.worktreeRemoved, true);
		assert.equal(done.localBranchRemoved, true);
		assert.equal(done.remoteBranchRemoved, true);
		assert.equal(existsSync(w.path), false);
		assert.equal(git(a, "branch", "--list", w.branch), "");
		assert.equal(git(a, "ls-remote", "--heads", "origin", "refs/heads/" + w.branch), "");
		assert.equal(git(a, "rev-parse", "dev"), target);
		assert.equal(git(origin, "rev-parse", "dev"), target);
		const status = call(a, "STATUS", "status", "--remote");
		assert.equal(status.tasks.length, 0);
		assert.equal(status.worktrees.length, 1);
		const closed = status.closed.find((row) => row.task === w.task);
		assert.equal(closed.disposition, proof.mode);
		assert.equal(closed.sourceContained, false);
		assert.equal(closed.localState, "ABSENT");
		assert.equal(closed.deliveredTip, undefined);
		assert.equal(closed.remoteState, "ABSENT");
		assert.deepEqual(JSON.parse(readFileSync(done.receipt, "utf8")).review, proof);
	});
}

test("审阅收尾 缺少审阅时单独授权删除仍保留检出和两端分支", (t) => {
	const { a, origin, w, tip, args } = retainedLab(t, [(path) => edit(path, "roster")]);
	edit(a, "other");
	edit(a, "roster");
	git(a, "push", "origin", "dev");
	call(a, "BLOCKED", "wrap", ...args, "--remove-reviewed-branches");
	assert.ok(existsSync(w.path));
	assert.equal(git(a, "rev-parse", w.branch), tip);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(call(a, "STATUS", "status").tasks.length, 1);
});

function reviewContinuation(t) {
	const fixture = retainedLab(t, [(path) => edit(path, "roster")]);
	const { a, inspect, args } = fixture;
	edit(a, "other");
	const target = edit(a, "roster");
	git(a, "push", "origin", "dev");
	const proof = inspect().reviewTemplate;
	proof.mode = "equivalent";
	proof.validation = "核对已发布清单";
	proof.commits[0].reason = "清单内容一致";
	proof.commits[0].replacements = [target];
	const resume = (expected) => call(a, expected, "wrap", ...args, "--remove-reviewed-branches");
	return { ...fixture, target, proof, resume };
}

test("审阅续办 归档后拒绝非负责人、重新检出和目标撤销", (t) => {
	const { a, origin, w, tip, file, target, proof, wrap, resume } = reviewContinuation(t);
	wrap("ARCHIVED", proof);
	rmSync(file);
	const other = spawnSync(process.execPath, [cli, "wrap", ...at(w, tip), "--remove-reviewed-branches"], {
		cwd: a,
		encoding: "utf8",
		env: { ...process.env, CODEX_THREAD_ID: "someone-else" },
	});
	assert.equal(other.status, 1);
	assert.equal(JSON.parse(other.stdout).status, "BLOCKED");
	git(a, "worktree", "add", w.path, w.branch);
	resume("BLOCKED");
	assert.equal(git(w.path, "rev-parse", "HEAD"), tip);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	git(a, "worktree", "remove", w.path);
	git(a, "revert", "--no-edit", target);
	git(a, "push", "origin", "dev");
	resume("BLOCKED");
	assert.equal(git(a, "rev-parse", w.branch), tip);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
});

test("审阅续办 远端拒删后凭回执仅补删远端，拒绝再次删除同名同 SHA 分支", (t) => {
	const { a, b, origin, w, tip, args, file, target, proof, resume } = reviewContinuation(t);
	git(b, "fetch", "origin", "refs/heads/" + w.branch);
	const hook = join(origin, "hooks", "pre-receive");
	writeFileSync(hook, "#!/bin/sh\nexit 1\n", { mode: 0o755 });
	writeFileSync(file, JSON.stringify(proof));
	call(a, "BLOCKED", "wrap", ...args, "--review-file", file, "--remove-reviewed-branches");
	assert.equal(existsSync(w.path), false);
	assert.equal(git(a, "branch", "--list", w.branch), "");
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	const closed = () => call(a, "STATUS", "status", "--remote").closed.find((row) => row.task === w.task);
	const pending = closed();
	assert.equal(pending.state, "CLEANUP_PENDING");
	assert.equal(pending.localState, "ABSENT");
	assert.equal(pending.remoteState, "RETAINED");
	assert.equal(pending.next, "review-cleanup");
	rmSync(file);
	rmSync(hook);
	const done = resume("COMPLETED");
	assert.equal(done.remoteBranchRemoved, true);
	assert.equal(git(a, "ls-remote", "--heads", "origin", "refs/heads/" + w.branch), "");
	assert.equal(git(origin, "rev-parse", "dev"), target);
	git(b, "push", "origin", tip + ":refs/heads/" + w.branch);
	resume("BLOCKED");
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(closed().remoteState, "REAPPEARED");
});

test("审阅续办 本地删分支中断后同名同 SHA 和上游重建，保留两端", (t) => {
	const { a, origin, w, tip, proof, wrap, resume } = reviewContinuation(t);
	const { receipt } = wrap("ARCHIVED", proof);
	const record = JSON.parse(readFileSync(receipt, "utf8"));
	writeFileSync(receipt, JSON.stringify({ ...record, state: "CLEANUP_PENDING", cleanupStage: "local" }));
	git(a, "branch", "-d", "--", w.branch);
	git(a, "branch", "--track", w.branch, "origin/" + w.branch);
	resume("BLOCKED");
	assert.equal(git(a, "rev-parse", w.branch), tip);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(call(a, "STATUS", "status", "--remote").closed[0].next, "review-drift");
});

test("审阅续办 新目标须更新审阅，未改变原成果时仍可一次收尾", (t) => {
	const { a, w, file, proof, wrap, resume, args, inspect } = reviewContinuation(t);
	wrap("ARCHIVED", proof);
	const advanced = edit(a, "unrelated");
	git(a, "push", "origin", "dev");
	resume("BLOCKED");
	const report = inspect();
	assert.equal(report.archived, true);
	assert.deepEqual(report.priorReview, proof);
	assert.equal(report.targetTip, advanced);
	assert.equal(existsSync(w.path), false);
	writeFileSync(file, JSON.stringify({ ...proof, targetTip: advanced, validation: "复核新目标，清单仍一致" }));
	const done = call(a, "COMPLETED", "wrap", ...args, "--remove-reviewed-branches", "--review-file", file);
	assert.equal(done.targetTip, advanced);
});

test("审阅收尾 默认分支、共享引用和独有数据必须在移除目录前拦住", (t) => {
	const { a, w, origin, args, tip, file, proof } = reviewContinuation(t);
	writeFileSync(file, JSON.stringify(proof));
	const blocked = () => call(a, "BLOCKED", "wrap", ...args, "--review-file", file, "--remove-reviewed-branches");
	const draft = join(w.path, "private");
	writeFileSync(draft, "keep");
	blocked();
	assert.equal(readFileSync(draft, "utf8"), "keep");
	rmSync(draft);
	git(origin, "symbolic-ref", "HEAD", "refs/heads/" + w.branch);
	assert.match(blocked().reason, /默认分支/);
	git(origin, "symbolic-ref", "HEAD", "refs/heads/dev");
	git(a, "branch", "shared", tip);
	assert.match(blocked().reason, /其他引用/);
	assert.ok(existsSync(w.path));
	assert.equal(git(a, "rev-parse", w.branch), tip);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
});

test("审阅断点 移除目录前后均可读回证据，登记切换前中断也能续办", (t) => {
	const { a, origin, w, tip, proof, inspect, resume } = reviewContinuation(t);
	const file = join(a, ".git", "task-worktree-" + w.task + ".json");
	const data = JSON.parse(readFileSync(file, "utf8"));
	// Simulate stopping at the last durable write before git worktree remove.
	data.archivePending = { tip, review: proof, removeReviewed: true };
	writeFileSync(file, JSON.stringify(data));
	assert.deepEqual(inspect().priorReview, proof);
	git(a, "worktree", "remove", w.path);
	assert.deepEqual(inspect().priorReview, proof);
	assert.equal(call(a, "STATUS", "status", "--remote").tasks[0].next, "review-cleanup");
	const done = resume("COMPLETED");
	assert.equal(existsSync(file), false);
	assert.equal(done.remoteBranchRemoved, true);
	assert.equal(git(origin, "branch", "--list", w.branch), "");
});

test("审阅断点 删除请求结果未知时不重发，确认远端已消失后仅更新回执", (t) => {
	const { a, origin, w, tip, proof, wrap, resume } = reviewContinuation(t);
	const { receipt } = wrap("ARCHIVED", proof);
	git(a, "branch", "-d", "--", w.branch);
	const record = JSON.parse(readFileSync(receipt, "utf8"));
	writeFileSync(
		receipt,
		JSON.stringify({ ...record, state: "CLEANUP_PENDING", cleanupStage: "sent", localBranchRemoved: true }),
	);
	resume("BLOCKED");
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(call(a, "STATUS", "status", "--remote").closed[0].next, "review-drift");
	git(a, "push", "origin", "--delete", w.branch);
	writeFileSync(receipt + ".new", "stale partial write");
	assert.equal(resume("COMPLETED").remoteBranchRemoved, true);
	assert.equal(readFileSync(receipt + ".new", "utf8"), "stale partial write");
});

test("短名不接受路径，旧任务保持兼容", () => {
	const id = "abcd1234abcd1234";
	assert.equal(taskBranch(id), "task-" + id);
	for (const label of ["", "../dev", "--dev", "dev/abc", "a b", "a".repeat(33)])
		assert.throws(() => taskBranch(id, label));
});

test("续推复用已核实的同源任务回执，首次发布仍保护私有基线", (t) => {
	const { a, b, origin } = lab(t);
	const base = git(a, "rev-parse", "HEAD");
	git(a, "push", "origin", "dev:main");
	git(origin, "symbolic-ref", "HEAD", "refs/heads/main");
	const w = call(a, "STARTED", "start", "--label", "continue");
	const first = edit(w.path, "first");
	call(a, "PUBLISHED", "publish", ...at(w, first));
	const next = edit(w.path, "next");
	git(b, "switch", "--orphan", "replacement");
	const replacement = edit(b, "replacement");
	git(b, "push", "origin", "replacement:dev", "--force-with-lease=refs/heads/dev:" + base);
	call(a, "BLOCKED", "publish", ...at(w, next));
	git(origin, "update-ref", "-d", "refs/heads/dev", replacement);
	edit(a, "private");
	const fresh = call(a, "STARTED", "start", "--label", "private");
	call(a, "BLOCKED", "publish", ...at(fresh, edit(fresh.path, "job")));
	assert.equal(git(origin, "branch", "--list", fresh.branch), "");
	const status = () => call(a, "STATUS", "status", "--remote").tasks.find((item) => item.task === w.task);
	assert.equal(status().publishCheck, "RECHECK_PUBLISH");
	const data = { base, target: "dev", branch: w.branch, remote: { name: w.branch, tip: first } };
	assert.throws(() => publish(a, data, w.branch, next), /缺少可复核的同源发布回执/);
	git(origin, "update-ref", "refs/heads/" + w.branch, base, first);
	assert.equal(status().publishCheck, "CHECK_REMOTE");
	call(a, "BLOCKED", "publish", ...at(w, next));
	git(origin, "update-ref", "-d", "refs/heads/" + w.branch, base);
	call(a, "BLOCKED", "publish", ...at(w, next));
	git(origin, "update-ref", "refs/heads/" + w.branch, first);
	assert.equal(git(origin, "rev-parse", w.branch), first);
	call(a, "PUBLISHED", "publish", ...at(w, next));
	assert.equal(git(origin, "rev-parse", w.branch), next);
	assert.equal(git(origin, "branch", "--list", "dev"), "");
	assert.equal(status().publication, "PUBLISHED");
});

test("发布基线恢复只提示负责人复查，暂停不自动恢复，离线和实时远端明确区分", (t) => {
	const { a, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const base = edit(a, "not-published");
	const w = call(a, "STARTED", "start", "--label", "retry", "--owner", owner);
	const args = [...at(w, edit(w.path, "job")), "--owner", owner];
	call(a, "BLOCKED", "publish", ...args);
	const status = (...extra) => call(a, "STATUS", "status", ...extra).tasks[0];
	assert.equal(status().publication, "LOCAL_ONLY");
	assert.equal(status().publishPending.tip, args[3]);
	assert.equal(status("--remote").publishCheck, "BASE_NOT_PUBLISHED");
	call(a, "UPDATED", "update", ...args, "--phase", "paused", "--reason", "基线未推", "--resumeWhen", "基线可见");
	git(a, "push", "origin", "dev");
	const moved = status("--remote");
	assert.equal(moved.publishCheck, "RECHECK_PUBLISH");
	assert.equal(moved.state, "PAUSED");
	assert.equal(moved.resumeWhen, "基线可见");
	assert.equal(git(origin, "rev-parse", "dev"), base);
	assert.equal(git(origin, "branch", "--list", w.branch), "");
	call(a, "UPDATED", "update", ...args, "--phase", "active");
	call(a, "PUBLISHED", "publish", ...args);
	assert.equal(status("--remote").publication, "PUBLISHED");
	assert.equal(status().publishPending, undefined);
	edit(w.path, "later");
	assert.equal(status("--remote").publication, "LOCAL_AHEAD");
	assert.equal(git(origin, "rev-parse", w.branch), args[3]);
});

test("跨轮清点保留历史任务的远端、原因和负责人，归档后只转交复查责任", (t) => {
	const { a, origin } = lab(t);
	const [first, next, third] = ["1", "2", "3"].map((s) => "00000000-0000-4000-8000-" + s.repeat(12));
	const home = join(a, "..", "codex");
	const run = (id, ...args) => {
		const r = spawnSync(process.execPath, [cli, ...args], {
			cwd: a,
			encoding: "utf8",
			env: { ...process.env, CODEX_HOME: home, CODEX_THREAD_ID: id },
		});
		return JSON.parse(r.stdout);
	};
	const w = run(first, "start", "--label", "handoff");
	const tip = edit(w.path, "handoff");
	const args = at(w, tip);
	assert.equal(run(first, "publish", ...args).status, "PUBLISHED");
	const done = run(first, "deliver", "--target", "dev", ...args, "--keep-reason", "保留给另一台电脑查看");
	assert.equal(done.status, "COMPLETED");
	assert.equal(done.remoteBranchRemoved, false);
	assert.equal(done.retainedRemote.name, w.branch);
	assert.ok(!existsSync(w.path) && existsSync(done.completionReceipt));
	const later = run(first, "start", "--label", "later");
	const laterTip = edit(later.path, "other");
	assert.equal(run(first, "deliver", "--target", "dev", ...at(later, laterTip)).status, "COMPLETED");
	const closed = (id, ...extra) => run(id, "status", "--thread", id, ...extra).closed;
	assert.equal(closed(first).length, 2);
	const old = closed(first, "--remote").find((x) => x.task === w.task);
	assert.equal(old.remoteState, "RETAINED");
	assert.equal(old.keepReason, "保留给另一台电脑查看");
	assert.equal(old.worktreeRemoved, true);
	assert.equal(old.localBranchRemoved, true);
	assert.equal(old.createdBy, first);
	assert.equal(old.followUpOwner, first);
	const recover = [
		"recover",
		"--follow-up",
		...args,
		"--previous",
		first,
		"--revision",
		"0",
		"--ended",
		"archived",
		"--runtime",
		"notLoaded",
		"--observed",
		new Date().toISOString(),
		"--confirmed",
	];
	assert.equal(run(next, ...recover).status, "BLOCKED");
	mkdirSync(join(home, "archived_sessions"), { recursive: true });
	writeFileSync(join(home, "archived_sessions", "rollout-test-" + first + ".jsonl"), "");
	assert.equal(run(next, ...recover).status, "FOLLOW_UP_UPDATED");
	assert.equal(run(third, ...recover).status, "BLOCKED");
	assert.equal(run(next, "wrap", ...args).status, "BLOCKED");
	const row = closed(next, "--remote")[0];
	assert.equal(row.followUpOwner, next);
	assert.equal(row.closedBy, first);
	assert.equal(row.createdBy, first);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(run(next, "update", "--follow-up", ...args, "--transfer", third).status, "FOLLOW_UP_UPDATED");
	assert.equal(closed(next)[0].followUpOwner, third);
	git(origin, "branch", "-d", w.branch);
	assert.equal(closed(first).find((x) => x.task === w.task).remoteState, "TRACKED");
	assert.equal(closed(first, "--remote").find((x) => x.task === w.task).remoteState, "ABSENT");
	git(origin, "branch", w.branch, laterTip);
	assert.equal(closed(third, "--remote")[0].remoteState, "CHANGED");
	assert.equal(git(origin, "rev-parse", w.branch), laterTip);
});

test("旧版无登记的远端分支单列为未知归属，实时盘点不创建本地引用", (t) => {
	const { a, origin } = lab(t);
	const name = "task-worktree-lifecycle-3e0b997f";
	git(origin, "branch", name, "dev");
	const offline = call(a, "STATUS", "status");
	assert.equal(offline.remoteSource, "tracking");
	assert.equal(offline.unattributedRemotes.length, 0);
	const live = call(a, "STATUS", "status", "--remote", "--thread", "someone-else");
	assert.equal(live.remoteSource, "origin");
	assert.deepEqual(live.unattributedRemotes, [{ name, tip: git(origin, "rev-parse", name), owner: null }]);
	assert.equal(git(a, "branch", "-r", "--list", "origin/" + name), "");
	assert.equal(git(origin, "rev-parse", name), git(origin, "rev-parse", "dev"));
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
	assert.equal(git(one.path, "rev-parse", "--symbolic-full-name", "@{upstream}"), "refs/remotes/origin/" + one.branch);
	const two = call(b, "STARTED", "start", "--target", "dev", "--label", "docus-search", "--from", one.branch);
	assert.equal(two.tip, first);
	assert.equal(readFileSync(join(two.path, "first"), "utf8").trim(), "first");
	const next = edit(two.path, "second");
	call(b, "PUBLISHED", "publish", ...at(two, next));
	assert.equal(git(b, "for-each-ref", "--format=%(upstream)", "refs/heads/" + two.branch), "");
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
	assert.equal(git(a, "for-each-ref", "--format=%(upstream)", "refs/heads/" + legacy.branch), "");
	edit(a, "private");
	call(a, "BLOCKED", "integrate", ...at(legacy, v));
	assert.equal(git(legacy.path, "rev-parse", "HEAD"), v);
	const newer = call(a, "STARTED", "start", "--target", "dev", "--label", "test");
	call(a, "BLOCKED", "publish", ...at(newer, edit(newer.path, "more")));
	assert.equal(git(origin, "branch", "--list", newer.branch), "");
});
test("短任务分组提交后一次交付，不产生远端中间分支", (t) => {
	const { a, origin } = lab(t);
	const w = call(a, "STARTED", "start", "--target", "dev", "--label", "quick-note");
	edit(w.path, "first");
	const tip = edit(w.path, "second");
	call(a, "BLOCKED", "deliver", "--target", "main", ...at(w, tip));
	const result = call(a, "COMPLETED", "deliver", "--target", "dev", ...at(w, tip));
	assert.ok(result.targetPushed && result.localBranchRemoved && !existsSync(w.path));
	assert.equal(git(origin, "rev-parse", "dev"), tip);
	assert.equal(git(origin, "for-each-ref", "--format=%(refname)", "refs/heads"), "refs/heads/dev");
});
test("目标推送失败后单独调用 finish 也不能销毁未交付现场", (t) => {
	const { a, origin } = lab(t);
	const w = call(a, "STARTED", "start", "--target", "dev", "--label", "failed");
	const tip = edit(w.path, "one");
	const hook = join(a, ".git", "hooks", "pre-push");
	writeFileSync(hook, "#!/bin/sh\nexit 1\n", { mode: 0o755 });
	const result = call(a, "BLOCKED", "deliver", "--target", "dev", ...at(w, tip));
	assert.ok(result.localIntegrated && !result.targetPushed);
	call(a, "BLOCKED", "finish", ...at(w, tip));
	assert.ok(existsSync(w.path));
	assert.notEqual(git(origin, "rev-parse", "dev"), tip);
});
test("临时任务允许推送已审阅提交，未交付或有草稿时禁止清理，交付后回收三处", (t) => {
	const { a, origin } = lab(t);
	const w = call(a, "STARTED", "start", "--target", "dev", "--label", "temp-note");
	const tip = edit(w.path, "first");
	writeFileSync(join(w.path, "draft"), "local");
	call(a, "PUBLISHED", "publish", "--temporary", ...at(w, tip));
	assert.equal(git(origin, "ls-tree", "--name-only", w.branch, "draft"), "");
	call(a, "BLOCKED", "finish", ...at(w, tip));
	rmSync(join(w.path, "draft"));
	const latest = edit(w.path, "second");
	call(a, "PUBLISHED", "publish", ...at(w, latest));
	call(a, "INTEGRATED", "integrate", ...at(w, latest));
	call(a, "BLOCKED", "finish", ...at(w, latest));
	assert.ok(existsSync(w.path));
	assert.equal(git(origin, "rev-parse", w.branch), latest);
	git(a, "push", "origin", "dev");
	const result = call(a, "COMPLETED", "finish", ...at(w, latest));
	assert.ok(result.remoteBranchRemoved && result.localBranchRemoved && !existsSync(w.path));
	assert.equal(git(origin, "branch", "--list", w.branch), "");
	assert.equal(git(a, "branch", "-r", "--list", "origin/" + w.branch), "");
	const closed = call(a, "STATUS", "status", "--remote").closed[0];
	assert.equal(closed.remoteBranchRemoved, true);
	assert.equal(closed.remoteState, "ABSENT");
	git(origin, "branch", w.branch, latest);
	const recreated = call(a, "STATUS", "status", "--remote");
	assert.equal(recreated.closed[0].remoteState, "REAPPEARED");
	assert.deepEqual(recreated.unattributedRemotes, [{ name: w.branch, tip: latest, owner: null }]);
});
test("临时远端明确保留优先，中断后只续办本地，长任务不能借普通删除参数越权", (t) => {
	const { a, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--label", "long-note", "--kind", "long", "--owner", owner);
	const tip = edit(w.path, "first");
	const args = [...at(w, tip), "--owner", owner];
	assert.equal(call(a, "PUBLISHED", "publish", "--temporary", ...args).temporary, true);
	call(a, "INTEGRATED", "integrate", ...args);
	const reason = "交接后仍需查阅";
	call(a, "BLOCKED", "finish", ...args, "--keep-reason", reason, "--cleanup-remote");
	call(a, "BLOCKED", "finish", ...args, "--keep-reason", reason);
	assert.ok(existsSync(w.path));
	git(a, "push", "origin", "dev");
	call(a, "BLOCKED", "finish", ...args, "--cleanup-remote");
	const done = call(a, "COMPLETED", "finish", ...args);
	assert.equal(done.retainedRemote.reason, reason);
	assert.equal(done.remoteBranchRemoved, false);
	assert.ok(done.worktreeRemoved && done.localBranchRemoved && !existsSync(w.path));
	assert.equal(git(a, "branch", "--list", w.branch), "");
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(call(a, "STATUS", "status", "--remote").closed[0].remoteState, "RETAINED");
});

test("临时远端删除前复查，已消失或被并发推进时不再发删除请求", (t) => {
	const { a, origin } = lab(t);
	const tip = git(a, "rev-parse", "HEAD");
	const data = { base: tip, branch: "task-race-abcd1234", target: "dev" };
	data.remote = publish(a, data, data.branch, tip, true);
	git(origin, "branch", "-d", data.branch);
	assert.throws(() => retire(a, data, tip), /远端任务已变化/);
	const next = edit(a, "concurrent");
	git(a, "push", "origin", next + ":refs/heads/" + data.branch);
	assert.throws(() => retire(a, data, tip), /远端任务已变化/);
	assert.equal(git(origin, "rev-parse", data.branch), next);
});

test("临时远端遇到开放来源或目标 PR 及查询失败都停止", (t) => {
	const { a } = lab(t);
	git(a, "remote", "set-url", "origin", "https://github.com/example/fixture.git");
	const original = childProcess.spawnSync;
	let blocked;
	t.mock.method(childProcess, "spawnSync", (cmd, args, opts) => {
		if (cmd === "git" && args[0] === "remote") return original(cmd, args, opts);
		assert.equal(cmd, "gh");
		if (blocked === "offline") return { status: 1 };
		return { status: 0, stdout: args.includes(blocked) ? '[{"number":1}]' : "[]" };
	});
	syncBuiltinESMExports();
	try {
		for (blocked of ["--head", "--base", "offline"]) {
			assert.throws(() => checkPullRequests(a, "task-pr-abcd1234"), /开放 PR 或无法确认/);
		}
	} finally {
		t.mock.restoreAll();
		syncBuiltinESMExports();
	}
});

test("换机接力的分支不可升级为临时分支，旧端不得删除新进度", (t) => {
	const { a, b, origin } = lab(t);
	const w = call(a, "STARTED", "start", "--target", "dev", "--label", "safe");
	const tip = edit(w.path, "one");
	call(a, "PUBLISHED", "publish", "--temporary", ...at(w, tip));
	const other = call(b, "STARTED", "start", "--target", "dev", "--label", "next", "--from", w.branch);
	const next = edit(other.path, "two");
	call(b, "BLOCKED", "publish", "--temporary", ...at(other, next));
	call(a, "INTEGRATED", "integrate", ...at(w, tip));
	git(a, "push", "origin", "dev");
	call(b, "PUBLISHED", "publish", ...at(other, next));
	call(a, "BLOCKED", "finish", ...at(w, tip));
	assert.equal(git(origin, "rev-parse", w.branch), next);
	assert.ok(existsSync(w.path));
});

test("同名发布补绑、追加提交、拒绝错误上游，整合后仅回收本地", (t) => {
	const { a, origin } = lab(t);
	const w = call(a, "STARTED", "start", "--label", "tracking");
	const tip = edit(w.path, "first");
	const check = () => git(w.path, "rev-parse", "--abbrev-ref", "@{upstream}");
	const published = call(a, "PUBLISHED", "publish", ...at(w, tip));
	assert.equal(published.upstream, "origin/" + w.branch);
	assert.equal(check(), published.upstream);
	git(w.path, "branch", "--unset-upstream");
	call(a, "PUBLISHED", "publish", ...at(w, tip));
	assert.equal(check(), published.upstream);
	const next = edit(w.path, "next");
	git(w.path, "branch", "--set-upstream-to=origin/dev");
	call(a, "BLOCKED", "publish", ...at(w, next));
	assert.equal(check(), "origin/dev");
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	git(w.path, "branch", "--set-upstream-to=" + published.upstream);
	call(a, "PUBLISHED", "publish", ...at(w, next));
	assert.equal(git(w.path, "rev-parse", "@{upstream}"), next);
	call(a, "INTEGRATED", "integrate", ...at(w, next));
	call(a, "COMPLETED", "finish", ...at(w, next));
	assert.equal(git(origin, "rev-parse", w.branch), next);
	assert.equal(git(a, "branch", "--list", w.branch), "");
});

test("合并推送目标上已有的线性提交，保留原 SHA 和工作区草稿", (t) => {
	const { a, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--label", "combined", "--owner", owner);
	const tip = edit(w.path, "job");
	const args = [...at(w, tip), "--owner", owner];
	call(a, "PUBLISHED", "publish", ...args);
	const remote = git(origin, "rev-parse", "dev");
	const first = edit(a, "previous");
	const local = edit(a, "another");
	writeFileSync(join(a, "draft"), "untouched");
	const deliver = ["deliver", "--direct", "--target", "dev", "--defer-cleanup", ...args];
	call(a, "BLOCKED", ...deliver);
	call(a, "BLOCKED", ...deliver, "--include-local", remote + ".." + first);
	call(a, "BLOCKED", ...deliver, "--include-local", first + ".." + local);
	call(a, "BLOCKED", "publish", ...args, "--include-local", remote + ".." + local);
	assert.equal(git(origin, "rev-parse", "dev"), remote);
	assert.equal(git(a, "rev-parse", "dev"), local);
	const result = call(a, "PUSHED", ...deliver, "--include-local", remote + ".." + local);
	assert.equal(result.remoteBefore, remote);
	assert.equal(result.before, local);
	assert.equal(git(origin, "rev-list", "--reverse", remote + "..dev"), [first, local, result.tip].join("\n"));
	assert.equal(git(origin, "rev-list", "--merges", remote + "..dev"), "");
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(readFileSync(join(a, "draft"), "utf8"), "untouched");
	call(a, "COMPLETED", "finish", "--cleanup-remote", ...args);
});

test("合并推送拒绝目标分叉和已有的合并节点", (t) => {
	const { a, b, origin } = lab(t);
	const w = call(a, "STARTED", "start", "--label", "nonlinear");
	const tip = edit(w.path, "change");
	const deliver = ["deliver", "--target", "dev", ...at(w, tip), "--include-local"];
	const remote = edit(b, "peer");
	git(b, "push", "origin", "dev");
	git(a, "fetch", "origin");
	const local = edit(a, "local");
	call(a, "BLOCKED", ...deliver, remote + ".." + local);
	git(a, "merge", "--no-edit", "origin/dev");
	const merged = git(a, "rev-parse", "HEAD");
	assert.match(call(a, "BLOCKED", ...deliver, remote + ".." + merged).reason, /合并提交/);
	assert.equal(git(origin, "rev-parse", "dev"), remote);
	assert.equal(git(a, "rev-parse", "dev"), merged);
	assert.equal(git(w.path, "rev-parse", "HEAD"), tip);
});

test("发布任务回放后仅接受已推送的目标与精确 released SHA 收尾", (t) => {
	const { a, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--target", "dev", "--label", "release-finish", "--owner", owner);
	writeFileSync(join(w.path, ".gitignore"), "scratch/\n");
	git(w.path, "add", ".gitignore");
	edit(w.path, "task-one");
	const tip = edit(w.path, "task-two");
	const args = [...at(w, tip), "--owner", owner];
	call(a, "PUBLISHED", "publish", ...args);
	const advanced = edit(a, "unrelated-target");
	git(a, "push", "origin", "dev");
	const prepared = call(a, "RELEASE_READY", "prepare-release", ...args, "--target", "dev");
	assert.equal(prepared.replay.count, 2);
	assert.equal(git(a, "rev-parse", "dev"), advanced);
	assert.equal(prepared.replay.tip, git(prepared.replayPath, "rev-parse", "HEAD"));
	const releaseTip = edit(prepared.replayPath, "release-meta");
	const scope = [...args, "--candidate", releaseTip];
	call(a, "ARTIFACT_RESERVED", "artifacts", ...scope, "--before", "scratch");
	const cache = join(prepared.replayPath, "scratch", "cache.json");
	mkdirSync(join(prepared.replayPath, "scratch"));
	writeFileSync(cache, "{}");
	call(a, "ARTIFACT_RECORDED", "artifacts", ...scope, "--record", "scratch/cache.json");
	git(a, "merge", "--ff-only", releaseTip);
	const released = git(a, "rev-parse", "HEAD");
	assert.equal(released, releaseTip);
	const finishArgs = [...args, "--released", released, "--cleanup-remote"];
	call(a, "BLOCKED", "finish", ...finishArgs);
	assert.ok(existsSync(w.path));
	assert.equal(git(a, "rev-parse", "refs/heads/" + w.branch), tip);
	git(a, "push", "origin", "dev");
	call(a, "BLOCKED", "finish", ...args, "--released", prepared.replay.tip, "--cleanup-remote");
	assert.equal(readFileSync(cache, "utf8"), "{}");
	assert.ok(existsSync(w.path));
	assert.equal(git(a, "rev-parse", "refs/heads/" + w.branch), tip);
	assert.equal(git(origin, "rev-parse", "refs/heads/" + w.branch), tip);
	const done = call(a, "COMPLETED", "finish", ...finishArgs);
	assert.deepEqual(done.clearedArtifacts, [{ role: "replay", cleared: ["scratch/cache.json", "scratch"] }]);
	assert.ok(done.remoteBranchRemoved && done.localBranchRemoved);
	assert.equal(done.tip, released);
	assert.equal(existsSync(prepared.replayPath), false);
	assert.equal(existsSync(w.path), false);
	assert.equal(git(a, "branch", "--list", w.branch), "");
	assert.equal(git(origin, "branch", "--list", w.branch), "");
	const receipt = JSON.parse(readFileSync(done.receipt, "utf8"));
	assert.equal(receipt.replay.tip, released);
	assert.equal(receipt.replay.replayTip, prepared.replay.tip);
	assert.equal(JSON.parse(readFileSync(done.completionReceipt, "utf8")).disposition, "replayed");
	assert.equal(git(origin, "rev-parse", "dev"), released);
	assert.equal(git(a, "rev-list", "--merges", advanced + "..dev"), "");
});

test("发布基线在首次提交前两次快进，目标再前进时仅回放任务提交并清理两端", (t) => {
	const { a, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--target", "dev", "--label", "release-follow", "--owner", owner);
	for (const file of ["target-one", "target-two"]) {
		const advanced = edit(a, file);
		git(a, "push", "origin", "dev");
		git(w.path, "merge", "--ff-only", advanced);
	}
	const base = git(a, "rev-parse", "dev");
	const tip = edit(w.path, "task-only");
	const args = [...at(w, tip), "--owner", owner];
	call(a, "PUBLISHED", "publish", ...args);
	const latest = edit(a, "target-three");
	git(a, "push", "origin", "dev");
	const prepared = call(a, "RELEASE_READY", "prepare-release", ...args, "--target", "dev");
	assert.equal(prepared.replay.count, 1);
	assert.equal(git(prepared.replayPath, "rev-parse", "HEAD^"), latest);
	assert.equal(git(prepared.replayPath, "diff", "--name-only", latest, "HEAD"), "task-only");
	const task = call(a, "STATUS", "status").tasks.find((item) => item.task === w.task);
	assert.equal(task.creationBase, w.base);
	assert.equal(task.base, base);
	const released = edit(prepared.replayPath, "release-meta");
	git(a, "merge", "--ff-only", released);
	git(a, "push", "origin", "dev");
	const done = call(a, "COMPLETED", "finish", ...args, "--released", released, "--cleanup-remote");
	assert.ok(done.remoteBranchRemoved && done.localBranchRemoved);
	assert.equal(git(origin, "rev-parse", "dev"), released);
	assert.equal(existsSync(prepared.replayPath), false);
	assert.equal(existsSync(w.path), false);
	assert.equal(git(a, "branch", "--list", w.branch), "");
	assert.equal(git(origin, "branch", "--list", w.branch), "");
});

test("发布基线不得越过已进入目标的首笔任务提交，阻断时保留登记", (t) => {
	const { a, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--target", "dev", "--label", "release-partial", "--owner", owner);
	const first = edit(w.path, "task-first");
	git(a, "merge", "--ff-only", first);
	const advanced = edit(a, "unrelated-after-partial");
	git(a, "push", "origin", "dev");
	const tip = edit(w.path, "task-second");
	const args = [...at(w, tip), "--owner", owner];
	call(a, "PUBLISHED", "publish", ...args);
	const file = join(a, ".git", "task-worktree-" + w.task + ".json");
	const before = readFileSync(file, "utf8");
	call(a, "BLOCKED", "prepare-release", ...args, "--target", "dev");
	assert.equal(readFileSync(file, "utf8"), before);
	assert.equal(git(origin, "rev-parse", "dev"), advanced);
	assert.equal(git(origin, "rev-parse", "refs/heads/" + w.branch), tip);
	assert.equal(git(w.path, "rev-parse", "HEAD"), tip);
});

test("两个已推送任务分叉后依次线性交付，保留主目录草稿，验收后按原 SHA 回收", (t) => {
	const { a, origin } = lab(t);
	const tasks = ["first", "second"].map((label) => {
		const w = call(a, "STARTED", "start", "--label", label, "--owner", process.env.CODEX_THREAD_ID || "worker");
		edit(w.path, label + "-1");
		const tip = edit(w.path, label + "-2");
		const args = [...at(w, tip), "--owner", process.env.CODEX_THREAD_ID || "worker"];
		call(a, "PUBLISHED", "publish", ...args);
		return { w, tip, args };
	});
	const base = edit(a, "other");
	git(a, "push", "origin", "dev");
	writeFileSync(join(a, "draft"), "unrelated");
	for (const { w, args, tip } of tasks) {
		const result = call(a, "PUSHED", "deliver", "--direct", "--defer-cleanup", "--target", "dev", ...args);
		assert.equal(result.replay.count, 2);
		assert.ok(!call(a, "STATUS", "status").worktrees.some((row) => row.role === "replay"));
		assert.equal(result.sourceTip, tip);
		assert.notEqual(result.tip, tip);
		assert.equal(git(origin, "rev-parse", "dev"), result.tip);
		assert.equal(git(origin, "rev-parse", w.branch), tip);
		assert.equal(git(w.path, "rev-parse", "HEAD"), tip);
	}
	for (const { w, args } of tasks) {
		const done = call(a, "COMPLETED", "finish", "--cleanup-remote", ...args);
		assert.ok(done.remoteBranchRemoved && done.localBranchRemoved && !existsSync(w.path));
		assert.equal(git(origin, "branch", "--list", w.branch), "");
	}
	assert.equal(git(a, "rev-list", "--count", base + "..dev"), "4");
	assert.equal(git(a, "rev-list", "--merges", base + "..dev"), "");
	assert.equal(readFileSync(join(a, "draft"), "utf8"), "unrelated");
	assert.equal(git(a, "worktree", "list", "--porcelain").split("worktree ").length, 2);
});
function interruptedDelivery(t, replay = true) {
	const { a, b, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--label", "finish-retry", "--owner", owner);
	const tip = edit(w.path, "task");
	const args = [...at(w, tip), "--owner", owner];
	call(a, "PUBLISHED", "publish", ...args);
	if (replay) {
		edit(a, "other");
		git(a, "push", "origin", "dev");
	}
	const result = call(a, "PUSHED", "deliver", "--direct", "--defer-cleanup", "--target", "dev", ...args);
	const file = join(a, ".git", "task-worktree-" + w.task + ".json");
	const record = JSON.parse(readFileSync(file, "utf8"));
	const resume = (status) => call(a, status, "finish", "--cleanup-remote", ...args);
	return { a, b, origin, w, args, tip, delivered: result.tip, file, record, resume };
}

test("普通收尾中断 旧版自动重放三处均已清理，重验交付后只补回执", (t) => {
	const { a, origin, w, args, tip, delivered, file, record, resume } = interruptedDelivery(t);
	assert.notEqual(tip, delivered);
	git(a, "worktree", "remove", w.path);
	git(a, "branch", "-d", "--", w.branch);
	git(a, "push", "origin", "--delete", w.branch);
	const end = edit(a, "later");
	git(a, "push", "origin", "dev");
	writeFileSync(join(a, "draft"), "untouched");
	const status = () => call(a, "STATUS", "status", "--remote");
	assert.equal(status().tasks[0].state, "CHECK");
	call(a, "BLOCKED", "finish", ...args);
	call(a, "BLOCKED", "finish", "--cleanup-remote", ...at(w, delivered), "--owner", w.owner);
	for (const change of [
		{ owner: "someone-else" },
		{ remote: { ...record.remote, originId: "changed" } },
		{ replay: { ...record.replay, tip: end } },
		{ replay: { ...record.replay, count: 2 } },
		{ requirePush: false },
	]) {
		writeFileSync(file, JSON.stringify({ ...record, ...change }));
		resume("BLOCKED");
	}
	writeFileSync(file, JSON.stringify(record));
	const done = resume("COMPLETED");
	assert.equal(done.tip, delivered);
	assert.equal(done.sourceTip, tip);
	assert.equal(existsSync(file), false);
	const closed = status();
	assert.equal(closed.tasks.length, 0);
	assert.equal(closed.closed[0].state, "COMPLETED");
	assert.equal(closed.closed[0].deliveredTip, delivered);
	assert.equal(closed.closed[0].targetTip, end);
	assert.equal(closed.closed[0].remoteState, "ABSENT");
	assert.equal(closed.closed[0].localTip, null);
	assert.equal(git(origin, "rev-parse", "dev"), end);
	assert.equal(readFileSync(join(a, "draft"), "utf8"), "untouched");
	// A second interruption after writing the receipt must not replace its timestamps or evidence.
	const receipt = readFileSync(done.completionReceipt, "utf8");
	assert.deepEqual(JSON.parse(receipt).replay, record.replay);
	writeFileSync(file, JSON.stringify(record));
	writeFileSync(done.completionReceipt, JSON.stringify({ ...JSON.parse(receipt), tip: delivered }));
	resume("BLOCKED");
	assert.equal(existsSync(file), true);
	writeFileSync(done.completionReceipt, receipt);
	resume("COMPLETED");
	assert.equal(readFileSync(done.completionReceipt, "utf8"), receipt);
	assert.equal(existsSync(file), false);
});

test("普通收尾中断 旧登记不重删同名引用，也不把远端失联或目标漂移当成已清理", (t) => {
	const { a, b, origin, w, tip, file, resume } = interruptedDelivery(t);
	git(a, "worktree", "remove", w.path);
	resume("BLOCKED");
	assert.equal(git(a, "rev-parse", w.branch), tip);
	git(a, "branch", "-d", "--", w.branch);
	resume("BLOCKED");
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	git(a, "push", "origin", "--delete", w.branch);
	git(a, "remote", "set-url", "origin", join(b, "unavailable"));
	resume("BLOCKED");
	git(a, "remote", "set-url", "origin", origin);
	git(b, "pull", "--ff-only");
	edit(b, "remote-only");
	git(b, "push", "origin", "dev");
	resume("BLOCKED");
	git(a, "pull", "--ff-only");
	git(a, "branch", w.branch, tip);
	resume("BLOCKED");
	assert.equal(git(a, "rev-parse", w.branch), tip);
	assert.equal(existsSync(file), true);
});

test("普通收尾中断 快进交付在写完成回执时失败，原命令只补登记", (t) => {
	const { a, w, args, tip, file, resume } = interruptedDelivery(t, false);
	// Fail the actual atomic receipt rename in this child only, after all three Git operations.
	const fault = `
		import fs from "node:fs";
		import { syncBuiltinESMExports } from "node:module";
		const rename = fs.renameSync;
		fs.renameSync = (from, to) => {
			if (to.endsWith("worktree-closed-${w.task}.json")) throw Error("interrupted receipt");
			return rename(from, to);
		};
		syncBuiltinESMExports();
	`;
	const failed = spawnSync(
		process.execPath,
		["--import", "data:text/javascript," + encodeURIComponent(fault), cli, "finish", "--cleanup-remote", ...args],
		{ cwd: a, encoding: "utf8" },
	);
	assert.equal(failed.status, 1, failed.stdout + failed.stderr);
	assert.equal(JSON.parse(failed.stdout).reason, "interrupted receipt");
	assert.equal(existsSync(w.path), false);
	assert.equal(JSON.parse(readFileSync(file, "utf8")).removedRemote.tip, tip);
	const done = resume("COMPLETED");
	assert.equal(done.resumed, true);
	assert.equal(done.tip, tip);
	assert.equal(existsSync(file), false);
	assert.equal(JSON.parse(readFileSync(done.completionReceipt, "utf8")).disposition, "contained");
});

test("进度分支冲突或有其他引用时不改目标，不重写远端，不留重放检出", (t) => {
	const { a, origin } = lab(t);
	const w = call(a, "STARTED", "start", "--label", "conflict", "--owner", process.env.CODEX_THREAD_ID || "worker");
	const tip = edit(w.path, "same");
	const args = [...at(w, tip), "--owner", process.env.CODEX_THREAD_ID || "worker"];
	call(a, "PUBLISHED", "publish", ...args);
	writeFileSync(join(a, "same"), "conflicting");
	git(a, "add", "same");
	git(a, "commit", "-m", "other");
	git(a, "push", "origin", "dev");
	const before = git(a, "rev-parse", "HEAD");
	git(a, "tag", "shared", tip);
	const attempt = () => call(a, "BLOCKED", "deliver", "--direct", "--cleanup-remote", "--target", "dev", ...args);
	assert.match(attempt().reason, /其他引用/);
	git(a, "tag", "-d", "shared");
	const conflict = attempt();
	assert.match(conflict.reason, /冲突/);
	assert.equal(conflict.next, "prepare-replay");
	assert.deepEqual(conflict.conflicts, ["same"]);
	assert.equal(conflict.conflictCommit, tip);
	assert.equal(git(origin, "rev-parse", "dev"), before);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(git(a, "worktree", "list", "--porcelain").split("worktree ").length, 3);
});

test("独占长期任务直接交付只重放已交付前缀之后的两笔提交", (t) => {
	const { a, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--label", "partial", "--kind", "long", "--owner", owner);
	const prefix = edit(w.path, "prefix");
	git(a, "merge", "--ff-only", prefix);
	const base = edit(a, "advance");
	git(a, "push", "origin", "dev");
	const first = edit(w.path, "first");
	const tip = edit(w.path, "second");
	const args = [...at(w, tip), "--owner", owner];
	call(a, "PUBLISHED", "publish", ...args);
	const report = call(a, "REVIEW", "inspect-retained", ...at(w, tip));
	assert.equal(report.assessment, "PARTIAL");
	assert.equal(report.fork, prefix);
	assert.deepEqual(report.remaining, [first, tip]);
	assert.equal(report.evidenceVerified, false);
	git(a, "branch", "shared", first);
	const deliver = ["deliver", "--direct", "--target", "dev", ...args];
	assert.match(call(a, "BLOCKED", ...deliver).reason, /其他引用/);
	assert.equal(git(origin, "rev-parse", "dev"), base);
	git(a, "branch", "--set-upstream-to=origin/" + w.branch, "shared");
	git(a, "branch", "-d", "shared");
	const pushed = call(a, "PUSHED", ...deliver, "--defer-cleanup");
	assert.equal(pushed.replay.count, 2);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.ok(existsSync(w.path));
	const done = call(a, "COMPLETED", "finish", "--cleanup-remote", ...args);
	assert.equal(git(origin, "rev-parse", "dev"), done.tip);
	assert.equal(git(origin, "log", "--reverse", "--format=%s", base + "..dev"), "first\nsecond");
	assert.equal(existsSync(w.path), false);
	assert.equal(git(a, "branch", "--list", w.branch), "");
	assert.equal(git(a, "ls-remote", "--heads", "origin", "refs/heads/" + w.branch), "");
});

test("长期任务有其他评审者时即使可以快进也不得当作独占交付", (t) => {
	const { a, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--label", "joint", "--kind", "long", "--owner", owner);
	const tip = edit(w.path, "shared");
	const args = [...at(w, tip), "--owner", owner];
	call(a, "PUBLISHED", "publish", "--temporary", ...args);
	call(a, "UPDATED", "update", ...args, "--reviewer", "other-reviewer");
	assert.match(call(a, "BLOCKED", "deliver", "--target", "dev", ...args).reason, /独占/);
	const blocked = call(a, "BLOCKED", "deliver", "--direct", "--target", "dev", "--cleanup-remote", ...args);
	assert.match(blocked.reason, /独占/);
	assert.equal(git(origin, "rev-parse", "dev"), w.base);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.ok(existsSync(w.path));
});

test("独占长期任务未分叉时快进，未授权删除则保留普通远端", (t) => {
	const { a, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--label", "ongoing", "--kind", "long", "--owner", owner);
	const tip = edit(w.path, "next");
	const args = [...at(w, tip), "--owner", owner];
	call(a, "PUBLISHED", "publish", ...args);
	const result = call(a, "COMPLETED", "deliver", "--target", "dev", ...args);
	assert.equal(result.remoteBranchRemoved, false);
	assert.equal(git(origin, "rev-parse", "dev"), tip);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(existsSync(w.path), false);
});

test("未授权删远端时直接交付只回收本地，远端追加时拒绝重放", (t) => {
	const { a, b, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--label", "portable", "--owner", owner);
	const tip = edit(w.path, "local");
	const args = [...at(w, tip), "--owner", owner];
	call(a, "PUBLISHED", "publish", ...args);
	edit(a, "advance");
	git(a, "push", "origin", "dev");
	const done = call(a, "COMPLETED", "deliver", "--direct", "--target", "dev", ...args);
	assert.equal(done.remoteBranchRemoved, false);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	const prior = call(a, "STATUS", "status", "--remote").closed.find((r) => r.task === w.task);
	assert.equal(prior.disposition, "replayed");
	assert.equal(prior.tip, tip);
	assert.equal(prior.deliveredTip, done.tip);
	assert.equal(prior.remoteState, "RETAINED");
	const next = call(a, "STARTED", "start", "--label", "moving", "--owner", owner);
	const args2 = [...at(next, edit(next.path, "job")), "--owner", owner];
	call(a, "PUBLISHED", "publish", ...args2);
	git(b, "fetch", "origin");
	git(b, "switch", next.branch);
	const later = edit(b, "other-device");
	git(b, "push", "origin", next.branch);
	const before = edit(a, "advance2");
	git(a, "push", "origin", "dev");
	call(a, "BLOCKED", "deliver", "--direct", "--cleanup-remote", "--target", "dev", ...args2);
	assert.equal(git(origin, "rev-parse", next.branch), later);
	assert.equal(git(origin, "rev-parse", "dev"), before);
	assert.ok(existsSync(next.path));
});

function conflictLab(t) {
	const { a, origin, b } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--label", "types", "--owner", owner);
	edit(w.path, "implementation");
	edit(w.path, "tasks.md");
	edit(w.path, "reverted");
	git(w.path, "rm", "reverted");
	git(w.path, "commit", "-m", "withdraw experiment");
	const tip = edit(w.path, "index.md");
	const args = [...at(w, tip), "--owner", owner];
	call(a, "PUBLISHED", "publish", ...args);
	for (const name of ["tasks.md", "index.md", "findings.md"]) {
		writeFileSync(join(a, name), "target\n");
		git(a, "add", name);
	}
	git(a, "commit", "-m", "parallel work");
	git(a, "push", "origin", "dev");
	const before = git(a, "rev-parse", "HEAD");
	const target = ["--target", "dev"];
	const run = (status, action, ...extra) => call(a, status, action, ...args, ...extra);
	const prep = run("REPLAY_READY", "prepare-replay", ...target);
	const dir = prep.replayPath;
	function resolveGroups() {
		git(dir, "restore", "--staged", "--", "implementation");
		for (const name of prep.conflicts) {
			writeFileSync(join(dir, name), "target\n" + name + "\n");
			git(dir, "add", name);
		}
		git(dir, "commit", "-m", "resolve docs");
		git(dir, "add", "implementation");
		git(dir, "commit", "-m", "ship implementation");
		return edit(dir, "findings.md");
	}
	const approvals = [
		"--accept",
		"index.md",
		"--accept",
		"tasks.md",
		"--accept",
		"findings.md",
		"--validation",
		"保留两侧任务，修订状态，已核对实现与文档",
	];
	const deliver = ["--direct", ...target];
	return { a, b, origin, w, run, prep, target, dir, before, tip, resolveGroups, approvals, deliver };
}

test("人工整合沿用一个任务，核对冲突、额外修订与验收后按原 SHA 收尾", (t) => {
	const { a, w, origin, run, prep, dir, before, tip, target, resolveGroups, approvals, deliver } = conflictLab(t);
	assert.deepEqual(prep.conflicts, ["index.md", "tasks.md"]);
	assert.equal(git(dir, "branch", "--show-current"), "");
	assert.equal(git(dir, "rev-parse", "HEAD"), before);
	assert.equal(existsSync(join(dir, "reverted")), false);
	const status = call(dir, "STATUS", "status");
	assert.equal(status.tasks.length, 1);
	assert.equal(status.tasks[0].state, "REPLAY_PENDING");
	assert.deepEqual(status.tasks[0].integration.conflicts, prep.conflicts);
	assert.equal(status.tasks[0].integration.currentTip, before);
	assert.equal(status.worktrees.find((r) => r.path === dir).parentTask, w.task);
	assert.equal(status.worktrees.length, 3);
	run("BLOCKED", "prepare-replay", ...target);
	for (const cmd of ["publish", "integrate", "wrap", "finish"]) run("BLOCKED", cmd);
	run("BLOCKED", "deliver", ...deliver);
	assert.equal(git(origin, "rev-parse", "dev"), before);
	assert.equal(git(origin, "branch", "--list").split("\n").length, 2);
	const candidate = resolveGroups();
	const pin = ["--candidate", candidate];
	run("BLOCKED", "deliver", ...deliver, ...pin, ...approvals);
	const review = run("REPLAY_REVIEW", "review-replay", ...pin);
	assert.equal(review.count, 3);
	assert.equal(call(dir, "STATUS", "status").tasks[0].integration.review.tip, candidate);
	assert.deepEqual(review.requiredPaths, ["findings.md", "index.md", "tasks.md"]);
	run("BLOCKED", "deliver", ...deliver, ...pin, "--validation", "测试通过");
	run("BLOCKED", "deliver", ...deliver, ...pin, ...approvals.slice(0, -2));
	run("BLOCKED", "deliver", ...deliver, ...pin, ...approvals, "--accept", "spurious");
	writeFileSync(join(a, "draft"), "preserve");
	const result = run("PUSHED", "deliver", ...deliver, ...pin, ...approvals, "--defer-cleanup");
	assert.equal(result.tip, candidate);
	assert.equal(result.sourceTip, tip);
	assert.equal(git(origin, "rev-parse", "dev"), candidate);
	assert.equal(git(a, "rev-list", "--merges", before + "..dev"), "");
	assert.equal(git(w.path, "rev-parse", "HEAD"), tip);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.ok(existsSync(dir));
	writeFileSync(join(dir, "local"), "preserve");
	run("BLOCKED", "finish", "--cleanup-remote");
	assert.ok(existsSync(w.path));
	rmSync(join(dir, "local"));
	const result2 = run("COMPLETED", "finish");
	assert.equal(result2.remoteBranchRemoved, false);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(JSON.parse(readFileSync(result2.receipt, "utf8")).replay.tip, candidate);
	assert.ok(!existsSync(dir) && !existsSync(w.path));
	assert.equal(readFileSync(join(a, "draft"), "utf8"), "preserve");
	assert.equal(call(a, "STATUS", "status").worktrees.length, 1);
});

test("目标前进后沿用同一临时目录重验，旧验收和未经授权的远端操作均无效", (t) => {
	const { a, w, origin, run, dir, tip, resolveGroups, approvals, deliver } = conflictLab(t);
	const candidate = resolveGroups();
	const pin = ["--candidate", candidate];
	run("REPLAY_REVIEW", "review-replay", ...pin);
	const latest = edit(a, "spec");
	git(a, "push", "origin", "dev");
	assert.equal(call(a, "STATUS", "status").tasks[0].integration.targetMoved, true);
	assert.equal(run("BLOCKED", "deliver", ...deliver, ...pin, ...approvals).next, "refresh-replay");
	const refreshed = run("REPLAY_READY", "refresh-replay", ...pin);
	assert.equal(refreshed.replayPath, dir);
	const newPin = ["--candidate", git(dir, "rev-parse", "HEAD")];
	assert.notEqual(newPin[1], candidate);
	run("BLOCKED", "deliver", ...deliver, ...newPin, ...approvals);
	run("REPLAY_REVIEW", "review-replay", ...newPin);
	git(a, "worktree", "lock", dir);
	run("BLOCKED", "deliver", ...deliver, ...newPin, ...approvals, "--cleanup-remote");
	git(a, "worktree", "unlock", dir);
	assert.equal(git(origin, "rev-parse", "dev"), latest);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	const done = run("COMPLETED", "deliver", ...deliver, ...newPin, ...approvals, "--cleanup-remote");
	assert.ok(done.remoteBranchRemoved);
	assert.equal(git(origin, "branch", "--list", w.branch), "");
	assert.equal(git(origin, "rev-parse", "dev"), newPin[1]);
	assert.equal(git(a, "rev-list", "--count", latest + "..dev"), "3");
});

test("拒绝遗漏、过期候选、伪造关联、共享引用和远端漂移", (t) => {
	const { a, b, origin, w, run, dir, before, tip, resolveGroups, approvals, deliver } = conflictLab(t);
	const candidate = resolveGroups();
	const pin = ["--candidate", candidate];
	run("REPLAY_REVIEW", "review-replay", ...pin);
	run("BLOCKED", "cancel-replay");
	const marker = join(git(dir, "rev-parse", "--absolute-git-dir"), "task-owner.json");
	const original = readFileSync(marker);
	writeFileSync(marker, JSON.stringify({ task: w.task }));
	assert.equal(call(a, "STATUS", "status").tasks[0].state, "CHECK");
	run("BLOCKED", "deliver", ...deliver, ...pin, ...approvals);
	writeFileSync(marker, original);
	git(a, "tag", "shared-candidate", candidate);
	assert.match(run("BLOCKED", "review-replay", ...pin).reason, /候选已有其他引用/);
	git(a, "tag", "-d", "shared-candidate");
	git(a, "tag", "shared-source", tip);
	assert.match(run("BLOCKED", "deliver", ...deliver, ...pin, ...approvals).reason, /其他引用/);
	git(a, "tag", "-d", "shared-source");
	git(dir, "rm", "implementation");
	git(dir, "commit", "-m", "lost a file");
	const changed = ["--candidate", git(dir, "rev-parse", "HEAD")];
	assert.match(run("BLOCKED", "deliver", ...deliver, ...pin, ...approvals).reason, /候选/);
	assert.match(run("BLOCKED", "review-replay", ...changed).reason, /遗漏/);
	git(b, "fetch", "origin");
	git(b, "switch", w.branch);
	const latest = edit(b, "peer");
	git(b, "push", "origin", w.branch);
	assert.match(run("BLOCKED", "review-replay", ...changed).reason, /远端任务已变化/);
	assert.equal(git(origin, "rev-parse", "dev"), before);
	assert.equal(git(origin, "rev-parse", w.branch), latest);
	assert.ok(existsSync(dir) && existsSync(w.path));
});

test("空整合可单独取消，冲突、忽略文件和独有成果都不能被取消", (t) => {
	const { a, w, origin, run, dir, before, tip } = conflictLab(t);
	run("BLOCKED", "cancel-replay");
	git(dir, "restore", "--source=HEAD", "--staged", "--worktree", "--", "tasks.md", "index.md", "implementation");
	writeFileSync(join(a, ".git", "info", "exclude"), "private-local\n");
	writeFileSync(join(dir, "private-local"), "preserve");
	run("BLOCKED", "cancel-replay");
	rmSync(join(dir, "private-local"));
	run("REPLAY_CANCELLED", "cancel-replay");
	assert.ok(!existsSync(dir) && existsSync(w.path));
	assert.equal(call(a, "STATUS", "status").tasks[0].state, "PUBLISHED");
	assert.equal(git(origin, "rev-parse", "dev"), before);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
});

test("刷新再冲突可撤销重试，也可在同一目录继续并重新审阅", (t) => {
	const { a, dir, run, resolveGroups, approvals, deliver } = conflictLab(t);
	const candidate = resolveGroups();
	const pin = ["--candidate", candidate];
	writeFileSync(join(a, "tasks.md"), "target\nparallel\n");
	git(a, "commit", "-am", "another edit");
	git(a, "push", "origin", "dev");
	assert.match(run("BLOCKED", "refresh-replay", ...pin).reason, /刷新暂停/);
	git(dir, "rebase", "--abort");
	assert.equal(git(dir, "rev-parse", "HEAD"), candidate);
	assert.match(run("BLOCKED", "refresh-replay", ...pin).reason, /刷新暂停/);
	writeFileSync(join(dir, "tasks.md"), "target\nparallel\ntasks.md\n");
	git(dir, "add", "tasks.md");
	git(dir, "-c", "core.editor=true", "rebase", "--continue");
	const next = ["--candidate", git(dir, "rev-parse", "HEAD")];
	run("REPLAY_REVIEW", "review-replay", ...next);
	run("COMPLETED", "deliver", ...deliver, ...next, ...approvals);
	assert.equal(readFileSync(join(a, "tasks.md"), "utf8").replaceAll("\r", ""), "target\nparallel\ntasks.md\n");
});

test("已审阅重放追加发布提交后外部交付，按原候选补收尾回执", (t) => {
	const { a, w, origin, run, dir, before, tip, resolveGroups, approvals } = conflictLab(t);
	const candidate = resolveGroups();
	const pin = ["--candidate", candidate];
	const review = run("REPLAY_REVIEW", "review-replay", ...pin);
	assert.deepEqual(review.requiredPaths, ["findings.md", "index.md", "tasks.md"]);
	const released = edit(dir, "release-notes.md");
	const finish = ["--candidate", candidate, "--released", released, ...approvals, "--cleanup-remote"];
	run("BLOCKED", "finish", ...finish);
	git(a, "merge", "--ff-only", released);
	run("BLOCKED", "finish", ...finish);
	git(a, "push", "origin", "dev");
	const later = edit(a, "later");
	git(a, "push", "origin", "dev");
	run("BLOCKED", "finish", "--candidate", candidate, "--released", released, "--cleanup-remote");
	run("BLOCKED", "finish", ...pin, "--released", released, ...approvals.slice(0, -2), "--cleanup-remote");
	run("BLOCKED", "finish", "--candidate", before, "--released", released, ...approvals, "--cleanup-remote");
	run("BLOCKED", "finish", ...finish, "--accept", "unexpected");
	const note = join(w.gitDir, "commit-message.txt");
	writeFileSync(note, "preserve until reviewed");
	assert.match(run("BLOCKED", "finish", ...finish).reason, /提交说明/);
	assert.equal(readFileSync(note, "utf8"), "preserve until reviewed");
	assert.equal(call(a, "STATUS", "status").tasks.find((item) => item.task === w.task).state, "CLEANUP_PENDING");
	rmSync(note);
	run("BLOCKED", "finish", "--candidate", before, "--released", released, ...approvals, "--cleanup-remote");
	run("BLOCKED", "finish", ...finish, "--accept", "unexpected");
	writeFileSync(join(dir, "private-local"), "preserve");
	run("BLOCKED", "finish", ...finish);
	assert.ok(existsSync(w.path) && existsSync(dir));
	rmSync(join(dir, "private-local"));
	writeFileSync(join(a, "draft"), "preserve");
	const done = run("COMPLETED", "finish", ...finish);
	assert.equal(git(origin, "rev-parse", "dev"), later);
	assert.equal(git(a, "rev-list", "--merges", before + "..dev"), "");
	assert.equal(git(origin, "branch", "--list", w.branch), "");
	assert.equal(git(a, "branch", "--list", w.branch), "");
	assert.ok(!existsSync(dir) && !existsSync(w.path));
	assert.equal(call(a, "STATUS", "status").tasks.length, 0);
	assert.equal(readFileSync(join(a, "draft"), "utf8"), "preserve");
	const receipt = JSON.parse(readFileSync(done.receipt, "utf8"));
	assert.equal(receipt.replay.mode, "reviewed-release");
	assert.equal(receipt.replay.replayTip, candidate);
	assert.equal(receipt.replay.tip, released);
	assert.equal(done.sourceTip, tip);
});

test("追加发布后远端任务引用漂移时保留原检出与新成果", (t) => {
	const { a, b, origin, w, run, dir, resolveGroups, approvals } = conflictLab(t);
	const candidate = resolveGroups();
	run("REPLAY_REVIEW", "review-replay", "--candidate", candidate);
	const released = edit(dir, "release-notes.md");
	git(a, "merge", "--ff-only", released);
	git(a, "push", "origin", "dev");
	git(b, "fetch", "origin");
	git(b, "switch", w.branch);
	const peer = edit(b, "peer");
	git(b, "push", "origin", w.branch);
	run("BLOCKED", "finish", "--candidate", candidate, "--released", released, ...approvals, "--cleanup-remote");
	assert.equal(git(origin, "rev-parse", w.branch), peer);
	assert.equal(git(a, "rev-parse", w.branch), git(w.path, "rev-parse", "HEAD"));
	assert.ok(existsSync(dir) && existsSync(w.path));
});

test("发布前目标删除文件，复核后在同一文件追加版本，只回收本地", (t) => {
	const { a, origin } = lab(t);
	const owner = process.env.CODEX_THREAD_ID || "worker";
	const w = call(a, "STARTED", "start", "--label", "group", "--owner", owner);
	writeFileSync(join(w.path, "seed"), "update\n");
	git(w.path, "add", "seed");
	const tip = edit(w.path, "guide");
	const args = [...at(w, tip), "--owner", owner];
	call(a, "PUBLISHED", "publish", ...args);
	git(a, "rm", "seed");
	git(a, "commit", "-m", "drop obsolete input");
	git(a, "push", "origin", "dev");
	const prep = call(a, "REPLAY_READY", "prepare-replay", ...args, "--target", "dev");
	const dir = prep.replayPath;
	assert.deepEqual(prep.conflicts, ["seed"]);
	git(dir, "rm", "seed");
	git(dir, "commit", "-m", "keep removal");
	const candidate = git(dir, "rev-parse", "HEAD");
	const pin = ["--candidate", candidate];
	const report = call(a, "REPLAY_REVIEW", "review-replay", ...args, ...pin);
	assert.deepEqual(report.requiredPaths, ["seed"]);
	writeFileSync(join(dir, "guide"), "guide\nversion 2\n");
	git(dir, "commit", "-am", "version");
	const released = edit(dir, "notes");
	git(a, "merge", "--ff-only", released);
	git(a, "push", "origin", "dev");
	const item = call(a, "STATUS", "status", "--remote").tasks.find((row) => row.task === w.task);
	assert.equal(item.next, "review-released");
	assert.equal(item.integration.review.tip, candidate);
	assert.equal(item.integration.currentTip, released);
	const finish = ["finish", ...args, "--released", released];
	assert.match(call(a, "BLOCKED", ...finish).reason, /candidate/);
	const recordPath = join(a, ".git", "task-worktree-" + w.task + ".json");
	const record = JSON.parse(readFileSync(recordPath, "utf8"));
	const partial = [...pin, "--accept", "seed", "--validation", "保留目标删除，检查指南和版本"];
	assert.match(call(a, "BLOCKED", ...finish, ...partial).reason, /guide/);
	const accept = [...partial, "--accept", "guide"];
	for (const review of [
		null,
		{ ...record.integration.review, digest: "changed" },
		{ ...record.integration.review, tree: tip },
	]) {
		writeFileSync(recordPath, JSON.stringify({ ...record, integration: { ...record.integration, review } }));
		call(a, "BLOCKED", ...finish, ...accept);
		assert.ok(existsSync(dir) && existsSync(w.path));
	}
	writeFileSync(recordPath, JSON.stringify(record));
	const done = call(a, "COMPLETED", ...finish, ...accept);
	assert.equal(done.remoteBranchRemoved, false);
	assert.equal(git(origin, "rev-parse", w.branch), tip);
	assert.equal(git(a, "branch", "--list", w.branch), "");
	assert.ok(!existsSync(dir) && !existsSync(w.path) && !existsSync(recordPath));
	assert.ok(!existsSync(join(a, "seed")));
	assert.deepEqual(done.replay.releaseChanges, ["guide"]);
	assert.equal(done.replay.reviewTree, report.tree);
	assert.equal(done.replay.reviewDigest, record.integration.review.digest);
});

test("候选的实际成果被发布提交撤销时仍保留原任务", (t) => {
	const { a, w, origin, run, dir, tip, resolveGroups, approvals } = conflictLab(t);
	const candidate = resolveGroups();
	const pin = ["--candidate", candidate];
	run("REPLAY_REVIEW", "review-replay", ...pin);
	git(dir, "rm", "implementation");
	const released = edit(dir, "version");
	git(a, "merge", "--ff-only", released);
	git(a, "push", "origin", "dev");
	assert.match(
		run(
			"BLOCKED",
			"finish",
			...pin,
			"--released",
			released,
			...approvals,
			"--accept",
			"implementation",
			"--cleanup-remote",
		).reason,
		/撤销/,
	);
	assert.ok(existsSync(w.path) && existsSync(dir));
	assert.equal(git(origin, "rev-parse", w.branch), tip);
});
