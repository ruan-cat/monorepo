import { mkdtempSync, cpSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { plugin } from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/codex-hook-check.mjs";
import {
	inspectHook,
	selectPlugins,
	syncPlugins,
	verifyActiveHook,
} from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/sync-codex-plugin.mjs";

const marketplaceSource = { sourceType: "git", source: "https://github.com/ruan-cat/monorepo.git" };
const root = resolve(import.meta.dirname, "../..");
const common = join(root, "ai-plugins/common-tools");
const hooks = ".codex-plugin/hooks.json";
const entry = "skills/use-other-model/scripts/codex-dispatch.mjs";
const source = { source: "local", path: common };
const installed = { pluginId: plugin, version: "1.0.0", installed: true, enabled: true, marketplaceSource, source };
const sha = "e".repeat(40);

describe("只更新已启用的正式 Git 市场插件", () => {
	function fixture() {
		const log: string[] = [];
		let version = "1.0.0",
			head = "old";
		const io = {
			market: () => ({ root, marketplaceSource }),
			installed: () => [{ ...installed, version }],
			head: () => head,
			target: () => "1.1.0",
			refresh() {
				log.push("market");
				head = sha;
			},
			review() {
				log.push("review");
				return { trusted: true };
			},
			source() {
				log.push("source");
				return "1.1.0";
			},
			install(id: string) {
				log.push("install " + id);
				version = "1.1.0";
				return { pluginId: id, version };
			},
			verify() {
				log.push("cache");
			},
			accept() {
				log.push("hook");
				return { trust: "unchanged", hits: [1, 0] };
			},
		};
		return { log, io };
	}
	test("升级后复核缓存和钩子，第二次不重装", async () => {
		const { log, io } = fixture();
		expect(await syncPlugins(sha, true, io)).toMatchObject({ status: "verified", updated: ["common-tools"] });
		expect(log).toEqual(["review", "market", "source", "install " + plugin, "cache", "hook"]);
		log.length = 0;
		expect(await syncPlugins(sha, true, io)).toMatchObject({ updated: [] });
		expect(log).toEqual(["cache", "hook"]);
	});
	test("仅市场目录激活被 Windows 拒绝时使用当前提交的临时源", async () => {
		const { io, log } = fixture();
		const snapshot = (names: string[]) => {
			expect(names).toEqual(["common-tools"]);
			return "temporary";
		};
		await expect(
			syncPlugins(sha, true, {
				...io,
				snapshot,
				refresh() {
					throw Error("网络失败");
				},
			}),
		).rejects.toThrow("网络失败");
		const receipt = await syncPlugins(sha, true, {
			...io,
			snapshot,
			refresh() {
				throw Error("CODEX_MARKET_ACCESS_DENIED");
			},
			install(id: string, source: string) {
				expect(source).toBe("temporary");
				return io.install(id);
			},
		});
		expect(receipt).toMatchObject({ source: "release-snapshot", marketplaceAligned: false });
		expect(log.filter((s) => s.startsWith("install"))).toHaveLength(1);
		expect((await syncPlugins(sha, false, io)).updated).toEqual([]);
	});
	test("未启用、未安装、其他市场不扩围；同名外来来源和重复记录拒绝", async () => {
		const { io, log } = fixture();
		expect(
			selectPlugins(
				[
					{ ...installed, enabled: false },
					{ ...installed, pluginId: "unknown@other" },
				],
				root,
			),
		).toEqual([]);
		expect(() => selectPlugins([installed, installed], root)).toThrow(/重复/);
		expect(() =>
			selectPlugins([{ ...installed, marketplaceSource: { sourceType: "git", source: "https://example.org" } }], root),
		).toThrow(/来源/);
		expect((await syncPlugins(sha, true, { ...io, market: () => null })).status).toBe("skipped");
		expect((await syncPlugins(sha, true, { ...io, installed: () => [] })).status).toBe("skipped");
		expect(log).toEqual([]);
	});
	test("只查不写，市场未对齐、回执错误和缓存漂移时停止", async () => {
		const { io, log } = fixture();
		await expect(syncPlugins(sha, false, io)).rejects.toThrow(/市场/);
		expect(log).toEqual([]);
		await expect(syncPlugins(sha, true, { ...io, refresh() {} })).rejects.toThrow(/市场/);
		await expect(
			syncPlugins(sha, true, { ...io, install: () => ({ version: "1.1.0", pluginId: "wrong" }) }),
		).rejects.toThrow(/回执/);
		await expect(
			syncPlugins(sha, true, {
				...io,
				verify() {
					throw Error("drift");
				},
			}),
		).rejects.toThrow(/drift/);
		expect(log).not.toContain("hook");
	});
});

const dirs: string[] = [];
afterEach(() => {
	for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function host() {
	const sourcePath = join(common, hooks);
	const command = JSON.parse(readFileSync(sourcePath, "utf8")).hooks.UserPromptSubmit[0].hooks[0].command;
	const row = {
		key: plugin + ":.codex-plugin/hooks.json:user_prompt_submit:0:0",
		eventName: "userPromptSubmit",
		source: "plugin",
		pluginId: plugin,
		handlerType: "command",
		sourcePath,
		enabled: true,
		isManaged: false,
		command,
		timeoutSec: 3,
		trustStatus: "modified",
		currentHash: "new-reviewed-bundle",
	};
	const prior = { trusted: true, known: true, hash: "old-reviewed-bundle", command, key: row.key };
	const writes: unknown[] = [];
	const events: unknown[] = [];
	let count = 0;
	const server = {
		cwd: root,
		async call(method: string, params: any) {
			if (method === "hooks/list")
				return { data: [{ hooks: [params.threadId ? { ...row, currentHash: "definition-only" } : row] }] };
			if (method === "config/batchWrite") {
				writes.push(params);
				row.trustStatus = "trusted";
				return {};
			}
			if (method === "thread/start") {
				count = 0;
				expect(params).toMatchObject({
					ephemeral: true,
					allowProviderModelFallback: false,
					modelProvider: "sk9_probe",
					sandbox: "read-only",
				});
				return { thread: { id: "t" }, modelProvider: "sk9_probe" };
			}
			if (method === "turn/start") {
				const id = String(++count);
				const entries = count === 1 ? [{ kind: "context", text: "use-other-model spawn_agent" }] : [];
				events.push(
					{
						method: "hook/completed",
						params: { threadId: "t", turnId: id, run: { ...row, status: "completed", entries } },
					},
					{ method: "turn/completed", params: { threadId: "t", turn: { id } } },
				);
				return { turn: { id } };
			}
			throw Error(method);
		},
		async read() {
			return events.shift();
		},
		send(method: string) {
			expect(method).toBe("turn/interrupt");
		},
	};
	return { server, writes, prior, row };
}

describe("只延续已审阅且执行代码未变的插件钩子", () => {
	test("只更新目标键，回读后用临时会话验证正反例，复查不重复写", async () => {
		const { server, writes, prior, row } = host();
		expect(await verifyActiveHook(server, common, prior)).toEqual({ trust: "renewed", hits: [1, 0] });
		expect(writes).toEqual([
			{
				edits: [
					{ keyPath: "hooks.state", value: { [row.key]: { trusted_hash: row.currentHash } }, mergeStrategy: "upsert" },
				],
				reloadUserConfig: true,
			},
		]);
		expect(await verifyActiveHook(server, common, null)).toEqual({ trust: "unchanged", hits: [1, 0] });
		expect(writes).toHaveLength(1);
	});
	test.each(["untrusted", "no-prior", "prior-unknown", "disabled", "wrong-key", "other-command", "not-enabled-before"])(
		"不替 %s 授权",
		async (scenario) => {
			const { server, writes, prior, row } = host();
			if (scenario === "untrusted") row.trustStatus = "untrusted";
			if (scenario === "disabled") row.enabled = false;
			if (scenario === "prior-unknown") prior.known = false;
			if (scenario === "not-enabled-before") prior.trusted = false;
			if (scenario === "wrong-key") row.key = "another";
			if (scenario === "other-command") row.command = "another";
			await expect(verifyActiveHook(server, common, scenario === "no-prior" ? null : prior)).rejects.toThrow();
			expect(writes).toHaveLength(0);
		},
	);
	test.each([entry, hooks])("已审阅内容变化必须重新审阅 %s", async (file) => {
		const { server, writes, prior, row } = host();
		const dir = mkdtempSync(join(tmpdir(), "hook-review-"));
		dirs.push(dir);
		for (const path of [entry, hooks, ".codex-plugin/plugin.json"]) cpSync(join(common, path), join(dir, path));
		row.sourcePath = join(dir, hooks);
		writeFileSync(join(dir, file), readFileSync(join(dir, file), "utf8") + "\n");
		expect(inspectHook(row, dir)).toBe(false);
		await expect(verifyActiveHook(server, dir, prior)).rejects.toThrow("REVIEW_REQUIRED");
		expect(writes).toHaveLength(0);
	});
	test("仅有信任状态不能替代实际回执", async () => {
		const { server, writes, prior, row } = host();
		row.trustStatus = "trusted";
		await expect(
			verifyActiveHook(
				{ ...server, read: async () => ({ method: "turn/completed", params: { threadId: "t", turn: { id: "1" } } }) },
				common,
				prior,
			),
		).rejects.toThrow(/执行异常/);
		expect(writes).toHaveLength(0);
	});
});
