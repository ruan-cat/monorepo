import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { Worker } from "node:worker_threads";
import { afterEach, beforeEach, expect, test } from "vitest";

const connect = "install-skills/scripts/connect-client.mjs";
const release = "release-ai-plugins/scripts/complete-release.mjs";
const codex = "release-ai-plugins/scripts/sync-codex-plugin.mjs";
const catalog = "release-ai-plugins/scripts/check-release-catalog.mjs";
const sync = "init-ai-md/scripts/sync-instructions.mjs";
const clients = "init-ai-md/scripts/optional-clients.mjs";
let home: string;
let skills: string;
const managed = (text: string) =>
	`<!-- magpie:begin · written by magpie from its Library -->${text}<!-- magpie:end -->`;

beforeEach(() => {
	home = realpathSync(mkdtempSync(join(tmpdir(), "skill-check-install-")));
	skills = join(home, ".agents/skills");
	function put(path: string, text: string) {
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, text);
	}
	const source = resolve(import.meta.dirname, "../../../ai-plugins/common-tools/skills");
	for (const file of [
		connect,
		release,
		catalog,
		codex,
		"release-ai-plugins/scripts/codex-hook-check.mjs",
		sync,
		clients,
		"init-ai-md/scripts/compare-outside.mjs",
	]) {
		put(join(skills, file), readFileSync(join(source, file), "utf8"));
	}
	for (const name of ["install-skills", "release-ai-plugins", "init-ai-md"]) {
		put(join(skills, name, "SKILL.md"), readFileSync(join(source, name, "SKILL.md"), "utf8"));
	}
	// 一条临时指令，五个默认目标和已接入的 kimi。仅替换输入数据，脚本使用原件。
	const id = "pilot-01-language";
	const relativePath = "instructions/common/pilot.md";
	const file = join(skills, "init-ai-md", relativePath);
	const targets = ["codex", "opencode", "zcode", "workbuddy", "workbuddy-ai"];
	const agents = [...targets, "kimi"];
	const sha256 = createHash("sha256").update("sample").digest("hex");
	put(file, "sample");
	put(join(skills, "init-ai-md/distribution.json"), JSON.stringify([{ id, relativePath, targets, sha256 }]));
	const sets = [{ id, file, agents, on: true, picked: true }];
	put(
		join(home, ".config/magpie/library.json"),
		JSON.stringify({
			instructions: { each: true, noMemory: true, agents, sets },
		}),
	);
	for (const dir of [".codex", ".config/opencode", ".zcode", ".kimi-code"])
		put(join(home, dir, "AGENTS.md"), managed("sample"));
	for (const dir of [".workbuddy", ".workbuddy-ai"]) {
		put(
			join(home, dir, "app/app-config.json"),
			JSON.stringify({ personalization: { customPrompt: managed("sample") } }),
		);
	}
});

afterEach(() => rmSync(home, { recursive: true, force: true }));

