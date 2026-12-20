import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "vitest";

const root = resolve(import.meta.dirname, "../..");
const skillRoot = resolve(root, "ai-plugins/common-tools/skills/init-prettier-git-hooks");
const rustFormat = "rumdl fmt --no-cache . && oxfmt --write .";
const rumdlInclude = 'rumdl fmt --no-cache --include "CHANGELOG.md,packages/*/CHANGELOG.md" .';
const oxfmtChangelog = 'oxfmt --write CHANGELOG.md "packages/*/CHANGELOG.md"';

function resolveTool(name: "oxfmt" | "rumdl") {
	return resolve(root, "node_modules", name, "bin", name);
}

function runTool(name: "oxfmt" | "rumdl", args: string[], cwd: string) {
	return spawnSync(process.execPath, [resolveTool(name), ...args], {
		cwd,
		encoding: "utf8",
		windowsHide: true,
	});
}

test("Rust 分支根 format 字面量统一，专项命令保留范围", () => {
	const skill = readFileSync(resolve(skillRoot, "SKILL.md"), "utf8");
	const oxfmt = readFileSync(resolve(skillRoot, "references/oxfmt.md"), "utf8");
	const playbook = readFileSync(resolve(skillRoot, "references/verification-playbook.md"), "utf8");
	for (const source of [skill, oxfmt]) {
		expect(source).toContain(rustFormat);
	}
	expect(oxfmt).toContain(rumdlInclude);
	expect(oxfmt).toContain(oxfmtChangelog);
	expect(playbook).toContain(rumdlInclude);
	expect(playbook).toContain(oxfmtChangelog);
	expect(skill).toMatch(/专项命令保留原范围/);
	expect(oxfmt).not.toMatch(/"format":\s*"rumdl fmt --no-cache --include/);
});

test("Windows rumdl 拒绝位置通配符，include 与 oxfmt 引号通配符都命中两端 CHANGELOG", () => {
	const cwd = mkdtempSync(join(tmpdir(), "changelog-scope-"));
	try {
		mkdirSync(join(cwd, "packages/demo"), { recursive: true });
		mkdirSync(join(cwd, "docs"), { recursive: true });
		writeFileSync(join(cwd, "CHANGELOG.md"), "# Changelog\n\n## 1.0.0\n\n- init\n");
		writeFileSync(join(cwd, "packages/demo/CHANGELOG.md"), "# demo\n\n## 1.0.0\n\n- init\n");
		writeFileSync(join(cwd, "docs/keep.md"), "# keep\n\nuntouched\n");

		if (process.platform === "win32") {
			const positional = runTool("rumdl", ["fmt", "--no-cache", "CHANGELOG.md", "packages/*/CHANGELOG.md"], cwd);
			expect(positional.status).toBeGreaterThan(0);
			expect(`${positional.stderr}${positional.stdout}`).toMatch(
				/packages\/\*\/CHANGELOG\.md|File not found|not found/i,
			);
		}

		const included = runTool(
			"rumdl",
			["fmt", "--no-cache", "--include", "CHANGELOG.md,packages/*/CHANGELOG.md", "."],
			cwd,
		);
		expect(included.status, included.stderr + included.stdout).toBe(0);
		expect(`${included.stdout}${included.stderr}`).toMatch(/2 files/);

		const beforeDocs = readFileSync(join(cwd, "docs/keep.md"), "utf8");
		const formatted = runTool("oxfmt", ["--write", "CHANGELOG.md", "packages/*/CHANGELOG.md"], cwd);
		expect(formatted.status, formatted.stderr + formatted.stdout).toBe(0);
		expect(`${formatted.stdout}${formatted.stderr}`).toMatch(/2 files/);
		expect(readFileSync(join(cwd, "docs/keep.md"), "utf8")).toBe(beforeDocs);
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
});

test("MDC 表格紧贴闭合 :: 会被排进表格，空行对照保持组件闭合", () => {
	const cwd = mkdtempSync(join(tmpdir(), "mdc-table-close-"));
	try {
		writeFileSync(join(cwd, ".oxfmtrc.json"), readFileSync(resolve(skillRoot, "templates/oxfmtrc.json"), "utf8"));
		const broken = ["::card{icon=star}", "", "| 名称 | 说明 |", "| --- | --- |", "| A | B |", "::", ""].join("\n");
		const fixed = ["::card{icon=star}", "", "| 名称 | 说明 |", "| --- | --- |", "| A | B |", "", "::", ""].join("\n");
		writeFileSync(join(cwd, "broken.md"), broken);
		writeFileSync(join(cwd, "fixed.md"), fixed);
		execFileSync(process.execPath, [resolveTool("oxfmt"), "--write", "broken.md", "fixed.md"], { cwd });

		const brokenAfter = readFileSync(join(cwd, "broken.md"), "utf8");
		const fixedAfter = readFileSync(join(cwd, "fixed.md"), "utf8");
		expect(brokenAfter).toMatch(/\|\s*::\s*\|/);
		expect(brokenAfter).not.toMatch(/\n::\n/);
		expect(fixedAfter).toMatch(/\n::\n/);
		expect(fixedAfter).not.toMatch(/\|\s*::\s*\|/);
		expect(fixedAfter).toContain("::card{icon=star}");
		expect(broken).toContain("| A | B |\n::");
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
});

test("技能要求 MDC 不忽略文档，并按全量、真实构建、再排版保护生成文件", () => {
	const oxfmt = readFileSync(resolve(skillRoot, "references/oxfmt.md"), "utf8");
	const playbook = readFileSync(resolve(skillRoot, "references/verification-playbook.md"), "utf8");
	const skill = readFileSync(resolve(skillRoot, "SKILL.md"), "utf8");
	for (const source of [skill, oxfmt, playbook]) {
		expect(source).toMatch(/MDC/);
		expect(source).toMatch(/::/);
	}
	expect(oxfmt).toMatch(/不得整目录忽略|不要把文档目录加入忽略/);
	expect(playbook).toMatch(/禁止整目录忽略/);
	expect(playbook).toMatch(/全量 format、真实构建、再 format|全量 → 真实构建 → 再排版/);
	expect(oxfmt).toMatch(/真实构建/);
	expect(oxfmt).toMatch(/实证路径保护|实际生成的具体文件/);
});
