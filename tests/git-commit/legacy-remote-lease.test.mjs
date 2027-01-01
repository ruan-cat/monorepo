import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const guide = new URL("../../ai-plugins/common-tools/skills/git-worktree/references/task-worktree.md", import.meta.url);

function leaseCommand(branch, sha) {
	const text = readFileSync(guide, "utf8");
	const pattern =
		/git push --porcelain --no-follow-tags --recurse-submodules=no --force-with-lease=refs\/heads\/<任务分支>:<旧远端完整SHA> origin :refs\/heads\/<任务分支>/g;
	const matches = [...text.matchAll(pattern)];
	assert.equal(matches.length, 1, "the guide must contain one exact lease command");
	const command = matches[0][0].replaceAll("<任务分支>", branch).replaceAll("<旧远端完整SHA>", sha);
	const [executable, ...args] = command.split(/\s+/);
	assert.equal(executable, "git");
	return args;
}

test("the documented lease deletes only the verified old remote ref", (t) => {
	const base = mkdtempSync(join(tmpdir(), "legacy-remote-lease-"));
	t.after(() => rmSync(base, { recursive: true, force: true }));
	const repo = join(base, "checkout");
	const origin = join(base, "origin.git");
	mkdirSync(repo);
	mkdirSync(origin);
	const env = {
		...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key))),
		HOME: base,
		USERPROFILE: base,
		XDG_CONFIG_HOME: join(base, "config"),
		GIT_CONFIG_NOSYSTEM: "1",
		GIT_CONFIG_GLOBAL: join(base, "empty-git-config"),
	};
	const git = (...args) =>
		execFileSync("git", args, { cwd: repo, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
	const runLease = (sha) => spawnSync("git", leaseCommand("task-legacy", sha), { cwd: repo, env, encoding: "utf8" });
	const remoteRefs = () =>
		Object.fromEntries(
			git("ls-remote", "--heads", "origin")
				.split(/\r?\n/)
				.filter(Boolean)
				.map((line) => {
					const [sha, ref] = line.split(/\s+/);
					return [ref, sha];
				}),
		);
	const commit = (file, contents, message) => {
		writeFileSync(join(repo, file), contents);
		git("add", "--", file);
		git("commit", "-q", "-m", message);
		return git("rev-parse", "HEAD");
	};
	const failed = (result) => {
		assert.ok(Number.isInteger(result.status), String(result.error));
		assert.notEqual(result.status, 0, result.stdout || result.stderr);
	};

	git("init", "-q", "--initial-branch=dev");
	git("init", "-q", "--bare", origin);
	git("config", "--local", "user.name", "Test");
	git("config", "--local", "user.email", "test@example.invalid");
	git("config", "--local", "core.hooksPath", join(base, "no-hooks"));
	git("remote", "add", "origin", origin);
	assert.equal(git("remote", "get-url", "origin"), origin);
	const initial = commit("base.txt", "base\n", "initial");
	git("branch", "task-other", initial);
	git("checkout", "-q", "-b", "task-legacy");
	const old = commit("feature.txt", "feature\n", "progress");
	git("push", "-q", "origin", "task-legacy", "task-other");
	git("checkout", "-q", "dev");
	commit("concurrent.txt", "target change\n", "advance target");
	git("rebase", "dev", "task-legacy");
	const rebased = git("rev-parse", "HEAD");
	assert.notEqual(rebased, old);
	git("checkout", "-q", "dev");
	git("merge", "--ff-only", "task-legacy");
	git("push", "-q", "origin", "dev");
	assert.deepEqual(remoteRefs(), {
		"refs/heads/dev": rebased,
		"refs/heads/task-legacy": old,
		"refs/heads/task-other": initial,
	});

	// A rebased local tip is not the old remote tip.
	failed(runLease(rebased));
	assert.equal(remoteRefs()["refs/heads/task-legacy"], old);

	// Another writer advances the remote after the original inspection.
	git("checkout", "-q", "-b", "concurrent-writer", old);
	const advanced = commit("extra.txt", "later change\n", "advance remote progress");
	git("push", "-q", "origin", "HEAD:refs/heads/task-legacy");
	failed(runLease(old));
	assert.equal(remoteRefs()["refs/heads/task-legacy"], advanced);

	// Deliver the new progress before verifying its current remote SHA.
	git("checkout", "-q", "dev");
	git("cherry-pick", advanced);
	const delivered = git("rev-parse", "HEAD");
	git("push", "-q", "origin", "dev");
	const before = remoteRefs();
	assert.equal(before["refs/heads/task-legacy"], advanced);
	assert.equal(before["refs/heads/dev"], delivered);
	assert.equal(before["refs/heads/task-other"], initial);
	const result = runLease(before["refs/heads/task-legacy"]);
	assert.equal(result.status, 0, result.stdout || result.stderr || String(result.error));
	const expected = { ...before };
	delete expected["refs/heads/task-legacy"];
	assert.deepEqual(remoteRefs(), expected);
	assert.equal(git("rev-parse", "dev"), delivered);
});
