import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";

const root = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/init-ai-md");
const skill = readFileSync(resolve(root, "SKILL.md"), "utf8");
const project = readFileSync(resolve(root, "references/project.md"), "utf8");
const local = readFileSync(resolve(root, "references/local-scope.md"), "utf8");

describe("init-ai-md 局部范围静态约定", () => {
	test("项目默认只写根，点名后才进入局部流程", () => {
		expect(skill).toMatch(/默认只写根目录 .*明确指定.*references\/local-scope\.md/);
		expect(project).toMatch(/仅当用户明确指定.*local-scope\.md.*默认不遍历/);
	});

	test("分开判断仓库边界和客户端指令继承", () => {
		expect(local).toContain("git rev-parse --show-toplevel");
		expect(local).toMatch(/客户端.*指令查找范围.*优先级/);
		expect(local).toMatch(/保留项目特例.*不把外层仓库.*授权带入独立仓库/);
	});

	test("只写授权路径，覆盖独立仓、同仓子包与无需写入的普通目录", () => {
		expect(local).toContain("只写明确授权的目标路径");
		expect(local).toMatch(/SmallAliceWeb\/drill-docx.*Git 根不同.*外层文件保持原样/);
		expect(local).toMatch(/pnpm 子包.*pnpm-workspace\.yaml.*packages\/ui\/AGENTS\.md/);
		expect(local).toMatch(/普通子目录.*不创建 .*docs\/AGENTS\.md/);
		expect(local).toContain("第二次差异应为空");
	});
});
