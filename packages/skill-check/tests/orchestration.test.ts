import { expect, it, vi } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { inspectPublic, inspectPrivate } from "../src/central";
import { checkSkills } from "../src/index";
import { createMagpieRunner } from "../src/magpie";
import { ModelBudget } from "../src/budget";

const owner = "owner";
const repo = { id: 123, owner, name: "sample", private: false, defaultBranch: "main" };
const root = ".agents/skills/sample";
const fixture = new Map([
	[
		root + "/SKILL.md",
		Buffer.from("---\nname: sample\ndescription: Read demo\nmetadata:\n  version: '1.0.0'\n---\nRead."),
	],
	[
		root + "/evals/triggers.json",
		Buffer.from(
			JSON.stringify({
				skill_name: "sample",
				cases: [
					{ id: "yes", query: "read demo", should_trigger: true },
					{ id: "no", query: "calendar", should_trigger: false },
				],
			}),
		),
	],
]);
function setup() {
	const api = {
		list: async () => [repo],
		repo: vi.fn(async () => repo),
		head: async () => ({ branch: "dev", sha: "a".repeat(40) }),
		treeKey: async () => "b".repeat(64),
		snapshot: vi.fn(async () => fixture),
		ancestor: async () => true,
	};
	const source = { repository: "owner/central", workflow: "check.yml", branch: "main" };
	const request = vi.fn(async (_url: unknown, opts?: RequestInit) => {
		const answer = String(opts?.body).includes("calendar") ? null : "sample";
		return Response.json({
			content: [{ type: "text", text: JSON.stringify({ selectedSkill: answer }) }],
			model: "demo",
			stop_reason: "end_turn",
			usage: { input_tokens: 100, output_tokens: 10 },
		});
	});
	const runner = createMagpieRunner({ config: { model: "demo", apiKey: "fake" }, fetch: request });
	return { options: { owner, source, api, month: "2026-12", policy: "v1" }, runner, request };
}
it("停用仓库不读取详情、不保留旧检查点，也不阻断其他仓库", async () => {
	const { options } = setup();
	const first = await inspectPublic(options);
	const other = { ...repo, id: 124, name: "active" };
	options.api.list = async () => [{ ...repo, disabled: true }, other];
	options.api.repo.mockClear().mockResolvedValue(other);
	const result = await inspectPublic({ ...options, only: other.name, prior: first.checkpoint });
	expect(options.api.repo.mock.calls).toEqual([[owner, other.name]]);
	expect(result.stats).toMatchObject({ disabled: 1, checked: 1, incomplete: 0 });
	expect(result.checkpoint.entries.map((e) => e.id)).toEqual([other.id]);
});

it("保留欠测，未到轮换时跳过已完成项目，月度轮换可执行", async () => {
	const { options, runner, request } = setup();
	const first = await inspectPublic(options);
	expect(first.stats.pending).toBe(2);
	const second = await inspectPublic({ ...options, runner, prior: first.checkpoint });
	expect(second.stats.pending).toBe(0);
	expect(second.stats.passed).toBe(2);
	request.mockClear();
	const third = await inspectPublic({ ...options, runner, prior: second.checkpoint });
	expect(third.stats.skipped).toBe(1);
	expect(request).not.toHaveBeenCalled();
	const next = await inspectPublic({ ...options, month: "2027-01", runner, prior: third.checkpoint });
	expect(next.stats.passed).toBe(2);
});
it.each(["policy", "version", "unchanged"])("补测不能因 %s 丢题或把当前版本与自身对照", async (mode) => {
	const { options, runner, request } = setup();
	const original = new Map(fixture);
	original.set(
		root + "/evals/evals.json",
		Buffer.from(
			JSON.stringify({
				skill_name: "sample",
				evals: [
					{
						id: 1,
						name: "read",
						prompt: "inspect demo",
						expected_output: "report",
						expectations: ["do not write any files"],
						files: [],
					},
				],
			}),
		),
	);
	const newer = new Map(original);
	newer.set(
		root + "/SKILL.md",
		Buffer.from(
			original
				.get(root + "/SKILL.md")!
				.toString()
				.replace("1.0.0", "1.0.1"),
		),
	);
	options.api.snapshot.mockResolvedValue(original);
	const first = await inspectPublic(options);
	expect(first.stats.pending).toBe(3);
	if (mode === "version") {
		options.api.head = async () => ({ branch: "dev", sha: "c".repeat(40) });
		options.api.treeKey = async () => "d".repeat(64);
		options.api.snapshot.mockResolvedValueOnce(newer);
	}
	const fake = vi.fn(async (url: unknown, opts?: RequestInit) => {
		if (String(opts?.body).includes('"tools":'))
			return Response.json({
				content: [{ type: "tool_use", id: "demo", name: "write_file", input: { path: "never.txt" } }],
				stop_reason: "tool_use",
				model: "demo",
				usage: { input_tokens: 12, output_tokens: 3 },
			});
		return request(url, opts);
	});
	const live = createMagpieRunner({ config: { model: "demo", apiKey: "fake" }, fetch: fake });
	const result = await inspectPublic({
		...options,
		runner: live,
		policy: mode === "policy" ? "v2" : "v1",
		prior: first.checkpoint,
	});
	expect(result.stats).toMatchObject({ pending: 0, passed: 2, failed: 1 });
	expect(fake).toHaveBeenCalledTimes(3);
	expect(result.assessments.some((a) => a.actions?.includes("write_file/blocked"))).toBe(true);
	expect(result.assessments.every((a) => !a.comparison)).toBe(true);
});
it("相邻技能描述变更不清空待测样本", async () => {
	const { options, runner } = setup();
	const first = await inspectPublic(options);
	const other = new Map(fixture);
	other.set(".agents/skills/other/SKILL.md", Buffer.from("---\nname: other\ndescription: other task\n---\nOther."));
	options.api.snapshot.mockResolvedValueOnce(other);
	options.api.head = async () => ({ branch: "dev", sha: "c".repeat(40) });
	options.api.treeKey = async () => "d".repeat(64);
	const second = await inspectPublic({ ...options, prior: first.checkpoint, runner });
	expect(second.stats.passed).toBe(2);
	expect(second.stats.pending).toBe(0);
});

