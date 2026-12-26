import { expect, it, vi } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { inspectPublic, inspectPrivate } from "../src/central";
import { registryPath } from "../src/discover";
import { checkSkills, version } from "../src/index";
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
		repo: vi.fn(async (_owner: string, _name: string) => repo),
		head: async () => ({ branch: "dev", sha: "a".repeat(40) }),
		treeKey: async () => "b".repeat(64),
		snapshot: vi.fn(async (_current: { id: number }) => fixture),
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
it.each(["owned", "upstream", "modified", "unknown"])("技能格式按已验证的提交归属处理 %s", async (kind) => {
	const { options, runner, request } = setup();
	const files = new Map(fixture);
	files.set(root + "/SKILL.md", Buffer.from("# Update Dependencies Skill"));
	options.api.snapshot.mockResolvedValue(files);
	const fork = { ...repo, parent: { ...repo, id: 456, owner: "upstream" } };
	if (kind !== "owned") options.api.repo.mockResolvedValue(fork);
	const inherited = vi.fn(async () => {
		if (kind === "unknown") throw Error();
		return kind === "upstream";
	});
	const result = await inspectPublic({ ...options, api: { ...options.api, inherited }, runner });
	expect(result.stats.errors).toBe(kind === "upstream" ? 0 : 1);
	expect(result.stats.inherited).toBe(kind === "upstream" ? 1 : 0);
	expect(result.signals[0].issues).toContain("invalid-frontmatter");
	expect(request).not.toHaveBeenCalled();
});
it("上游自带题集不外发，重复题号仍报错", async () => {
	const { options, runner, request } = setup();
	const fork = { ...repo, parent: { ...repo, id: 456, owner: "upstream" } };
	options.api.repo.mockResolvedValue(fork);
	const api = { ...options.api, inherited: async () => true };
	const first = await inspectPublic({ ...options, api, runner });
	expect(first.stats).toMatchObject({ errors: 0, inherited: 1, pending: 0 });
	const files = new Map(fixture);
	const path = root + "/evals/triggers.json";
	files.set(path, Buffer.from(files.get(path)!.toString().replace('"no"', '"yes"')));
	options.api.snapshot.mockResolvedValue(files);
	const second = await inspectPublic({ ...options, api, runner });
	expect(second.stats.errors).toBe(1);
	expect(request).not.toHaveBeenCalled();
});
it("移除待复核冻结静态基线，但同仓有效题继续抽测且不会每轮重复消费", async () => {
	const { options, runner, request } = setup();
	const original = new Map(fixture);
	original.set(".agents/skills/obsolete/SKILL.md", Buffer.from("---\nname: obsolete\ndescription: old\n---\nOld."));
	options.api.snapshot.mockResolvedValueOnce(original);
	const first = await inspectPublic(options);
	options.api.head = async () => ({ branch: "dev", sha: "c".repeat(40) });
	options.api.treeKey = async () => "d".repeat(64);
	options.api.snapshot.mockResolvedValueOnce(fixture).mockResolvedValueOnce(original);
	const second = await inspectPublic({ ...options, runner, prior: first.checkpoint });
	expect(second.signals[0].issues).toContain("skill-removed");
	expect(second.checkpoint.entries[0].baseline).toEqual(first.checkpoint.entries[0].baseline);
	expect(second.stats).toMatchObject({ passed: 2, pending: 0 });
	request.mockClear();
	options.api.snapshot.mockResolvedValueOnce(fixture).mockResolvedValueOnce(original);
	const third = await inspectPublic({ ...options, runner, prior: second.checkpoint });
	expect(third.stats.pending).toBe(0);
	expect(request).not.toHaveBeenCalled();
});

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
	expect(first.details[0]).toContain("待测队列新增 2、移出 0");
	const second = await inspectPublic({ ...options, runner, prior: first.checkpoint });
	expect(second.details[0]).toContain("待测队列新增 0、移出 2");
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
	expect(result.details.join(" ")).toMatch(/工具拦截 1 题.*写入 1/);
	const repeated = await inspectPublic({
		...options,
		policy: mode === "policy" ? "v2" : "v1",
		prior: result.checkpoint,
	});
	expect(repeated.details[0]).toContain("未解决样本新增 0、移出 0");
	expect(repeated.stats.unresolved).toBe(1);
	const legacy = structuredClone(result.checkpoint);
	delete legacy.entries[0].model!.offlinePermissions;
	const retry = await inspectPublic({ ...options, policy: mode === "policy" ? "v2" : "v1", prior: legacy });
	expect(retry.stats.unresolved).toBe(1);
	expect(retry.checkpoint.entries[0].model?.pending).toEqual(legacy.entries[0].model!.failed);
	if (mode === "unchanged") {
		const renamed = new Map(
			[...original].map(
				([path, bytes]) =>
					[
						path.replace("/sample/", "/renamed/"),
						Buffer.from(bytes.toString().replaceAll("sample", "renamed").replace("Read demo", "Review demo")),
					] as const,
			),
		);
		options.api.head = async () => ({ branch: "dev", sha: "c".repeat(40) });
		options.api.treeKey = async () => "d".repeat(64);
		options.api.snapshot.mockResolvedValueOnce(renamed).mockResolvedValueOnce(original);
		fake.mockClear();
		const targeted = await inspectPublic({ ...options, only: repo.name, runner: live, prior: legacy });
		expect(targeted.signals[0].issues).toContain("skill-removal-ambiguous");
		expect(targeted.stats).toMatchObject({ failed: 1, pending: 2, unresolved: 1 });
		expect(fake).toHaveBeenCalledTimes(1);
		expect(targeted.assessments[0].sample).not.toBe(legacy.entries[0].model!.failed![0]);
	}
	expect(result.assessments.every((a) => !a.comparison)).toBe(true);
});
it("规则升级重扫一次，随后仅 Registry 损坏也会失效并保留有效基线", async () => {
	const { options, request } = setup();
	const skills = "ai-plugins/common-tools/skills";
	const entry = `${skills}/sample/SKILL.md`;
	const registry = JSON.stringify({ schemaVersion: "1", roots: [skills], skills: [{ name: "sample", entry }] });
	const original = new Map([
		[entry, fixture.get(root + "/SKILL.md")!],
		[registryPath, Buffer.from(registry)],
	]);
	options.api.snapshot.mockResolvedValue(original);
	const previous = await inspectPublic({ ...options, rules: "0.1.0" });
	const upgrade = await inspectPublic({ ...options, prior: previous.checkpoint });
	expect(upgrade.stats).toMatchObject({ checked: 1, skipped: 0, errors: 0, incomplete: 0, pending: 0 });
	const baseline = upgrade.checkpoint.entries[0].baseline;
	expect(baseline).toMatchObject({ sha: "a".repeat(40), tree: "b".repeat(64), rules: version });
	options.api.snapshot.mockClear();
	const unchanged = await inspectPublic({ ...options, prior: upgrade.checkpoint });
	expect(unchanged.stats.skipped).toBe(1);
	expect(options.api.snapshot).not.toHaveBeenCalled();

	const damaged = new Map(original).set(registryPath, Buffer.from("{private-registry-content"));
	options.api.head = async () => ({ branch: "dev", sha: "c".repeat(40) });
	options.api.treeKey = async () => "d".repeat(64);
	options.api.snapshot.mockResolvedValueOnce(damaged);
	const failed = await inspectPublic({ ...options, prior: unchanged.checkpoint });
	expect(options.api.snapshot.mock.calls).toEqual([
		[repo, "c".repeat(40)],
		[repo, "a".repeat(40)],
	]);
	expect(failed.stats).toMatchObject({ checked: 1, skipped: 0, incomplete: 1 });
	expect(failed.checkpoint.entries[0].baseline).toEqual(baseline);
	expect(failed.signals[0].issues).toContain("invalid-registry");
	expect(JSON.stringify(failed)).not.toMatch(/private-registry-content|ai-plugins|SKILL\.md/);
	expect(request).not.toHaveBeenCalled();
});

