import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
	new URL(
		"../../ai-plugins/common-tools/skills/cleanup-agent-resources/scripts/project-artifacts.mjs",
		import.meta.url,
	),
);
const producer = "use-other-model";
const createdAt = "2020-01-01T00:00:00.000Z";
const finishedAt = "2020-01-02T00:00:00.000Z";
const expiresAt = "2020-02-01T00:00:00.000Z";

function fixture(t, selectedProducer = producer) {
	const project = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "project-artifacts-test-"));
	t.after(() => fs.rmSync(project, { recursive: true, force: true }));
	function git(...args) {
		const result = spawnSync("git", ["-C", project, ...args], { encoding: "utf8" });
		assert.equal(result.status, 0, result.stderr);
	}
	git("init");
	const root = path.join(project, "." + selectedProducer);
	fs.mkdirSync(root);
	fs.writeFileSync(path.join(root, ".gitignore"), "*\n");
	function task(slug, overrides = {}, marked = true) {
		const taskId = "task-20200101-" + slug + "-abcd1234abcd1234";
		const dir = path.join(root, taskId);
		fs.mkdirSync(dir);
		fs.writeFileSync(path.join(dir, "output.txt"), "task output");
		if (marked)
			fs.writeFileSync(
				path.join(dir, ".lifecycle.json"),
				JSON.stringify({
					schemaVersion: 1,
					producer: selectedProducer,
					taskId,
					state: "completed",
					createdAt,
					finishedAt,
					expiresAt,
					...overrides,
				}),
			);
		return { dir, taskId };
	}
	function run(mode, ...args) {
		return spawnSync(process.execPath, [script, mode, "--project", project, "--producer", selectedProducer, ...args], {
			cwd: project,
			encoding: "utf8",
		});
	}
	function report(mode, ...args) {
		const result = run(mode, ...args);
		assert.equal(result.status, 0, result.stderr);
		return JSON.parse(result.stdout);
	}
	return { project, root, git, task, run, report };
}

test("only an approved expired task is removed, with historical and active tasks retained", (t) => {
	const f = fixture(t);
	const expired = f.task("expired");
	const legacy = f.task("legacy", {}, false);
	const active = f.task("active", { state: "active", finishedAt: null, expiresAt: null });
	const audit = f.report("audit");
	assert.equal(audit.planId, undefined);
	const plan = f.report("plan");
	const entries = Object.fromEntries(plan.roots[0].candidates.map((task) => [task.taskId, task]));
	assert.equal(entries[legacy.taskId].blocker, "missing-marker");
	assert.equal(entries[active.taskId].blocker, "active");
	assert.equal(entries[expired.taskId].decision, "eligible", JSON.stringify(entries));
	assert.match(plan.planId, /^[0-9a-f]{64}$/);
	assert.equal(f.run("apply", "--plan", "0".repeat(64)).status, 1);
	assert.ok(fs.existsSync(expired.dir));
	assert.deepEqual(f.report("apply", "--plan", plan.planId).removed, [expired.dir]);
	assert.ok(!fs.existsSync(expired.dir));
	assert.ok(fs.existsSync(legacy.dir) && fs.existsSync(active.dir));
});

test("tracked output, protected data, hard links, links and post-marker changes stay", (t) => {
	const f = fixture(t);
	const tracked = f.task("tracked");
	f.git("add", "-f", path.relative(f.project, path.join(tracked.dir, "output.txt")));
	const protectedTask = f.task("protected");
	fs.writeFileSync(path.join(protectedTask.dir, ".git"), "gitdir: outside");
	const changed = f.task("changed");
	const file = path.join(changed.dir, "output.txt");
	const later = Date.now() / 1000 + 1;
	fs.utimesSync(file, later, later);
	const linked = f.task("linked");
	fs.symlinkSync(tracked.dir, path.join(linked.dir, "external"), "junction");
	const hardlink = f.task("hardlink");
	fs.linkSync(path.join(tracked.dir, "output.txt"), path.join(hardlink.dir, "hardlink.txt"));
	const plan = f.report("plan");
	assert.equal(plan.planId, null, JSON.stringify(plan));
	const entries = Object.fromEntries(plan.roots[0].candidates.map((task) => [task.taskId, task.decision]));
	for (const { taskId } of [tracked, protectedTask, changed, linked, hardlink]) assert.equal(entries[taskId], "keep");
	assert.equal(f.run("apply", "--plan", "0".repeat(64)).status, 1);
	assert.ok(fs.existsSync(path.join(tracked.dir, "output.txt")));
});

test("an already-reviewed plan is invalidated by a newly tracked artifact", (t) => {
	const f = fixture(t);
	const expired = f.task("expired");
	const { planId } = f.report("plan");
	assert.ok(planId);
	f.git("add", "-f", path.relative(f.project, path.join(expired.dir, "output.txt")));
	assert.equal(f.run("apply", "--plan", planId).status, 1);
	assert.ok(fs.existsSync(expired.dir));
});

test("an already-reviewed plan cannot remove a replacement directory", (t) => {
	const f = fixture(t);
	const expired = f.task("expired");
	const { planId } = f.report("plan");
	assert.ok(planId);
	const moved = path.join(f.project, "old-task");
	fs.renameSync(expired.dir, moved);
	const replacement = f.task("expired");
	assert.equal(f.run("apply", "--plan", planId).status, 1);
	assert.ok(fs.existsSync(replacement.dir));
	assert.ok(fs.existsSync(moved));
});

