import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { run, taskEnv } from "../../ai-plugins/common-tools/skills/use-pnpm/scripts/worktree-pnpm.mjs";

test("版本分流只影响子进程，不覆盖明确选择的项目布局", () => {
	const parent = Object.freeze({ PATH: "keep", pnpm_config_verify_deps_before_run: "install" });
	const env = taskEnv("12.4.1", parent);
	assert.equal(env.PNPM_CONFIG_VIRTUAL_STORE_TYPE, "global");
	assert.equal(env.PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN, "false");
	assert.equal(env.PATH, "keep");
	assert.equal(parent.pnpm_config_verify_deps_before_run, "install");
	assert.equal(taskEnv("11.5.0", parent).PNPM_CONFIG_ENABLE_GLOBAL_VIRTUAL_STORE, "true");
	assert.throws(() => taskEnv("10.0.0", parent), /旧项目/);
	assert.throws(() => taskEnv("12.4.1", { PNPM_CONFIG_VIRTUAL_STORE_TYPE: "project" }), /其他布局/);
});

test("主检出不调用 pnpm，任务根透传参数、布局和退出码且不写配置", (t) => {
	const initial = process.cwd();
	const root = mkdtempSync(join(tmpdir(), "worktree pnpm "));
	const main = join(root, "main");
	const linked = join(root, "linked");
	t.after(() => {
		process.chdir(initial);
		rmSync(root, { recursive: true, force: true });
	});
	const git = (...args) => execFileSync("git", args, { stdio: "pipe" });
	git("init", "--quiet", "--template=", main);
	process.chdir(main);
	writeFileSync("package.json", '{"packageManager":"pnpm@12.4.1"}');
	writeFileSync("pnpm-lock.yaml", "lockfileVersion: '9.0'\n");
	git("add", "package.json", "pnpm-lock.yaml");
	git(
		"-c",
		"user.name=Test",
		"-c",
		"user.email=test@example.invalid",
		"-c",
		"commit.gpgSign=false",
		"-c",
		"core.hooksPath=.git/hooks",
		"commit",
		"-m",
		"fixture",
	);
	const calls = [];
	function invoke(args, env) {
		calls.push([args, env.PNPM_CONFIG_VIRTUAL_STORE_TYPE]);
		return args[0] === "--version" ? { status: 0, stdout: "12.4.1" } : { status: 7 };
	}
	assert.throws(() => run(["install"], invoke), /主检出/);
	git("worktree", "add", "--detach", linked, "HEAD");
	process.chdir(linked);
	for (const args of [
		["config", "set"],
		["install", "-g"],
		["install", "--dir", ".."],
	])
		assert.throws(() => run(args, invoke), /当前任务/);
	writeFileSync("pnpm-workspace.yaml", "nodeLinker: hoisted\n");
	assert.throws(() => run(["install"], invoke), /显式依赖布局/);
	rmSync("pnpm-workspace.yaml");
	assert.equal(calls.length, 0);
	const args = ["install", "--frozen-lockfile", "--filter", "my project"];
	assert.equal(run(args, invoke), 7);
	assert.deepEqual(calls.at(-1), [args, "global"]);
	assert.equal(git("status", "--porcelain").length, 0);
	assert.equal(existsSync("node_modules"), false);
});
