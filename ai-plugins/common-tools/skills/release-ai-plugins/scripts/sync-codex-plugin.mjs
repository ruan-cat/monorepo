import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import {
	lstatSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	readdirSync,
	renameSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inventory, plugin, probe, withCodex } from "./codex-hook-check.mjs";

const market = "ruan-cat-tools";
const origin = /^https:\/\/github\.com\/ruan-cat\/monorepo(?:\.git)?$/;
const packages = ["common-tools", "dev-skills", "low-frequency-skill"];
const declaration = ".codex-plugin/hooks.json";
const script = "skills/use-other-model/scripts/codex-dispatch.mjs";
// Reviewed self-contained handler (only node:fs and stdin). Changing these pins requires a fresh review.
const approved = {
	[declaration]: "383e1e4b712c0064b00b229a616979aa6f03e1c646340e0c4835c17d55973227",
	[script]: "699153e19fadaaf0e711794ff378a61e8b6b787fb8c075249c485641d3aec51d",
};

function check(ok, message) {
	if (!ok) throw Error(message);
}

function execute(bin, args, options = {}) {
	try {
		return execFileSync(bin, args, {
			encoding: "utf8",
			windowsHide: true,
			stdio: "pipe",
			timeout: 90000,
			maxBuffer: 16 * 1024 * 1024,
			env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GH_PROMPT_DISABLED: "1" },
			...options,
		}).trimEnd();
	} catch (e) {
		// Never return CLI diagnostics containing config, authorization headers, or raw prompts.
		if (e.code === "ENOENT") throw e;
		if (
			process.platform === "win32" &&
			args[0] === "plugin" &&
			args[1] === "marketplace" &&
			args[2] === "upgrade" &&
			/failed to (?:activate upgraded marketplace|move previous marketplace root)[^\r\n]+os error 5\)/i.test(
				e.stderr ?? "",
			)
		) {
			throw Error("CODEX_MARKET_ACCESS_DENIED");
		}
		throw Error(bin + " " + args.slice(0, 2).join(" ") + " 失败 " + (e.status ?? e.code ?? "timeout"));
	}
}

const git = (...args) => execute("git", args);
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const versionOK = (v) => typeof v === "string" && /^\d+\.\d+\.\d+$/.test(v);
const bin = process.platform === "win32" ? "codex.exe" : "codex";
const cli = (...args) => JSON.parse(execute(bin, ["plugin", ...args, "--json"]));

// The market checkout and installed cache must contain the reviewed files, not just a matching version string.
export function verifyTree(sha, name, dir) {
	const prefix = "ai-plugins/" + name + "/";
	const rows = git("ls-tree", "-r", "-z", sha, "--", prefix).split("\0").filter(Boolean);
	const files = [];
	const ids = [];
	check(lstatSync(dir).isDirectory(), "插件根目录无效 " + name);
	const entries = readdirSync(dir, { recursive: true, withFileTypes: true });
	check(
		entries.every((f) => f.isDirectory() || f.isFile()) && entries.filter((f) => f.isFile()).length === rows.length,
		"插件包含链接或文件数量不符 " + name,
	);
	for (const row of rows) {
		const [metadata, path] = row.split("\t");
		check(
			/^100(644|755) blob /.test(metadata) && path?.startsWith(prefix) && !/[\r\n]/.test(path),
			"插件文件类型或路径不符",
		);
		files.push(join(dir, path.slice(prefix.length)));
		ids.push(metadata.split(" ")[2]);
	}
	const actual = execute("git", ["hash-object", "--no-filters", "--stdin-paths"], {
		input: files.join("\n") + "\n",
	}).split(/\r?\n/);
	check(actual.length === ids.length && ids.every((id, i) => id === actual[i]), "插件内容与发布提交不符 " + name);
}

