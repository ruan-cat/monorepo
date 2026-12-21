import { createHash } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, resolve, sep } from "node:path";
import { describe, expect, onTestFinished, test } from "vitest";

type Files = Record<string, string>;
type Relocation = { file: string; report: string };
const fixture: Record<"flat" | "nested" | "partial" | "conflict" | "expected", Files> & { custom: string } = JSON.parse(
	readFileSync(resolve(import.meta.dirname, "fixtures/legacy-incidents.json"), "utf8"),
);
const flat = ".agents/skills/record-bug-fix-memory";
const nested = ".agents/skills/fix-bug/record-bug-fix-memory";
const target = "docs/incidents";
const index = `${target}/README.md`;
const sample = { file: "2001-01-02-beta.md", report: "sample.md" };
const alpha = `${target}/2001-01-01-alpha.md`;
const beta = `${target}/${sample.file}`;

// 只读对照。出错只报告文件名，不把项目事故正文带进测试日志。
function inventory(root: string, dir: string, move: Relocation) {
	const legacy = dir !== target;
	const entry = legacy ? "SKILL.md" : "README.md";
	const files = readdirSync(resolve(root, dir)).filter((name) => name !== entry);
	const text = readFileSync(resolve(root, dir, entry), "utf8");
	const pattern = legacy
		? /^- `(\d{4}-\d{2}-\d{2}-[\w-]+\.md)` — (.+)$/gm
		: /^- \[[^\]]+\]\((?:\.\/)?((?:\d{2}-\d{4}|\d{4}-\d{2}-\d{2})-[\w-]+\.md)\) — (.+)$/gm;
	const records = new Map<string, { summary: string; sha256: string }>();
	for (const [, name, summary] of text.matchAll(pattern)) {
		if (records.has(name) || !files.includes(name)) throw new Error(`索引重复或断链 ${name}`);
		let bytes = readFileSync(resolve(root, dir, name));
		if (name === move.file) {
			const oldLink = `](../../../../docs/reports/${move.report})`;
			const newLink = `](../reports/${move.report})`;
			const link = legacy ? oldLink : newLink;
			const offset = bytes.indexOf(link);
			if (offset === -1 || offset !== bytes.lastIndexOf(link)) throw new Error(`报告链接异常 ${name}`);
			if (!legacy) {
				if (
					!statSync(resolve(root, dir, "../reports", move.report), {
						throwIfNoEntry: false,
					})?.isFile()
				) {
					throw new Error(`报告缺失 ${name}`);
				}
				// 只反向还原已审定的一个完整链接。同一行其余字节、BOM 和换行都参加比较。
				bytes = Buffer.concat([
					bytes.subarray(0, offset),
					Buffer.from(oldLink),
					bytes.subarray(offset + Buffer.byteLength(link)),
				]);
			}
		}
		records.set(name, {
			summary,
			sha256: createHash("sha256").update(bytes).digest("hex"),
		});
	}
	if (!records.size || records.size !== files.length) throw new Error(`索引有漏项 ${dir}`);
	return { records, text };
}

function compare(root: string, move: Relocation, custom?: string) {
	const sources = [flat, nested].filter(
		(dir) => existsSync(resolve(root, dir)) && readdirSync(resolve(root, dir)).length,
	);
	if (sources.length > 1) throw new Error("同名入口冲突");
	const before = sources.length ? inventory(root, sources[0], move) : undefined;
	const after = existsSync(resolve(root, target)) ? inventory(root, target, move) : undefined;
	const current = after ?? before;
	if (!current) throw new Error("缺少事故入口");
	if (before && after) {
		if (custom && (!before.text.includes(custom) || !after.text.includes(custom))) throw new Error("项目定制丢失");
		if (before.records.size !== after.records.size) throw new Error("两端数量不符");
		for (const [name, original] of before.records) {
			const candidate = after.records.get(name);
			if (candidate?.summary !== original.summary) throw new Error(`索引摘要漂移 ${name}`);
			if (candidate.sha256 !== original.sha256) throw new Error(`案例字节漂移 ${name}`);
		}
	}
	return [...current.records.keys()];
}

