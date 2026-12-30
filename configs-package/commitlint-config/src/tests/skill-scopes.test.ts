import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getUserConfig, type ScopeQueryResult, type SkillScopeOptions } from "../index.ts";

let root: string;
const distributed = "plugins/team/skills";
const local = ".agents/skills";
const registry = "plugins/registry.json";
const alpha = distributed + "/alpha/SKILL.md";
const beta = distributed + "/beta/SKILL.md";
const declaration = (name: string) => `---\nname: ${name}\ndescription: 范围测试\n---\n用于保留重命名的内容相似度。\n`;

function write(path: string, text: string) {
	mkdirSync(dirname(join(root, path)), { recursive: true });
	writeFileSync(join(root, path), text);
}

function git(...args: string[]) {
	return execFileSync("git", ["-c", "core.hooksPath=.disabled-hooks", ...args], { cwd: root, encoding: "utf8" }).trim();
}

function register(...names: string[]) {
	write(
		registry,
		JSON.stringify({
			schemaVersion: "1",
			roots: [distributed],
			skills: names.map((name) => ({ name, entry: `${distributed}/${name}/SKILL.md` })),
		}),
	);
}

function project(): SkillScopeOptions {
	return {
		root,
		registry,
		distributedRoots: [distributed],
		localRoots: [local],
		testRoots: ["tests"],
		relatedFiles: ["plugins/docs/catalog.md"],
		aggregates: { skills: "skills", plugins: "plugins" },
	};
}

function config() {
	return getUserConfig({ skillScopes: project(), config: { isPrintScopes: false } });
}

function query(input: { files?: string[]; staged?: boolean } = {}, current = config()): ScopeQueryResult {
	return Reflect.get(current, Symbol.for("@ruan-cat/commitlint-config/queryScopes"))(input);
}

function checkScope(type: string, scope: string | null, subject = "维护", current = config()) {
	const plugin = current.plugins![0];
	if (typeof plugin === "string") throw new Error("需要内联规则");
	const rule = plugin.rules["skill-scope"];
	const header = `${type}${scope ? "(" + scope + ")" : ""}: ${subject}`;
	return rule({ type, scope, header, subject } as Parameters<typeof rule>[0]);
}

beforeEach(() => {
	for (const key of Object.keys(process.env)) if (/^GIT_/i.test(key)) vi.stubEnv(key, undefined);
	root = mkdtempSync(join(tmpdir(), "skill-scopes-"));
	vi.stubEnv("GIT_CONFIG_NOSYSTEM", "1");
	vi.stubEnv("GIT_CONFIG_GLOBAL", join(root, ".git", "isolated-config"));
	vi.stubEnv("GIT_CONFIG_COUNT", "1");
	vi.stubEnv("GIT_CONFIG_KEY_0", "core.fsmonitor");
	vi.stubEnv("GIT_CONFIG_VALUE_0", "false");
	git("init", "-q", "--template=");
	write("pnpm-workspace.yaml", "packages:\n  - 'packages/*'\n  - '!packages/ignore'\n");
	write("packages/alpha/package.json", '{"name":"@demo/alpha"}');
	write("packages/utils/package.json", '{"name":"@demo/utils"}');
	write("packages/ignore/package.json", '{"name":"@demo/ignored"}');
	write(alpha, declaration("alpha"));
	write(beta, declaration("beta"));
	write(local + "/local/SKILL.md", declaration("local"));
	write(distributed + "/alpha/templates/example/SKILL.md", declaration("template"));
	write("installed/foreign/SKILL.md", declaration("foreign"));
	register("alpha", "beta");
	git("add", ".");
});

function baseline() {
	git(
		"-c",
		"user.name=Fixture",
		"-c",
		"user.email=fixture@example.invalid",
		"-c",
		"commit.gpgSign=false",
		"commit",
		"-qm",
		"initial",
	);
}

afterEach(() => {
	vi.unstubAllEnvs();
	rmSync(root, { recursive: true, force: true });
});

