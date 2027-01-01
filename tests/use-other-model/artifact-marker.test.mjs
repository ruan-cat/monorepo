import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const model = new URL(
	"../../ai-plugins/common-tools/skills/use-other-model/scripts/artifact-marker.mjs",
	import.meta.url,
);
const browser = new URL(
	"../../ai-plugins/dev-skills/skills/use-agent-browser/scripts/artifact-marker.mjs",
	import.meta.url,
);

function project(t) {
	const dir = mkdtempSync(join(tmpdir(), "use-other-model-marker-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	execFileSync("git", ["init", "-q", dir]);
	return dir;
}

test("an isolated installation ignores inherited Git directory overrides", (t) => {
	const dir = project(t);
	const scripts = join(dir, "standalone", "use-other-model", "scripts");
	mkdirSync(scripts, { recursive: true });
	const script = join(scripts, "artifact-marker.mjs");
	writeFileSync(script, readFileSync(model));
	const result = spawnSync(process.execPath, [script, "create", "--project", dir, "--slug", "isolated"], {
		encoding: "utf8",
		env: { ...process.env, GIT_DIR: join(dir, "missing"), GIT_INDEX_FILE: join(dir, "foreign-index") },
	});
	assert.equal(ok(result).producer, "use-other-model");
});

function call(script, dir, action, ...args) {
	return spawnSync(process.execPath, [fileURLToPath(script), action, "--project", dir, ...args], { encoding: "utf8" });
}

function ok(result) {
	assert.equal(result.status, 0, result.stderr);
	return JSON.parse(result.stdout);
}

test("standalone producers share the same marker contract with distinct retention", (t) => {
	const dir = project(t);
	for (const [script, producer, days] of [
		[model, "use-other-model", 30],
		[browser, "use-agent-browser", 7],
	]) {
		const task = ok(call(script, dir, "create", "--slug", "run-tests"));
		assert.deepEqual(Object.keys(task).sort(), [
			"createdAt",
			"dir",
			"expiresAt",
			"finishedAt",
			"producer",
			"schemaVersion",
			"state",
			"taskId",
		]);
		assert.equal(task.schemaVersion, 1);
		assert.equal(task.dir, join(dir, "." + producer, task.taskId));
		assert.equal(task.producer, producer);
		assert.match(task.taskId, /^task-\d{8}-run-tests-[a-f0-9]{16}$/);
		assert.equal(task.state, "active");
		assert.equal(task.finishedAt, null);
		assert.equal(task.expiresAt, null);
		assert.equal(readFileSync(join(dir, "." + producer, ".gitignore"), "utf8"), "*\n");
		const evidence = join(task.dir, "original.txt");
		writeFileSync(evidence, "original");
		const args = ["finish", "--task", task.taskId, "--state", "completed"];
		const result = ok(call(script, dir, ...args));
		const { dir: taskDir, ...marker } = result;
		assert.deepEqual(JSON.parse(readFileSync(join(taskDir, ".lifecycle.json"), "utf8")), marker);
		assert.equal(Date.parse(result.expiresAt) - Date.parse(result.finishedAt), days * 86400000);
		assert.equal(readFileSync(evidence, "utf8"), "original");
		assert.notEqual(call(script, dir, ...args).status, 0);
	}
});

test("failures, protected evidence, and explicitly extended evidence", (t) => {
	const dir = project(t);
	for (const [state, days] of [
		["failed", []],
		["keep", []],
		["completed", ["--days", "90"]],
	]) {
		const task = ok(call(model, dir, "create", "--slug", "same-slug"));
		const result = ok(call(model, dir, "finish", "--task", task.taskId, "--state", state, ...days));
		assert.equal(result.state, state);
		if (state === "completed")
			assert.equal(Date.parse(result.expiresAt) - Date.parse(result.finishedAt), 90 * 86400000);
		else assert.equal(result.expiresAt, null);
	}
});

test("unmarked legacy data, pending conflicts, and redirected paths fail closed", (t) => {
	const dir = project(t);
	const task = ok(call(model, dir, "create", "--slug", "seed"));
	const parent = join(dir, ".use-other-model");
	const legacy = "task-20261217-legacy-0123456789abcdef";
	mkdirSync(join(parent, legacy));
	assert.notEqual(call(model, dir, "finish", "--task", legacy, "--state", "keep").status, 0);
	writeFileSync(join(task.dir, ".lifecycle.pending"), "existing");
	const path = join(task.dir, ".lifecycle.json");
	const before = readFileSync(path);
	assert.notEqual(call(model, dir, "finish", "--task", task.taskId, "--state", "completed").status, 0);
	assert.deepEqual(readFileSync(path), before);
	const linked = "task-20261217-linked-0123456789abcdef";
	symlinkSync(task.dir, join(parent, linked), process.platform === "win32" ? "junction" : "dir");
	assert.notEqual(call(model, dir, "finish", "--task", linked, "--state", "completed").status, 0);
});

test("an existing malformed ignore file and tracked producer assets block creation", (t) => {
	const dir = project(t);
	const parent = join(dir, ".use-other-model");
	mkdirSync(parent);
	const ignore = join(parent, ".gitignore");
	writeFileSync(ignore, "*\n!important.md\n");
	assert.notEqual(call(model, dir, "create", "--slug", "blocked").status, 0);
	assert.equal(readFileSync(ignore, "utf8"), "*\n!important.md\n");
	writeFileSync(ignore, "*\n");
	execFileSync("git", ["-C", dir, "add", "-f", ignore]);
	assert.notEqual(call(model, dir, "create", "--slug", "blocked").status, 0);
});