test("a forged one-day TTL cannot authorize cleanup", (t) => {
	const f = fixture(t);
	const forged = f.task("forged", { expiresAt: "2020-01-03T00:00:00.000Z" });
	const { roots, planId } = f.report("plan");
	assert.equal(planId, null);
	assert.equal(roots[0].candidates[0].blocker, "invalid-marker");
	assert.ok(fs.existsSync(forged.dir));
});

test("browser short-temp residue invalidates the plan and both directories are preserved", (t) => {
	const f = fixture(t, "use-agent-browser");
	const task = f.task("browser", { expiresAt: "2020-01-09T00:00:00.000Z" });
	const { planId } = f.report("plan");
	assert.ok(planId);
	const sidecar = path.join(f.root, ".tmp-" + task.taskId.slice(-16));
	fs.mkdirSync(sidecar);
	fs.writeFileSync(path.join(sidecar, "still-owned.txt"), "browser temp residue");
	assert.equal(f.run("apply", "--plan", planId).status, 1);
	const entries = f.report("audit").roots[0].candidates;
	assert.equal(entries.find(({ taskId }) => taskId === task.taskId).blocker, "browser-short-temp-present");
	assert.ok(fs.existsSync(path.join(task.dir, ".lifecycle.json")));
	assert.ok(fs.existsSync(path.join(sidecar, "still-owned.txt")));
});

test("Linux 运行登记和旧版残留都会阻断到期任务，关闭后的空目录不阻断", (t) => {
	const f = fixture(t, "use-agent-browser");
	const task = f.task("linux", { expiresAt: "2020-01-09T00:00:00.000Z" });
	const runtime = path.join(task.dir, "runtime");
	const tmp = path.join(runtime, "tmp");
	fs.mkdirSync(tmp, { recursive: true });
	const marker = path.join(task.dir, ".lifecycle.json");
	const raw = fs.readFileSync(marker);
	fs.writeFileSync(marker, raw);
	const { planId } = f.report("plan");
	assert.ok(planId);
	const claim = path.join(runtime, "linux-runtime.json");
	fs.writeFileSync(claim, "{}");
	assert.equal(f.report("audit").roots[0].candidates[0].blocker, "linux-runtime-present");
	assert.equal(f.run("apply", "--plan", planId).status, 1);
	assert.ok(fs.existsSync(claim));
	fs.unlinkSync(claim);
	const sentinel = path.join(tmp, "agent-browser-chrome-residue");
	fs.writeFileSync(sentinel, "keep");
	assert.equal(f.report("audit").roots[0].candidates[0].blocker, "browser-temp-residue");
	assert.equal(f.report("plan").planId, null);
	assert.equal(fs.readFileSync(sentinel, "utf8"), "keep");
});

test("another process referring to a task prevents deletion", async (t) => {
	const f = fixture(t);
	const expired = f.task("busy");
	const child = spawn(process.execPath, ["-e", "console.log('ready');setInterval(()=>{},1000)", expired.dir], {
		cwd: expired.dir,
		stdio: ["ignore", "pipe", "inherit"],
	});
	try {
		await once(child.stdout, "data");
		const plan = f.report("plan");
		assert.equal(plan.planId, null);
		assert.equal(plan.roots[0].candidates[0].blocker, "in-use");
	} finally {
		if (child.exitCode === null && child.signalCode === null) {
			const exited = once(child, "exit");
			child.kill();
			await exited;
		}
	}
});

test("both producer scripts write lifecycle markers accepted by the cleaner", (t) => {
	const { project, root } = fixture(t);
	fs.unlinkSync(path.join(root, ".gitignore"));
	fs.rmdirSync(root);
	const producerScripts = [
		"ai-plugins/dev-skills/skills/use-agent-browser/scripts/artifact-marker.mjs",
		"ai-plugins/common-tools/skills/use-other-model/scripts/artifact-marker.mjs",
	];
	const directories = [];
	for (const producerScript of producerScripts) {
		const markerScript = fileURLToPath(new URL("../../" + producerScript, import.meta.url));
		function marker(mode, ...args) {
			const result = spawnSync(process.execPath, [markerScript, mode, "--project", project, ...args], {
				cwd: project,
				encoding: "utf8",
			});
			assert.equal(result.status, 0, result.stderr);
			return JSON.parse(result.stdout);
		}
		const { dir, taskId } = marker("create", "--slug", "round-trip");
		directories.push(dir);
		fs.writeFileSync(path.join(dir, "evidence.txt"), "task output");
		marker("finish", "--task", taskId, "--state", "completed");
	}
	// Advance only the cleaner process's clock; preserve on-disk producer timestamps.
	const clock = "data:text/javascript," + encodeURIComponent("Date.now = () => 4102444800000");
	function cleaner(...args) {
		const result = spawnSync(process.execPath, ["--import", clock, script, ...args, "--project", project], {
			cwd: project,
			encoding: "utf8",
		});
		assert.equal(result.status, 0, result.stderr);
		return JSON.parse(result.stdout);
	}
	const plan = cleaner("plan");
	assert.ok(plan.planId, JSON.stringify(plan));
	assert.deepEqual(cleaner("apply", "--plan", plan.planId).removed, directories);
});