it("旧配置逐项识别混合范围，不依赖首项格式", () => {
	const named = { name: "自定义", value: "custom" };
	const described = { code: "extra", value: "extra", desc: "附加" };
	const converted = { name: "extra | 附加", value: "extra" };
	for (const userScopes of [
		[named, described],
		[described, named],
	]) {
		const config = getUserConfig({ userScopes, config: { isPrintScopes: false } });
		const expected = userScopes[0] === named ? [named, converted] : [converted, named];
		expect(config.prompt?.scopes?.slice(-2)).toEqual(expected);
	}
});

it("包、用户、公共和技能同值去重，交互、枚举和查询一致，旧配置不受污染", () => {
	write(local + "/alpha/SKILL.md", declaration("alpha"));
	git("add", local);
	const current = getUserConfig({
		skillScopes: project(),
		userScopes: [
			{ name: "第一项", value: "custom" },
			{ code: "extra", value: "extra", desc: "第二项" },
		],
	});
	const result = query({}, current);
	expect(result.allowed.filter((v) => v === "alpha")).toHaveLength(1);
	expect(result.sources.alpha).toEqual(expect.arrayContaining(["package", "registry", "local"]));
	expect(result.allowed).toEqual(
		expect.arrayContaining(["local", "beta", "root", "custom", "extra", "skills", "plugins"]),
	);
	for (const name of ["template", "foreign", "ignored"]) expect(result.allowed).not.toContain(name);
	expect(current.prompt!.scopes!.map((item) => (typeof item === "string" ? item : item.value))).toEqual(result.allowed);
	expect(current.rules!["scope-enum"]).toEqual([2, "always", result.allowed]);
	expect(current.defaultIgnores).toBe(false);
	expect(current.ignores!.some((ignore) => ignore("Merge branch 'feature' into dev"))).toBe(true);
	expect(current.ignores!.some((ignore) => ignore("Merge branch garbage"))).toBe(false);
	expect(query().allowed).not.toContain("custom");
	const legacy = getUserConfig({ config: { isPrintScopes: false } });
	expect(legacy.parserPreset).toBeUndefined();
	expect(legacy.rules!["scope-enum"]).toHaveProperty("0", 1);
	expect(Reflect.has(legacy, Symbol.for("@ruan-cat/commitlint-config/queryScopes"))).toBe(false);
});

it("只有 pnpm 设置或显式空包列表时保留本地技能，工作树和索引各自校验 packages", { timeout: 15000 }, () => {
	const path = "pnpm-workspace.yaml";
	const current = getUserConfig({ skillScopes: { root, localRoots: [local] } });
	for (const yaml of ["overrides: { demo: 1.0.0 }", "packages: []"]) {
		write(path, yaml);
		git("add", path);
		for (const input of [{}, { staged: true }]) {
			const result = query(input, current);
			expect(result.sources.local).toEqual(["local"]);
			expect(result.sources.alpha).toBeUndefined();
		}
	}
	for (const yaml of ["packages: null", "packages: 'packages/*'", "packages: ['packages/*', 1]", "packages: ["]) {
		write(path, yaml);
		expect(() => query({}, current)).toThrow();
		git("add", path);
		write(path, "allowBuilds: {}");
		expect(() => query({ staged: true }, current)).toThrow();
	}
});

