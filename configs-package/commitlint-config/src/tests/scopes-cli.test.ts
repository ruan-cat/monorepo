import { execFileSync, spawnSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, it } from "vitest";

// CI 先构建工作区。直接使用清单中的真实发布入口，避免用源码替代 bin 验证。
const packageRoot = fileURLToPath(new URL("../../", import.meta.url));
const manifest = JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8"));
const cli = join(packageRoot, manifest.bin["@ruan-cat/commitlint-config"]);
const commitlint = createRequire(import.meta.url).resolve("commitlint/cli.js");
const config = "./commitlint.config.cjs";
const query = ["scopes", "--json", "--config", config];
const testPath = "tests/alpha/中文 路径.test.ts";
let cwd: string;
let env: NodeJS.ProcessEnv;

function write(path: string, contents: string) {
	const file = join(cwd, path);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, contents);
}

function run(args: string[]) {
	const result = spawnSync(process.execPath, [cli, ...args], { cwd, env, encoding: "utf8" });
	if (result.error) throw result.error;
	return result;
}

function scopes(...args: string[]) {
	const result = run([...query, ...args]);
	expect(result.status, result.stderr).toBe(0);
	return JSON.parse(result.stdout);
}

function fails(...args: string[]) {
	const result = run(args);
	expect(result.status).toBeGreaterThan(0);
	expect(result.stdout).toBe("");
	expect(result.stderr.trim()).not.toBe("");
	return result.stderr;
}

function snapshot() {
	const paths = readdirSync(cwd, { recursive: true, encoding: "utf8" });
	return Object.fromEntries(
		paths.map((path) => {
			const file = join(cwd, path);
			return [path, statSync(file).isFile() ? readFileSync(file, "base64") : null];
		}),
	);
}

beforeEach(() => {
	cwd = mkdtempSync(join(tmpdir(), "commitlint scopes-"));
	env = {
		...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key))),
		GIT_CONFIG_GLOBAL: join(cwd, "empty.gitconfig"),
		GIT_CONFIG_NOSYSTEM: "1",
	};
	write("empty.gitconfig", "");
	write("skills/alpha/SKILL.md", "---\nname: alpha\ndescription: 测试分发技能\n---\n");
	write("local/beta/SKILL.md", "---\nname: beta\ndescription: 测试局部技能\n---\n");
	write(
		"registry.json",
		JSON.stringify({
			schemaVersion: "1",
			roots: ["skills"],
			skills: [{ name: "alpha", entry: "skills/alpha/SKILL.md" }],
		}),
	);
	write(
		config,
		`console.log("配置日志");
		process.stdout.write("配置直接写 stdout\\n");
		module.exports = require(${JSON.stringify(join(packageRoot, manifest.main))}).getUserConfig({
			config: { isPrintScopes: false },
			userScopes: [{ name: "项目范围", value: "custom" }],
			skillScopes: {
				root: __dirname, registry: "registry.json", distributedRoots: ["skills"],
				localRoots: ["local"], testRoots: ["tests"], aggregates: { skills: "skills", plugins: "plugins" }
			}
		});`,
	);
});

afterEach(() => rmSync(cwd, { recursive: true, force: true }));

it("根帮助列出 scopes，旧 init --help 可用且不覆盖配置", () => {
	const before = snapshot();
	expect(run(["--help"]).stdout).toMatch(/^\s*scopes\b/m);
	const result = run(["init", "--help"]);
	expect(result.status).toBe(0);
	expect(result.stdout).toContain("--force");
	expect(snapshot()).toEqual(before);
});

it("无 Git 时只列合法值，配置日志不混入 JSON，空文件组成功", () => {
	write("empty.json", "[]");
	const before = snapshot();
	const result = run(query);
	expect(result.status, result.stderr).toBe(0);
	expect(result.stderr).toContain("配置日志");
	const listed = JSON.parse(result.stdout);
	expect(listed).toMatchObject({
		schemaVersion: 1,
		allowed: expect.arrayContaining(["alpha", "beta", "custom", "skills", "plugins"]),
		recommended: [],
		matchedFiles: [],
		unmatchedFiles: [],
		ambiguous: [],
		diagnostics: expect.any(Array),
		sources: { alpha: expect.any(Array) },
	});
	expect(scopes("--files-from", "empty.json").recommended).toEqual([]);
	expect(snapshot()).toEqual(before);
});

