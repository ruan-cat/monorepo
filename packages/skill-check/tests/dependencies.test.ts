import { expect, test } from "vitest";
import { analyzeDependencies } from "../src/dependencies.ts";
import { discover, type Snapshot } from "../src/discover.ts";

const common = "ai-plugins/common-tools/skills";
const dev = "ai-plugins/dev-skills/skills";
const caller = `${common}/caller`;
const provider = `${common}/provider`;
const script = `${caller}/scripts/start.mjs`;
const relative = "../../provider/scripts/api.js";
const registry = "ai-plugins/skill-registry.json";

function skill(files: Snapshot, root: string, dependencies = "", body = "") {
	const name = root.split("/").at(-1);
	const declaration = dependencies ? `\n  dependencies: ${dependencies}` : "";
	files.set(
		`${root}/SKILL.md`,
		Buffer.from(`---\nname: ${name}\ndescription: Example\nmetadata:\n  version: "1.0.0"${declaration}\n---\n${body}`),
	);
}

function snapshot(...roots: string[]): Snapshot {
	const files: Snapshot = new Map();
	const skills = roots.map((root) => {
		skill(files, root);
		return { name: root.split("/").at(-1), entry: `${root}/SKILL.md` };
	});
	files.set(registry, Buffer.from(JSON.stringify({ schemaVersion: "1", roots: [common, dev], skills })));
	return files;
}

function analyze(files: Snapshot, single?: string) {
	return analyzeDependencies(files, discover(files, single).roots, single);
}

test("无清单时只有已确认完整的分发输入可以断言必需技能缺失", () => {
	const files = snapshot(caller, `${dev}/peer`, "ai-plugins/low-frequency-skill/skills/other");
	files.delete(registry);
	skill(files, caller, "provider");
	skill(files, ".agents/skills/provider");
	const roots = discover(files).roots;
	expect(analyzeDependencies(files, roots, undefined, "distribution").findings.get(caller)).toMatchObject([
		{ code: "missing-dependency", severity: "error", target: "provider" },
	]);
	expect(analyze(files).findings.get(caller)).toMatchObject([{ code: "unverified-dependency", severity: "review" }]);
	const cropped: Snapshot = new Map([[`${caller}/SKILL.md`, files.get(`${caller}/SKILL.md`)!]]);
	expect(analyze(cropped, caller).findings.get(caller)).toMatchObject([
		{ code: "unverified-dependency", severity: "review", target: "provider" },
	]);
});

test("本地同名项和模板不能代替分发目标，折叠声明定位到名称所在行", () => {
	const files = snapshot(caller);
	skill(files, caller, ">-\n    https://example.org/doc\n    provider");
	skill(files, ".agents/skills/provider");
	skill(files, `${caller}/templates/provider`);
	expect(analyze(files).findings.get(caller)).toContainEqual(
		expect.objectContaining({
			code: "missing-dependency",
			severity: "error",
			kind: "required",
			path: `${caller}/SKILL.md`,
			line: 8,
			target: "provider",
		}),
	);
});

test("外链、可选协作和双向说明不进入依赖图，分发名称优先采用分发方", () => {
	const files = snapshot(caller, provider);
	skill(files, caller, '"https://example.org/doc provider"', "可选 [provider](../provider/SKILL.md)");
	skill(files, provider, "", "[caller](../caller/SKILL.md)");
	skill(files, ".agents/skills/provider");
	const result = analyze(files);
	expect(result.edges).toEqual([
		{ from: caller, to: provider, kind: "required", path: `${caller}/SKILL.md`, line: 6, target: "provider" },
	]);
	expect(result.registryFindings).toEqual([]);
	expect([...result.findings.values()].flat()).toEqual([]);
});