it("局部配置支持多个根和嵌套项目，逐份配置独立应用默认值和显式空数组", () => {
	write("tools/skills/custom/SKILL.md", declaration("custom"));
	write("apps/app/.agents/skills/app-skill/SKILL.md", declaration("app-skill"));
	write("tools/skills/category/hidden/SKILL.md", "无效嵌套声明");
	write(registry, "无效的未配置登记表");
	const custom = getUserConfig({
		skillScopes: { root, localRoots: [local, "tools/skills", "apps/app/.agents/skills"] },
	});
	const test = "tests/app-skill/example.test.ts";
	expect(query({ files: [test] }, custom)).toMatchObject({
		recommended: ["app-skill"],
		sources: { local: ["local"], custom: ["local"], "app-skill": ["local"] },
		diagnostics: [],
	});
	expect(query({}, custom).allowed).not.toContain("hidden");
	const noTests = getUserConfig({
		skillScopes: { root, localRoots: ["apps/app/.agents/skills"], testRoots: [] },
	});
	expect(query({ files: [test] }, noTests)).toMatchObject({ recommended: [], sources: { "app-skill": ["local"] } });
	expect(query({}, noTests).allowed).not.toContain("local");
	const noLocal = getUserConfig({ skillScopes: { root, localRoots: [] } });
	expect(query({}, noLocal).allowed).not.toContain("local");
	const defaults = query({}, getUserConfig({ skillScopes: { root } }));
	expect(defaults.allowed).toContain("local");
	expect(defaults.allowed).not.toContain("app-skill");
	const legacy = getUserConfig({ skillScopes: false, config: { isPrintScopes: false } });
	expect(legacy.rules!["scope-enum"]).toHaveProperty("0", 1);
	expect(Reflect.has(legacy, Symbol.for("@ruan-cat/commitlint-config/queryScopes"))).toBe(false);
});

it("仅配置分发根时从直接入口发现范围，显式登记仍使用旧来源", { timeout: 15000 }, () => {
	const source = getUserConfig({ skillScopes: { root, distributedRoots: [distributed] } });
	for (const input of [{}, { files: ["tests/beta/check.ts"] }, { staged: true }]) {
		const result = query(input, source);
		expect(result.sources.alpha).toEqual(expect.arrayContaining(["package", "distributed"]));
		expect(result.sources.beta).toEqual(["distributed"]);
		expect(result.allowed).not.toContain("template");
		expect(result.allowed).not.toContain("foreign");
		expect(result.diagnostics).toEqual([]);
		expect(query(input).sources.beta).toEqual(["registry"]);
	}
	write(registry, "{");
	expect(() => query()).toThrow();
	expect(query({}, source).sources.beta).toEqual(["distributed"]);
	rmSync(join(root, registry));
	expect(() => query()).toThrow();
	expect(query({}, source).sources.beta).toEqual(["distributed"]);
});

it("不同分发根出现同名技能时指出两个入口", () => {
	const other = "other/skills";
	const duplicate = other + "/beta/SKILL.md";
	write(duplicate, declaration("beta"));
	git("add", other);
	const source = getUserConfig({ skillScopes: { root, distributedRoots: [distributed, other] } });
	for (const input of [{}, { staged: true }]) {
		expect(() => query(input, source)).toThrow(beta);
		expect(() => query(input, source)).toThrow(duplicate);
	}
});

it("显式非法登记路径在纯本地模式也会被拒绝", () => {
	for (const registry of ["", "../registry.json"]) {
		const localOnly = getUserConfig({ skillScopes: { root, registry } });
		for (const input of [{}, { staged: true }]) expect(() => query(input, localOnly)).toThrow(/路径/);
	}
});

it("显式文件处理 Windows 分隔符、精确测试归属、未匹配项与越界", () => {
	const test = "tests/alpha/中文 名称.test.ts";
	expect(query({ files: [test.replaceAll("/", "\\"), registry] })).toMatchObject({
		recommended: ["alpha"],
		matchedFiles: [
			{ path: test, source: "test", scopes: ["alpha"] },
			{ path: registry, source: "registry" },
		],
		unmatchedFiles: [],
		ambiguous: [],
	});
	const unknown = "tests/alpha-other/file.txt";
	expect(query({ files: [test, unknown] })).toMatchObject({
		unmatchedFiles: [unknown],
		ambiguous: [expect.any(String)],
	});
	expect(query({ files: [] }).recommended).toEqual([]);
	for (const path of ["../outside", "C:\\outside", "/outside", "..\\outside", "a/../b", "a\0b"]) {
		expect(() => query({ files: [path] })).toThrow();
	}
});

