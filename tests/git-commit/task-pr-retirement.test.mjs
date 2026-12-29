import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const cli = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/git-worktree/scripts/task-worktree.mjs");
const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe" }).trim();

function lab(t) {
	const dir = mkdtempSync(join(tmpdir(), "pr-retirement-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const origin = join(dir, "origin.git"),
		upstream = join(dir, "upstream.git"),
		root = join(dir, "root"),
		integrator = join(dir, "integrator");
	git(dir, "init", "--bare", "-b", "dev", origin);
	git(dir, "init", "--bare", "-b", "main", upstream);
	git(dir, "clone", origin, root);
	for (const key of ["user.name", "user.email"])
		git(root, "config", key, key.endsWith("name") ? "test" : "test@example.invalid");
	writeFileSync(join(root, "seed"), "seed\n");
	git(root, "add", "seed");
	git(root, "commit", "-m", "seed");
	git(root, "push", "origin", "dev");
	git(root, "remote", "add", "upstream", upstream);
	git(root, "push", "upstream", "dev:main");
	git(dir, "clone", upstream, integrator);
	git(integrator, "config", "user.name", "test");
	git(integrator, "config", "user.email", "test@example.invalid");
	const owner = process.env.CODEX_THREAD_ID || "worker";
	let response = {};
	const stub = `
		import cp from 'node:child_process';
		import { syncBuiltinESMExports } from 'node:module';
		const real = cp.spawnSync;
		cp.spawnSync = (cmd, args, options) => {
		  if (cmd === 'git' && args[0] === 'remote' && args[1] === 'get-url') {
		    const name = args.at(-1);
		    if (name === 'origin' || name === 'upstream') return { status: 0, stdout: name === 'origin' ? 'https://github.com/fork/project.git\\n' : 'https://github.com/team/project.git\\n', stderr: '' };
		  }
		  if (cmd === 'gh') {
		    const payload = JSON.parse(process.env.PR_FIXTURE);
		    const value = args[0] === 'pr' || args.some(x => String(x).includes('?state=open')) ? [] : payload;
		    return { status: 0, stdout: JSON.stringify(value), stderr: '' };
		  }
		  return real(cmd, args, options);
		};
		syncBuiltinESMExports();`;
	function call(expected, ...args) {
		const result = spawnSync(
			process.execPath,
			["--import", "data:text/javascript," + encodeURIComponent(stub), cli, ...args],
			{
				cwd: root,
				encoding: "utf8",
				env: { ...process.env, PR_FIXTURE: JSON.stringify(response) },
			},
		);
		assert.equal(result.status, expected === "BLOCKED" ? 1 : 0, result.stdout + result.stderr);
		const data = JSON.parse(result.stdout);
		assert.equal(data.status, expected);
		return data;
	}
	const w = call("STARTED", "start", "--label", "pr-retire", "--kind", "pr", "--owner", owner);
	writeFileSync(join(w.path, "feature"), "delivered\n");
	git(w.path, "add", "feature");
	git(w.path, "commit", "-m", "feature");
	const tip = git(w.path, "rev-parse", "HEAD"),
		args = ["--task", w.task, "--tip", tip, "--owner", owner];
	call("PUBLISHED", "publish", ...args);
	git(integrator, "fetch", origin, tip);
	writeFileSync(join(integrator, "other"), "other\n");
	git(integrator, "add", "other");
	git(integrator, "commit", "-m", "other");
	git(integrator, "cherry-pick", tip);
	const merge = git(integrator, "rev-parse", "HEAD");
	git(integrator, "tag", "v1");
	git(integrator, "push", "origin", "main", "--tags");
	git(root, "fetch", "upstream", "main", "--tags");
	response = {
		number: 8,
		merged: true,
		merge_commit_sha: merge,
		head: { repo: { full_name: "fork/project" }, ref: w.branch, sha: tip },
		base: { repo: { full_name: "team/project" }, ref: "main" },
	};
	const proof = {
		task: w.task,
		tip,
		target: "dev",
		targetTip: git(root, "rev-parse", "HEAD"),
		mode: "pr",
		validation: "核对交付和发布",
		delivery: { remote: "upstream", branch: "main", targetTip: merge, pr: 8, merge, release: "v1", releaseTip: merge },
	};
	const file = join(dir, "review.json");
	const save = (value) => writeFileSync(file, JSON.stringify(value));
	return { root, origin, upstream, w, tip, args, proof, file, save, call };
}

test("PR 重放已发布，审阅后回收工作树及本地和 origin 引用", (t) => {
	const x = lab(t);
	x.save(x.proof);
	const report = x.call("REVIEW", "inspect-retained", ...x.args, "--review-file", x.file);
	assert.equal(report.evidenceVerified, true);
	const done = x.call("COMPLETED", "wrap", ...x.args, "--review-file", x.file, "--remove-reviewed-branches");
	assert.equal(done.worktreeRemoved, true);
	assert.equal(done.localBranchRemoved, true);
	assert.equal(done.remoteBranchRemoved, true);
	assert.equal(existsSync(x.w.path), false);
	assert.equal(git(x.root, "branch", "--list", x.w.branch), "");
	assert.equal(git(x.root, "ls-remote", "--heads", "origin", "refs/heads/" + x.w.branch), "");
	assert.equal(git(x.upstream, "rev-parse", "refs/heads/main"), x.proof.delivery.targetTip);
});

test("审阅固定的上游 SHA 不匹配时保留工作树与两端引用", (t) => {
	const x = lab(t);
	x.save({ ...x.proof, delivery: { ...x.proof.delivery, targetTip: x.proof.targetTip } });
	x.call("BLOCKED", "wrap", ...x.args, "--review-file", x.file, "--remove-reviewed-branches");
	assert.equal(existsSync(x.w.path), true);
	assert.equal(git(x.root, "rev-parse", x.w.branch), x.tip);
	assert.equal(git(x.origin, "rev-parse", x.w.branch), x.tip);
});

test("独立授予本地回收，后来才获准删除远端，沿用原回执", (t) => {
	const x = lab(t);
	x.save(x.proof);
	const archived = x.call(
		"ARCHIVED",
		"wrap",
		...x.args,
		"--review-file",
		x.file,
		"--remove-reviewed-local",
		"--keep-reason",
		"跨机复核",
	);
	assert.equal(archived.keepReason, "跨机复核");
	assert.equal(archived.localBranchRemoved, true);
	assert.equal(archived.remoteBranchRemoved, false);
	assert.equal(git(x.root, "branch", "--list", x.w.branch), "");
	assert.equal(git(x.origin, "rev-parse", x.w.branch), x.tip);
	const state = x.call("STATUS", "status", "--remote").closed.find((row) => row.task === x.w.task);
	assert.equal(state.remoteState, "RETAINED");
	assert.equal(state.delivery.targetTip, x.proof.delivery.targetTip);
	x.call("COMPLETED", "wrap", ...x.args, "--remove-reviewed-branches");
	assert.equal(git(x.origin, "branch", "--list", x.w.branch), "");
});

test("同仓另一个接力任务仍引用本分支，原任务不得先删", (t) => {
	const x = lab(t);
	x.save(x.proof);
	const other = x.call("STARTED", "start", "--label", "reader", "--from", x.w.branch);
	const before = x.call("STATUS", "status").tasks.find((row) => row.task === x.w.task);
	assert.deepEqual(before.dependents, [other.task]);
	const blocked = x.call("BLOCKED", "wrap", ...x.args, "--review-file", x.file, "--remove-reviewed-branches");
	assert.match(blocked.reason, new RegExp(other.task));
	assert.equal(existsSync(x.w.path), true);
	assert.equal(git(x.origin, "rev-parse", x.w.branch), x.tip);
});
