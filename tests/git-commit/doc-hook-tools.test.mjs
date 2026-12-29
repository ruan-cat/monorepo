import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import test from "node:test";
import hooks, {
	worktreeHook,
} from "../../ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/simple-git-hooks.mjs";

function installStubs(root) {
	const bin = join(root, "node_modules/.bin");
	mkdirSync(bin, { recursive: true });
	for (const tool of ["lint-staged", "prettier", "commitlint"]) {
		writeFileSync(
			join(bin, tool),
			`#!/bin/sh
set -eu
echo "${basename(root)} ${tool}"
case "${tool}" in
  lint-staged)
    test "$GIT_NOGLOB_PATHSPECS" = 1
    test "$*" = "--config ./lint-staged.config.mjs --concurrent false"
    git show :openspec/changes/demo/tasks.md | grep -qx '# Tasks'
    ;;
  commitlint)
    test "$1" = --edit
    test "$3" = --strict
    grep -qx 'docs: update scope' "$2"
    ;;
esac
`,
			{ mode: 0o755 },
		);
	}
}

test("Markdown hooks reuse matching tools and reject patch drift until task tools are ready", (t) => {
	const temp = mkdtempSync(join(tmpdir(), "doc-hook-tools-"));
	t.after(() => rmSync(temp, { recursive: true, force: true }));
	const primary = join(temp, "primary");
	const task = join(temp, "task");
	const hookDir = join(temp, "test hooks");
	const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
	const git = (cwd, ...args) =>
		spawnSync("git", ["-c", "core.hooksPath=" + hookDir, ...args], { cwd, env, encoding: "utf8" });
	function run(cwd, ...args) {
		const result = git(cwd, ...args);
		assert.equal(result.status, 0, result.error?.message ?? result.stderr);
		return result.stderr.trim() || result.stdout.trim();
	}

	run(temp, "init", "-q", primary);
	const lock = (hash) => "packages:\n  diagview@1.2.0(patch_hash=" + hash + "): {}\n";
	const mainLock = join(primary, "pnpm-lock.yaml");
	const taskLock = join(task, "pnpm-lock.yaml");
	writeFileSync(mainLock, lock("old"));
	writeFileSync(join(primary, ".gitignore"), "node_modules/\n");
	run(primary, "add", ".gitignore", "pnpm-lock.yaml");
	run(
		primary,
		"-c",
		"user.name=Fixture",
		"-c",
		"user.email=test@example.invalid",
		"-c",
		"commit.gpgSign=false",
		"commit",
		"-qm",
		"fixture",
	);
	run(primary, "worktree", "add", "--detach", task, "HEAD");
	installStubs(primary);
	mkdirSync(hookDir);
	const pre = "pre-commit";
	const msg = "commit-msg";
	writeFileSync(join(hookDir, pre), "#!/bin/sh\n" + hooks[pre], { mode: 0o755 });
	const strict = worktreeHook('pnpm exec commitlint --edit "${1}" --strict');
	writeFileSync(join(hookDir, msg), "#!/bin/sh\n" + strict, { mode: 0o755 });
	const message = join(temp, "commit message.txt");
	writeFileSync(message, "docs: update scope\n");
	mkdirSync(join(task, "openspec/changes/demo"), { recursive: true });
	writeFileSync(join(task, "openspec/changes/demo/tasks.md"), "# Tasks\n");
	run(task, "add", "openspec/changes/demo/tasks.md");
	const index = run(task, "write-tree");
	const invoke = (...args) => run(task, "hook", "run", ...args);
	assert.equal(invoke(pre), "primary lint-staged");
	assert.equal(invoke(msg, "--", message), "primary commitlint");
	assert.equal(existsSync(join(task, "node_modules")), false);

	writeFileSync(mainLock, lock("new"));
	for (const args of [[pre], [msg, "--", message]]) {
		const blocked = git(task, "hook", "run", ...args);
		assert.equal(blocked.status, 1);
		assert.match(blocked.stderr, /Worktree differs: pnpm-lock\.yaml/);
		assert.equal(blocked.stdout, "");
	}
	installStubs(task);
	assert.equal(invoke(pre), "task lint-staged");
	assert.equal(invoke(msg, "--", message), "task commitlint");
	writeFileSync(message, "invalid\n");
	const rejected = git(task, "hook", "run", msg, "--", message);
	assert.equal(rejected.status, 1);
	assert.equal(rejected.stderr.trim(), "task commitlint");
	assert.equal(run(task, "write-tree"), index);
	assert.equal(readFileSync(taskLock, "utf8").replaceAll("\r\n", "\n"), lock("old"));
	assert.equal(readFileSync(mainLock, "utf8"), lock("new"));
	assert.equal(run(primary, "status", "--porcelain"), "M pnpm-lock.yaml");
});
