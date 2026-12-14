import { expect, test } from "vitest";
import { sameOutside } from "../../ai-plugins/common-tools/skills/init-ai-md/scripts/compare-outside.mjs";

test("只允许 Markdown 围栏前减少一个多余的换行", () => {
	const outside = (prefix: string, suffix = "\n", config: object | null = null) => ({ prefix, suffix, config });
	expect(sameOutside(outside("\n"), outside(""))).toBe(true);
	expect(sameOutside(outside("保留\n\n\n"), outside("保留\n\n"))).toBe(true);
	expect(sameOutside(outside("保留\n\n"), outside("保留\n"))).toBe(false);
	expect(sameOutside(outside("保留\n\n\n"), outside("改动\n\n"))).toBe(false);
	expect(sameOutside(outside("保留", "后文"), outside("保留后文", ""))).toBe(false);
	expect(sameOutside(outside("\n", "", {}), outside("", "", {}))).toBe(false);
	expect(sameOutside(outside("", "", { keep: true }), outside("", "", {}))).toBe(false);
});