it("未出生分支与空暂存区可区分，暂存仅测试时不受未暂存声明和 Registry 影响", { timeout: 15000 }, () => {
	expect(query({ staged: true }).recommended).toContain("alpha");
	baseline();
	expect(query({ staged: true }).recommended).toEqual([]);
	const test = "tests/alpha/中文 名称.test.ts";
	write(test, "test");
	git("add", test);
	write(alpha, declaration("other"));
	write(registry, "not JSON");
	write(local + "/untracked/SKILL.md", declaration("untracked"));
	write("packages/utils/package.json", '{"name":"@demo/other"}');
	const current = config();
	const result = query({ staged: true }, current);
	expect(result.recommended).toEqual(["alpha"]);
	expect(result.allowed).toContain("utils");
	expect(result.allowed).not.toContain("untracked");
	expect(current.prompt!.defaultScope).toBe("alpha");
	expect(() => query()).toThrow();
});

it("同一工作树的临时索引、损坏索引与显式输入互相隔离", { timeout: 15000 }, () => {
	baseline();
	const tempIndex = join(root, ".git", "other index");
	copyFileSync(join(root, ".git", "index"), tempIndex);
	write(alpha, declaration("alpha") + "A");
	git("add", alpha);
	vi.stubEnv("GIT_INDEX_FILE", tempIndex);
	write(beta, declaration("beta") + "B");
	git("add", beta);
	expect(query({ staged: true }).recommended).toEqual(["beta"]);
	writeFileSync(tempIndex, "invalid");
	expect(() => query({ staged: true })).toThrow();
	expect(query({ files: [alpha] }).recommended).toEqual(["alpha"]);
	vi.stubEnv("GIT_INDEX_FILE", undefined);
	expect(query({ staged: true }).recommended).toEqual(["alpha"]);
});

it("登记滞后的新增、HEAD 中已删除的旧名与未登记的显式文件", { timeout: 20000 }, () => {
	baseline();
	const added = distributed + "/added/SKILL.md";
	write(added, declaration("added"));
	expect(query({ files: [added] }).recommended).toEqual(["added"]);
	expect(query({ staged: true }).allowed).not.toContain("added");
	git("add", added);
	const result = query({ staged: true });
	expect(result.recommended).toEqual(["added"]);
	expect(result.diagnostics.join(" ")).toContain("added");
	rmSync(join(root, added));
	rmSync(join(root, alpha));
	register("beta");
	expect(query({ files: [alpha, registry] }).recommended).toEqual(["alpha"]);
	git("add", added, alpha, registry);
	const removed = query({ staged: true });
	expect(removed.recommended).toEqual(["alpha"]);
	expect(removed.allowed).toContain("alpha");
	expect(removed.sources.alpha).toContain("head");
});

it("技能名与目录错配时即使登记同名且只改测试也拒绝归属", { timeout: 15000 }, () => {
	const entry = distributed + "/alias/SKILL.md";
	write(entry, declaration("bravo"));
	write(
		registry,
		JSON.stringify({
			schemaVersion: "1",
			roots: [distributed],
			skills: [
				{ name: "alpha", entry: alpha },
				{ name: "beta", entry: beta },
				{ name: "bravo", entry },
			],
		}),
	);
	git("add", distributed, registry);
	baseline();
	const test = "tests/alias/check.ts";
	write(test, "test");
	git("add", test);
	expect(() => query({ files: [test] })).toThrow(entry);
	expect(() => query({ staged: true })).toThrow(entry);
	expect(() => checkScope("fix", "utils")).toThrow(entry);
});

it("技能名仅改声明不能当作未登记的新技能，删除后仍能核实历史名称", { timeout: 15000 }, () => {
	baseline();
	write(alpha, declaration("bravo"));
	git("add", alpha);
	expect(() => query({ files: [alpha] })).toThrow(alpha);
	expect(() => query({ staged: true })).toThrow(alpha);
	baseline();
	rmSync(join(root, alpha));
	git("add", alpha);
	expect(query({ staged: true }).recommended).toEqual(["bravo"]);
});

it("技能名仅允许与目录相同的小写短横线分段及数字", () => {
	for (const name of ["MixedCase", "under_score", "double--dash", "-leading", "trailing-"]) {
		const entry = distributed + "/" + name + "/SKILL.md";
		write(entry, declaration(name));
		expect(() => query({ files: [entry] })).toThrow(entry);
	}
	const entry = distributed + "/alpha-2/SKILL.md";
	write(entry, declaration("alpha-2"));
	expect(query({ files: [entry] }).recommended).toEqual(["alpha-2"]);
	expect(query({ files: ["tests/alpha-2/check.ts"] }).recommended).toEqual(["alpha-2"]);
});

