import { expect, it } from "vitest";
import { lifecycle } from "../src/lifecycle";
const old = [
	{ id: 1, prompt: "a", custom: { keep: true } },
	{ id: 2, prompt: "b" },
];
const retired = { status: "retired", reason: "已下线" };
const replace = (superseded_by: unknown) => ({ status: "superseded", reason: "需求调整", superseded_by });
it("保留原题，允许补字段和追加同请求替代题", () => {
	const next = [
		{ ...old[0], lifecycle: replace(3) },
		{ ...old[1], extra: 1 },
		{ id: 3, prompt: "a" },
	];
	expect(lifecycle(next, old)).toEqual({
		active: next.slice(1),
		total: 3,
		findings: [{ code: "review-lifecycle", severity: "review", id: 1 }],
	});
});
it("替代链可终止于退役题", () => {
	const list = [
		{ id: "a", lifecycle: replace("b") },
		{ id: "b", lifecycle: replace("c") },
		{ id: "c", lifecycle: retired },
	];
	expect(lifecycle(list).active).toHaveLength(0);
	expect(lifecycle(list, list).findings).toHaveLength(0);
	expect(lifecycle([{ id: "a" }, ...list.slice(1)], list).findings[0].code).toBe("history-changed");
});
it("删除重排改写和重复编号均失败", () => {
	for (const next of [old.slice(1), [...old].reverse(), [{ ...old[0], custom: {} }, old[1]], [...old, old[0]]])
		expect(lifecycle(next, old).findings.some((f) => f.severity === "error")).toBe(true);
});
it("拒绝无依据、错型、越界、成环及混合退役", () => {
	for (const data of [
		null,
		{},
		replace("2"),
		replace(3),
		replace(1),
		{ ...retired, reason: " " },
		{ ...retired, superseded_by: 2 },
	]) {
		const result = lifecycle([{ id: 1, lifecycle: data }, { id: 2 }]);
		expect(result.active).toHaveLength(2);
		expect(result.findings[0].code).toBe("invalid-lifecycle");
	}
	expect(
		lifecycle([
			{ id: 1, lifecycle: replace(2) },
			{ id: 2, lifecycle: replace(1) },
		]).findings.some((f) => f.severity === "error"),
	).toBe(true);
});