export function inspectHook(row, root) {
	const path = join(root, declaration);
	check(
		row.key === plugin + ":" + declaration + ":user_prompt_submit:0:0" &&
			realpathSync(row.sourcePath) === realpathSync(path),
		"消息钩子来源异常",
	);
	const hooks = json(path).hooks;
	const handler = hooks.UserPromptSubmit?.[0]?.hooks?.[0];
	check(
		json(join(root, ".codex-plugin/plugin.json")).hooks === "./" + declaration &&
			Object.keys(hooks).length === 1 &&
			hooks.UserPromptSubmit.length === 1 &&
			hooks.UserPromptSubmit[0].hooks.length === 1 &&
			handler.type === "command" &&
			handler.command === row.command,
		"插件声明与 Codex 清单不符",
	);
	return Object.entries(approved).every(([file, digest]) => {
		const p = join(root, file);
		return lstatSync(p).isFile() && createHash("sha256").update(readFileSync(p)).digest("hex") === digest;
	});
}

export function selectPlugins(rows, root) {
	const result = [];
	for (const name of packages) {
		const id = name + "@" + market;
		const matches = rows.filter((x) => x.pluginId === id);
		check(matches.length <= 1, "已安装插件记录重复 " + name);
		const p = matches[0];
		if (!p?.installed || !p.enabled) continue;
		check(
			p.marketplaceSource?.sourceType === "git" &&
				origin.test(p.marketplaceSource.source) &&
				p.source?.source === "local" &&
				resolve(p.source.path) === resolve(root, "ai-plugins", name) &&
				versionOK(p.version),
			"已安装插件来源或版本异常 " + name,
		);
		result.push({ name, id, version: p.version });
	}
	return result;
}

// Keep the last reviewed bundle across plugin upgrades and process restarts.
// This receipt is evidence only. Codex must still hold the same user approval.
export function rememberTrust(row, root, path) {
	if (!path || row.trustStatus !== "trusted" || !row.enabled || !inspectHook(row, root)) return;
	const temp = path + "." + randomUUID();
	try {
		writeFileSync(temp, JSON.stringify({ key: row.key, hash: row.currentHash, approved }), { flag: "wx", mode: 0o600 });
		renameSync(temp, path);
	} finally {
		rmSync(temp, { force: true });
	}
}

async function canRenew(server, row, prior, receipt) {
	const [definition, content, ...extra] = row.currentHash.split("/");
	if (extra.length || ![definition, content].every((x) => /^sha256:[0-9a-f]{64}$/.test(x))) return false;
	const { config } = await server.call("config/read", { includeLayers: false });
	const state = config.hooks?.state?.[row.key];
	if (state?.trusted_hash !== definition || !/^sha256:[0-9a-f]{64}$/.test(state.trusted_content_hash)) return false;
	const hash = definition + "/" + state.trusted_content_hash;
	if (hash === row.currentHash) return false;
	if (prior?.trusted)
		return prior.known && prior.key === row.key && prior.command === row.command && prior.hash === hash;
	if (
		!receipt ||
		(prior && (!prior.known || !prior.modified || prior.key !== row.key || prior.command !== row.command))
	)
		return false;
	try {
		const saved = json(receipt);
		return (
			saved.key === row.key &&
			saved.hash === hash &&
			Object.entries(approved).every(([file, digest]) => saved.approved?.[file] === digest)
		);
	} catch {
		return false;
	}
}

export async function verifyActiveHook(server, root, prior, receipt) {
	const row = await inventory(server);
	const known = inspectHook(row, root);
	let trust = "unchanged";
	if (row.trustStatus !== "trusted") {
		check(
			row.trustStatus === "modified" && known && (prior || receipt) && (await canRenew(server, row, prior, receipt)),
			"REVIEW_REQUIRED 请单独审阅 common-tools 的 UserPromptSubmit",
		);
		// Same single-key upsert as Codex /hooks, only after verifying the previously trusted executable and the new package.
		await server.call("config/batchWrite", {
			edits: [
				{ keyPath: "hooks.state", value: { [row.key]: { trusted_hash: row.currentHash } }, mergeStrategy: "upsert" },
			],
			reloadUserConfig: true,
		});
		trust = "renewed";
	}
	const active = await inventory(server);
	check(
		active.trustStatus === "trusted" &&
			active.key === row.key &&
			active.currentHash === row.currentHash &&
			active.command === row.command &&
			realpathSync(active.sourcePath) === realpathSync(row.sourcePath),
		"Codex 信任回读不一致",
	);
	const hits = await probe(server, active);
	if (receipt) rememberTrust(active, root, receipt);
	return { trust, hits };
}