it("显式文件组、默认与临时索引使用各自输入，查询不改写文件、HEAD 和索引", () => {
	const git = (...args: string[]) =>
		execFileSync("git", ["-c", "core.hooksPath=.disabled-hooks", ...args], { cwd, env });
	git("init", "--quiet", "--template=");
	git("add", "--", "registry.json", "skills", "local");
	git("-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "fixture");
	expect(scopes("--staged").recommended).toEqual([]);
	write(testPath, "test");
	git("add", "--", testPath);
	write("local/beta/notes.md", "未暂存");
	write("文件 组.json", JSON.stringify(["local/beta/notes.md", "unrelated/example.unknown"]));
	const before = snapshot();
	const explicit = scopes("--files-from", "文件 组.json");
	expect(explicit.recommended).toEqual(["beta"]);
	expect(explicit.unmatchedFiles).toContain("unrelated/example.unknown");
	expect(explicit.ambiguous.length).toBeGreaterThan(0);
	expect(scopes("--staged")).toMatchObject({
		recommended: ["alpha"],
		matchedFiles: [{ path: testPath, source: "test", scopes: ["alpha"] }],
	});
	expect(snapshot()).toEqual(before);

	env.GIT_INDEX_FILE = join(cwd, ".git", "alternate-index");
	git("read-tree", "HEAD");
	git("add", "--", "local/beta/notes.md");
	const alternate = snapshot();
	expect(scopes("--staged").recommended).toEqual(["beta"]);
	expect(snapshot()).toEqual(alternate);
}, 10_000);

it("缺少显式配置、越界、链接或参数冲突时不执行配置代码", () => {
	const trap = 'throw new Error("已执行不可信配置");';
	write(config, trap);
	write("local-config/test.cjs", trap);
	symlinkSync(join(cwd, "local-config"), join(cwd, "linked"), "junction");
	for (const args of [
		["scopes", "--json"],
		["scopes", "--config", config],
		["scopes", "--json", "--config", join(cwd, config)],
		["scopes", "--json", "--config", "local-config/../commitlint.config.cjs"],
		["scopes", "--json", "--config", "linked/test.cjs"],
		[...query, "--staged", "--files-from", "registry.json"],
	]) {
		expect(fails(...args)).not.toContain("已执行不可信配置");
	}
});

it.each(["{", "{}", "[null]", '[""]', '["../secret"]', '["/tmp/secret"]', '["C:/outside"]'])(
	"拒绝损坏的或越界的文件组 %s",
	(input) => {
		write("input.json", input);
		fails(...query, "--files-from", "input.json");
	},
);

it("true 简写无登记表时，显式查询、暂存查询、cz-git 候选和实际 Commitlint 一致", () => {
	rmSync(join(cwd, "registry.json"));
	write(
		config,
		`module.exports = require(${JSON.stringify(join(packageRoot, manifest.main))}).getUserConfig({ skillScopes: true });`,
	);
	const entry = ".agents/skills/alpha/SKILL.md";
	write(entry, "---\nname: alpha\n---\n");
	write(".agents/skills/alpha/templates/example/SKILL.md", "无效模板声明");
	write("skills/alpha/SKILL.md", "分发根未启用，无效声明也不应读取");
	const listed = scopes();
	expect(listed.allowed).toEqual(expect.arrayContaining(["alpha", "skills", "plugins"]));
	expect(listed.sources).toMatchObject({ alpha: ["local"] });
	expect(listed.allowed).not.toContain("beta");
	write("pnpm-workspace.yaml", "allowBuilds: { esbuild: true }\noverrides: { demo: 1.0.0 }\n");
	expect(scopes()).toEqual(listed);
	const git = (...args: string[]) =>
		execFileSync("git", ["-c", "core.hooksPath=.disabled-hooks", ...args], { cwd, env });
	git("init", "--quiet", "--template=");
	git("add", "--", entry, "pnpm-workspace.yaml");
	git(
		"-c",
		"user.name=fixture",
		"-c",
		"user.email=fixture@example.invalid",
		"-c",
		"commit.gpgSign=false",
		"commit",
		"-qm",
		"fixture",
	);
	write(testPath, "test");
	write("group.json", JSON.stringify([testPath]));
	const explicit = scopes("--files-from", "group.json");
	git("add", "--", testPath);
	const staged = scopes("--staged");
	expect(staged).toEqual(explicit);
	expect(staged.recommended).toEqual(["alpha"]);
	expect(staged.matchedFiles).toEqual([{ path: testPath, source: "test", scopes: ["alpha"] }]);
	const promptCode = `
		const { prompt } = require(${JSON.stringify(join(cwd, config))});
		console.log(JSON.stringify([prompt.scopes.map(({ value }) => value), prompt.defaultScope]));
	`;
	const prompt = execFileSync(process.execPath, ["-e", promptCode], { cwd, env, encoding: "utf8" });
	expect(JSON.parse(prompt)).toEqual([staged.allowed, "alpha"]);
	const cases = [
		["alpha", 0],
		["skills", 3],
	] as const;
	for (const [scope, exitCode] of cases) {
		write("message.txt", `test(${scope}): 补充测试\n`);
		const lint = spawnSync(process.execPath, [commitlint, "--edit", "message.txt", "--strict"], {
			cwd,
			env,
			encoding: "utf8",
		});
		expect(lint.status, lint.stdout + lint.stderr).toBe(exitCode);
		if (exitCode) expect(lint.stdout).toContain("提交范围必须包含 alpha");
	}
}, 15000);

it("源码模式按临时索引识别改名与删除，忽略工作树草稿", { timeout: 15000 }, () => {
	write(
		config,
		`module.exports = require(${JSON.stringify(join(packageRoot, manifest.main))}).getUserConfig({
			skillScopes: { distributedRoots: ["modules/[team]/skills"] },
		});`,
	);
	rmSync(join(cwd, "registry.json"));
	const git = (...args: string[]) =>
		execFileSync("git", ["-c", "core.hooksPath=.disabled-hooks", ...args], { cwd, env });
	git("init", "--quiet", "--template=");
	const oldEntry = "modules/[team]/skills/alpha/SKILL.md";
	const newEntry = "modules/[team]/skills/gamma/SKILL.md";
	const entry = (name: string) => `---\nname: ${name}\ndescription: 保留相似内容用于验证改名\n---\n`;
	write(oldEntry, entry("alpha"));
	expect(scopes().sources.alpha).toEqual(["distributed"]);
	git("--literal-pathspecs", "add", oldEntry);
	git(
		"-c",
		"user.name=fixture",
		"-c",
		"user.email=fixture@example.invalid",
		"-c",
		"commit.gpgSign=false",
		"commit",
		"-qm",
		"fixture",
	);
	env.GIT_INDEX_FILE = join(cwd, ".git", "source-index");
	git("read-tree", "HEAD");
	git("--literal-pathspecs", "rm", oldEntry);
	write(newEntry, entry("gamma"));
	git("--literal-pathspecs", "add", newEntry);
	write(newEntry, entry("draft"));
	write("modules/[team]/skills/untracked/SKILL.md", entry("untracked"));
	const staged = scopes("--staged");
	expect(staged.recommended).toEqual(["gamma"]);
	expect(staged.sources.gamma).toEqual(["distributed"]);
	expect(staged.sources.untracked).toBeUndefined();
	expect(staged.matchedFiles).toEqual([{ path: newEntry, previousPath: oldEntry, source: "skill", scopes: ["gamma"] }]);
	expect(fails(...query)).toContain(newEntry);
	git("--literal-pathspecs", "rm", "--cached", "-f", newEntry);
	expect(scopes("--staged")).toMatchObject({ recommended: ["alpha"], sources: { alpha: ["head"] } });
	delete env.GIT_INDEX_FILE;
	expect(scopes("--staged")).toMatchObject({ recommended: [], sources: { alpha: ["distributed"] } });
});

it("显式空分发根仍验证登记表，工作树与暂存快照各自读取", () => {
	write(
		config,
		`module.exports = require(${JSON.stringify(join(packageRoot, manifest.main))}).getUserConfig({
			skillScopes: { registry: "registry.json", distributedRoots: [] },
		});`,
	);
	rmSync(join(cwd, "registry.json"));
	expect(fails(...query)).toContain("registry.json");
	write("registry.json", '{"schemaVersion":"1","roots":[],"skills":[]}');
	expect(scopes().diagnostics).toEqual([]);
	execFileSync("git", ["init", "--quiet", "--template="], { cwd, env });
	expect(fails(...query, "--staged")).toMatch(/当前快照缺少 Registry.*registry.json/);
	execFileSync("git", ["add", "--", "registry.json"], { cwd, env });
	write("registry.json", '{"schemaVersion":"1","roots":["skills"],"skills":[]}');
	expect(fails(...query)).toContain("Registry.roots");
	expect(scopes("--staged").matchedFiles).toEqual([{ path: "registry.json", source: "registry", scopes: [] }]);
}, 10000);

it("缺文件、Git 失败、损坏的登记表和未开启增强模式都不能冒充空结果", () => {
	expect(fails(...query, "--files-from", "missing.json")).toContain("missing.json");
	expect(fails(...query, "--staged")).toMatch(/git/i);
	write("registry.json", "{");
	expect(fails(...query)).toMatch(/JSON|Registry/i);
	write(config, "module.exports = {};");
	expect(fails(...query)).toContain("skillScopes");
	write(config, 'module.exports[Symbol.for("@ruan-cat/commitlint-config/queryScopes")] = () => undefined;');
	expect(fails(...query)).toContain("结果无效");
});
