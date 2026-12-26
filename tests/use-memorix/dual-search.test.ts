import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, test } from "vitest";

const script = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/use-memorix/scripts/dual-search.mjs");
const query = '为什么不能删除 "cache" & retry？Error: ENOENT';
const rewrite = "缓存 清理失败 Error: ENOENT";
const hit = (id: number, matchedFields = ["title"]) => ({ id, projectId: "p1", title: "候选 " + id, matchedFields });

// 通过独立进程检查参数边界和调用顺序。每条命令均只读，未预期的调用直接失败。
const mock = `
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const rootPath = dirname(fileURLToPath(import.meta.url));
const project = { id: "p1", rootPath };
const args = process.argv.slice(2);
const flag = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const data = JSON.parse(readFileSync(join(rootPath, "data.json"), "utf8"));
appendFileSync(join(rootPath, "calls"), JSON.stringify(args) + "\\n");
if (flag("--cwd") !== rootPath || !args.includes("--json")) process.exit(7);
if (args[0] === "search") {
  if (data.failure) {
    console.error("private diagnostic");
    console.log("private malformed output");
    process.exit(data.failure);
  }
  if (flag("--limit") !== "10") process.exit(8);
  if (data.wrongRoot) project.rootPath = dirname(rootPath);
  const entries = flag("--query") !== data.query ? data.rewrite : flag("--quality") ? data.thorough : data.original;
  console.log(JSON.stringify({ project, entries, retrieval: { mode: "vector" } }));
} else if (args[0] === "memory" && args[1] === "detail") {
  const documents = flag("--ids").split(",").map(ref => {
    const [number, projectId = "p1"] = ref.replace(/^obs:/, "").split("@");
    const observationId = Number(number);
    return { observationId, id: "obs-" + projectId + "-" + number, projectId, narrative: "原文 " + number };
  }).filter(doc => doc.observationId !== data.missing);
  if (data.wrongDetail) documents[0].projectId = "wrong";
  console.log(JSON.stringify({ project, documents }));
} else process.exit(9);
`;

function run(data: Record<string, unknown>, ...args: string[]) {
	const cwd = realpathSync(mkdtempSync(join(tmpdir(), "memorix dual-search-")));
	try {
		execFileSync("git", ["init", "-q"], { cwd });
		const cli = join(cwd, "mock.mjs");
		writeFileSync(cli, mock);
		writeFileSync(join(cwd, "data.json"), JSON.stringify({ query, ...data }));
		const result = spawnSync(process.execPath, [script, "--cwd", cwd, "--cli", cli, "--query", query, ...args], {
			cwd,
			encoding: "utf8",
			timeout: 8000,
		});
		if (result.error) throw result.error;
		const log = join(cwd, "calls");
		const calls: string[][] = existsSync(log)
			? readFileSync(log, "utf8")
					.trim()
					.split("\n")
					.map((line) => JSON.parse(line))
			: [];
		return { ...result, calls };
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
}

function check(result: ReturnType<typeof run>, searches: [string, string][], ids: (number | string)[]) {
	expect(result.status, result.stderr).toBe(0);
	const { calls } = result;
	expect(calls).toHaveLength(searches.length + Number(ids.length > 0));
	for (const [i, [text, quality]] of searches.entries()) {
		const args = calls[i];
		expect(args[0]).toBe("search");
		expect(args[args.indexOf("--query") + 1]).toBe(text);
		if (quality === "balanced") expect(args).not.toContain("--quality");
		else expect(args[args.indexOf("--quality") + 1]).toBe(quality);
	}
	if (ids.length) {
		const detail = calls[searches.length];
		expect(detail.slice(0, 2)).toEqual(["memory", "detail"]);
		expect(detail[detail.indexOf("--ids") + 1]).toBe(ids.join(","));
	}
	const output = JSON.parse(result.stdout);
	expect(output.queries).toMatchObject(
		searches.map(([query, quality]) => ({ query, quality, retrieval: { mode: "vector" } })),
	);
	expect(output.candidates).toMatchObject(
		ids.map((ref) => {
			const [id, projectId = "p1"] = String(ref).replace(/^obs:/, "").split("@");
			return { projectId, id: Number(id) };
		}),
	);
	return output;
}

describe("use-memorix dual search", () => {
	const first: [string, string] = [query, "balanced"];
	const deep: [string, string] = [query, "thorough"];
	const second: [string, string] = [rewrite, "balanced"];

	test("keeps the first three originals, deduplicates and reads one batch of evidence", () => {
		const result = run(
			{
				original: [hit(1), hit(2), hit(3), hit(4), hit(5)],
				rewrite: [hit(2), hit(6, ["fuzzy"]), hit(7, ["fuzzy", "title"]), hit(8), hit(9)],
			},
			"--rewrite",
			rewrite,
		);
		const ids = [1, 2, 3, 7, 8];
		const output = check(result, [first, second], ids);
		expect(output.details).toMatchObject(ids.map((id) => ({ id, narrative: "原文 " + id })));
	});

	test("eval 15 preserves same-root aliases and backfills before looking beyond the first five", () => {
		const result = run(
			{
				original: [hit(1), hit(2), hit(3), hit(4), hit(5)],
				rewrite: [hit(3), { ...hit(1), projectId: "alias" }, hit(2), hit(1), hit(6, ["fuzzy"]), hit(7)],
			},
			"--rewrite",
			rewrite,
		);
		const output = check(result, [first, second], [1, 2, 3, "obs:1@alias", 4]);
		expect(output.details).toContainEqual(expect.objectContaining({ projectId: "alias", id: 1 }));
		expect(output.queries[1].remaining).toMatchObject([{ id: 7 }]);
	});

	test("retries fuzzy-only in the same root before the rewrite", () => {
		const result = run(
			{ original: [hit(1, ["fuzzy"])], thorough: [hit(2)], rewrite: [hit(3)] },
			"--rewrite",
			"缓存 清理失败",
		);
		const output = check(result, [first, deep, second], [2, 3]);
		expect(output.queries[0].entries).toEqual([]);
		expect(output.queries[1].entries).toMatchObject([{ id: 2 }]);
	});

	test("does not duplicate thorough on empty results or read empty details", () => {
		const result = run({ original: [], thorough: [] }, "--thorough");
		expect(check(result, [first, deep], []).details).toEqual([]);
	});

	test("explicit thorough preserves balanced and reports missing evidence", () => {
		const result = run({ original: [hit(1)], thorough: [hit(2)], missing: 1 }, "--thorough");
		const output = check(result, [first, deep], [1, 2]);
		expect(output.missingIds).toEqual([1]);
		expect(output.details).toMatchObject([{ id: 2, narrative: "原文 2" }]);
	});

	test("skips an identical rewrite", () => {
		check(run({ original: [hit(1)] }, "--rewrite", query), [first], [1]);
	});

	test("rejects a detail with the right number but the wrong project", () => {
		const result = run({ original: [hit(1)], wrongDetail: true });
		expect(result.calls).toHaveLength(2);
		expect(result.status).toBeGreaterThan(0);
		expect(result.stdout).not.toContain("原文");
	});

	test.each([{ original: [hit(1)], wrongRoot: true }, { original: [hit(1.5)] }, { failure: 2 }, { failure: "0" }])(
		"stops on unsafe search response %# without echoing CLI output",
		(data) => {
			const result = run(data, "--rewrite", rewrite);
			expect(result.calls).toHaveLength(1);
			expect(result.status).toBeGreaterThan(0);
			expect(result.stderr.trim()).not.toBe("");
			expect(result.stderr + result.stdout).not.toContain("private");
		},
	);
});