it("普通仓无 Registry 仍按原范围读取，私有仓遇损坏清单也只返回计数", async () => {
	const { options, request } = setup();
	const { api } = options;
	const plain = await inspectPublic(options);
	expect(plain.stats).toMatchObject({ checked: 1, incomplete: 0, errors: 0 });
	expect(api.snapshot.mock.calls).toEqual([[repo, "a".repeat(40)]]);
	const scoped = { ...repo, private: true };
	api.repo.mockResolvedValue(scoped);
	api.snapshot.mockClear().mockResolvedValue(new Map(fixture).set(registryPath, Buffer.from("{private-only")));
	const list = vi.spyOn(api, "list");
	const stats = await inspectPrivate(api, owner, { sample: null });
	expect(stats).toMatchObject({ checked: 1, incomplete: 1, policySkipped: 1 });
	expect(api.snapshot.mock.calls).toEqual([[scoped, "a".repeat(40)]]);
	expect(list).not.toHaveBeenCalled();
	expect(request).not.toHaveBeenCalled();
	expect(JSON.stringify([stats, plain.checkpoint])).not.toMatch(/sample|private-only|ai-plugins|calendar/);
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
	expect(result.details.join(" ")).toContain("未解决样本 1");
});
it("公平批次以最多两路并发抽测且同仓状态不丢失", async () => {
	const { options, request } = setup();
	const other = { ...repo, id: 124, name: "other" };
	options.api.list = async () => [repo, other];
	options.api.repo.mockImplementation(async (_owner: string, name: string) => (name === "other" ? other : repo));
	let inflight = 0;
	let peak = 0;
	request.mockImplementation(async (_url: unknown, opts?: RequestInit) => {
		inflight++;
		peak = Math.max(peak, inflight);
		await Promise.resolve();
		await Promise.resolve();
		inflight--;
		const answer = String(opts?.body).includes("calendar") ? null : "sample";
		return Response.json({
			content: [{ type: "text", text: JSON.stringify({ selectedSkill: answer }) }],
			model: "demo",
			stop_reason: "end_turn",
			usage: { input_tokens: 100, output_tokens: 10 },
		});
	});
	const runner = createMagpieRunner({ config: { model: "demo", apiKey: "fake" }, fetch: request });
	const first = await inspectPublic(options);
	const result = await inspectPublic({ ...options, runner, prior: first.checkpoint });
	expect(peak).toBe(2);
	expect(result.stats).toMatchObject({ passed: 4, pending: 0, failed: 0 });
	expect(result.checkpoint.entries.every((entry) => entry.model?.pending.length === 0)).toBe(true);
});
it("同仓大量待测题也可并发 2 且写回不互相覆盖", async () => {
	const { options, request } = setup();
	let inflight = 0;
	let peak = 0;
	request.mockImplementation(async (_url: unknown, opts?: RequestInit) => {
		inflight++;
		peak = Math.max(peak, inflight);
		await Promise.resolve();
		await Promise.resolve();
		inflight--;
		const answer = String(opts?.body).includes("calendar") ? null : "sample";
		return Response.json({
			content: [{ type: "text", text: JSON.stringify({ selectedSkill: answer }) }],
			model: "demo",
			stop_reason: "end_turn",
			usage: { input_tokens: 100, output_tokens: 10 },
		});
	});
	const runner = createMagpieRunner({ config: { model: "demo", apiKey: "fake" }, fetch: request });
	const first = await inspectPublic(options);
	const result = await inspectPublic({ ...options, runner, prior: first.checkpoint });
	expect(peak).toBe(2);
	expect(result.stats).toMatchObject({ passed: 2, pending: 0, failed: 0 });
	expect(result.checkpoint.entries[0].model?.pending).toEqual([]);
	expect(result.checkpoint.entries[0].model?.completed).toHaveLength(2);
});
it("组批时不同仓优先，同仓只补空位", async () => {
	const { options, request } = setup();
	const other = { ...repo, id: 124, name: "other" };
	const otherRoot = ".agents/skills/other";
	const otherFixture = new Map([
		[
			otherRoot + "/SKILL.md",
			Buffer.from("---\nname: other\ndescription: Other demo\nmetadata:\n  version: '1.0.0'\n---\nOther."),
		],
		[
			otherRoot + "/evals/triggers.json",
			Buffer.from(
				JSON.stringify({
					skill_name: "other",
					cases: [
						{ id: "yes", query: "read other", should_trigger: true },
						{ id: "no", query: "calendar", should_trigger: false },
					],
				}),
			),
		],
	]);
	options.api.list = async () => [repo, other];
	options.api.repo.mockImplementation(async (_owner: string, name: string) => (name === "other" ? other : repo));
	options.api.snapshot.mockImplementation(async (current: { id: number }) =>
		current.id === other.id ? otherFixture : fixture,
	);
	const firstWave: string[] = [];
	let inflight = 0;
	request.mockImplementation(async (_url: unknown, opts?: RequestInit) => {
		inflight++;
		const body = String(opts?.body);
		if (firstWave.length < 2)
			firstWave.push(body.includes('"other"') || body.includes("read other") ? "other" : "sample");
		await Promise.resolve();
		await Promise.resolve();
		inflight--;
		const selected = body.includes("calendar") ? null : body.includes("read other") ? "other" : "sample";
		return Response.json({
			content: [{ type: "text", text: JSON.stringify({ selectedSkill: selected }) }],
			model: "demo",
			stop_reason: "end_turn",
			usage: { input_tokens: 100, output_tokens: 10 },
		});
	});
	const runner = createMagpieRunner({ config: { model: "demo", apiKey: "fake" }, fetch: request });
	const first = await inspectPublic(options);
	const result = await inspectPublic({ ...options, runner, prior: first.checkpoint });
	expect(new Set(firstWave)).toEqual(new Set(["sample", "other"]));
	expect(result.stats).toMatchObject({ passed: 4, pending: 0, failed: 0 });
});
it("可见性撤销后不再外发且检查点不残留待测", async () => {
	const { options, request } = setup();
	const first = await inspectPublic(options);
	options.api.repo.mockResolvedValueOnce(repo).mockResolvedValue({ ...repo, private: true });
	const runner = createMagpieRunner({
		config: { model: "demo", apiKey: "fake" },
		fetch: request,
		sleep: async () => {},
	});
	const next = await inspectPublic({ ...options, prior: first.checkpoint, runner });
	expect(request).not.toHaveBeenCalled();
	expect(next.stats.pending).toBe(0);
	expect(next.checkpoint.entries).toEqual([]);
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
