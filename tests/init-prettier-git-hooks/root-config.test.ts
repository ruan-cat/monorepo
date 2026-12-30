import { execFileSync, spawnSync } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { expect, test } from "vitest";

const root = resolve(import.meta.dirname, "../..");
const formattingFiles = ["lint-staged.config.js", ".rumdl.toml", ".oxfmtrc.json"];

test("三根技能按独立暂存索引检查，允许目录滞后和普通附件", () => {
	const cwd = mkdtempSync(join(tmpdir(), "staged skills fixture "));
	const env = { ...isolatedEnv(cwd), GIT_INDEX_FILE: join(cwd, ".git/alternate index") };
	const git = (...args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();
	const write = (path: string, value: string) => {
		mkdirSync(dirname(join(cwd, path)), { recursive: true });
		writeFileSync(join(cwd, path), value);
	};
	const entry = (name: string) => `---\nname: ${name}\ndescription: 测试\nmetadata:\n  version: "1.0.0"\n---\n`;
	const check = (label: string, status: number) => {
		const result = spawnSync(process.execPath, ["scripts/check-staged-skills.mjs"], { cwd, env, encoding: "utf8" });
		expect.soft(result.status, label + result.stderr).toBe(status);
	};
	try {
		git("init", "-q", "--template=");
		const common = "ai-plugins/common-tools/skills";
		const dev = "ai-plugins/dev-skills/skills";
		const low = "ai-plugins/low-frequency-skill/skills";
		const reader = common + "/release-ai-plugins/scripts/read-skill-sources.mjs";
		for (const path of [reader, "scripts/check-staged-skills.mjs"]) write(path, readFileSync(join(root, path), "utf8"));
		write(common + "/release-ai-plugins/SKILL.md", entry("release-ai-plugins"));
		write(dev + "/alpha/SKILL.md", entry("alpha"));
		write(low + "/beta/SKILL.md", entry("beta"));
		write("ai-plugins/docs/skills-catalog.md", "旧目录");
		git("add", "--", "scripts", "ai-plugins");
		git("-c", "user.name=Fixture", "-c", "user.email=test@example.invalid", "commit", "-qm", "base");
		write(dev + "/alpha/references/x", "附件");
		git("add", "--", dev);
		check("合法附件", 0);
		write(common + "/ghost/references/x", "附件");
		git("add", "--", common);
		write(common + "/ghost/SKILL.md", entry("ghost"));
		check("仅工作区补入口", 1);
		git("add", "--", common);
		check("已暂存入口且目录滞后", 0);
		write(low + "/beta/SKILL.md", "broken");
		git("add", "--", low);
		write(low + "/beta/SKILL.md", entry("beta"));
		check("坏入口仅在索引", 1);
		git("add", "--", low);
		write(low + "/alpha/SKILL.md", entry("alpha"));
		git("add", "--", low);
		check("跨根重名", 1);
		git("restore", "--staged", "--", low);
		const oid = execFileSync("git", ["hash-object", "-w", "--stdin"], {
			cwd,
			env,
			input: "../../../../outside",
			encoding: "utf8",
		}).trim();
		git("update-index", "--add", "--cacheinfo", "120000," + oid + "," + dev + "/alpha/SKILL.md");
		check("拒绝链接入口", 1);
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
}, 30000);

test("轻量 Worktree 提交 SQL、文档和提示词，不调用包管理器或改变主检出", async () => {
	const hooks = (await import("../../simple-git-hooks.mjs")).default;
	const sandbox = mkdtempSync(join(tmpdir(), "hook without install "));
	const main = join(sandbox, "main repo");
	const linked = join(sandbox, "other checkout");
	const env = isolatedEnv(main);
	delete env.NODE_PATH;
	const git = (cwd: string, ...args: string[]) =>
		execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: "pipe" }).trim();
	try {
		mkdirSync(main);
		git(main, "init", "-q", "--template=");
		git(main, "config", "user.name", "Hook Fixture");
		git(main, "config", "user.email", "fixture@example.invalid");
		writeFileSync(join(main, "package.json"), '{"name":"fixture","private":true,"type":"module"}');
		for (const file of [...formattingFiles, "commitlint.config.cjs"]) copyFileSync(join(root, file), join(main, file));
		git(main, "add", "--", "package.json", ...formattingFiles, "commitlint.config.cjs");
		git(main, "commit", "-qm", "base");
		const index = git(main, "write-tree");
		mkdirSync(join(main, "node_modules/@ruan-cat"), { recursive: true });
		for (const name of [".bin", "lint-staged", "commitlint", "rumdl", "oxfmt", "@ruan-cat/commitlint-config"]) {
			symlinkSync(join(root, "node_modules", name), join(main, "node_modules", name), "junction");
		}
		const trap = join(sandbox, "trap");
		mkdirSync(trap);
		for (const tool of ["pnpm", "npm", "npx"]) {
			writeFileSync(join(trap, tool), "#!/bin/sh\ntouch attempted-install\nexit 99\n", { mode: 0o755 });
		}
		env.PATH = [trap, process.env.PATH].join(delimiter);
		mkdirSync(join(main, ".git/hooks"), { recursive: true });
		for (const [name, script] of Object.entries(hooks)) {
			writeFileSync(join(main, ".git/hooks", name), "#!/bin/sh\n" + script + "\n", { mode: 0o755 });
		}
		git(main, "worktree", "add", "-q", "-b", "test-lite", linked, "HEAD");
		writeFileSync(join(linked, "migration.sql"), "SELECT 1;\n");
		writeFileSync(join(linked, "guide.md"), "##    中文ABC\n");
		writeFileSync(join(linked, "task.prompt.md"), "#    提示词Git\n");
		git(linked, "add", "--", "migration.sql", "guide.md", "task.prompt.md");
		const rejected = spawnSync("git", ["commit", "-qm", "invalid"], { cwd: linked, env, encoding: "utf8" });
		expect(rejected.status).toBe(1);
		expect(rejected.stdout + rejected.stderr).toMatch(/subject-empty|type-empty/);
		git(linked, "commit", "-qm", "📃 docs(root): 调整轻量任务文档");
		expect(git(linked, "show", "HEAD:guide.md")).toBe("## 中文 ABC");
		expect(git(linked, "show", "HEAD:task.prompt.md")).toBe("# 提示词 Git");
		expect(git(linked, "show", "HEAD:migration.sql")).toBe("SELECT 1;");
		expect(git(main, "write-tree")).toBe(index);
		expect(existsSync(join(main, "guide.md"))).toBe(false);
		writeFileSync(join(linked, "pnpm-lock.yaml"), "different");
		expect(() => git(linked, "hook", "run", "pre-commit")).toThrow(/Worktree differs/);
		rmSync(join(linked, "pnpm-lock.yaml"));
		expect(existsSync(join(linked, "node_modules"))).toBe(false);
		expect(git(linked, "status", "--porcelain", "--ignored")).toBe("");
		git(main, "worktree", "remove", "--", linked);
		expect(existsSync(linked)).toBe(false);
	} finally {
		rmSync(sandbox, { recursive: true, force: true });
	}
}, 30000);