// 写入和撤销只在这一个临时项目中演练，输入限于人工审定的合成样例。
function sandbox(initial: Files) {
	const root = mkdtempSync(resolve(tmpdir(), "legacy-incidents-"));
	onTestFinished(() => rmSync(root, { recursive: true, force: true }));
	const local = (path: string) => {
		const file = resolve(root, path);
		if (!file.startsWith(root + sep)) throw new Error("路径超出隔离目录");
		return file;
	};
	const write = (path: string, value: string, flag = "w") => {
		const file = local(path);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, value, { flag });
	};
	for (const [path, value] of Object.entries(initial)) write(path, value);
	const read = (path: string) => readFileSync(local(path), "utf8");
	const snapshot = () =>
		Object.fromEntries(
			readdirSync(root, { recursive: true, encoding: "utf8" })
				.filter((path) => statSync(local(path)).isFile())
				.map((path) => [path.replaceAll("\\", "/"), read(path)]),
		);
	function copy(authorized: boolean, locked = false) {
		if (!authorized || locked) return [];
		const live = snapshot();
		if (live[`${nested}/SKILL.md`] !== undefined) throw new Error("同名入口冲突");
		if (Object.keys(live).some((path) => path.startsWith(flat + "/") && !(path in fixture.flat))) {
			throw new Error("源基线漂移");
		}
		for (const [path, value] of Object.entries(fixture.flat)) {
			if (live[path] !== value) throw new Error("源基线漂移");
		}
		const pending = Object.keys(fixture.expected).filter((path) => {
			if (live[path] === undefined) return true;
			if (live[path] !== fixture.expected[path]) throw new Error("同名目标冲突");
			return false;
		});
		for (const path of pending) write(path, fixture.expected[path], "wx");
		return pending;
	}
	function rollback(created: string[]) {
		for (const path of created) {
			if (read(path) !== fixture.expected[path]) throw new Error("并行修改，停止回退");
		}
		for (const path of created) rmSync(local(path));
	}
	return { root, copy, rollback, write, snapshot };
}

