import { describe, expect, test } from "vitest";
import { parseSkillMetadata } from "../services/skill-registry.ts";
const file = { id: "demo", plugin: "common-tools", entry: "ai-plugins/common-tools/skills/demo/SKILL.md" };
const content = '---\nname: demo\ndescription: >-\n  First\n  line\nmetadata:\n  version: "1.0.0"\n---\nprivate body';
describe("source metadata", () => {
	test("returns a summary without the body", () => {
		expect(parseSkillMetadata({ ...file, content })).toEqual({
			...file,
			name: "demo",
			version: "1.0.0",
			description: "First line",
		});
	});
	test("preserves the published folding of literal multiline descriptions", () => {
		expect(parseSkillMetadata({ ...file, content: content.replace(">-", "|-") }).description).toBe("First line");
	});
	test.each([
		content.replace("name: demo", "name: other"),
		content.replace("1.0.0", "invalid"),
		content.replace("description", "other"),
		"not frontmatter",
	])("rejects inconsistent metadata", (text) => {
		expect(() => parseSkillMetadata({ ...file, content: text })).toThrow();
	});
});