function isolatedEnv(cwd: string): NodeJS.ProcessEnv {
	const env = { ...process.env };
	for (const key of Object.keys(env)) {
		if (/^(GIT_|.*SIMPLE_GIT_HOOKS|INIT_CWD$|PATH$)/i.test(key)) delete env[key];
	}
	return {
		...env,
		PATH: [join(root, "node_modules/.bin"), process.env.PATH].join(delimiter),
		GIT_CONFIG_NOSYSTEM: "1",
		GIT_CONFIG_GLOBAL: join(cwd, ".git", "isolated-config"),
		GIT_CONFIG_COUNT: "1",
		GIT_CONFIG_KEY_0: "core.fsmonitor",
		GIT_CONFIG_VALUE_0: "false",
	};
}

test("提交技能模板时只使用仓库根的 lint-staged 配置", async () => {
	const hooks = (await import("../../simple-git-hooks.mjs")).default;
	const cwd = mkdtempSync(join(tmpdir(), "lint-staged-root-"));
	const env = isolatedEnv(cwd);
	const git = (...args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8" });
	try {
		git("init", "--quiet", "--template=");
		writeFileSync(join(cwd, "package.json"), '{"type":"module"}');
		for (const file of formattingFiles) {
			copyFileSync(join(root, file), join(cwd, file));
		}
		const nested = join(cwd, "skills/templates");
		mkdirSync(nested, { recursive: true });
		writeFileSync(join(nested, "lint-staged.config.mjs"), 'export default { "*": "node fail.cjs" };\n');
		writeFileSync(join(nested, "fail.cjs"), 'throw Error("不应执行分发模板");');
		writeFileSync(join(nested, "demo.md"), "##     中文ABC示例\n");
		const manifest = '{"engines":{"node":">=24.24.0"},"name":"demo","scripts":{"z":"z","a":"a"}}';
		mkdirSync(join(cwd, "packages/demo"), { recursive: true });
		const files = ["packages/demo/package.json", "packages/demo/other.json", "skills/templates/package.json"];
		for (const file of files) writeFileSync(join(cwd, file), manifest);
		git("add", "--", ...files, "skills/templates/demo.md", "skills/templates/lint-staged.config.mjs");

		writeFileSync(join(cwd, "literal[1].md"), "##    中文ABC\n");
		writeFileSync(join(cwd, "literal1.md"), "unrelated\n");
		git("--literal-pathspecs", "add", "--", "literal[1].md");

		const [links, format, gate] = hooks["pre-commit"].split("fi && ");
		expect(links).toContain("node scripts/check-links.mjs");
		expect(gate).toContain("node scripts/check-staged-skills.mjs");
		const command = format.split("\n")[1].trim().split(" ");
		expect(command[0]).toBe("GIT_NOGLOB_PATHSPECS=1");
		expect(command).toContain("lint-staged");
		const args = command.slice(command.indexOf("lint-staged") + 1);
		const cli = createRequire(import.meta.url).resolve("lint-staged/bin");
		execFileSync(process.execPath, [cli, ...args], { cwd, env: { ...env, GIT_NOGLOB_PATHSPECS: "1" }, stdio: "pipe" });
		expect(git("show", ":literal[1].md")).toBe("## 中文 ABC\n");
		expect(git("ls-files", "literal1.md")).toBe("");
		expect(git("show", ":skills/templates/demo.md")).toBe("## 中文 ABC 示例\n");
		for (const file of files) {
			const staged = JSON.parse(git("show", `:${file}`));
			expect(staged).toEqual(JSON.parse(manifest));
			expect(Object.keys(staged)[0]).toBe(file.endsWith("/package.json") ? "name" : "engines");
			expect(Object.keys(staged.scripts)).toEqual(["z", "a"]);
		}
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
}, 15_000);

test("安装后的 commit-msg 按实际索引校验带空格的消息文件，linked worktree 不重装", async () => {
	const skill = join(root, "ai-plugins/common-tools/skills/init-prettier-git-hooks");
	const installer = join(skill, "scripts/install-simple-git-hooks.mjs");
	const hooks = (await import("../../simple-git-hooks.mjs")).default;
	expect(hooks["commit-msg"]).toContain('pnpm exec commitlint --edit "${1}" --strict');
	const sandbox = mkdtempSync(join(tmpdir(), "commit hook "));
	const cwd = join(sandbox, "main checkout");
	const env = isolatedEnv(cwd);
	const git = (...args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();
	const write = (path: string, value: string) => {
		mkdirSync(dirname(join(cwd, path)), { recursive: true });
		writeFileSync(join(cwd, path), value);
	};
	try {
		mkdirSync(cwd);
		git("init", "--quiet", "--template=");
		git("config", "user.name", "Hook Fixture");
		git("config", "user.email", "fixture@example.invalid");
		write("package.json", '{"name":"hook-fixture","private":true,"type":"module"}');
		write("pnpm-workspace.yaml", "packages: ['packages/*']\nverifyDepsBeforeRun: false\n");
		const distributed = "ai-plugins/common-tools/skills";
		const skills = ["alpha", "beta"].map((name) => ({ name, entry: `${distributed}/${name}/SKILL.md` }));
		for (const { name, entry } of skills)
			write(entry, `---\nname: ${name}\ndescription: 范围测试\nmetadata:\n  version: "1.0.0"\n---\n`);
		git("add", "--", "ai-plugins", "package.json", "pnpm-workspace.yaml");
		git("commit", "-qm", "fixture");

		mkdirSync(join(cwd, "node_modules/@ruan-cat"), { recursive: true });
		for (const name of ["simple-git-hooks", "@ruan-cat/commitlint-config"]) {
			symlinkSync(join(root, "node_modules", name), join(cwd, "node_modules", name), "junction");
		}
		for (const file of ["commitlint.config.cjs", "simple-git-hooks.mjs", ...formattingFiles]) {
			copyFileSync(join(root, file), join(cwd, file));
		}
		const template = "ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/simple-git-hooks.mjs";
		write(template, readFileSync(join(root, template), "utf8"));
		execFileSync(process.execPath, [installer], { cwd, env });
		const hook = join(cwd, ".git/hooks/commit-msg");
		const installed = readFileSync(hook, "utf8");
		expect(installed.trimEnd().endsWith(hooks["commit-msg"])).toBe(true);

		// 同一仓库的两个索引分别只改一款技能。读取错误的索引会反转以下校验结果。
		const index = join(cwd, ".git/index");
		const alt = { ...env, GIT_INDEX_FILE: join(cwd, ".git/alternate index") };
		copyFileSync(index, alt.GIT_INDEX_FILE);
		write("tests/alpha/check.txt", "alpha\n");
		git("add", "--", "tests/alpha/check.txt");
		const original = readFileSync(index);
		write("tests/beta/check.txt", "beta\n");
		execFileSync("git", ["add", "--", "tests/beta/check.txt"], { cwd, env: alt });
		write("tests/beta/check.txt", "beta\n未暂存\n");
		const msg = ".git/commit message.txt";
		write(msg, "fix(alpha): 调整校验\n");
		git("hook", "run", "commit-msg", "--", msg);
		const head = git("rev-parse", "HEAD");
		const rejected = spawnSync("git", ["commit", "-F", msg], { cwd, env: alt, encoding: "utf8" });
		expect(rejected.status, rejected.stderr).toBe(1);
		expect(rejected.stdout + rejected.stderr).toMatch(/必须包含 beta.*skill-scope/);
		expect(git("rev-parse", "HEAD")).toBe(head);
		expect(readFileSync(join(cwd, "tests/beta/check.txt"), "utf8")).toBe("beta\n未暂存\n");
		write(msg, "🐞 fix(beta)!: 调整校验\n");
		const accepted = spawnSync("git", ["commit", "-qF", msg], { cwd, env: alt, encoding: "utf8" });
		expect(accepted.status, accepted.stderr).toBe(0);
		expect(accepted.stderr).toContain("[post-commit] skip(含未提交改动): tests/beta/check.txt");
		expect(git("show", "HEAD:tests/beta/check.txt")).toBe("beta");
		expect(readFileSync(index)).toEqual(original);
		expect(readFileSync(join(cwd, "tests/beta/check.txt"), "utf8")).toBe("beta\n未暂存\n");

		const linked = join(sandbox, "linked checkout");
		git("worktree", "add", "--quiet", "--detach", linked, "HEAD");
		writeFileSync(join(linked, "simple-git-hooks.mjs"), 'export default { "commit-msg": "echo overwritten" };');
		const skipped = spawnSync(process.execPath, [installer], { cwd: linked, env, encoding: "utf8" });
		expect(skipped.status, skipped.stderr).toBe(0);
		expect(skipped.stderr).toMatch(/linked worktree.*已跳过/);
		expect(readFileSync(hook, "utf8")).toBe(installed);
	} finally {
		rmSync(sandbox, { recursive: true, force: true });
	}
}, 30_000);
