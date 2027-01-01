import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
	copyFileSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	renameSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { evidenceRoot } from "../../ai-plugins/common-tools/skills/use-other-model/scripts/artifact-marker.mjs";

const script = fileURLToPath(
	new URL("../../ai-plugins/common-tools/skills/use-other-model/scripts/artifact-marker.mjs", import.meta.url),
);

function git(dir, ...args) {
	const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
	return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env });
}

function fixture(t) {
	const root = mkdtempSync(join(tmpdir(), "use-other-model-root-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const main = join(root, "main repo");
	const linked = join(root, "linked tree");
	mkdirSync(main);
	git(main, "init", "-q", "--template=");
	git(
		main,
		"-c",
		"user.name=Test",
		"-c",
		"user.email=test@example.invalid",
		"-c",
		"core.hooksPath=" + join(root, "no-hooks"),
		"commit",
		"-q",
		"--allow-empty",
		"-m",
		"initial",
	);
	git(main, "worktree", "add", "-q", "--detach", linked, "HEAD");
	return { root, main, linked };
}

function call(project, command, ...args) {
	return spawnSync(process.execPath, [script, command, "--project", project, ...args], { encoding: "utf8" });
}

function ok(result) {
	assert.equal(result.status, 0, result.stderr);
	return JSON.parse(result.stdout);
}

function samePath(actual, expected) {
	assert.equal(relative(realpathSync(expected), realpathSync(actual)), "");
}

test("linked worktrees create evidence in the main checkout and finish after the linked checkout is removed", (t) => {
	const { main, linked } = fixture(t);
	samePath(evidenceRoot(linked), main);
	samePath(evidenceRoot(main), main);
	const mainTask = ok(call(main, "create", "--slug", "main"));
	assert.equal(Object.hasOwn(mainTask, "project"), false);
	const task = ok(call(linked, "create", "--slug", "linked"));
	samePath(task.project, main);
	samePath(task.dir, join(main, ".use-other-model", task.taskId));
	writeFileSync(join(task.dir, "evidence.txt"), "original");
	git(main, "worktree", "remove", linked);
	const finished = ok(call(task.project, "finish", "--task", task.taskId, "--state", "completed"));
	assert.equal(finished.state, "completed");
	assert.equal(readFileSync(join(task.dir, "evidence.txt"), "utf8"), "original");
});

test("finish supports the old linked location without moving it and rejects duplicate task IDs", (t) => {
	const { main, linked } = fixture(t);
	const task = ok(call(main, "create", "--slug", "legacy"));
	const legacyRoot = join(linked, ".use-other-model");
	mkdirSync(legacyRoot);
	writeFileSync(join(legacyRoot, ".gitignore"), "*\n");
	const legacyDir = join(legacyRoot, task.taskId);
	renameSync(task.dir, legacyDir);
	const mainDir = join(main, ".use-other-model", task.taskId);
	mkdirSync(mainDir);
	copyFileSync(join(legacyDir, ".lifecycle.json"), join(mainDir, ".lifecycle.json"));
	const original = readFileSync(join(legacyDir, ".lifecycle.json"));
	assert.notEqual(call(linked, "finish", "--task", task.taskId, "--state", "keep").status, 0);
	assert.deepEqual(readFileSync(join(legacyDir, ".lifecycle.json")), original);
	assert.deepEqual(readFileSync(join(mainDir, ".lifecycle.json")), original);
	rmSync(mainDir, { recursive: true });
	const finished = ok(call(linked, "finish", "--task", task.taskId, "--state", "keep"));
	samePath(finished.project, linked);
	samePath(finished.dir, legacyDir);
	assert.equal(finished.state, "keep");
});

test("bare repositories, subdirectories, tracked data and invalid ignore rules are rejected", (t) => {
	const { root, main, linked } = fixture(t);
	const bare = join(root, "bare");
	mkdirSync(bare);
	git(bare, "init", "-q", "--bare", "--template=");
	assert.throws(() => evidenceRoot(bare));
	assert.throws(() => evidenceRoot(join(main, ".git")));
	const dir = join(main, ".use-other-model");
	mkdirSync(dir);
	writeFileSync(join(dir, ".gitignore"), "*\n!unsafe\n");
	assert.notEqual(call(linked, "create", "--slug", "bad-ignore").status, 0);
	writeFileSync(join(dir, ".gitignore"), "*\n");
	git(main, "add", "-f", join(dir, ".gitignore"));
	assert.notEqual(call(linked, "create", "--slug", "tracked").status, 0);
});

test("redirected evidence roots and task directories are never followed", (t) => {
	const { root, main, linked } = fixture(t);
	const external = join(root, "external");
	mkdirSync(external);
	writeFileSync(join(external, ".gitignore"), "*\n");
	const linkType = process.platform === "win32" ? "junction" : "dir";
	symlinkSync(external, join(main, ".use-other-model"), linkType);
	assert.notEqual(call(linked, "create", "--slug", "redirected").status, 0);
	assert.equal(readFileSync(join(external, ".gitignore"), "utf8"), "*\n");
});

test("unregistered checkouts cannot borrow another repository's Git directory", (t) => {
	const { root, main } = fixture(t);
	const fake = join(root, "unregistered");
	mkdirSync(fake);
	writeFileSync(join(fake, ".git"), "gitdir: " + join(main, ".git") + "\n");
	assert.throws(() => evidenceRoot(fake));
	assert.notEqual(call(fake, "create", "--slug", "foreign").status, 0);
});

test("the module imports without Git and the CLI works through a linked installation", (t) => {
	const { root, main } = fixture(t);
	const url = new URL(
		"../../ai-plugins/common-tools/skills/use-other-model/scripts/artifact-marker.mjs",
		import.meta.url,
	).href;
	const imported = spawnSync(
		process.execPath,
		["--input-type=module", "-e", "await import(" + JSON.stringify(url) + ")"],
		{
			encoding: "utf8",
			env: { ...process.env, PATH: join(root, "missing") },
		},
	);
	assert.equal(imported.status, 0, imported.stderr);
	assert.equal(imported.stdout, "");
	const install = join(root, "linked-install");
	symlinkSync(dirname(script), install, process.platform === "win32" ? "junction" : "dir");
	const created = ok(
		spawnSync(
			process.execPath,
			[join(install, "artifact-marker.mjs"), "create", "--project", main, "--slug", "linked-install"],
			{ encoding: "utf8" },
		),
	);
	assert.equal(created.state, "active");
});

test("a registered checkout pointing at a sibling admin directory cannot redirect writes", (t) => {
	const { root, main, linked } = fixture(t);
	const other = join(root, "other");
	git(main, "worktree", "add", "-q", "--detach", other, "HEAD");
	copyFileSync(join(other, ".git"), join(linked, ".git"));
	assert.notEqual(call(linked, "create", "--slug", "wrong-admin").status, 0);
	assert.throws(() => readFileSync(join(main, ".use-other-model", ".gitignore")), { code: "ENOENT" });
});
