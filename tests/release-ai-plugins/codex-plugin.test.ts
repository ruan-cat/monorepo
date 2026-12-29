import { mkdtempSync, cpSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { plugin } from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/codex-hook-check.mjs";
import {
	inspectHook,
	rememberTrust,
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
	test("安装后进程中断，恢复时先核缓存，只在 apply 模式续审，不重装", async () => {
		const { io, log } = fixture();
		const { server, row, prior, writes } = host();
		const dir = mkdtempSync(join(tmpdir(), "hook-resume-"));
		dirs.push(dir);
		const receipt = join(dir, "receipt.json");
		await expect(
			syncPlugins(sha, true, {
				...io,
				review() {
					rememberTrust({ ...row, trustStatus: "trusted", currentHash: prior.hash }, common, receipt);
					return prior;
				},
				accept() {
					throw Error("interrupted");
				},
			}),
		).rejects.toThrow("interrupted");
		log.length = 0;
		const restarted = {
			...io,
			accept(_plugin: unknown, previous: unknown, apply: boolean) {
				expect(previous).toBeNull();
				return verifyActiveHook(server, common, previous, apply ? receipt : undefined);
			},
		};
		await expect(syncPlugins(sha, false, restarted)).rejects.toThrow("REVIEW_REQUIRED");
		expect(writes).toHaveLength(0);
		expect(await syncPlugins(sha, true, restarted)).toMatchObject({
			updated: [],
			hook: { trust: "renewed", hits: [1, 0] },
		});
		expect(writes).toHaveLength(1);
		expect(log).toEqual(["cache", "cache"]);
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

const definition = "sha256:6c2191514cb3f68fafcfb2474e91751c3ef8fbc2c1773e26e6e78e6a2851a9ae";
const oldContent = "sha256:58d543b99d24472882998161b78290b75e81591e0dbb6eaa8da490022080e802";
const newContent = "sha256:1aec108b8e9d0b8e285ca9690a8ac16d3e74bb4a83dc00eb7df099c31e6b0700";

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
		currentHash: definition + "/" + newContent,
	};
	const prior = {
		trusted: true,
		known: true,
		hash: definition + "/" + oldContent,
		command,
		key: row.key,
	};
	const writes: unknown[] = [];
	const events: unknown[] = [];
	let count = 0;
	const server = {
		cwd: root,
		async call(method: string, params: any) {
			if (method === "hooks/list")
				return { data: [{ hooks: [params.threadId ? { ...row, currentHash: "definition-only" } : row] }] };
			if (method === "config/read") {
				const state = { [row.key]: { trusted_hash: definition, trusted_content_hash: oldContent } };
				return { config: { hooks: { state } } };
			}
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
	test.each(["unchanged", "missing-trust", "changed-history", "changed-script", "corrupt-receipt"])(
		"从已信任的 21.13.1 恢复到 21.15.0：%s",
		async (scenario) => {
			const { server, writes, prior, row } = host();
			const dir = mkdtempSync(join(tmpdir(), "hook-receipt-"));
			dirs.push(dir);
			const receipt = join(dir, "receipt.json");
			rememberTrust({ ...row, trustStatus: "trusted", currentHash: prior.hash }, common, receipt);
			if (scenario === "corrupt-receipt") writeFileSync(receipt, "{");
			if (scenario === "changed-script") {
				const contents = readFileSync(receipt, "utf8");
				const digest = JSON.parse(contents).approved[entry];
				expect(digest).toMatch(/^[a-f0-9]{64}$/);
				writeFileSync(
					receipt,
					contents.replace(digest, "927fad155a6d2ea21e6a6a9fa0dfe81e8c55221effc6d838782649346d0d971e"),
				);
			}
			const scopedServer = {
				...server,
				async call(method: string, params: any) {
					if (method === "config/read" && scenario === "missing-trust") return { config: {} };
					if (method === "config/read" && scenario === "changed-history")
						return {
							config: {
								hooks: {
									state: {
										[row.key]: {
											trusted_hash: definition,
											trusted_content_hash: newContent,
										},
									},
								},
							},
						};
					return server.call(method, params);
				},
			};
			if (scenario !== "unchanged") {
				await expect(verifyActiveHook(scopedServer, common, null, receipt)).rejects.toThrow();
				expect(writes).toHaveLength(0);
				return;
			}
			expect(await verifyActiveHook(scopedServer, common, null, receipt)).toEqual({ trust: "renewed", hits: [1, 0] });
			expect(await verifyActiveHook(scopedServer, common, null, receipt)).toEqual({ trust: "unchanged", hits: [1, 0] });
			expect(writes).toHaveLength(1);
		},
	);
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