it("登记滞后时只改已提交技能的附件，显式与暂存归属一致且不纳入无关未跟踪技能", { timeout: 15000 }, () => {
	const entry = distributed + "/added/SKILL.md";
	const script = distributed + "/added/scripts/tool.js";
	write(entry, declaration("added"));
	write(script, "before");
	git("add", distributed);
	baseline();
	write(script, "after");
	write(distributed + "/added-other/SKILL.md", declaration("added-other"));
	const explicit = query({ files: [script] });
	git("add", script);
	const staged = query({ staged: true });
	for (const result of [explicit, staged]) {
		expect(result.recommended).toEqual(["added"]);
		expect(result.matchedFiles).toEqual([{ path: script, source: "skill", scopes: ["added"] }]);
		expect(result.unmatchedFiles).toEqual([]);
		expect(result.allowed).not.toContain("added-other");
		expect(result.diagnostics).toEqual([expect.stringContaining(entry)]);
	}
});

it("技能整目录改名时只配对清单内有证据的两端，显式查询与暂存查询一致", { timeout: 20000 }, () => {
	const oldDir = distributed + "/alpha/";
	const newDir = distributed + "/gamma/";
	rmSync(join(root, oldDir, "templates/example/SKILL.md"));
	write(oldDir + "README.md", "说明");
	write(oldDir + "scripts/tool.js", "tool");
	git("add", distributed);
	baseline();
	const dest = newDir + "SKILL.md";
	renameSync(dirname(join(root, alpha)), dirname(join(root, dest)));
	write(dest, declaration("gamma"));
	expect(query({ files: [alpha, dest] })).toMatchObject({
		matchedFiles: [{ path: dest, previousPath: alpha, scopes: ["gamma"] }],
		recommended: ["gamma"],
	});
	const suffixes = ["SKILL.md", "README.md", "scripts/tool.js"];
	const files = suffixes.flatMap((suffix) => [oldDir + suffix, newDir + suffix]);
	const explicit = query({ files });
	git("add", distributed);
	const staged = query({ staged: true });
	for (const result of [explicit, staged]) {
		expect(result.recommended).toEqual(["gamma"]);
		expect(result.ambiguous).toEqual([]);
		expect(result.matchedFiles).toHaveLength(3);
		for (const suffix of suffixes) {
			expect(result.matchedFiles).toContainEqual({
				path: newDir + suffix,
				previousPath: oldDir + suffix,
				source: "skill",
				scopes: ["gamma"],
			});
		}
		expect(result.diagnostics.join(" ")).toContain("gamma");
	}
	write(newDir + "only-new.txt", "无旧版");
	const partial = query({
		files: [
			alpha,
			dest,
			oldDir + "README.md",
			newDir + "scripts/tool.js",
			oldDir + "only-new.txt",
			newDir + "only-new.txt",
		],
	});
	expect(partial.matchedFiles.filter((file) => file.previousPath)).toEqual([
		{ path: dest, previousPath: alpha, source: "skill", scopes: ["gamma"] },
	]);
	expect(partial.recommended).toContain("alpha");
	expect(partial.ambiguous.length).toBeGreaterThan(0);
});

it("单技能及关联产物必须包含原名，批量维护和发版不能冒用", async () => {
	baseline();
	write("tests/alpha/case.test.ts", "test");
	write(distributed + "/alpha/evals/evals.json", "[]");
	register("beta", "alpha");
	write("plugins/docs/catalog.md", "更新目录");
	git("add", ".");
	const single = config();
	for (const scope of [null, "utils", "skills"])
		expect(await checkScope("fix", scope, "维护", single)).toEqual([false, expect.stringContaining("alpha")]);
	expect((await checkScope("publish", "plugins", "发版", single))[0]).toBe(false);
	expect((await checkScope("publish", null, "release package(s)", single))[0]).toBe(false);
	expect((await checkScope("fix", "alpha", "维护", single))[0]).toBe(true);
	write(beta, declaration("beta") + "B");
	git("add", beta);
	const batch = config();
	expect((await checkScope("fix", "alpha,beta", "维护", batch))[0]).toBe(true);
	expect((await checkScope("fix", "alpha, beta", "维护", batch))[0]).toBe(true);
	expect((await checkScope("style", "skills", "排版", batch))[0]).toBe(true);
	expect((await checkScope("fix", "utils", "维护", batch))[0]).toBe(false);
}, 15000);