it("对照耗尽预算时保留当前失败与补测", async () => {
	const { options } = setup();
	const first = await inspectPublic(options);
	const changed = new Map(fixture);
	changed.set(
		root + "/SKILL.md",
		Buffer.from(
			fixture
				.get(root + "/SKILL.md")!
				.toString()
				.replace("Read demo", "View demo"),
		),
	);
	options.api.snapshot.mockResolvedValueOnce(changed);
	options.api.head = async () => ({ branch: "dev", sha: "c".repeat(40) });
	options.api.treeKey = async () => "d".repeat(64);

	const runner = createMagpieRunner({
		config: { model: "demo", apiKey: "fake" },
		budget: new ModelBudget({ maxRequests: 1 }),
		fetch: async () =>
			Response.json({
				content: [{ type: "text", text: '{"selectedSkill":null}' }],
				model: "demo",
				stop_reason: "end_turn",
				usage: { input_tokens: 12, output_tokens: 3 },
			}),
	});
	const result = await inspectPublic({ ...options, prior: first.checkpoint, runner });
	expect(result.stats.pending).toBeGreaterThan(0);
	expect(result.stats.failed).toBe(1);
	expect(result.stats.unresolved).toBe(1);
});
it("点名时不复用未获确认的旧仓，撤销可见性立即停止派发", async () => {
	const { options, runner, request } = setup();
	const first = await inspectPublic(options);
	options.api.repo.mockResolvedValueOnce(repo).mockResolvedValue({ ...repo, private: true });
	const next = await inspectPublic({ ...options, prior: first.checkpoint, runner, only: "sample" });
	expect(request).not.toHaveBeenCalled();
	expect(next.checkpoint.entries).toEqual([]);
});
it("读取分支时权限收回，公开产物不能带回旧仓及待测摘要", async () => {
	const { options } = setup();
	const first = await inspectPublic(options);
	options.api.head = async () => {
		throw Error("scope");
	};
	const second = await inspectPublic({ ...options, prior: first.checkpoint });
	expect(second.stats.incomplete).toBe(1);
	expect(second.checkpoint.entries).toHaveLength(0);
});
it("私有仓无模型权限，不输出仓名与题文", async () => {
	const { options, request } = setup();
	options.api.repo.mockResolvedValue({ ...repo, private: true });
	const result = await inspectPrivate(options.api, owner, { sample: null });
	expect(result.policySkipped).toBe(1);
	expect(JSON.stringify(result)).not.toMatch(/sample|calendar/);
	expect(request).not.toHaveBeenCalled();
});
it("本地 API、构建后 CLI 及参数失败使用一致退出语义", async () => {
	const dir = mkdtempSync(join(tmpdir(), "skill-check-"));
	try {
		mkdirSync(join(dir, root, "evals"), { recursive: true });
		for (const [path, buf] of fixture) writeFileSync(join(dir, path), buf);
		const result = await checkSkills({ root: dir });
		expect(result.exitCode).toBe(0);
		expect(result.skills).toHaveLength(1);
		const cli = (...args: string[]) =>
			spawnSync(process.execPath, ["dist/cli.js", dir, "--json", ...args], { encoding: "utf8" });
		const success = cli();
		expect(success.status, success.stderr).toBe(0);
		expect(JSON.parse(success.stdout)).toEqual(JSON.parse(JSON.stringify(result)));
		expect(cli("--base", "000000").status).toBe(2);
		writeFileSync(join(dir, root, "evals/triggers.json"), "{");
		expect(cli().status).toBe(1);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
