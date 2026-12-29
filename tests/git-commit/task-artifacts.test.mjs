import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, existsSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import {
	reserve as beforeWrite,
	capture,
	preview as inspectFiles,
	removeRecorded,
} from "../../ai-plugins/common-tools/skills/cleanup-agent-resources/scripts/owned-artifacts.mjs";

const entry = resolve(
	import.meta.dirname,
	"../../ai-plugins/common-tools/skills/git-worktree/scripts/task-worktree.mjs",
);

function setup(t) {
	const dir = mkdtempSync(join(tmpdir(), "task-artifacts-"));
	const root = join(dir, "repo");
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe" }).trim();
	git(dir, "init", "-b", "dev", root);
	git(root, "config", "user.name", "Test");
	git(root, "config", "user.email", "test@example.invalid");
	writeFileSync(join(root, ".gitignore"), "node_modules/\n");
	mkdirSync(join(root, "tests"));
	writeFileSync(join(root, "tests", "keep"), "keep");
	git(root, "add", ".");
	git(root, "commit", "-m", "base");
	const base = git(root, "rev-parse", "HEAD");
	const call = (...args) => {
		const p = spawnSync(process.execPath, [entry, ...args], {
			cwd: root,
			encoding: "utf8",
			env: { ...process.env, CODEX_THREAD_ID: "00000000-0000-4000-8000-000000000001" },
		});
		assert.ok(p.stdout, p.stderr);
		return { code: p.status, ...JSON.parse(p.stdout) };
	};
	const w = call("start", "--target", "dev", "--label", "artifacts");
	assert.equal(w.status, "STARTED", JSON.stringify(w));
	const args = ["--task", w.task, "--tip", base];
	const external = join(dir, "external");
	mkdirSync(external);
	writeFileSync(join(external, "keep"), "external");
	const reserve = () => call("artifacts", ...args, "--before", "node_modules", "--before", "tests/node_modules");
	const record = () =>
		call(
			"artifacts",
			...args,
			"--record",
			"node_modules/vitest",
			"--record",
			"tests/node_modules/.vite/vitest/abc/results.json",
			"--record",
			"node_modules/.vite-temp",
			"--record",
			"tests/node_modules/.vite-temp",
		);
	const create = () => {
		mkdirSync(join(w.path, "node_modules"), { recursive: true });
		symlinkSync(external, join(w.path, "node_modules", "vitest"), "junction");
		const result = join(w.path, "tests/node_modules/.vite/vitest/abc/results.json");
		mkdirSync(dirname(result), { recursive: true });
		writeFileSync(result, "{}");
		mkdirSync(join(w.path, "node_modules/.vite-temp"));
		mkdirSync(join(w.path, "tests/node_modules/.vite-temp"));
		return result;
	};
	const wrap = () => call("wrap", ...args);
	return { root, git, base, w, call, reserve, record, create, wrap, external };
}

test("产物预览只读，登记后回收本任务产物并保留外部链接目标", (t) => {
	const { w, call, base, reserve, record, create, wrap, external } = setup(t);
	const preview = call("artifacts", "--task", w.task, "--tip", base);
	assert.equal(preview.status, "ARTIFACT_PREVIEW", JSON.stringify(preview));
	assert.equal(reserve().status, "ARTIFACT_RESERVED");
	create();
	assert.equal(record().status, "ARTIFACT_RECORDED");
	const done = wrap();
	assert.equal(done.status, "COMPLETED", JSON.stringify(done));
	assert.ok(done.clearedArtifacts[0].cleared.includes("tests/node_modules"));
	assert.deepEqual(JSON.parse(readFileSync(done.completionReceipt, "utf8")).clearedArtifacts, done.clearedArtifacts);
	assert.equal(existsSync(w.path), false);
	assert.equal(readFileSync(join(external, "keep"), "utf8"), "external");
});

test("预存内容和未登记的忽略数据受到保护", (t) => {
	const { w, reserve, wrap } = setup(t);
	mkdirSync(join(w.path, "node_modules"));
	writeFileSync(join(w.path, "node_modules", ".env"), "keep");
	assert.notEqual(reserve().status, "ARTIFACT_RESERVED");
	assert.notEqual(wrap().status, "COMPLETED");
	assert.equal(readFileSync(join(w.path, "node_modules", ".env"), "utf8"), "keep");
});

