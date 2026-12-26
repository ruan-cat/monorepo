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
	// CLI 自行捕获异步错误，模块加载完成时执行结果可能还没写出。
	await vi.waitFor(() => expect(process.exitCode !== 0 || fake.write.mock.calls.length > 0).toBe(true));
	return process.exitCode;
}

async function expectRefusal(message: RegExp, ...args: string[]) {
	const stderr = vi.spyOn(console, "error").mockImplementation(() => {});
	try {
		expect(await run("execute", ...args)).toBe(1);
		expect(stderr).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringMatching(message) }));
		expect(fake.remove).not.toHaveBeenCalled();
	} finally {
		stderr.mockRestore();
	}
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
		await expectRefusal(/必须为正整数|不支持的写操作参数|必须提供唯一值|团队 ID 不一致/, ...args);
	});
	test("同团队身份变化时停止", async () => {
		fake.identity.mockResolvedValue({ username: "other" });
		await expectRefusal(/身份/);
	});
	test("已消失项目不补位，不越过已批准的前两项", async () => {
		fake.list.mockResolvedValue(["c", "b", "d"].map(preview));
		await run("execute", "--limit", "2");
		expect(fake.remove.mock.calls).toEqual([["b", "team_fixture"]]);
		expect(JSON.parse(fake.write.mock.calls[0][1]).missing).toEqual(["a"]);
	});
	test("已变成 production 的候选使整批停止", async () => {
		fake.list.mockResolvedValue([preview("a"), { ...preview("b"), target: "production" }]);
		await expectRefusal(/已变化/);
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
