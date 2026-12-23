import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { beforeAll, expect, test } from "vitest";
import { parseEntry } from "../../packages/skill-check/src/discover";

const name = "record-bug-fix-memory";
const skills = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills");
const source = resolve(skills, name);
let temporary: string;
let installed: string;
const read = (path: string) => readFileSync(resolve(installed, path), "utf8").replaceAll("\r\n", "\n");
const resources = [
	"references/recording.md",
	"references/retrieval.md",
	"references/migration.md",
	"references/storage-boundaries.md",
	"templates/incident.md",
	"templates/index.md",
	"evals/evals.json",
	"evals/triggers.json",
];

beforeAll(() => {
	temporary = mkdtempSync(join(tmpdir(), "incident-package-"));
	installed = join(temporary, "skills", name);
	const cleanup = () => rmSync(temporary, { recursive: true, force: true });
	try {
		cpSync(source, installed, { recursive: true });
	} catch (error) {
		cleanup();
		throw error;
	}
	return cleanup;
});

test("正式入口位于 common-tools 一级技能目录", () => {
	expect(existsSync(resolve(source, "SKILL.md"))).toBe(true);
});

test("隔离副本保留原触发词和修复反例，提供带停止点的用户问法", () => {
	const text = read("SKILL.md");
	const header = parseEntry(Buffer.from(text))?.header;
	expect(header).toMatchObject({
		name,
		metadata: { author: "github.com/ruan-cat/monorepo", version: expect.stringMatching(/^\d+\.\d+\.\d+$/) },
	});
	expect(header?.metadata).not.toHaveProperty("dependencies");
	const old = `当用户要求在 bug 已经定位并修复后，记录排错经验、事故结论、AI 记忆更新、 复盘摘要或本地 MCP 记忆时使用。这个技能只负责沉淀 "发生了什么、为什么会发生、如何修好、以后要记住什么"， 不要把它用于实际修复 bug。`;
	expect(header?.description).toMatch(/^.+查询.+迁移/);
	expect(String(header?.description).startsWith(old)).toBe(true);
	for (const intent of ["记录", "查", "迁移", "没确认"]) {
		expect(text).toMatch(new RegExp("「[^」]*" + intent + "[^」]*」[^\\n]+"));
	}
});

test("主入口和分支指引均保留只读、冲突、重复请求与独立授权的停止条件", () => {
	expect(read("SKILL.md")).toMatch(/仅授权记录时只写.*案例和索引.*不写 Memorix/);
	expect(read("references/recording.md")).toMatch(/同名不同文.*两处均不写/);
	expect(read("references/recording.md")).toMatch(/内容一致，只补索引/);
	expect(read("references/retrieval.md")).toMatch(/旧项目按已有指向原位阅读/);
	expect(read("references/migration.md")).toMatch(/源或目标漂移.*停止受影响步骤/);
	expect(read("references/migration.md")).toMatch(/未获清理授权时保留原件/);
	expect(read("references/storage-boundaries.md")).toMatch(/只有本地记录授权时.*不创建会话.*不写入/);
});

test("所有分发资源可从入口到达，副本没有额外案例、链接逃逸或开发机路径", () => {
	const files = readdirSync(installed, { recursive: true, withFileTypes: true }).filter(
		(entry) => !entry.isDirectory(),
	);
	const paths = files.map((file) => relative(installed, join(file.parentPath, file.name)).split(sep).join("/"));
	expect(files.every((entry) => entry.isFile())).toBe(true);
	expect(paths.sort()).toEqual(["SKILL.md", ...resources].sort());
	const entry = read("SKILL.md");
	for (const resource of resources) expect(entry).toContain("](" + resource + ")");
	for (const path of paths) {
		const text = read(path);
		expect(text).not.toMatch(/[a-z]:[\\/]|\/Users\/|\/home\/|\d{4}-\d{2}-\d{2}-[\w-]+\.md/i);
		if (!path.endsWith(".md")) continue;
		for (const [, target] of text.matchAll(/\]\(([^)]+)\)/g)) {
			const linked = resolve(installed, dirname(path), target);
			expect(paths).toContain(relative(installed, linked).split(sep).join("/"));
		}
	}
});