for (const change of ["改写缓存", "混入环境文件", "混入陌生数据", "替换链接"]) {
	test("登记后" + change + "时保留现场", (t) => {
		const { w, reserve, record, create, wrap, external } = setup(t);
		assert.equal(reserve().status, "ARTIFACT_RESERVED");
		const result = create();
		assert.equal(record().status, "ARTIFACT_RECORDED");
		let protectedPath;
		if (change === "改写缓存") {
			protectedPath = result;
			writeFileSync(result, "changed");
		} else if (change === "替换链接") {
			protectedPath = join(w.path, "node_modules/vitest/keep");
			rmSync(join(w.path, "node_modules/vitest"));
			const other = join(dirname(external), "other");
			mkdirSync(other);
			writeFileSync(join(other, "keep"), "other");
			symlinkSync(other, join(w.path, "node_modules/vitest"), "junction");
		} else {
			protectedPath = join(w.path, "node_modules", change === "混入环境文件" ? ".env" : "unknown.txt");
			writeFileSync(protectedPath, "keep");
		}
		assert.notEqual(wrap().status, "COMPLETED");
		assert.equal(existsSync(w.path), true);
		assert.equal(existsSync(protectedPath), true);
		assert.equal(readFileSync(join(external, "keep"), "utf8"), "external");
	});
}

test("未交付提交不能借产物登记回收", (t) => {
	const { w, git, reserve, record, create, call } = setup(t);
	assert.equal(reserve().status, "ARTIFACT_RESERVED");
	create();
	assert.equal(record().status, "ARTIFACT_RECORDED");
	writeFileSync(join(w.path, "unmerged"), "unique");
	git(w.path, "add", "unmerged");
	git(w.path, "commit", "-m", "unmerged");
	const tip = git(w.path, "rev-parse", "HEAD");
	assert.notEqual(call("wrap", "--task", w.task, "--tip", tip).status, "COMPLETED");
	assert.equal(readFileSync(join(w.path, "unmerged"), "utf8"), "unique");
});

test("手动移除一项后仅续办剩余产物", (t) => {
	const { w, reserve, record, create, wrap, external } = setup(t);
	assert.equal(reserve().status, "ARTIFACT_RESERVED");
	create();
	assert.equal(record().status, "ARTIFACT_RECORDED");
	rmSync(join(w.path, "node_modules/vitest"));
	assert.equal(wrap().status, "COMPLETED");
	assert.equal(existsSync(w.path), false);
	assert.equal(readFileSync(join(external, "keep"), "utf8"), "external");
});

test("落盘中断后拒删重现路径，恢复时不触碰替代文件", (t) => {
	const dir = mkdtempSync(join(tmpdir(), "artifacts-retry-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const reservations = beforeWrite(dir, ["cache"]);
	mkdirSync(join(dir, "cache"));
	const file = join(dir, "cache", "one.json");
	writeFileSync(file, "one");
	const plan = { reservations, entries: capture(dir, reservations, ["cache/one.json"]) };
	assert.throws(
		() =>
			removeRecorded(dir, plan, () => {
				throw Error("interrupt");
			}),
		/interrupt/,
	);
	assert.equal(existsSync(file), false);
	writeFileSync(file, "new");
	assert.throws(() => removeRecorded(dir, plan, () => {}));
	assert.equal(readFileSync(file, "utf8"), "new");
	rmSync(file);
	removeRecorded(dir, plan, () => {});
	assert.deepEqual(inspectFiles(dir, plan), []);
});

test("路径、身份、预存报告和共享链接目标不可越界", (t) => {
	const dir = mkdtempSync(join(tmpdir(), "artifacts-safe-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	for (const path of ["..", "../other", "/tmp", "C:/bad", ".git", ".env.local", "reports", "store", "a\\b"])
		assert.throws(() => beforeWrite(dir, [path]));
	const reservations = beforeWrite(dir, ["cache"]);
	mkdirSync(join(dir, "shared"));
	writeFileSync(join(dir, "shared", "data"), "external");
	symlinkSync(join(dir, "shared"), join(dir, "cache"), "junction");
	assert.throws(() => capture(dir, reservations, ["cache/data"]));
	assert.equal(readFileSync(join(dir, "shared", "data"), "utf8"), "external");
});
