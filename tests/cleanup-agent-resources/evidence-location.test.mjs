import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
	new URL(
		"../../ai-plugins/common-tools/skills/cleanup-agent-resources/scripts/project-artifacts.mjs",
		import.meta.url,
	),
);
const day = 86400000;

function fixture(t) {
	const temp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "evidence-location-"));
	t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
	const main = path.join(temp, "main");
	const linked = path.join(temp, "linked");
	fs.mkdirSync(main);
	function git(...args) {
		const result = spawnSync("git", ["-C", main, "-c", "core.hooksPath=" + path.join(temp, "no-hooks"), ...args], {
			encoding: "utf8",
			env: {
				...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key))),
				GIT_CONFIG_NOSYSTEM: "1",
				GIT_CONFIG_GLOBAL: path.join(temp, "no-config"),
			},
		});
		assert.equal(result.status, 0, result.stderr);
	}
	git("init");
	git(
		"-c",
		"user.name=Fixture",
		"-c",
		"user.email=fixture@example.invalid",
		"-c",
		"commit.gpgsign=false",
		"commit",
		"--allow-empty",
		"-m",
		"fixture",
	);
	git("worktree", "add", "--detach", linked, "HEAD");
	function task(project, slug, expired, marked = true) {
		const root = path.join(project, ".use-other-model");
		fs.mkdirSync(root, { recursive: true });
		fs.writeFileSync(path.join(root, ".gitignore"), "*\n");
		const finished = Date.now() - (expired ? 40 : 1) * day;
		const createdAt = new Date(finished - day).toISOString();
		const taskId = `task-${createdAt.slice(0, 10).replaceAll("-", "")}-${slug}-1234567890abcdef`;
		const dir = path.join(root, taskId);
		fs.mkdirSync(dir);
		fs.writeFileSync(path.join(dir, "output.txt"), slug);
		if (marked)
			fs.writeFileSync(
				path.join(dir, ".lifecycle.json"),
				JSON.stringify({
					schemaVersion: 1,
					producer: "use-other-model",
					taskId,
					state: "completed",
					createdAt,
					finishedAt: new Date(finished).toISOString(),
					expiresAt: new Date(finished + 30 * day).toISOString(),
				}),
			);
		return { dir, taskId };
	}
	function run(mode, project, ...args) {
		return spawnSync(process.execPath, [script, mode, "--project", project, "--producer", "use-other-model", ...args], {
			cwd: temp,
			encoding: "utf8",
		});
	}
	function report(mode, project, ...args) {
		const result = run(mode, project, ...args);
		assert.equal(result.status, 0, result.stderr);
		return JSON.parse(result.stdout);
	}
	return { temp, main, linked, git, task, run, report };
}

test("linked audit separates legacy checkout evidence from unexpired main evidence without widening plans", (t) => {
	const f = fixture(t);
	const legacy = f.task(f.linked, "legacy", false, false);
	const retained = f.task(f.linked, "retained", false);
	const localExpired = f.task(f.linked, "local", true);
	const mainCurrent = f.task(f.main, "current", false);
	const mainExpired = f.task(f.main, "main-expired", true);
	const audit = f.report("audit", f.linked);
	assert.equal(audit.project, f.linked);
	assert.equal(audit.roots[0].root, path.join(f.linked, ".use-other-model"));
	assert.equal(audit.roots[0].candidates.find((x) => x.taskId === legacy.taskId).blocker, "missing-marker");
	assert.match(audit.roots[0].candidates.find((x) => x.taskId === retained.taskId).next, /原样迁移/);
	assert.equal(audit.mainCheckout.project, f.main);
	assert.equal(audit.mainCheckout.readOnly, true);
	const mainEntries = audit.mainCheckout.roots[0].candidates;
	const current = mainEntries.find((x) => x.taskId === mainCurrent.taskId);
	assert.equal(current.path, mainCurrent.dir);
	assert.equal(current.decision, "keep");
	assert.equal(current.blocker, "not-expired");
	assert.ok(Date.parse(current.expiresAt) > Date.now());
	assert.match(audit.roots[0].candidates.find((x) => x.taskId === legacy.taskId).next, /生产者/);
	assert.equal(mainEntries.find((x) => x.taskId === mainExpired.taskId).decision, "keep");
	const plan = f.report("plan", f.linked);
	assert.equal(plan.mainCheckout, undefined);
	assert.deepEqual(
		plan.roots[0].candidates.filter((x) => x.decision === "eligible").map((x) => x.taskId),
		[localExpired.taskId],
	);
	assert.deepEqual(f.report("apply", f.linked, "--plan", plan.planId).removed, [localExpired.dir]);
	assert.ok(fs.existsSync(legacy.dir) && fs.existsSync(mainCurrent.dir) && fs.existsSync(mainExpired.dir));
});

test("main checkout audit remains local and other linked checkouts are not inspected", (t) => {
	const f = fixture(t);
	const other = path.join(f.temp, "other");
	f.git("worktree", "add", "--detach", other, "HEAD");
	const otherTask = f.task(other, "other", false);
	f.task(f.main, "main", false);
	assert.equal(f.report("audit", f.main).mainCheckout, undefined);
	const browser = spawnSync(
		process.execPath,
		[script, "audit", "--project", f.linked, "--producer", "use-agent-browser"],
		{ encoding: "utf8" },
	);
	assert.equal(browser.status, 0, browser.stderr);
	assert.equal(JSON.parse(browser.stdout).mainCheckout, undefined);
	assert.ok(!JSON.stringify(f.report("audit", f.linked)).includes(otherTask.taskId));
});

test("linked audit refuses symlink roots and traversal instead of following external evidence", (t) => {
	const f = fixture(t);
	const outside = path.join(f.temp, "outside");
	fs.mkdirSync(outside);
	fs.writeFileSync(path.join(outside, "secret.txt"), "keep");
	fs.symlinkSync(outside, path.join(f.main, ".use-other-model"), "junction");
	const audit = f.report("audit", f.linked);
	assert.equal(audit.mainCheckout.roots[0].blocker, "link-or-mount");
	assert.deepEqual(audit.mainCheckout.roots[0].candidates, []);
	assert.notEqual(f.run("audit", f.linked + path.sep + "..").status, 0);
	assert.equal(fs.readFileSync(path.join(outside, "secret.txt"), "utf8"), "keep");
	const alias = path.join(f.temp, "alias");
	fs.symlinkSync(f.linked, alias, "junction");
	assert.notEqual(f.run("audit", alias).status, 0);
	const bare = path.join(f.temp, "bare.git");
	f.git("init", "--bare", bare);
	assert.notEqual(f.run("audit", bare).status, 0);
});

test("importing the usage guard has no CLI side effects and still blocks the current directory", (t) => {
	const f = fixture(t);
	const task = f.task(f.main, "busy", false);
	const moduleUrl = new URL(
		"../../ai-plugins/common-tools/skills/cleanup-agent-resources/scripts/project-artifacts.mjs",
		import.meta.url,
	).href;
	const code = `const { inspectEvidence } = await import(${JSON.stringify(moduleUrl)}); try { inspectEvidence(${JSON.stringify(f.main)}, ${JSON.stringify(task.taskId)}); process.exitCode = 2; } catch (error) { if (error.message !== "in-use") throw error; }`;
	const result = spawnSync(process.execPath, ["--input-type=module", "-e", code, "not-a-cli-argument"], {
		cwd: task.dir,
		encoding: "utf8",
	});
	assert.equal(result.status, 0, result.stderr);
	assert.equal(result.stdout, "");
	assert.equal(result.stderr, "");
});
