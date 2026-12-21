import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";

// 双向核对现行目录。旧入口退役后仍以实际文件为准，历史文章无需补 YAML 或改标题。
function checkIndex(markdown: string, cases: Map<string, string>, reports: Set<string>) {
	const section = markdown.split(/^## 案例\r?$/m)[1]?.split(/^## /m)[0];
	const rows = section?.split(/\r?\n/).filter((line) => line.trim());
	if (!rows?.length) throw new Error("缺少案例索引");
	const remaining = new Set(cases.keys());
	let previous = "";
	for (const row of rows) {
		const match = /^- \[(\d{4}-\d{2}-\d{2}) · [^\]]+\]\((?:\.\/)?([\w-]+\.md)\) — \S.*$/.exec(row);
		if (!match) throw new Error("案例行格式或相对链接异常");
		const [, date, name] = match;
		const shortDate = date.slice(2, 7) + date.slice(8);
		if (!name.startsWith(shortDate + "-")) throw new Error(`日期不符 ${name}`);
		const body = cases.get(name);
		if (body === undefined) throw new Error(`案例断链 ${name}`);
		if (!remaining.delete(name)) throw new Error(`重复案例 ${name}`);
		if (previous > name) throw new Error("案例未按日期和文件名升序排列");
		previous = name;
		if (!body.trim()) throw new Error(`空案例 ${name}`);
		for (const [, href] of body.matchAll(/\]\(((?:\.\.?\/)[^)#]*?reports\/[^)#]+)(?:#[^)]*)?\)/g)) {
			if (!reports.has(href)) throw new Error(`报告断链 ${name}`);
		}
	}
	if (remaining.size) throw new Error("存在未收录的案例");
	const links = markdown.match(/\]\((?:\.\/)?(?:\d{2}-\d{4}|\d{4}-\d{2}-\d{2})-[\w-]+\.md\)/g);
	if (links?.length !== rows.length) throw new Error("案例列表以外重复引用或遗漏链接");
}

test("离线从仓库索引逐项读回，目录没有孤立案例，报告指向实际文件", () => {
	const dir = resolve(import.meta.dirname, "../../docs/incidents");
	const cases = new Map<string, string>();
	for (const file of readdirSync(dir, { withFileTypes: true })) {
		if (!file.isFile()) throw new Error(`未分类资产 ${file.name}`);
		if (file.name !== "README.md") cases.set(file.name, readFileSync(resolve(dir, file.name), "utf8"));
	}
	const reports = readdirSync(resolve(dir, "../reports"), { withFileTypes: true })
		.filter((file) => file.isFile())
		.map((file) => `../reports/${file.name}`);
	checkIndex(readFileSync(resolve(dir, "README.md"), "utf8"), cases, new Set(reports));
});

describe("合成索引正反例", () => {
	const first = "- [2001-01-01 · 甲](./01-0101-a.md) — 旧格式。";
	const second = "- [2001-01-01 · 乙](./01-0101-b.md) — 可查报告。";
	const cases = new Map([
		["01-0101-a.md", "# 旧标题没有日期\n\n保留原证据。"],
		["01-0101-b.md", "[依据](../reports/sample.md)"],
	]);
	const index = `## 案例\n\n${first}\n${second}\n`;
	const reports = new Set(["../reports/sample.md"]);

	test("无头部旧文和同日多份案例可读，报告丢失或沿用原先的失效路径时会报错", () => {
		expect(() => checkIndex(index, cases, reports)).not.toThrow();
		expect(() => checkIndex(index, cases, new Set())).toThrow("报告断链");
		const stale = new Map(cases).set("01-0101-b.md", "[依据](../../../../docs/reports/sample.md)");
		expect(() => checkIndex(index, stale, reports)).toThrow("报告断链");
	});

	test.each([
		["案例断链", index.replace("-b.md", "-missing.md")],
		["未收录", index.replace(first, "")],
		["重复案例", index.replace(second, first)],
		["重复引用", index + `## 其他\n${first}`],
		["重复引用", index + "## 其他\n[旧链接](./2001-01-01-b.md)"],
		["日期不符", index.replace("01-0101-b.md", "2001-01-01-b.md")],
		["日期不符", index.replace("2001-01-01 · 乙", "2001-01-02 · 乙")],
		["升序", `## 案例\n${second}\n${first}`],
		["相对链接异常", index.replace("./01-", "../01-")],
	])("检出%s", (error, changed) => {
		expect(() => checkIndex(changed, cases, reports)).toThrow(error);
	});
});
