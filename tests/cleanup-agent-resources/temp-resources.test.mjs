import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(
	new URL("../../ai-plugins/common-tools/skills/cleanup-agent-resources/scripts/temp-resources.mjs", import.meta.url),
);
function invoke(t, ...args) {
	const fixture = fs.mkdtempDisposableSync(path.join(fs.realpathSync(tmpdir()), "cleanup-test-"));
	t.after(() => fixture.remove());
	const env = { ...process.env, TEMP: fixture.path, TMP: fixture.path, TMPDIR: fixture.path };
	const r = spawnSync(process.execPath, [cli, ...args], { env, encoding: "utf8", timeout: 25000 });
	assert.ok(r.stdout, r.error?.message || r.stderr);
	return { ...JSON.parse(r.stdout), status: r.status };
}
function run(t, code) {
	return invoke(t, "run", "--disposable", "--", process.execPath, "-e", "const fs=require('node:fs');" + code);
}
test("一次性任务成功且没有残留使用者才移除", (t) => {
	const r = run(t, "fs.mkdirSync('build');fs.writeFileSync('build/result','ok')");
	assert.equal(r.status, 0, JSON.stringify(r));
	assert.equal(r.decision, "removed");
	assert.equal(fs.existsSync(r.dir), false);
});
test("失败保留证据并返回原始退出码", (t) => {
	const r = run(t, "fs.writeFileSync('trace','ok');process.exit(7)");
	assert.equal(r.status, 7);
	assert.equal(fs.readFileSync(path.join(r.dir, "trace"), "utf8"), "ok");
});
for (const f of [".git", ".env.local", "private.key", "data.db", ".agent-keep"])
	test("保留 " + f, (t) => {
		const r = run(t, "fs.writeFileSync('" + f + "','keep')");
		assert.equal(r.status, 2);
		assert.ok(r.blockers.includes("protected-data"));
		assert.ok(fs.existsSync(path.join(r.dir, f)));
	});
test("外部目录链接不遍历、不删除", (t) => {
	const ext = fs.mkdtempDisposableSync(path.join(tmpdir(), "link-sentinel-"));
	t.after(() => ext.remove());
	fs.writeFileSync(path.join(ext.path, "sentinel"), "safe");
	const r = run(t, "fs.symlinkSync(" + JSON.stringify(ext.path) + ",'external','junction')");
	assert.equal(r.entries, 1);
	assert.equal(r.links, 1);
	assert.equal(r.status, 2);
	assert.equal(fs.readFileSync(path.join(ext.path, "sentinel"), "utf8"), "safe");
});
test("历史路径只读且不可通过 apply 或标记授权删除", (t) => {
	const r = run(t, "fs.writeFileSync('.agent-resource.json','{}');process.exit(1)");
	const a = invoke(t, "audit", r.dir);
	assert.equal(a.decision, "audit-only");
	assert.equal(a.entries, 1);
	for (const args of [
		["audit", r.dir, "--apply"],
		["run", r.dir],
		["delete", r.dir],
		["audit", "."],
		["audit", path.parse(r.dir).root],
	])
		assert.equal(invoke(t, ...args).status, 2);
	assert.ok(fs.existsSync(r.dir));
});
test("大文件按逻辑容量报警", (t) => {
	const r = run(t, "fs.closeSync(fs.openSync('large','w'));fs.truncateSync('large',524288000);process.exit(1)");
	const a = invoke(t, "audit", r.dir);
	assert.equal(a.large, true);
	assert.equal(a.logicalBytes, 524288000);
});
test("同路径目录被替换时保留新对象", { skip: process.platform === "win32" }, (t) => {
	const r = run(t, "const here=process.cwd();process.chdir('..');fs.renameSync(here,here+'-old');fs.mkdirSync(here)");
	assert.equal(r.status, 2);
	assert.ok(r.blockers.includes("changed-root"));
	assert.ok(fs.existsSync(r.dir));
});
