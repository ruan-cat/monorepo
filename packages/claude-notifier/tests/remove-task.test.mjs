import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("导入不删除任务，直接执行只删除目标并拒绝损坏的状态", (t) => {
	const cwd = realpathSync(mkdtempSync(join(tmpdir(), "notifier 任务-")));
	t.after(() => rmSync(cwd, { recursive: true, force: true }));
	const file = join(cwd, ".claude-notifier-timer.json");
	const script = new URL("../src/scripts/remove-task.ts", import.meta.url);
	const run = (...args) =>
		spawnSync(process.execPath, ["--import", import.meta.resolve("vite-plus/register"), ...args], {
			cwd,
			env: {
				PATH: process.env.PATH,
				SystemRoot: process.env.SystemRoot,
				TEMP: cwd,
				TMP: cwd,
				TMPDIR: cwd,
				HOME: cwd,
				USERPROFILE: cwd,
			},
			encoding: "utf8",
		});

	const task = { cwd, addedTime: "", startTime: "", lastCheckTime: "", triggeredIndexes: [] };
	const other = join(cwd, "second");
	const second = { ...task, cwd: other };
	const initial = JSON.stringify({ tasks: { [cwd]: task, [other]: second } });
	writeFileSync(file, initial);
	const imported = run(
		"--input-type=module",
		"-e",
		`import { tmpdir } from "node:os";
		if (tmpdir() !== process.cwd()) throw Error("临时目录未隔离");
		await import(${JSON.stringify(script.href)});
		console.log("returned");`,
	);
	assert.equal(imported.status, 0, imported.stderr);
	assert.equal(imported.stdout.trim(), "returned");
	assert.equal(readFileSync(file, "utf8"), initial);

	const cli = fileURLToPath(script);
	assert.equal(run(cli, join(cwd, "other")).status, 0);
	assert.equal(readFileSync(file, "utf8"), initial);
	assert.equal(run(cli).status, 0);
	assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), { tasks: { [other]: second } });
	assert.equal(run(cli, other).status, 0);
	assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), { tasks: {} });

	writeFileSync(file, '{"tasks":[]}');
	assert.equal(run(cli).status, 1);
	assert.equal(readFileSync(file, "utf8"), '{"tasks":[]}');
});