export async function syncPlugins(sha, apply, io) {
	const marketInfo = io.market();
	if (!marketInfo) return { status: "skipped", reason: "未配置 Codex 或 ruan-cat-tools" };
	check(
		marketInfo.marketplaceSource?.sourceType === "git" && origin.test(marketInfo.marketplaceSource.source),
		"Codex 市场来源不匹配",
	);
	const root = marketInfo.root;
	const installed = selectPlugins(io.installed(), root);
	if (!installed.length) return { status: "skipped", reason: "没有已启用的自有 Codex 插件" };
	const common = installed.find((p) => p.id === plugin);
	const before = io.head(root);
	const pending = installed.filter((p) => io.target(p.name) !== p.version);
	check(apply || !pending.length, "Codex 市场或插件待更新");
	const prior = pending.includes(common) ? await io.review(common) : undefined;
	let snapshot;
	if (pending.length && before !== sha) {
		try {
			io.refresh();
		} catch (error) {
			// Windows may keep the Git marketplace directory open. Keep the registration unchanged.
			if (error.message !== "CODEX_MARKET_ACCESS_DENIED" || io.head(root) !== before) throw error;
			snapshot = io.snapshot(pending.map((p) => p.name));
		}
	}
	const expected = snapshot || !pending.length ? before : sha;
	check(io.head(root) === expected, "Codex 市场未对齐发布 SHA");
	const updated = [];
	for (const p of pending) {
		const version = io.source(p.name, snapshot ?? root);
		check(versionOK(version) && version === io.target(p.name), "目标版本无效");
		const result = io.install(p.id, snapshot);
		check(result.pluginId === p.id && result.version === version, "Codex 安装回执不符 " + p.name);
		updated.push(p.name);
		p.version = version;
	}
	const after = selectPlugins(io.installed(), root);
	check(
		JSON.stringify(after) === JSON.stringify(installed) && io.head(root) === expected,
		"Codex 已安装版本或范围变化",
	);
	for (const p of after) io.verify(p);
	const hook = common ? await io.accept(common, apply && updated.includes(common.name) ? prior : null, apply) : null;
	return {
		status: "verified",
		plugins: after.map((p) => p.name + "@" + p.version),
		updated,
		hook,
		source: snapshot ? "release-snapshot" : pending.length ? "git-marketplace" : "installed",
		marketplaceAligned: expected === sha,
	};
}