test("跨插件分发后按同级目录解析导入，声明和运行引用都指向实际提供方", () => {
	const peer = `${dev}/provider`;
	const files = snapshot(caller, peer);
	skill(files, caller, "provider");
	const path = `${caller}/scripts/main.mjs`;
	const target = "../../provider/scripts/api.mjs";
	files.set(path, Buffer.from(`import "${target}"`));
	files.set(`${peer}/scripts/api.mjs`, Buffer.from("export {}"));
	skill(files, ".agents/skills/provider");
	const result = analyze(files);
	expect(result.registryFindings).toEqual([]);
	expect([...result.findings.values()].flat()).toEqual([]);
	expect(result.edges).toMatchObject([
		{ kind: "required", from: caller, to: peer },
		{ kind: "module", from: caller, to: peer, path, target, line: 1 },
	]);
	skill(files, caller);
	expect(analyze(files).findings.get(caller)).toMatchObject([
		{ code: "undeclared-dependency", severity: "error", target: "provider" },
	]);
});

test("跨插件资源缺失时同名局部技能和模板不能补位，目标链接也不能替代普通文件", () => {
	const peer = `${dev}/provider`;
	const files = snapshot(caller, peer);
	skill(files, caller, "provider");
	files.set(script, Buffer.from(`import "${relative}"`));
	for (const other of [".agents/skills/provider", `${caller}/templates/provider`]) {
		skill(files, other);
		files.set(`${other}/scripts/api.js`, Buffer.from("export {}"));
	}
	const result = analyze(files);
	expect(result.edges.find(({ kind }) => kind === "module")?.to).toBe(peer);
	expect(result.findings.get(caller)).toMatchObject([{ code: "missing-module", severity: "error", target: relative }]);
	files.set(`${peer}/scripts/api.js`, null);
	expect(analyze(files).findings.get(caller)).toMatchObject([{ code: "unsafe-module", severity: "error" }]);
});

test("两个分发目录内存在同名提供方时报告歧义，不任意挑选目标", () => {
	const files = snapshot(caller, provider, `${dev}/provider`);
	skill(files, caller, "provider");
	files.set(script, Buffer.from(`import "${relative}"`));
	files.set(`${provider}/scripts/api.js`, Buffer.from("export {}"));
	const result = analyze(files);
	expect(result.edges).toEqual([]);
	expect(result.findings.get(caller)).toMatchObject([
		{ code: "ambiguous-dependency", severity: "error", kind: "required", target: "provider" },
		{ code: "ambiguous-dependency", severity: "error", kind: "module", target: relative },
	]);
});

test("未采用清单的仓库和项目自有技能可依赖外部安装，不能因缺少目标判错", () => {
	const files = snapshot(caller);
	const local = ".agents/skills/another";
	skill(files, local, "unknown");
	expect(analyze(files).findings.get(local)).toMatchObject([{ code: "unverified-dependency", severity: "review" }]);
	files.delete(registry);
	skill(files, caller, "provider");
	expect(analyze(files).findings.get(caller)).toMatchObject([{ code: "unverified-dependency", severity: "review" }]);
});

test("单款检查即使传入完整快照也不借用其他目录或清单断言外部模块", () => {
	const files = snapshot(caller, provider);
	skill(files, caller, "provider");
	files.set(script, Buffer.from(`import "${relative}"`));
	files.set(`${provider}/scripts/api.js`, null);
	const result = analyze(files, caller);
	expect(result.registered.size).toBe(0);
	expect(result.edges).toEqual([]);
	expect(result.findings.get(caller)).toMatchObject([
		{ code: "unverified-dependency", severity: "review", reason: expect.any(String) },
		{ code: "unverified-module", severity: "review", target: relative, reason: expect.any(String) },
	]);
});

test("脱离 Git 的单款目录以自身为根，只为外部模块给出复核提示", () => {
	const files: Snapshot = new Map([
		["SKILL.md", Buffer.from("---\nname: caller\ndescription: Example\n---\n")],
		["scripts/start.mjs", Buffer.from(`import "./helpers.js";\nimport "${relative}"`)],
		["scripts/helpers.js", Buffer.from("export {}")],
	]);
	expect(analyze(files, ".").findings.get(".")).toMatchObject([
		{ code: "unverified-module", target: relative, severity: "review", line: 2 },
	]);
});

