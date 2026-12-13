import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";

/**
 * 本文件为 SKILL.md 与流程参考的静态检查，不代表五组隔离对话
 * （无项目事实、有本地技能、混合授权、空选项、旧入口冲突）已在对话中执行。
 */

const skillRoot = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/init-ai-md");
const fixturesRoot = resolve(import.meta.dirname, "fixtures");

const skill = readFileSync(resolve(skillRoot, "SKILL.md"), "utf8");
const project = readFileSync(resolve(skillRoot, "references/project.md"), "utf8");
const globalFlow = readFileSync(resolve(skillRoot, "references/global.md"), "utf8");
const migration = readFileSync(resolve(skillRoot, "references/migration.md"), "utf8");
const examples = readFileSync(resolve(skillRoot, "references/execution-examples.md"), "utf8");
const stepDetails = readFileSync(resolve(skillRoot, "references/step-details.md"), "utf8");
const minimalFixture = readFileSync(resolve(fixturesRoot, "minimal-project.md"), "utf8");
const mixedFixture = readFileSync(resolve(fixturesRoot, "mixed-policy.md"), "utf8");

const newFlowTexts = [
	{ label: "SKILL.md", text: skill },
	{ label: "references/global.md", text: globalFlow },
	{ label: "references/project.md", text: project },
	{ label: "references/migration.md", text: migration },
	{ label: "references/execution-examples.md", text: examples },
	{ label: "references/step-details.md", text: stepDetails },
];

const legacyImperatives = ["整节替换", "不进入多选", "每次执行都强制", "删除全部原有内容"] as const;

describe("init-ai-md modes (static routing)", () => {
	test("SKILL.md routes by intent and declares read-only zero-write", () => {
		expect(skill).toMatch(/`references\/global\.md`/);
		expect(skill).toMatch(/`references\/project\.md`/);
		expect(skill).toMatch(/`references\/migration\.md`/);
		expect(skill).toMatch(/只问做法.*零写入/s);
		expect(skill).toMatch(/默认只读/);
	});

	test("project flow lists core templates and conditional template 12", () => {
		expect(project).toContain("templates/project-overview.md");
		expect(project).toContain("templates/project-commands.md");
		expect(project).toContain("templates/project-skills.md");
		expect(project).toMatch(/黄金集、hooks 或自定义 retention[\s\S]*`templates\/12\.memorix-memory-governance\.md`/);
	});

	test("legacy batch-replace imperatives do not re-enter executable flow text", () => {
		for (const { label, text } of newFlowTexts) {
			for (const phrase of legacyImperatives) {
				expect(text, `${label} must not instruct: ${phrase}`).not.toContain(phrase);
			}
		}
	});

	test("fixtures and examples mention five isolation scenario themes", () => {
		const fixtureAndExamples = [minimalFixture, mixedFixture, examples].join("\n");
		expect(fixtureAndExamples).toMatch(/无项目事实/);
		expect(fixtureAndExamples).toMatch(/空选项|用户未选择任何可选模板/);
		expect(fixtureAndExamples).toMatch(/混合|推送例外/);
		expect(fixtureAndExamples).toMatch(/旧入口|CLAUDE\.md/);
		expect(project).toMatch(/本地技能[\s\S]*project-skills\.md/);
	});
});
