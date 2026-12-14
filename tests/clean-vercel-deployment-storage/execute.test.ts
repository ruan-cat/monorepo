import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { buildPlan } from "../../ai-plugins/low-frequency-skill/skills/clean-vercel-deployment-storage/src/core.ts";

// 仅从内存读取合成报告。整个 API 模块由替身提供，不加载凭据解析和网络实现。
const fake = vi.hoisted(() => ({
	read: vi.fn(),
	write: vi.fn(),
	list: vi.fn(),
	remove: vi.fn(),
	policy: vi.fn(),
	identity: vi.fn(),
}));
vi.mock("node:fs", () => ({ readFileSync: fake.read, writeFileSync: fake.write }));
vi.mock("../../ai-plugins/low-frequency-skill/skills/clean-vercel-deployment-storage/src/api.ts", () => ({
	resolveToken: () => undefined,
	createClient: () => ({
		getMe: fake.identity,
		getTeams: async () => [{ id: "team_fixture", role: "OWNER" }],
		listAllDeployments: fake.list,
		listProjectNames: async () => ({}),
		deleteDeployment: fake.remove,
		listProjectIds: async () => [{ id: "demo", name: "demo" }],
		setRetention: fake.policy,
	}),
}));

const preview = (uid: string) => ({ uid, projectId: "p", readyState: "READY", createdAt: 1000 });
const report = {
	teamId: "team_fixture",
	preflight: { status: "PASS", teamId: "team_fixture", identity: "demo" },
	deployments: buildPlan(["a", "b", "c"].map(preview)).entries,
};

async function run(...args: string[]) {
	const host = {
		argv: ["node", "fixture", ...args],
		env: {},
		exitCode: 0,
		exit: () => {
			throw new Error("refused");
		},
	};
	vi.stubGlobal("process", Object.create(process, Object.getOwnPropertyDescriptors(host)));
	await import("../../ai-plugins/low-frequency-skill/skills/clean-vercel-deployment-storage/src/cli.ts");
	return process.exitCode;
}

beforeEach(() => {
	vi.resetModules();
	vi.resetAllMocks();
	vi.stubGlobal("fetch", () => {
		throw new Error("offline");
	});
	fake.read.mockReturnValue(JSON.stringify(report));
	fake.identity.mockResolvedValue({ username: "demo" });
	fake.list.mockResolvedValue(["a", "b", "c"].map(preview));
	fake.remove.mockResolvedValue({ ok: true });
});
afterEach(() => {
	vi.unstubAllGlobals();
});

describe("离线执行边界", () => {
	test.each([
		["--limit", "-1"],
		["--limit", "0"],
		["--limit=10"],
		["--limit"],
		["--concurrency", "0"],
		["--team-id", "other"],
	])("拒绝无效参数 %s %s", async (...args) => {
		await expect(run("execute", ...args)).rejects.toThrow();
		expect(fake.remove).not.toHaveBeenCalled();
	});
	test("同团队身份变化时停止", async () => {
		fake.identity.mockResolvedValue({ username: "other" });
		await expect(run("execute")).rejects.toThrow("身份");
		expect(fake.remove).not.toHaveBeenCalled();
	});
	test("已消失项目不补位，不越过已批准的前两项", async () => {
		fake.list.mockResolvedValue(["c", "b", "d"].map(preview));
		await run("execute", "--limit", "2");
		expect(fake.remove.mock.calls).toEqual([["b", "team_fixture"]]);
		expect(JSON.parse(fake.write.mock.calls[0][1]).missing).toEqual(["a"]);
	});
	test("已变成 production 的候选使整批停止", async () => {
		fake.list.mockResolvedValue([preview("a"), { ...preview("b"), target: "production" }]);
		await expect(run("execute")).rejects.toThrow("已变化");
		expect(fake.remove).not.toHaveBeenCalled();
	});
	test("单 worker 请求异常后保留未派发项和失败退出码", async () => {
		fake.remove.mockRejectedValueOnce(new Error("offline"));
		expect(await run("execute", "--concurrency", "1")).toBe(1);
		expect(fake.remove).toHaveBeenCalledTimes(1);
		expect(JSON.parse(fake.write.mock.calls[0][1])).toMatchObject({ fail: 1, pending: ["b", "c"] });
	});
	test("治理部分失败返回非零，未进入删除链路", async () => {
		fake.policy.mockResolvedValue({ ok: false, status: 400 });
		expect(await run("retention", "--team-id", "team_fixture")).toBe(1);
		expect(fake.remove).not.toHaveBeenCalled();
	});
});