test("独立题集有可观察结果，覆盖旧说法、查询、迁移及易混淆的反例", () => {
	const verifier = resolve(skills, "ruancat-skill-creator/scripts/skill-check.mjs");
	const report = JSON.parse(
		execFileSync(process.execPath, [verifier, installed, "--json"], { cwd: temporary, encoding: "utf8" }),
	);
	const { evals } = JSON.parse(read("evals/evals.json"));
	const { cases } = JSON.parse(read("evals/triggers.json"));
	expect(report.skills).toHaveLength(1);
	expect(report.skills[0]).toMatchObject({ evals: evals.length, triggers: cases.length });
	expect(evals.length).toBeGreaterThanOrEqual(8);
	for (const item of evals) {
		expect(item.expectations.length).toBeGreaterThanOrEqual(2);
		expect(item.expectations.join(" ")).toMatch(/不|无|零|仅|只/);
	}
	expect(new Set(cases.map(({ id }: { id: string }) => id)).size).toBe(cases.length);
	for (const active of [true, false]) {
		const prompts = cases.filter((item: { should_trigger: boolean }) => item.should_trigger === active);
		expect(prompts.length).toBeGreaterThanOrEqual(8);
		const words = active
			? ["排错经验", "事故结论", "AI 记忆更新", "复盘摘要", "本地 MCP 记忆", "查", "迁移"]
			: ["修复", "安装", "提炼"];
		for (const word of words) expect(prompts.some(({ query }: { query: string }) => query.includes(word))).toBe(true);
	}
});

test("用随包模板生成可离线读取的合成案例，移除安装副本不影响项目数据", () => {
	const data: Record<string, string> = {
		date: "2025-01-02",
		title: "导出为空",
		tag: "export",
		symptom: "导出结果缺少全部行",
		signal: "首猜网络超时，新日志显示请求成功",
		cause: "过滤条件默认排除全部行",
		fix: "空条件时保留所有行",
		verification: "全新进程中两条样本均导出，指定过滤条件仍只导出一条",
		constraint: "同时复测空条件和指定条件",
		summary: "空过滤条件导致导出为空，复测两类条件",
		exceptions: "保留旧报告",
	};
	const copy = join(temporary, "original-install", name);
	cpSync(installed, copy, { recursive: true });
	const render = (template: string) =>
		readFileSync(join(copy, template), "utf8").replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
			expect(data).toHaveProperty(key);
			return data[key];
		});
	const dir = join(temporary, "project/docs/incidents");
	mkdirSync(dir, { recursive: true });
	const file = data.date.slice(2, 7) + data.date.slice(8) + "-empty-export.md";
	expect(file).toBe("25-0102-empty-export.md");
	const article = render("templates/incident.md");
	const index = render("templates/index.md").replace("./incident.md", "./" + file);
	writeFileSync(join(dir, file), article);
	writeFileSync(join(dir, "README.md"), index);
	rmSync(copy, { recursive: true });
	const saved = readFileSync(join(dir, "README.md"), "utf8");
	expect(saved).toBe(index);
	expect(saved).toContain(data.summary);
	expect(saved).toContain(data.exceptions);
	expect(saved).toContain("- [" + data.date + " · " + data.title + "](./" + file + ") — " + data.summary);
	const links = Array.from(saved.matchAll(/\]\(([^)]+)\)/g), (match) => match[1]);
	expect(links).toEqual(["./" + file]);
	const contents = readFileSync(resolve(dir, links[0]));
	expect(contents.toString()).toBe(article);
	const incident = parseEntry(contents);
	expect(incident?.header).toEqual({ date: data.date, status: "resolved", tags: ["export"], related_skills: [] });
	expect(incident?.body.match(/^## /gm)).toHaveLength(6);
	for (const key of ["symptom", "signal", "cause", "fix", "verification", "constraint"]) {
		expect(incident?.body).toContain(data[key]);
	}
});

test("整插件包含嵌套模板在内只有一个可发现的同名入口", () => {
	const plugin = join(temporary, "common-tools");
	cpSync(dirname(skills), plugin, {
		recursive: true,
		filter: (path) => !["node_modules", ".agent", ".claude"].includes(basename(path)),
	});
	const matches = readdirSync(plugin, { recursive: true, withFileTypes: true })
		.filter((file) => file.name === "SKILL.md")
		.map((file) => join(file.parentPath, file.name))
		.filter((path) => parseEntry(readFileSync(path))?.header.name === name)
		.map((path) => relative(plugin, path).split(sep).join("/"));
	expect(matches).toEqual(["skills/" + name + "/SKILL.md"]);
});