// 单独线程启用 Node 的 ESM 链接器，保留真实命名导入检查，不修改 Vitest 进程的环境或全局对象。
async function isolated() {
	const { parentPort, workerData } = require("node:worker_threads");
	const { SourceTextModule, SyntheticModule, createContext } = require("node:vm");
	const { resolve, dirname, sep } = require("node:path");
	const fs = require("node:fs");
	const { home, entry, args, codes } = workerData;
	const calls: string[][] = [];
	const errors: string[] = [];
	const blocked = () => {
		throw Error("禁止外部操作");
	};
	// 发布脚本只导入 release() 并注入 io，避免同时进入其 CLI。
	const script = {
		platform: "win32",
		env: {},
		argv: args.length ? ["node", entry, ...args] : ["node"],
		execPath: "node",
		exitCode: 0,
	};
	const context = createContext({
		process: script,
		console: { log() {}, error: (text: string) => errors.push(text) },
	});
	const inside = (path: string) => {
		if (!resolve(path).startsWith(home + sep)) throw Error("拒绝访问安装目录外的路径");
		return path;
	};
	const readonly = Object.fromEntries(
		["readFileSync", "readdirSync", "realpathSync", "existsSync", "lstatSync"].map((name) => [
			name,
			(path: string, ...rest: unknown[]) => fs[name](inside(path), ...rest),
		]),
	);
	const mocks: Record<string, Record<string, unknown>> = {
		"node:fs": {
			...readonly,
			copyFileSync: blocked,
			mkdirSync: blocked,
			mkdtempSync: blocked,
			rmSync: blocked,
			renameSync: blocked,
			symlinkSync: blocked,
			writeFileSync: blocked,
			constants: fs.constants,
		},
		"node:os": { homedir: () => home, tmpdir: blocked },
		"node:path": require("node:path"),
		"node:url": require("node:url"),
		"node:crypto": { createHash: require("node:crypto").createHash },
		"node:util": require("node:util"),
		"node:timers/promises": { setTimeout: blocked },
		"node:child_process": {
			execFile: blocked,
			execFileSync: blocked,
			spawnSync(bin: string, argv: string[]) {
				calls.push([bin, ...argv]);
				return { status: codes.shift(), stdout: "" };
			},
		},
		"../../rebase2main/scripts/sync-main.mjs": {
			syncMain: blocked,
			withSyncLock: blocked,
		},
	};
	function load(path: string) {
		return new SourceTextModule(fs.readFileSync(inside(path), "utf8"), {
			context,
			identifier: path,
			initializeImportMeta(meta: { dirname: string; url: string }) {
				meta.dirname = dirname(path);
				meta.url = require("node:url").pathToFileURL(path).href;
			},
		});
	}
	const mod = load(entry);
	try {
		await mod.link((id: string, ref: { identifier: string }) => {
			if (id.startsWith(".") && !Object.hasOwn(mocks, id)) return load(resolve(dirname(ref.identifier), id));
			const values = mocks[id];
			if (!values) throw Error("未允许的模块 " + id);
			return new SyntheticModule(
				Object.keys(values),
				function (this: import("node:vm").SyntheticModule) {
					for (const [key, value] of Object.entries(values)) this.setExport(key, value);
				},
				{ context },
			);
		});
		await mod.evaluate();
		if (mod.namespace.release) {
			const sha = "a".repeat(40),
				base = "b".repeat(40);
			let dev = base;
			let checked = false;
			await mod.namespace.release(sha, true, {
				log() {},
				delay: blocked,
				checkReleaseCatalog(target: string) {
					if (target !== sha) throw Error("目录校验未使用发布提交");
					checked = true;
				},
				syncMain() {},
				withSyncLock: (task: () => unknown) => task(),
				existsSync: (path: string) =>
					path.endsWith("update-main-skills.ps1") || (path.startsWith(home + sep) && fs.existsSync(path)),
				async run(bin: string, argv: string[]) {
					const line = argv.join(" ");
					let out = "";
					if (bin === "node" && argv[0] === resolve(dirname(entry), "sync-codex-plugin.mjs")) {
						if (!fs.existsSync(argv[0]) || !fs.existsSync(resolve(dirname(entry), "codex-hook-check.mjs")))
							throw Error("缺少 Codex 验收脚本");
						if (argv[1] !== sha || argv[2] !== "--apply" || codes.length) throw Error("Codex 验收顺序或提交错误");
						calls.push([bin, ...argv]);
						return {
							code: 0,
							out: JSON.stringify({ sha, status: "skipped", reason: "隔离环境没有已装插件" }),
							err: "",
						};
					}
					if (bin === "node") {
						calls.push([bin, ...argv]);
						return { code: codes.shift(), out, err: "" };
					}
					if (line.startsWith("remote get-url")) out = "https://github.com/ruan-cat/monorepo.git";
					if (bin === "git" && line === "-C D:/code/ruan-cat/common remote get-url origin")
						out = "https://github.com/ruan-cat/common.git";
					if (line === "branch --show-current") out = "dev";
					if (
						line.startsWith("rev-parse HEAD") ||
						line.startsWith("rev-parse " + sha + ":") ||
						line.startsWith("hash-object ")
					)
						out = sha;
					if (line === "rev-parse main") out = base;
					if (line.startsWith("rev-list --parents")) out = sha + " " + base;
					if (line.startsWith("diff --name-only")) out = "ai-plugins/common-tools/skills/init-ai-md/SKILL.md";
					if (line.startsWith("ls-remote")) {
						const ref = argv.at(-1);
						if (ref !== "refs/heads/main" && ref !== "refs/heads/dev") throw Error("必须按完整分支名查询");
						out = (ref === "refs/heads/main" ? base : dev) + "\t" + ref;
					}
					if (line.startsWith("push origin")) {
						if (!checked) throw Error("推送前缺少目录校验");
						dev = sha;
					}
					if (line.includes("Get-Process -Name magpie")) out = "stopped";
					if (line.includes("skills add")) out = "Installed 3 skills";
					if (line.includes("update-main-skills")) out = "SUMMARY dev-skills=0 common-tools=0\nSSH_RC=0";
					if (bin === "gh" && line === "api repos/ruan-cat/monorepo/actions/runs/42/attempts/2/jobs?per_page=100") {
						const jobs = [
							"tester",
							"Creator regression and review",
							"transition (Windows PowerShell 5.1)",
							"transition (PowerShell 7)",
						].map((name) => ({
							name,
							status: "completed",
							conclusion: "success",
							head_sha: sha,
							run_id: 42,
							run_attempt: 2,
						}));
						out = JSON.stringify({ jobs });
					} else if (bin === "gh" && line !== "auth status --hostname github.com") {
						const branch = argv[argv.indexOf("--branch") + 1];
						if (
							(branch !== "dev" && branch !== "main") ||
							line !==
								`run list --repo ruan-cat/monorepo --branch ${branch} --commit ${sha} --event push --limit 50 --json workflowName,headSha,headBranch,status,conclusion,url,event,databaseId,attempt`
						)
							throw Error("禁止外部操作");
						out = JSON.stringify(
							[branch === "dev" ? "CI" : "Release"].map((workflowName) => ({
								workflowName,
								headSha: sha,
								headBranch: branch,
								databaseId: branch === "dev" ? 42 : 43,
								attempt: 2,
								event: "push",
								status: "completed",
								conclusion: "success",
							})),
						);
					}
					return { code: 0, out, err: "" };
				},
			});
		}
	} catch (error) {
		errors.push(String(error));
		script.exitCode = 1;
	}
	parentPort.postMessage({
		code: script.exitCode,
		calls,
		error: errors.join("\n"),
	});
}

