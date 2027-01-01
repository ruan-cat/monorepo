import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
	new URL("../../ai-plugins/common-tools/skills/use-other-model/scripts/relocate-artifact.mjs", import.meta.url),
);

function fixture(t) {
	const base = realpathSync(mkdtempSync(join(tmpdir(), "relocate-artifact-")));
	t.after(() => rmSync(base, { recursive: true, force: true }));
	const main = join(base, "main");
	const linked = join(base, "linked");
	mkdirSync(main);
	const env = {
		...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key))),
		HOME: base,
		USERPROFILE: base,
		XDG_CONFIG_HOME: join(base, "config"),
		GIT_CONFIG_NOSYSTEM: "1",
		GIT_CONFIG_GLOBAL: join(base, "empty-git-config"),
	};
	const git = (root, ...args) =>
		execFileSync("git", ["-C", root, ...args], { env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
	git(main, "init", "-q");
	git(
		main,
		"-c",
		"user.name=Test",
		"-c",
		"user.email=test@example.invalid",
		"commit",
		"-q",
		"--allow-empty",
		"-m",
		"initial",
	);
	git(main, "worktree", "add", "-q", "--detach", linked, "HEAD");
	const sourceRoot = join(linked, ".use-other-model");
	const destinationRoot = join(main, ".use-other-model");
	mkdirSync(sourceRoot);
	writeFileSync(join(sourceRoot, ".gitignore"), "*\n");

	function task(number = 1, state = "completed", markerOnly = false) {
		const createdAt = new Date().toISOString();
		const taskId = `task-${createdAt.slice(0, 10).replaceAll("-", "")}-sample-${number.toString(16).padStart(16, "0")}`;
		const dir = join(sourceRoot, taskId);
		mkdirSync(dir);
		const marker = {
			schemaVersion: 1,
			producer: "use-other-model",
			taskId,
			state,
			createdAt,
			finishedAt: state === "active" ? null : createdAt,
			expiresAt: state === "completed" ? new Date(Date.parse(createdAt) + 30 * 86400000).toISOString() : null,
		};
		if (!markerOnly) {
			writeFileSync(join(dir, "original.jsonl"), '{"message":"original evidence"}\n');
			mkdirSync(join(dir, "raw"));
			writeFileSync(join(dir, "raw", "output.bin"), Buffer.from([0, 42, 255, 7]));
		}
		writeFileSync(join(dir, ".lifecycle.json"), JSON.stringify(marker, null, 2) + "\n");
		return { taskId, dir, marker };
	}

	function call(taskId, ...args) {
		return spawnSync(process.execPath, [script, "--project", linked, "--task", taskId, ...args], {
			cwd: base,
			env,
			encoding: "utf8",
		});
	}
	return { base, main, linked, sourceRoot, destinationRoot, task, call, git, env };
}

function success(result) {
	assert.equal(result.status, 0, result.stderr || result.stdout || String(result.error));
	return JSON.parse(result.stdout);
}

function rejected(result) {
	assert.ok(Number.isInteger(result.status), String(result.error));
	assert.notEqual(result.status, 0, result.stdout || result.stderr);
}

function hash(path) {
	return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function snapshot(dir) {
	return Object.fromEntries(
		[".lifecycle.json", "original.jsonl", "raw/output.bin"].map((name) => [name, hash(join(dir, name))]),
	);
}

test("preview is read-only and migration preserves original evidence and retention", (t) => {
	const f = fixture(t);
	const task = f.task();
	const before = snapshot(task.dir);
	const plan = success(f.call(task.taskId));
	assert.equal(typeof plan.planId, "string");
	assert.ok(plan.planId);
	assert.equal(existsSync(f.destinationRoot), false);
	assert.deepEqual(snapshot(task.dir), before);

	success(f.call(task.taskId, "--apply", plan.planId));
	const destination = join(f.destinationRoot, task.taskId);
	assert.deepEqual(snapshot(destination), before);
	assert.deepEqual(JSON.parse(readFileSync(join(destination, ".lifecycle.json"), "utf8")), task.marker);
	assert.equal(readFileSync(join(f.destinationRoot, ".gitignore"), "utf8"), "*\n");
	assert.equal(existsSync(task.dir), false);
	assert.equal(existsSync(f.sourceRoot), false);

	// A stale repeat must not change or remove the migrated evidence.
	assert.equal(success(f.call(task.taskId, "--apply", plan.planId)).status, "ALREADY_MOVED");
	assert.deepEqual(snapshot(destination), before);
	assert.equal(existsSync(task.dir), false);
});

test("migration leaves mixed sibling tasks and unrelated files untouched", (t) => {
	const f = fixture(t);
	const task = f.task();
	const sibling = f.task(2, "active");
	const siblingBefore = snapshot(sibling.dir);
	const note = join(f.sourceRoot, "unmarked.txt");
	writeFileSync(note, "keep this sibling");
	const plan = success(f.call(task.taskId));
	success(f.call(task.taskId, "--apply", plan.planId));
	assert.equal(existsSync(task.dir), false);
	assert.equal(existsSync(join(f.destinationRoot, task.taskId)), true);
	assert.deepEqual(snapshot(sibling.dir), siblingBefore);
	assert.equal(readFileSync(note, "utf8"), "keep this sibling");
	assert.equal(readFileSync(join(f.sourceRoot, ".gitignore"), "utf8"), "*\n");
});

test("active, protected, malformed and unmarked tasks cannot be migrated", (t) => {
	const f = fixture(t);
	for (const [number, state] of [
		[1, "active"],
		[2, "keep"],
		[3, "failed"],
		[4, "completed"],
		[5, "completed"],
	]) {
		const task = f.task(number, state);
		const markerPath = join(task.dir, ".lifecycle.json");
		if (number === 4) writeFileSync(markerPath, "{broken");
		if (number === 5) rmSync(markerPath);
		const original = hash(join(task.dir, "original.jsonl"));
		rejected(f.call(task.taskId));
		assert.equal(hash(join(task.dir, "original.jsonl")), original);
		assert.equal(existsSync(join(f.destinationRoot, task.taskId)), false);
	}
});

test("an existing destination is never overwritten", (t) => {
	const f = fixture(t);
	const task = f.task();
	const before = snapshot(task.dir);
	const plan = success(f.call(task.taskId));
	mkdirSync(join(f.destinationRoot, task.taskId), { recursive: true });
	writeFileSync(join(f.destinationRoot, ".gitignore"), "*\n");
	const collision = join(f.destinationRoot, task.taskId, "collision.txt");
	writeFileSync(collision, "existing destination");
	rejected(f.call(task.taskId));
	rejected(f.call(task.taskId, "--apply", plan.planId));
	assert.equal(readFileSync(collision, "utf8"), "existing destination");
	assert.deepEqual(snapshot(task.dir), before);
});

test("a changed source file invalidates the preview", (t) => {
	const f = fixture(t);
	const task = f.task();
	const plan = success(f.call(task.taskId));
	const original = join(task.dir, "original.jsonl");
	writeFileSync(original, "changed after preview\n");
	rejected(f.call(task.taskId, "--apply", plan.planId));
	assert.equal(readFileSync(original, "utf8"), "changed after preview\n");
	assert.equal(existsSync(join(f.destinationRoot, task.taskId)), false);
});

test("links and protected files are not moved as ordinary evidence", (t) => {
	const f = fixture(t);
	const linkedTask = f.task();
	const external = join(f.base, "external");
	mkdirSync(external);
	const target = join(external, "keep.txt");
	writeFileSync(target, "external data");
	symlinkSync(external, join(linkedTask.dir, "redirect"), process.platform === "win32" ? "junction" : "dir");
	rejected(f.call(linkedTask.taskId));
	assert.equal(readFileSync(target, "utf8"), "external data");
	assert.equal(existsSync(linkedTask.dir), true);

	const protectedTask = f.task(2);
	const protectedFile = join(protectedTask.dir, ".env");
	writeFileSync(protectedFile, "LOCAL_ONLY=example\n");
	rejected(f.call(protectedTask.taskId));
	assert.equal(readFileSync(protectedFile, "utf8"), "LOCAL_ONLY=example\n");
	assert.equal(existsSync(join(f.destinationRoot, protectedTask.taskId)), false);
});

test("tracked evidence and a non-root project are rejected", (t) => {
	const f = fixture(t);
	const task = f.task();
	f.git(f.linked, "add", "-f", "--", join(task.dir, "original.jsonl"));
	rejected(f.call(task.taskId));
	assert.equal(existsSync(task.dir), true);
	const nested = join(f.linked, "nested");
	mkdirSync(nested);
	const result = spawnSync(process.execPath, [script, "--project", nested, "--task", task.taskId], {
		cwd: f.base,
		env: f.env,
		encoding: "utf8",
	});
	rejected(result);
	assert.equal(existsSync(f.destinationRoot), false);
});

test("eight retained markers survive checkout removal without treating a cache as evidence", (t) => {
	const f = fixture(t);
	const cache = join(f.linked, ".rumdl_cache");
	mkdirSync(cache);
	writeFileSync(join(cache, ".gitignore"), "*\n");
	for (let i = 0; i < 100; i++) writeFileSync(join(cache, String(i)), String(i));
	const records = Array.from({ length: 8 }, (_, i) => f.task(i + 1, "completed", true));
	const originals = records.map(({ dir }) => hash(join(dir, ".lifecycle.json")));
	const status = () => f.git(f.linked, "status", "--porcelain", "--ignored=matching", "-uall");
	assert.match(status(), /\.use-other-model/);
	for (const { taskId } of records) {
		const plan = success(f.call(taskId));
		assert.equal(plan.entries, 1);
		assert.equal(success(f.call(taskId, "--apply", plan.planId)).status, "MOVED");
	}
	assert.equal(existsSync(f.sourceRoot), false);
	assert.match(status(), /\.rumdl_cache/);
	for (let i = 0; i < 100; i++) assert.equal(readFileSync(join(cache, String(i)), "utf8"), String(i));
	rmSync(cache, { recursive: true });
	assert.equal(status(), "");
	f.git(f.main, "worktree", "remove", f.linked);
	assert.equal(existsSync(f.linked), false);
	assert.deepEqual(
		records.map(({ taskId }) => hash(join(f.destinationRoot, taskId, ".lifecycle.json"))),
		originals,
	);
});
