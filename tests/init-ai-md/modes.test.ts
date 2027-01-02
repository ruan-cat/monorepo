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
	test("临时文件有指定位置、清理范围和失败回执", () => {
		const engineering = readFileSync(resolve(skillRoot, "instructions/common/05-engineering.md"), "utf8");
		const section = engineering.split("### 临时文件")[1]?.split("\n### ")[0];
		expect(section).toMatch(/系统临时目录.*独立子目录.*Git 忽略/);
		expect(section).toMatch(/仓库、工作树和工程测试副本.*用户指定位置.*不默认放入系统临时目录/);
		const git = readFileSync(resolve(skillRoot, "instructions/common/03-git.md"), "utf8");
		expect(git).toMatch(/clone、init 或复制工程前.*只读快查.*cleanup-agent-resources.*不凭位置删除/);
		expect(section).toMatch(/禁止直接放在磁盘根目录.*仓库根目录/);
		expect(section).toMatch(/只清理本次创建.*确认无残留.*清理失败.*路径、用途和原因/);
		expect(section).toMatch(/独占目录.*创建时.*失败和取消.*回收/);
		expect(section).toMatch(/1 万项或 500 MiB.*大型工程副本用完立即回收/);
		expect(section).toMatch(/最少脱敏证据.*年龄、路径或名称.*cleanup-agent-resources/);
		expect(section).toContain("未经用户明确限定主机、范围和回收条件，不设置定时清理。");
	});

	test("公共规则承担技能维护路由，项目模式不扩展默认写入范围", () => {
		const engineering = readFileSync(resolve(skillRoot, "instructions/common/05-engineering.md"), "utf8");
		const section = engineering.split("### Agent Skills 维护")[1]?.split("\n### ")[0];
		expect(section).toContain("ruancat-skill-creator");
		expect(section).toMatch(/误触发.*漏步骤.*越界.*假完成/);
		expect(section).toContain("只读请求停在诊断");
		expect(section).toContain("日常使用、安装和纯升版不启动改写");
		expect(section).toContain("不给业务仓复制维护设施");
		expect(section).toContain("新增或改变 CI 门禁前确认");
		expect(project).toContain("默认只有目标根目录的");
		expect(project).toContain("不覆盖用户自定义内容");
	});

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

describe("项目事故入口（静态指引）", () => {
	const template = readFileSync(resolve(skillRoot, "templates/project-skills.md"), "utf8");

	test("只有独立索引时也能给根指令加一条短链接，重复初始化不追加", () => {
		const link = "[事故索引](docs/incidents/README.md)";
		expect(skill).toContain("references/project.md#事故入口");
		expect(project).toMatch(/独立索引.*授权.*AGENTS\.md/);
		expect(template.split(link)).toHaveLength(2);
		expect(template).toMatch(/没有本地技能.*不生成技能表/);
		expect(minimalFixture).toContain(link);
		expect(minimalFixture).toMatch(/已有.*入口.*第二次差异为空/);
	});

	test("空项目零新增，未授权时既不复制模板也不安装技能", () => {
		const empty = minimalFixture.split("## 输入 B")[1]?.split("## 输入 C")[0];
		expect(project).toContain("新增文件数为 0");
		expect(template).toMatch(/没有.*索引.*不生成.*链接/);
		expect(empty).toMatch(/无项目事实[\s\S]*新增文件数为 0[\s\S]*docs\/incidents\//);
		expect(skill).toMatch(/install-skills.*全局.*record-bug-fix-memory/);
		for (const text of [skill, project, stepDetails, template]) {
			expect(text).not.toMatch(/确认之后才复制|安装技能包里的可选模板|templates\/record-bug-fix-memory/);
		}
	});

	test("旧副本原位只读，先对照来源、定制和撤销方法，混合布局不能直接改指向", () => {
		expect(project).toMatch(/旧版.*混合.*原位读取.*不改指向/);
		expect(template).toMatch(/旧版.*只读.*不把旧写入要求带入技能表/);
		expect(minimalFixture).toMatch(/同名冲突.*保留的定制.*两个索引均无差异/);
		expect(stepDetails).toMatch(/扁平.*嵌套.*同名/);
		expect(stepDetails).toMatch(/来源.*定制/);
		expect(stepDetails).toMatch(/逐项.*撤销/);
		expect(stepDetails).toMatch(/未.*授权.*停止/);
	});

	test("云任务按项目入口只读命中项，兼容旧版和无历史项目", () => {
		const cloud = readFileSync(resolve(skillRoot, "../init-linux-cloud-agent-env/SKILL.md"), "utf8");
		expect(cloud).toMatch(/AGENTS\.md.*docs\/incidents\/README\.md/);
		expect(cloud).toMatch(/旧.*record-bug-fix-memory.*只读/);
		expect(cloud).toMatch(/没有.*入口.*跳过/);
		expect(cloud).not.toMatch(/首先阅读.*record-bug-fix-memory/);
	});
});