function run(file: string, args: string[], codes: number[] = []) {
	return new Promise<{ code: number; calls: string[][]; error: string }>((resolve, reject) => {
		const worker = new Worker(`(${isolated.toString()})()`, {
			eval: true,
			env: {},
			execArgv: ["--experimental-vm-modules", "--no-warnings"],
			workerData: { home, entry: join(skills, file), args, codes },
		});
		worker.once("error", reject);
		worker.once("message", resolve);
	});
}

test("install-skills 的真实命名导入、--plan 命令与非零退出处理", async () => {
	const args = ["--plan", "kimi"];
	for (const status of [0, 1, 2]) {
		const result = await run(connect, args, [status]);
		expect(result.calls, result.error).toEqual([["node", join(skills, sync), "--check"]]);
		expect(result.code, result.error).toBe(status === 0 ? 0 : 1);
	}
	const path = join(skills, clients);
	writeFileSync(path, readFileSync(path, "utf8").replace("export const optionalClients", "const optionalClients"));
	const missing = await run(connect, args);
	expect(missing.code).toBe(1);
	expect(missing.error).toMatch(/does not provide an export named 'optionalClients'/);
	expect(missing.calls).toEqual([]);
});

test("init-ai-md 能识别调用方参数，内容不同时检查返回 2，移除 --check 时明确失败", async () => {
	for (const mode of ["--check", "--sync"]) {
		expect(await run(sync, [mode])).toEqual({ code: 0, calls: [], error: "" });
	}
	writeFileSync(join(home, ".codex/AGENTS.md"), managed("stale"));
	expect(await run(sync, ["--check"])).toEqual({
		code: 2,
		calls: [],
		error: "",
	});
	const path = join(skills, sync);
	writeFileSync(path, readFileSync(path, "utf8").replace('"--check"', '"--other"'));
	expect(await run(sync, ["--check"])).toMatchObject({
		code: 1,
		calls: [],
		error: expect.stringContaining("参数"),
	});
});

test.each([
	{ codes: [0], modes: ["--check"], code: 0 },
	{ codes: [1], modes: ["--check"], code: 1 },
	{ codes: [2, 1], modes: ["--check", "--sync"], code: 1 },
	{ codes: [2, 0, 2], modes: ["--check", "--sync", "--check"], code: 1 },
	{ codes: [2, 0, 0], modes: ["--check", "--sync", "--check"], code: 0 },
])("release-ai-plugins 收到 $codes 后的同步顺序与结果", async ({ codes, modes, code }) => {
	const result = await run(release, [], codes);
	const expected = modes.map((mode) => ["node", join(skills, sync), mode]);
	if (code === 0) expected.push(["node", join(skills, codex), "a".repeat(40), "--apply"]);
	expect(result.calls, result.error).toEqual(expected);
	expect(result.code, result.error).toBe(code);
	if (code) expect(result.error).toContain("Windows Magpie");
});