it("真实插件发版可附带同一插件的技能版本和目录更新，不能夹带正文或业务代码", async () => {
	const versioned = (version: string) =>
		declaration("alpha").replace("description:", `metadata:\n  version: "${version}"\ndescription:`);
	write(alpha, versioned("1.0.0"));
	git("add", alpha);
	baseline();
	write(alpha, versioned("1.0.1"));
	write("plugins/docs/catalog.md", "更新目录");
	register("beta", "alpha");
	git("add", ".");
	expect((await checkScope("publish", "plugins"))[0]).toBe(false);
	write("plugins/team/.codex-plugin/plugin.json", '{"version":"1.0.1"}');
	write("plugins/team/CHANGELOG.md", "发版");
	write(".agents/plugins/marketplace.json", "{}");
	git("add", ".");
	expect((await checkScope("publish", "plugins"))[0]).toBe(true);
	write(alpha, versioned("1.0.1") + "额外改动");
	git("add", alpha);
	expect((await checkScope("publish", "plugins"))[0]).toBe(false);
	write(alpha, versioned("1.0.1"));
	write(distributed + "/alpha/scripts/extra.js", "业务逻辑");
	git("add", ".");
	expect((await checkScope("publish", "plugins"))[0]).toBe(false);
}, 15000);

it("普通插件说明仍可使用项目范围，缺少声明时给出路径诊断", async () => {
	baseline();
	write("plugins/team/README.md", "说明");
	git("add", "plugins");
	expect((await checkScope("docs", "plugins"))[0]).toBe(true);
	const path = distributed + "/unknown/help.txt";
	expect(query({ files: [path] }).diagnostics.join(" ")).toContain(path);
});

it("插件版本清单和纯包发版有路径依据，未知业务文件不能冒用", { timeout: 15000 }, async () => {
	baseline();
	write("plugins/team/.codex-plugin/plugin.json", "{}");
	write("plugins/team/CHANGELOG.md", "发布");
	git("add", "plugins");
	expect((await checkScope("publish", "plugins"))[0]).toBe(true);
	baseline();
	write("packages/utils/package.json", '{"name":"@demo/utils","version":"1.0.1"}');
	write("packages/utils/CHANGELOG.md", "发布");
	git("add", "packages");
	expect((await checkScope("publish", null, "release package(s)"))[0]).toBe(true);
	write("other.txt", "unrelated");
	git("add", "other.txt");
	expect((await checkScope("publish", null, "release package(s)"))[0]).toBe(false);
});

it("损坏 Registry、越界条目、非法声明或已冲突索引不能当作空结果", () => {
	baseline();
	write(registry, '{"schemaVersion":"1","roots":[],"skills":[]}');
	expect(() => query()).toThrow();
	write(
		registry,
		JSON.stringify({ schemaVersion: "1", roots: [distributed], skills: [{ name: "bad", entry: "../bad/SKILL.md" }] }),
	);
	expect(() => query()).toThrow();
	register("alpha", "beta");
	write(alpha, "---\nname: invalid scope\n---\n");
	expect(() => query()).toThrow();
	const blob = git("rev-parse", "HEAD:" + alpha);
	execFileSync("git", ["update-index", "--index-info"], {
		cwd: root,
		input: `0 ${"0".repeat(blob.length)}\t${alpha}\n100644 ${blob} 1\t${alpha}\n100644 ${blob} 2\t${alpha}\n`,
	});
	expect(() => query({ staged: true })).toThrow();
});
