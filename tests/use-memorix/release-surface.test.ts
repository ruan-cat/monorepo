import { readSkillSources } from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/read-skill-sources.mjs";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";

const root = resolve(import.meta.dirname, "../..");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");

describe("use-memorix release surface", () => {
	test("RELEASE-01 hard-cuts the old tree and distributed id", () => {
		expect(existsSync(resolve(root, "ai-plugins/low-frequency-skill/skills/init-simple-memorix"))).toBe(false);
		const { skills } = readSkillSources(root);
		expect(skills.find((item) => item.id === "init-simple-memorix")).toBeUndefined();
		expect(skills.find((item) => item.id === "use-memorix")).toMatchObject({
			plugin: "common-tools",
			entry: "ai-plugins/common-tools/skills/use-memorix/SKILL.md",
		});
	});

	test("RELEASE-03 removes the old name from active surfaces", () => {
		for (const file of [
			"ai-plugins/common-tools/README.md",
			"ai-plugins/dev-skills/README.md",
			"ai-plugins/low-frequency-skill/README.md",
			"ai-plugins/docs/README.md",
			"ai-plugins/docs/use-vercel-skills-install.md",
			"README.md",
			"ai-plugins/common-tools/skills/install-mcp/SKILL.md",
			"AGENTS.md",
		])
			expect(read(file), file).not.toContain("init-simple-memorix");
	});
});
