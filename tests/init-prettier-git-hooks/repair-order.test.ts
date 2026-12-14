import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";

const skill = readFileSync(
	resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/init-prettier-git-hooks/SKILL.md"),
	"utf8",
);

test("活动命令先隔离验证、再安装、最后复核现场", () => {
	const repair = skill.split("### 修复其他仓库的 simple-git-hooks.mjs")[1].split("## 5.")[0];
	const commands = repair.split(/\r?\n/).filter((line) => line.startsWith("node "));
	expect(commands).toEqual([
		"node <本技能目录>/scripts/verify-post-commit-hook.mjs",
		"node <本技能目录>/scripts/install-simple-git-hooks.mjs",
		"node <本技能目录>/scripts/verify-post-commit-hook.mjs --check-live",
	]);
	expect(skill).not.toContain('"prepare": "simple-git-hooks"');
});
