import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { linkSync, mkdtempSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { tsImport } from "tsx/esm/api";

const script = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/git-commit/scripts/inspect.mjs");

function fixture(t) {
	const root = mkdtempSync(join(tmpdir(), "git-inspect-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
	const git = (...args) => execFileSync("git", args, { cwd: root, env: cleanEnv, encoding: "utf8" }).trim();
	const write = (name, body) => writeFileSync(join(root, name), body);
	const inspect = (args = [], options = {}) => {
		const { target = root, env = process.env } = options;
		const result = spawnSync(process.execPath, [script, "--target", target, ...args], { encoding: "utf8", env });
		assert.ifError(result.error);
		return { code: result.status, report: result.stdout && JSON.parse(result.stdout), stderr: result.stderr };
	};
	git("init", "--quiet", "-b", "main");
	git("config", "core.autocrlf", "false");
	git("config", "user.name", "Fixture");
	git("config", "user.email", "fixture@example.invalid");
	return { root, git, write, inspect, cleanEnv };
}

function baseline(git) {
	const tree = git("write-tree");
	const head = git("commit-tree", tree, "-m", "Fixture");
	git("update-ref", "HEAD", head);
	return head;
}

test("reports unborn branch and exact staged paths without rewriting the index", (t) => {
	const { root, git, write, inspect } = fixture(t);
	write("在 暂存区.txt", "staged\n");
	git("add", "--", "在 暂存区.txt");
	write("在 暂存区.txt", "unstaged\n");
	mkdirSync(join(root, "新 目录"));
	write("新 目录/还 没有暂存.txt", "untracked\n");

	const index = join(root, ".git", "index");
	const before = { bytes: readFileSync(index), mtime: statSync(index).mtimeMs };
	const { code, report } = inspect(["--expect", "在 暂存区.txt"], { target: join(root, "新 目录") });
	assert.equal(code, 0);
	assert.equal(report.branch, "main");
	assert.equal(report.head, null);
	assert.deepEqual(report.staged, [{ path: "在 暂存区.txt", status: "A" }]);
	assert.deepEqual(report.unstaged, [{ path: "在 暂存区.txt", status: "M" }]);
	assert.deepEqual(report.untracked, ["新 目录/还 没有暂存.txt"]);
	assert.deepEqual(report.conflicts, []);
	assert.deepEqual(report.expectation, { missing: [], unexpected: [] });
	assert.deepEqual({ bytes: readFileSync(index), mtime: statSync(index).mtimeMs }, before);
});

test("requires both sides of a staged rename and rejects missing and extra paths", (t) => {
	const { root, git, write, inspect } = fixture(t);
	write("旧 名称.txt", "rename fixture\n");
	write("其他变更.txt", "original\n");
	git("add", "--all");
	const head = baseline(git);
	renameSync(join(root, "旧 名称.txt"), join(root, "新 名称.txt"));
	write("其他变更.txt", "changed\n");
	git("add", "--all");

	const mismatch = inspect(["--expect", "新 名称.txt", "--expect", "缺失.txt"]);
	assert.equal(mismatch.code, 1);
	assert.equal(mismatch.report.head, head);
	assert.deepEqual(
		mismatch.report.staged.find(({ status }) => status === "R"),
		{
			path: "新 名称.txt",
			status: "R",
			originalPath: "旧 名称.txt",
		},
	);
	assert.deepEqual(mismatch.report.expectation.missing, ["缺失.txt"]);
	assert.deepEqual(new Set(mismatch.report.expectation.unexpected), new Set(["旧 名称.txt", "其他变更.txt"]));
	assert.equal(inspect(["--expect", "旧 名称.txt", "--expect", "新 名称.txt", "--expect", "其他变更.txt"]).code, 0);
	assert.equal(inspect(["--expect", "../仓库外.txt"]).code, 2);
	assert.equal(inspect(["--expect", "D:/仓库外.txt"]).code, process.platform === "win32" ? 2 : 1);
});

test("reports detached HEAD and rejects unresolved merge entries even without expectations", (t) => {
	const { git, write, inspect, cleanEnv } = fixture(t);
	write("冲突.txt", "original\n");
	git("add", "--all");
	const head = baseline(git);
	git("update-ref", "--no-deref", "HEAD", head);
	const oldBlob = git("rev-parse", "HEAD:冲突.txt");
	write("冲突.txt", "changed\n");
	const newBlob = git("hash-object", "-w", "冲突.txt");
	execFileSync("git", ["update-index", "-z", "--index-info"], {
		cwd: git("rev-parse", "--show-toplevel"),
		env: cleanEnv,
		input: [
			`0 ${"0".repeat(oldBlob.length)}\t冲突.txt`,
			`100644 ${oldBlob} 1\t冲突.txt`,
			`100644 ${oldBlob} 2\t冲突.txt`,
			`100644 ${newBlob} 3\t冲突.txt`,
			"",
		].join("\0"),
	});

	const { code, report } = inspect();
	assert.equal(code, 1);
	assert.equal(report.branch, null);
	assert.equal(report.head, head);
	assert.deepEqual(report.conflicts, [{ path: "冲突.txt", status: "UU" }]);
	assert.deepEqual(report.staged, []);
	assert.deepEqual(report.unstaged, []);
});

test("uses the target repository and its index despite inherited Git overrides", (t) => {
	const { root, git, write, inspect } = fixture(t);
	write("本仓库.txt", "staged\n");
	git("add", "--all");
	const elsewhere = fixture(t);
	const { code, report } = inspect(["--expect", "本仓库.txt"], {
		env: {
			...process.env,
			GIT_DIR: join(elsewhere.root, ".git"),
			GIT_WORK_TREE: elsewhere.root,
			GIT_INDEX_FILE: join(root, ".git", "other-index"),
		},
	});
	assert.equal(code, 0);
	assert.deepEqual(report.staged, [{ path: "本仓库.txt", status: "A" }]);
});

test("显式同仓索引只读核对重命名双边，保留默认索引和部分暂存", (t) => {
	const { root, git, write, inspect, cleanEnv } = fixture(t);
	write("旧 名.txt", "original\n");
	git("add", "--", "旧 名.txt");
	const head = baseline(git);
	write("其他工作.txt", "staged by someone else\n");
	git("add", "--", "其他工作.txt");
	const index = join(root, ".git", "index");
	const temp = join(root, ".git", "任务 index");
	const env = { ...cleanEnv, GIT_INDEX_FILE: temp };
	const alternate = (...args) => execFileSync("git", args, { cwd: root, env, encoding: "utf8" });
	alternate("read-tree", "HEAD");
	renameSync(join(root, "旧 名.txt"), join(root, "新 名.txt"));
	alternate("add", "--", "旧 名.txt", "新 名.txt");
	write("新 名.txt", "not staged\n");
	const before = [readFileSync(index), readFileSync(temp)];
	const flags = ["--index-file", temp, "--expect-head", head, "--expect", "新 名.txt"];
	const selected = inspect([...flags, "--expect", "旧 名.txt"], { env });
	assert.equal(selected.code, 0, selected.stderr);
	assert.deepEqual(selected.report.staged, [{ path: "新 名.txt", status: "R", originalPath: "旧 名.txt" }]);
	assert.deepEqual(selected.report.unstaged, [{ path: "新 名.txt", status: "M" }]);
	const partial = inspect(flags, { env });
	assert.equal(partial.code, 1);
	assert.deepEqual(partial.report.expectation, { missing: [], unexpected: ["旧 名.txt"] });
	const plan = join(root, ".git", "plan.json");
	const packet = JSON.parse(
		readFileSync(join(script, "../../SKILL.md"), "utf8").match(/```json\s+([\s\S]*?)\s*```/)[1],
	);
	packet.allowedPaths = packet.groups[0].files = ["新 名.txt", "旧 名.txt"];
	writeFileSync(plan, JSON.stringify(packet));
	const planFlags = ["--index-file", temp, "--expect-head", head, "--plan", plan, "--group", "1"];
	assert.equal(inspect(planFlags, { env }).code, 0);
	packet.exclude = ["旧 名.txt"];
	writeFileSync(plan, JSON.stringify(packet));
	assert.equal(inspect(planFlags, { env }).code, 2);
	assert.equal(inspect(["--expect", "其他工作.txt"], { env }).code, 0);
	assert.deepEqual([readFileSync(index), readFileSync(temp)], before);
});

test("显式索引拒绝外仓、链接、缺失或环境不一致，不回显路径和私有内容", (t) => {
	const { root, git, write, inspect, cleanEnv } = fixture(t);
	const other = fixture(t);
	other.write("private-file", "private-content");
	other.git("add", "--", "private-file");
	const foreign = join(other.root, ".git", "index");
	const linked = join(root, ".git", "linked");
	linkSync(foreign, linked);
	const copied = join(root, ".git", "copied");
	writeFileSync(copied, readFileSync(foreign));
	const corrupt = join(root, ".git", "corrupt");
	writeFileSync(corrupt, "invalid");
	write("target", "mine");
	git("add", "--", "target");
	const local = join(root, ".git", "candidate");
	const env = { ...cleanEnv, GIT_INDEX_FILE: local };
	execFileSync("git", ["read-tree", "--empty"], { cwd: root, env });
	const run = (path, inherited) =>
		inspect(["--index-file", path, "--expect-head", "unborn"], { env: { ...cleanEnv, GIT_INDEX_FILE: inherited } });
	for (const [path, inherited] of [
		[foreign, foreign],
		[linked, linked],
		[copied, copied],
		[corrupt, corrupt],
		[local, foreign],
		[local, undefined],
		[join(root, ".git", "missing"), join(root, ".git", "missing")],
		[".git/candidate", ".git/candidate"],
	]) {
		const result = run(path, inherited);
		assert.equal(result.code, 2);
		assert.equal(result.report, "");
		assert.match(result.stderr, /索引/);
		assert.doesNotMatch(result.stderr, /git-inspect-|private-file|private-content/);
	}
	assert.equal(run(local, local).code, 0);
	assert.equal(inspect(["--index-file", local], { env }).code, 2);
	assert.equal(
		inspect(["--index-file", local, "--expect-head", "unborn"], { env: { ...env, GIT_DIR: join(other.root, ".git") } })
			.code,
		2,
	);
	assert.equal(inspect(["--expect", "target"], { env }).code, 0);
});

test("HEAD 必须与审阅时的完整哈希或未出生状态一致", (t) => {
	const { git, write, inspect } = fixture(t);
	write("a", "a\n");
	git("add", "--", "a");
	assert.equal(inspect(["--expect-head", "unborn"]).code, 0);
	const head = baseline(git);
	assert.equal(inspect(["--expect-head", "unborn"]).code, 1);
	assert.equal(inspect(["--expect-head", head]).code, 0);
	assert.equal(inspect(["--expect-head", "HEAD"]).code, 2);
	const next = git("commit-tree", git("write-tree"), "-p", head, "-m", "same files");
	git("update-ref", "HEAD", next);
	const result = inspect(["--expect-head", head]);
	assert.equal(result.code, 1);
	assert.match(result.stderr, /HEAD/);
});

test("分发快照与共享包的所有 type / emoji 一一对应", async () => {
	const readTypes = async (path) => {
		const { commitTypes } = await tsImport(path, import.meta.url);
		const pairs = commitTypes.map(({ type, emoji }) => [type, emoji]);
		assert.ok(pairs.length >= 18);
		assert.equal(new Map(pairs).size, pairs.length);
		return new Map(pairs);
	};
	assert.deepEqual(
		await readTypes("../../ai-plugins/common-tools/skills/git-commit/references/commit-types.ts"),
		await readTypes("../../configs-package/commitlint-config/src/commit-types.ts"),
	);
});

test("委托可读的主入口按顺序保留完整十步，暂存和提交均有停止点", () => {
	const text = readFileSync(join(script, "../../SKILL.md"), "utf8");
	const body = text.split("## 工作流程（清单）")[1].split("## 最小有效校验矩阵")[0];
	const steps = [...body.matchAll(/^(\d+)\. \*\*(.+?)\*\*/gm)];
	assert.deepEqual(
		steps.map(([, number]) => Number(number)),
		[1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
	);
	const gates = [
		/暂存区/,
		/提交边界/,
		/仅暂存/,
		/审查/,
		/描述/,
		/编写/,
		/预校验/,
		/相关验证/,
		/Assisted-by/,
		/下一个提交/,
	];
	for (const [i, step] of steps.entries()) assert.match(step[2], gates[i]);
	assert.match(text, /仅暂存[^\n]+停止/);
	assert.match(text, /只拟文案[^\n]+不得写消息文件/);
	assert.ok(body.indexOf("git diff --cached") < body.indexOf("commitlint --edit"));
	assert.ok(body.indexOf("commitlint --edit") < body.indexOf("git commit -F", steps[8].index));
});
