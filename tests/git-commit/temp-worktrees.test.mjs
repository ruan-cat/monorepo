import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	readlinkSync,
	realpathSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import test from "node:test";

const entry = resolve(
	import.meta.dirname,
	"../../ai-plugins/common-tools/skills/git-worktree/scripts/inspect-temp-worktrees.mjs",
);

function canonical(path) {
	const absolute = realpathSync(path);
	return process.platform === "win32" ? absolute.toLowerCase() : absolute;
}

// Do not follow links when comparing the fixture before and after inspection.
function snapshot(root) {
	const entries = [];
	function visit(path) {
		const stat = lstatSync(path);
		const name = relative(root, path);
		if (stat.isSymbolicLink()) entries.push([name, "link", readlinkSync(path)]);
		else if (stat.isDirectory()) {
			entries.push([name, "directory"]);
			for (const child of readdirSync(path).sort()) visit(join(path, child));
		} else if (stat.isFile()) {
			entries.push([name, "file", stat.mtimeMs, createHash("sha256").update(readFileSync(path)).digest("hex")]);
		} else assert.fail(`Unexpected fixture entry: ${name}`);
	}
	visit(root);
	return entries;
}

function fixture(t) {
	const owned = mkdtempSync(join(realpathSync(tmpdir()), "git-temp-worktrees-"));
	t.after(() => rmSync(owned, { recursive: true, force: true }));
	const root = join(owned, "scan");
	const hooks = join(owned, "empty-hooks");
	const globalConfig = join(owned, "empty.gitconfig");
	mkdirSync(root);
	mkdirSync(hooks);
	writeFileSync(globalConfig, "");
	const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
	Object.assign(env, {
		GIT_CONFIG_NOSYSTEM: "1",
		GIT_CONFIG_GLOBAL: globalConfig,
		GIT_TERMINAL_PROMPT: "0",
	});
	const git = (cwd, ...args) =>
		execFileSync("git", ["-c", `core.hooksPath=${hooks}`, ...args], {
			cwd,
			env,
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
		}).trim();
	function repo(name) {
		const path = join(root, name);
		git(root, "init", "--quiet", `--template=${hooks}`, "-b", "main", path);
		git(path, "config", "core.hooksPath", hooks);
		git(path, "config", "user.name", "Fixture");
		git(path, "config", "user.email", "fixture@example.invalid");
		git(path, "config", "commit.gpgsign", "false");
		git(path, "config", "core.autocrlf", "false");
		git(path, "commit", "--quiet", "--allow-empty", "-m", `Fixture ${name}`);
		return path;
	}
	function worktree(repository, path) {
		git(repository, "worktree", "add", "--quiet", "--detach", path, "HEAD");
		return path;
	}
	function inspect(args = [], overrides = {}) {
		const result = spawnSync(process.execPath, [entry, ...args], {
			cwd: owned,
			env: { ...env, TMP: root, TEMP: root, TMPDIR: root, ...overrides },
			encoding: "utf8",
		});
		assert.ifError(result.error);
		return {
			code: result.status,
			stdout: result.stdout,
			stderr: result.stderr,
		};
	}
	return { owned, root, repo, worktree, inspect };
}

function report(result, code) {
	assert.equal(result.code, code, result.stderr || result.stdout);
	return JSON.parse(result.stdout);
}

