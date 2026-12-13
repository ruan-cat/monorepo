import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";

const root = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/init-ai-md");
const skill = readFileSync(resolve(root, "SKILL.md"), "utf8");
const project = readFileSync(resolve(root, "references/project.md"), "utf8");
const stepDetails = readFileSync(resolve(root, "references/step-details.md"), "utf8");
const template = readFileSync(resolve(root, "templates/12.memorix-memory-governance.md"), "utf8");
const examples = readFileSync(resolve(root, "references/execution-examples.md"), "utf8");

describe("init-ai-md Memorix governance", () => {
	test("INIT-01 conditional governance: template 12 only with Memorix evidence", () => {
		expect(project).toMatch(/黄金集、hooks 或自定义 retention[\s\S]*`templates\/12\.memorix-memory-governance\.md`/);
		expect(project).toContain(".memorix/golden-set/");
		expect(project).toContain(".memorix/hooks.json");
		expect(examples).toMatch(/已有自定义 retention 规则保留/);
		expect(examples).toMatch(/黄金集、hooks 或自定义 retention 证据/);

		expect(skill).toMatch(/不因为用户没选模板就补写模板 12/);
		expect(stepDetails).toMatch(/没有黄金集、hooks 或自定义 retention 证据时，跳过模板 12/);
		expect(examples).toContain("用户未选择任何可选模板");
		expect(examples).toMatch(/没有黄金集、hooks 或自定义 retention 证据时，不写模板 12/);
		expect(project).toMatch(/没有独有约束、可执行命令、本地技能和专项证据时，允许零新增/);
	});

	test("INIT-02 keeps the template short and points to use-memorix", () => {
		expect(template.match(/^## .+$/gm)).toEqual(["## Memorix 记忆治理"]);
		expect(template).toContain("use-memorix");
		expect(template).toContain(".memorix/golden-set/");
		expect(template).toContain(".memorix/hooks.json");
		expect(template).toContain("MEMORIX_DATA_DIR");
		expect(template).not.toContain("memorix serve");
		expect(template).toContain("多项同时存在");
		expect(template).not.toContain("仅有自定义 retention");
		expect(template).not.toContain("仅有 `.memorix/hooks.json`");
		expect(template).not.toContain("仅有 `.memorix/golden-set/`");
	});

	test("INIT-03 documents custom-content preservation with concrete fixtures", () => {
		expect(examples).toContain("自定义 retention 规则保留");
		expect(examples).toContain("用户未选择任何可选模板");
		expect(skill).toMatch(/只补.*缺失.*不覆盖.*自定义/s);
	});
});