describe("事故迁移隔离演练", () => {
	test("扁平、嵌套旧项目按各自入口只读，空项目不新增文件", () => {
		for (const data of [fixture.flat, fixture.nested]) {
			const project = sandbox(data);
			const cases = Object.keys(data).filter((path) => /\/\d{4}-/.test(path));
			expect(compare(project.root, sample).sort()).toEqual(cases.map((path) => basename(path)).sort());
			expect(project.snapshot()).toEqual(data);
		}
		const empty = sandbox({});
		expect(() => compare(empty.root, sample)).toThrow("缺少事故入口");
		expect(empty.snapshot()).toEqual({});
	});

	test("无授权、锁定、同名来源和目标冲突都不写入", () => {
		const project = sandbox(fixture.flat);
		expect(project.copy(false)).toEqual([]);
		expect(project.copy(true, true)).toEqual([]);
		expect(project.snapshot()).toEqual(fixture.flat);
		for (const extra of [fixture.nested, fixture.conflict]) {
			const initial = { ...fixture.flat, ...extra };
			const conflict = sandbox(initial);
			expect(() => conflict.copy(true)).toThrow(/同名.*冲突/);
			expect(conflict.snapshot()).toEqual(initial);
		}
	});

	test("部分复制仅补缺项，保留定制和旧源，再跑零写入，回退仅撤销本批", () => {
		const initial = { ...fixture.flat, ...fixture.partial };
		const project = sandbox(initial);
		const created = project.copy(true);
		expect(created).toEqual([index, beta]);
		expect(compare(project.root, sample, fixture.custom)).toEqual(["2001-01-01-alpha.md", sample.file]);
		expect(project.copy(true)).toEqual([]);
		expect(project.snapshot()).toEqual({
			...fixture.flat,
			...fixture.expected,
		});
		project.rollback(created);
		expect(project.snapshot()).toEqual(initial);
	});

	test("预览后源变化阻止复制，目标被修改则停止撤销", () => {
		for (const file of [sample.file, "2001-01-03-extra.md"]) {
			const drift = sandbox(fixture.flat);
			drift.write(`${flat}/${file}`, "预览后新增内容");
			const before = drift.snapshot();
			expect(() => drift.copy(true)).toThrow("源基线漂移");
			expect(drift.snapshot()).toEqual(before);
		}
		const project = sandbox(fixture.flat);
		const created = project.copy(true);
		project.write(beta, "并行修改");
		const changed = project.snapshot();
		expect(() => project.rollback(created)).toThrow("停止回退");
		expect(project.snapshot()).toEqual(changed);
	});

	test("目标索引和文件同时遗漏一项时，单边自洽仍过不了源对照", () => {
		const data = { ...fixture.flat, ...fixture.expected };
		delete data[beta];
		data[index] = data[index].replace(/^- \[乙\].+$/m, "");
		expect(() => compare(sandbox(data).root, sample)).toThrow("两端数量不符");
	});

	test("切换后逐项恢复旧案例和定制，复核两端后再恢复旧导航", () => {
		const report = "docs/reports/sample.md";
		const project = sandbox({
			...fixture.expected,
			[report]: fixture.flat[report],
			"AGENTS.md": index,
		});
		for (const [path, text] of Object.entries(fixture.flat)) {
			if (path.startsWith(flat + "/")) project.write(path, text, "wx");
		}
		expect(compare(project.root, sample, fixture.custom)).toEqual(["2001-01-01-alpha.md", sample.file]);
		const original = `${flat}/SKILL.md`;
		project.write("AGENTS.md", original);
		expect(project.snapshot()).toEqual({
			...fixture.expected,
			...fixture.flat,
			"AGENTS.md": original,
		});
		expect(() => project.write(original, "覆盖已恢复的项目定制", "wx")).toThrow(/EEXIST/);
	});

	test.each([
		["漏项", index, "- [甲](./2001-01-01-alpha.md) — 保留空行和行尾。", ""],
		["重复或断链", index, "2001-01-02-beta.md", "2001-01-01-alpha.md"],
		["摘要漂移", index, "保留空行和行尾", "已改写"],
		["项目定制丢失", index, fixture.custom, ""],
		["字节漂移", alpha, "\r\n", "\n"],
		["字节漂移", beta, "同一行文字", "同一行被改"],
		["报告链接异常", beta, "../reports/sample.md", "../reports/other.md"],
	])("拦截 %s · %s · %s", (error, path, from, to) => {
		const data = { ...fixture.flat, ...fixture.expected };
		data[path] = data[path].replace(from, to);
		const project = sandbox(data);
		expect(() => compare(project.root, sample, fixture.custom)).toThrow(error);
		expect(project.snapshot()).toEqual(data);
	});

	test("退役旧入口后仅靠新索引离线读取，缺少报告仍能检出", () => {
		const report = "docs/reports/sample.md";
		const independent = sandbox({
			...fixture.expected,
			[report]: fixture.flat[report],
		});
		expect(compare(independent.root, sample)).toEqual(["2001-01-01-alpha.md", sample.file]);
		const broken = sandbox(fixture.expected);
		expect(() => compare(broken.root, sample)).toThrow("报告缺失");
	});
});

test("只读核对仓内现存索引与案例，双布局时逐份比较原摘要和字节", () => {
	const names = compare(resolve(import.meta.dirname, "../.."), {
		file: "26-0812-turbo-cache-output-and-package-closure.md",
		report: "26-0812-monorepo-ci-build-cache-and-package-closure-incident.md",
	});
	expect(names.length).toBeGreaterThan(0);
});