test("只读按 Git 公共目录分组，忽略主检出、独立仓和外部 junction", (t) => {
	const { owned, root, repo, worktree, inspect } = fixture(t);
	const main = repo("repo");
	const fork = repo("fork");
	repo("independent");
	const expected = [];
	for (const [repository, name, count] of [
		[main, "repo", 29],
		[fork, "fork", 2],
	]) {
		for (let i = 0; i < count; i++) {
			const path = worktree(repository, join(root, `${name}-task-${String(i).padStart(2, "0")}`));
			expected.push(path);
		}
	}
	const outside = worktree(main, join(owned, "outside-worktree"));
	writeFileSync(join(outside, "keep.txt"), "external data");
	symlinkSync(outside, join(root, "linked-worktree"), "junction");
	mkdirSync(join(root, "invalid"));
	writeFileSync(join(root, "invalid", ".git"), "gitdir: ./missing\n");
	const before = snapshot(owned);
	const result = report(inspect(["--root", root]), 0);
	assert.equal(result.status, "ALERT");
	assert.equal(result.complete, true);
	assert.equal(canonical(result.root), canonical(root));
	assert.deepEqual(result.worktrees.map(({ path }) => canonical(path)).sort(), expected.map(canonical).sort());
	assert.deepEqual(
		result.repositories.map(({ commonDir, count }) => [canonical(commonDir), count]).sort(),
		[
			[canonical(join(main, ".git")), 29],
			[canonical(join(fork, ".git")), 2],
		].sort(),
	);
	for (const item of result.worktrees) {
		const pointer = readFileSync(join(item.path, ".git"), "utf8")
			.trim()
			.match(/^gitdir:\s*(.+)$/);
		assert.ok(pointer);
		assert.equal(canonical(item.gitDir), canonical(resolve(item.path, pointer[1])));
	}
	assert.deepEqual(snapshot(owned), before);
	const defaultResult = report(inspect(), 0);
	assert.equal(canonical(defaultResult.root), canonical(root));
	assert.deepEqual(defaultResult.worktrees.map(({ path }) => canonical(path)).sort(), expected.map(canonical).sort());
	assert.deepEqual(snapshot(owned), before);
});

test("格式像受管工作树但登记缺失时报告不完整，不计入有效工作树", (t) => {
	const { owned, root, repo, inspect } = fixture(t);
	const main = repo("repo");
	const invalid = join(root, "missing-registration");
	mkdirSync(invalid);
	writeFileSync(join(invalid, ".git"), `gitdir: ${join(main, ".git", "worktrees", "missing")}\n`);
	const before = snapshot(owned);
	const result = report(inspect(["--root", root]), 2);
	assert.equal(result.status, "INCOMPLETE");
	assert.equal(result.complete, false);
	assert.deepEqual(result.worktrees, []);
	assert.ok(result.warnings.length > 0);
	assert.deepEqual(snapshot(owned), before);
});

test("跨目录检出按真实回指计数，伪造副本不掩盖同批告警", (t) => {
	const { owned, root, repo, worktree, inspect } = fixture(t);
	const main = repo("source");
	const nested = join(root, "batch", "space 子目录");
	mkdirSync(nested, { recursive: true });
	const linked = worktree(main, join(nested, "active"));
	const duplicate = join(nested, "copy");
	mkdirSync(duplicate);
	writeFileSync(join(duplicate, ".git"), readFileSync(join(linked, ".git")));
	const before = snapshot(owned);
	const result = report(inspect(["--root", nested]), 2);
	assert.equal(result.status, "ALERT");
	assert.equal(result.complete, false);
	assert.deepEqual(
		result.worktrees.map((item) => canonical(item.path)),
		[canonical(linked)],
	);
	assert.equal(result.warnings[0].reason, "registration-mismatch");
	assert.deepEqual(snapshot(owned), before);
});

test("没有临时工作树时报告 CLEAR，拒绝删除和无效参数且不写入", (t) => {
	const { owned, root, repo, inspect } = fixture(t);
	repo("standalone");
	const before = snapshot(owned);
	const result = report(inspect(["--root", root]), 0);
	assert.equal(result.status, "CLEAR");
	assert.equal(result.complete, true);
	assert.deepEqual(result.worktrees, []);
	assert.deepEqual(result.repositories, []);
	for (const args of [["--apply"], ["--delete"], ["--root"], ["--root", "."], ["--root", root, "--apply"]]) {
		assert.notEqual(inspect(args).code, 0, JSON.stringify(args));
	}
	assert.deepEqual(snapshot(owned), before);
});