function adapter(sha, cwd) {
	const home = resolve(process.env.CODEX_HOME || join(homedir(), ".codex"));
	const cache = (p) => join(home, "plugins/cache", market, p.name, p.version);
	const receipt = join(home, "sk9-common-tools-hook.json");
	return {
		market() {
			let list;
			try {
				list = cli("marketplace", "list").marketplaces;
			} catch (e) {
				if (e.code === "ENOENT") return null;
				throw e;
			}
			const rows = list.filter((x) => x.name === market);
			check(rows.length <= 1, "同名 Codex 市场重复");
			return rows[0];
		},
		installed: () => cli("list", "--marketplace", market).installed,
		review: (p) =>
			withCodex(bin, cwd, async (server) => {
				const row = await inventory(server);
				rememberTrust(row, cache(p), receipt);
				return {
					known: inspectHook(row, cache(p)),
					trusted: row.trustStatus === "trusted",
					modified: row.trustStatus === "modified",
					key: row.key,
					command: row.command,
					hash: row.currentHash,
				};
			}),
		head(root) {
			check(
				origin.test(git("-C", root, "remote", "get-url", "origin")) &&
					git("-C", root, "branch", "--show-current") === "main",
				"Codex 市场不是正式 main",
			);
			return git("-C", root, "rev-parse", "HEAD");
		},
		refresh: () => cli("marketplace", "upgrade", market),
		target: (name) => JSON.parse(git("show", sha + ":ai-plugins/" + name + "/.codex-plugin/plugin.json")).version,
		snapshot(names) {
			const dir = mkdtempSync(join(cwd, "market-"));
			const tar = join(cwd, "plugins.tar");
			git(
				"archive",
				"--format=tar",
				"--output=" + tar,
				sha,
				"--",
				".agents/plugins/marketplace.json",
				...names.map((name) => "ai-plugins/" + name),
			);
			execute("tar", ["-xf", tar, "-C", dir]);
			return dir;
		},
		source(name, root) {
			const file = ".agents/plugins/marketplace.json";
			check(
				git("hash-object", "--no-filters", join(root, file)) === git("rev-parse", sha + ":" + file),
				"市场清单与发布提交不符",
			);
			const dir = join(root, "ai-plugins", name);
			verifyTree(sha, name, dir);
			const manifest = json(join(dir, ".codex-plugin/plugin.json"));
			check(manifest.name === name, "市场插件名不匹配");
			return manifest.version;
		},
		install(id, snapshot) {
			if (!snapshot) return cli("add", id);
			const prefix = "marketplaces." + market + ".";
			return JSON.parse(
				execute(bin, [
					"-c",
					prefix + 'source_type="local"',
					"-c",
					prefix + "source=" + JSON.stringify(snapshot.replaceAll("\\", "/")),
					"plugin",
					"add",
					id,
					"--json",
				]),
			);
		},
		verify: (p) => verifyTree(sha, p.name, cache(p)),
		accept: (p, prior, apply) =>
			withCodex(bin, cwd, (server) => verifyActiveHook(server, cache(p), prior, apply ? receipt : undefined)),
	};
}

// Resume only this stage after main and Release have succeeded. Never push or repeat the two-machine install.
export async function runCodexStage(sha, apply) {
	check(/^[0-9a-f]{40}$/.test(sha), "需要发布提交完整 SHA");
	const url = git("remote", "get-url", "origin");
	check(
		/^(https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)ruan-cat\/monorepo(\.git)?$/.test(url),
		"发布仓库来源不符",
	);
	if (apply) {
		const ref = "refs/heads/main";
		check(git("ls-remote", "--exit-code", "--heads", "origin", ref) === sha + "\t" + ref, "远端 main 已变化");
		const releases = JSON.parse(
			execute("gh", [
				"run",
				"list",
				"--repo",
				"ruan-cat/monorepo",
				"--branch",
				"main",
				"--commit",
				sha,
				"--event",
				"push",
				"--limit",
				"50",
				"--json",
				"workflowName,headSha,headBranch,status,conclusion",
			]),
		);
		const latest = releases.find((x) => x.workflowName === "Release" && x.headBranch === "main" && x.headSha === sha);
		check(latest?.status === "completed" && latest.conclusion === "success", "未确认正式 Release 成功");
	}
	const cwd = mkdtempSync(join(tmpdir(), "sk9-codex-"));
	try {
		return await syncPlugins(sha, apply, adapter(sha, cwd));
	} finally {
		rmSync(cwd, { recursive: true, force: true, maxRetries: 3 });
	}
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
	const [sha, mode, ...extra] = process.argv.slice(2);
	try {
		check(!extra.length && ["--check", "--apply"].includes(mode), "参数 <发布 SHA> --check 或 --apply");
		console.log(JSON.stringify({ sha, ...(await runCodexStage(sha, mode === "--apply")) }));
	} catch (e) {
		console.error("Codex 插件阶段未通过", e.message);
		process.exitCode = 1;
	}
}
