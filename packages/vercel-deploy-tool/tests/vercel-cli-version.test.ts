import { strictEqual } from "node:assert";
import { describe, expect, test, vi, beforeEach, afterEach } from "vitest";
import * as childProcess from "node:child_process";
import {
	assertVercelCliAvailable,
	isVercelCliVersionSupported,
	parseVercelCliVersion,
} from "@ruan-cat/vercel-deploy-tool/src/core/vercel.ts";

vi.mock("node:child_process", async (importOriginal) => {
	const mod = await importOriginal<typeof import("node:child_process")>();
	return { ...mod, spawnSync: vi.fn() };
});

const spawnSyncMock = vi.mocked(childProcess.spawnSync);

beforeEach(() => {
	vi.clearAllMocks();
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe("Vercel CLI 版本检查", () => {
	test("解析 Vercel CLI 的版本输出", () => {
		strictEqual(parseVercelCliVersion("Vercel CLI 51.8.0"), "51.8.0");
		strictEqual(parseVercelCliVersion("51.8.0"), "51.8.0");
	});

	test("判断 Vercel CLI 是否满足最低版本", () => {
		strictEqual(isVercelCliVersionSupported("50.4.11"), false);
		strictEqual(isVercelCliVersionSupported("50.5.0"), true);
		strictEqual(isVercelCliVersionSupported("58.7.1"), true);
	});
});

describe("assertVercelCliAvailable", () => {
	test("spawnSync 返回 error（CLI 未安装）时，抛错信息包含「已将 vercel 改为 peerDependency」", () => {
		spawnSyncMock.mockReturnValue({
			pid: 0,
			output: [],
			stdout: "",
			stderr: "",
			status: null,
			signal: null,
			error: new Error("spawn vercel ENOENT"),
		});

		expect(() => assertVercelCliAvailable()).toThrowError(/已将 vercel 改为 peerDependency/);
	});

	test("spawnSync 返回 stdout '49.0.0'（低于下限）时，抛错信息同时含当前版本与最低要求版本", () => {
		spawnSyncMock.mockReturnValue({
			pid: 1,
			output: [],
			stdout: "49.0.0",
			stderr: "",
			status: 0,
			signal: null,
		});

		expect(() => assertVercelCliAvailable()).toThrowError(/49\.0\.0/);
		expect(() => assertVercelCliAvailable()).toThrowError(/50\.5\.0/);
	});
});
