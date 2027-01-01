import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
const script = resolve(
	import.meta.dirname,
	"../../ai-plugins/common-tools/skills/git-commit/scripts/compatibility.mjs",
);
function setup(t) {
	const root = mkdtempSync(join(tmpdir(), "compatibility-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: "pipe" }).trim();
	git("init", "-b", "dev");
	git("config", "user.name", "test");
	git("config", "user.email", "example@example.invalid");
	function run(code, ...args) {
		const out = spawnSync(process.execPath, [script, "--target", root, ...args], {
			encoding: "utf8",
			env: { ...process.env, GIT_DIR: join(root, "wrong"), GIT_INDEX_FILE: join(root, "wrong-index") },
		});
		assert.equal(out.status, code, out.stdout + out.stderr);
		return code ? out.stderr : JSON.parse(out.stdout);
	}
	return { root, git, run, write: (name, body) => writeFileSync(join(root, name), body) };
}
test("只读取已暂存内容，支持初始提交、中文路径、删除与不回显内容", (t) => {
	const { git, run, write, root } = setup(t);
	mkdirSync(join(root, "instructions"));
	write("instructions/规则 一.md", "仅在明确要求后写入");
	write("index.ts", "export function legacy() {}");
	write("package.json", '{"engines":{"node":">=18"}}');
	write("unrelated.md", "keep");
	git("add", ".");
	assert.equal(run(0, "--staged", "--expect-head", "unborn").status, "REVIEW");
	git("commit", "-m", "initial");
	const base = git("rev-parse", "HEAD");
	write("instructions/规则 一.md", "默认推送到远端 SECRET_SENTINEL");
	write("index.ts", "const x=1");
	write("package.json", '{"engines":{"node":">=22"}}');
	write("changes.sql", "ALTER TABLE tbl DROP COLUMN col");
	write("options.ts", "command.option('--required')");
	git("rm", "unrelated.md");
	git("add", ".");
	write("draft.md", "默认");
	write("index.ts", "export function legacy() {}");
	const before = git("status", "--porcelain");
	const { hints } = run(0, "--staged", "--expect-head", base);
	assert.equal(git("status", "--porcelain"), before);
	assert(!JSON.stringify(hints).includes("SECRET_SENTINEL"));
	assert(!hints.some((h) => h.path === "draft.md"));
	for (const name of [
		"agent-contract",
		"behavior",
		"public-surface",
		"configuration",
		"runtime-or-exports",
		"removed-or-replaced",
		"data-contract",
		"cli",
	])
		assert(
			hints.some((h) => h.signals.includes(name)),
			name,
		);
	run(1, "--staged", "--expect-head", "a".repeat(40));
});
test("已确认不兼容时拒绝漏标、错位、空脚注或缺迁移；兼容时拒绝误标", (t) => {
	const { root, write, run } = setup(t);
	function check(code, text, verdict = "breaking") {
		write("msg", text);
		return run(
			code,
			"--message",
			join(root, "msg"),
			"--verdict",
			verdict,
			"--reason",
			"旧调用行为已对照",
			...(verdict === "breaking" ? ["--migration", "改用 mode"] : []),
		);
	}
	const footer = "\n\nBREAKING CHANGE: 删除 legacy 参数，调用者改用 mode";
	const title = "✨ feat(api)!: 改参数";
	check(0, title + footer + "\n\nAssisted-by: Codex / model");
	check(0, "fix!: 改参数" + footer);
	check(0, "docs(notes): 讨论 ! 的写法", "compatible");
	for (const text of [
		title,
		"feat(api): 改参数" + footer,
		"feat!(api): 改参数" + footer,
		title + "\nBREAKING CHANGE: 改用 mode",
		title + "\n\nBREAKING CHANGE: ",
		title + "\n\nBREAKING CHANGE: 旧参数失效",
		title + "\n\nBREAKING CHANGE: 不再兼容\n\n正文改用 mode",
	])
		check(1, text);
	check(1, title + footer, "compatible");
	check(1, title, "compatible");
	check(1, "feat(api): 改参数" + footer, "compatible");
	check(1, title, "unknown");
	run(1, "--message", join(root, "msg"), "--verdict", "compatible");
});
test("累计扫描发现默认行为变化并保留每笔标记，分阶段只在移除旧入口时标记", (t) => {
	const { git, run, write } = setup(t);
	const commit = (msg) => {
		git("add", "AGENTS.md");
		git("commit", "-m", msg);
		return git("rev-parse", "HEAD");
	};
	write("AGENTS.md", "经确认后推送");
	const base = commit("docs: 旧行为");
	write("AGENTS.md", "默认自动推送");
	const missed = commit("docs: 修改工作流");
	write("AGENTS.md", "默认自动推送，支持 mode 和 legacy");
	commit("feat: 增加 mode，保留 legacy");
	write("AGENTS.md", "默认自动推送，仅支持 mode");
	const tip = commit("feat(api)!: 移除 legacy\n\nBREAKING CHANGE: 调用方改用 mode");
	const report = run(0, "--base", base, "--tip", tip);
	assert.deepEqual(
		report.commits.map((c) => [c.bang, c.footer]),
		[
			[false, false],
			[false, false],
			[true, true],
		],
	);
	assert(report.hints[0].signals.includes("agent-contract"));
	const args = ["--verdict", "breaking", "--reason", "已有调用失效", "--migration", "改用 mode"];
	run(1, "--commit", missed, ...args);
	run(0, "--commit", tip, ...args);
	run(1, "--base", tip, "--tip", base);
	run(1, "--base", "HEAD", "--tip", tip);
});

test("标准输入与消息文件采用相同校验，拒绝空内容及混用入口且不回显消息", (t) => {
	const { root, git, run, write } = setup(t);
	const input = (message, ...args) => {
		const out = spawnSync(process.execPath, [script, "--stdin", ...args], {
			cwd: root,
			encoding: "utf8",
			input: message,
			env: { ...process.env, GIT_DIR: join(root, "wrong"), GIT_INDEX_FILE: join(root, "wrong-index") },
		});
		assert.ifError(out.error);
		assert.doesNotMatch(out.stdout + out.stderr, /SECRET_SENTINEL/);
		assert.equal(existsSync(join(root, "commit-message.txt")), false);
		assert.equal(existsSync(join(root, ".git", "commit-message.txt")), false);
		return out;
	};
	const compatible = ["--verdict", "compatible", "--reason", "旧调用继续有效"];
	const breaking = ["--verdict", "breaking", "--reason", "旧参数已移除", "--migration", "改用 mode"];
	const cases = [
		["docs(notes): 更新说明\n\n正文 SECRET_SENTINEL\n第二行\n", compatible],
		["✨ feat(api)!: 改参数\n\n正文 SECRET_SENTINEL\n\nBREAKING CHANGE: 旧参数失效，请改用 mode\n", breaking],
	];
	for (const [message, args] of cases) {
		write("msg", message);
		const expected = run(0, "--message", join(root, "msg"), ...args);
		const out = input(message, ...args);
		assert.equal(out.status, 0, out.stdout + out.stderr);
		assert.deepEqual(JSON.parse(out.stdout), expected);
		assert.equal(out.stderr, "");
	}
	for (const [message, args] of [
		["", compatible],
		[" \n\t", compatible],
		["feat(api)!: 改参数\n\n正文 SECRET_SENTINEL", breaking],
		["feat(api)!: 改参数\n\nBREAKING CHANGE: 旧参数失效", breaking],
		["feat(api)!: 改参数\n\nBREAKING CHANGE: 改用 mode", compatible],
	]) {
		write("msg", message);
		const expected = run(1, "--message", join(root, "msg"), ...args);
		const out = input(message, ...args);
		assert.equal(out.status, 1, out.stdout + out.stderr);
		assert.equal(out.stdout, "");
		assert.equal(out.stderr, expected);
	}

	write("seed", "base");
	git("add", "seed");
	git("commit", "-m", "base");
	const commit = git("rev-parse", "HEAD");
	write("msg", cases[0][0]);
	for (const source of [
		["--message", join(root, "msg")],
		["--target", root, "--commit", commit],
	]) {
		const out = input(cases[0][0], ...compatible, ...source);
		assert.equal(out.status, 1, out.stdout + out.stderr);
		assert.equal(out.stdout, "");
		assert.match(out.stderr, /\S/);
		assert.doesNotMatch(out.stderr, /Unknown option|unrecognized option/i);
	}
});