test("清单漏登不掩盖明确的断链，也不依靠版本字段核对技能名称", () => {
	const files = snapshot(caller);
	skill(files, caller, "provider");
	skill(files, provider);
	files.set(script, Buffer.from(`import "${relative}"`));
	const result = analyze(files);
	expect(result.registered.get(caller)).toBe("caller");
	expect(result.registryFindings).toContainEqual(
		expect.objectContaining({ code: "invalid-registry", severity: "incomplete", target: `${provider}/SKILL.md` }),
	);
	expect(result.findings.get(caller)).toContainEqual(
		expect.objectContaining({ code: "missing-module", severity: "error", target: relative }),
	);
});

test("从语法树提取导入、再导出和字面量动态导入，跳过伪代码、示例和生成物", () => {
	const files = snapshot(caller, provider);
	skill(files, caller, "provider");
	files.set(`${provider}/scripts/api.js`, Buffer.from("export const api = 1"));
	const source = [
		'// import "../../provider/broken.mjs"',
		`const fake = 'export * from "../../provider/broken.mjs"'`,
		`import "${relative}"`,
		`export * from "${relative}"`,
		`export { api } from "${relative}"`,
		`async function run() { return import("${relative}") }`,
		'throw Error("禁止执行")',
	];
	files.set(script, Buffer.from(source.join("\n")));
	for (const path of [
		"example.js",
		"scripts/templates/sample.mjs",
		"scripts/fixtures/test.mjs",
		"scripts/dist/out.js",
	]) {
		files.set(`${caller}/${path}`, Buffer.from("import(unknown)"));
	}
	const result = analyze(files);
	expect(result.edges.filter(({ kind }) => kind === "module").map(({ line }) => line)).toEqual([3, 4, 5, 6]);
	expect([...result.findings.values()].flat()).toEqual([]);
});

test("直接跨技能导入缺少声明和目标时两处错误均可独立定位，补齐后放行", () => {
	const files = snapshot(caller, provider);
	files.set(script, Buffer.from(`\nimport "${relative}"`));
	const result = analyze(files);
	const findings = result.findings.get(caller);
	expect(findings).toContainEqual(expect.objectContaining({ code: "undeclared-dependency", severity: "error" }));
	expect(findings).toContainEqual(
		expect.objectContaining({
			code: "missing-module",
			severity: "error",
			kind: "module",
			path: script,
			line: 2,
			target: relative,
		}),
	);
	files.set(`${provider}/scripts/api.js`, Buffer.from("export {}"));
	skill(files, caller, "provider");
	expect([...analyze(files).findings.values()].flat()).toEqual([]);
});

test("无法解析的脚本、运行时表达式及缺失源码只要求复核", () => {
	const files = snapshot(caller);
	files.set(script, Buffer.from("function run(path) { return import(path) }"));
	files.set(`${caller}/scripts/new.js`, Buffer.from("export type New = {}"));
	files.set(`${caller}/scripts/link.js`, null);
	const findings = analyze(files).findings.get(caller)!;
	expect(findings).toHaveLength(3);
	expect(findings.every(({ severity, reason }) => severity === "review" && reason)).toBe(true);
	expect(findings).toContainEqual(expect.objectContaining({ code: "dynamic-import", line: 1, path: script }));
});

test.each([
	"../../../../../../outside.mjs",
	"../../../skills/provider/scripts/api.js",
	"file:///tmp/input.js",
	"../../provider/scripts/%2Foutside.js",
])("阻止越界或无法保持安装布局的引用 %s", (target) => {
	const files = snapshot(caller, provider);
	skill(files, caller, "provider");
	files.set(script, Buffer.from(`import "${target}"`));
	expect(analyze(files).findings.get(caller)).toMatchObject([{ code: "unsafe-module", severity: "error", target }]);
});

test.each(["scripts", "scripts/api.js"])("不跟随目标目录或文件上的链接 %s", (link) => {
	const files = snapshot(caller, provider);
	skill(files, caller, "provider");
	files.set(script, Buffer.from(`import "${relative}"`));
	files.set(`${provider}/${link}`, null);
	expect(analyze(files).findings.get(caller)).toMatchObject([{ code: "unsafe-module", severity: "error" }]);
});
