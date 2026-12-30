import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { syncMain, withSyncLock } from "../../rebase2main/scripts/sync-main.mjs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { checkReleaseCatalog } from "./check-release-catalog.mjs";
import { setTimeout as delay } from "node:timers/promises";

const repo = "ruan-cat/monorepo";
const commonRoot = "D:/code/ruan-cat/common";
const machine = commonRoot + "/.agents/skills/use-vps/scripts/update-main-skills.ps1";
const execute = promisify(execFile);

async function run(bin, args, timeout = 60000) {
	try {
		const { stdout, stderr } = await execute(bin, args, {
			timeout,
			windowsHide: true,
			maxBuffer: 8_000_000,
			env: {
				...process.env,
				GIT_TERMINAL_PROMPT: "0",
				GH_PROMPT_DISABLED: "1",
			},
		});
		return { code: 0, out: stdout.trim(), err: stderr };
	} catch (e) {
		return {
			code: e.killed ? "timeout" : (e.code ?? "error"),
			out: e.stdout ?? "",
			err: e.stderr ?? "",
		};
	}
}

function check(ok, message) {
	if (!ok) throw Error(message);
}
function clean(value) {
	return value
		.replace(/\x1b\[[0-9;?]*[a-zA-Z]/g, "")
		.replaceAll(process.env.USERPROFILE || "\0", "~")
		.replace(/^.*(?:authorization|token|password|secret|api.key|:\/\/[^/\s]+@).*$/gim, "***REMOVED***")
		.trim();
}

export async function release(
	sha,
	apply,
	io = { run, delay, existsSync, log: console.log, syncMain, withSyncLock, checkReleaseCatalog },
	integrateBase,
	included = [],
) {
	check(/^[0-9a-f]{40}$/.test(sha), "需要审阅过的 40 位提交 SHA");
	if (integrateBase !== undefined)
		check(/^[0-9a-f]{40}$/.test(integrateBase) && integrateBase !== sha, "需要独立核对的 dev 基线 SHA");
	check(
		included.every((id) => /^[0-9a-f]{40}$/.test(id)) && new Set([...included, sha]).size === included.length + 1,
		"附带提交必须逐个提供不同的完整 SHA",
	);
	const task = () => runRelease(sha, apply, io, integrateBase, included);
	return io.withSyncLock(task, 30 * 60_000);
}

async function runRelease(sha, apply, io, integrateBase, included) {
	const log = io.log;
	async function cmd(bin, ...args) {
		const r = await io.run(bin, args);
		check(r.code === 0, bin + " " + args[0] + " 退出 " + r.code + " " + clean(r.err).slice(-300));
		return r.out;
	}
	const git = (...a) => cmd("git", ...a);
	async function local(beforeIntegration = false) {
		check((await git("branch", "--show-current")) === "dev", "必须位于 dev");
		if (beforeIntegration) {
			check((await git("rev-parse", "HEAD")) === integrateBase, "本地 dev 基线已变化，回任务目录重新核对");
		} else await git("merge-base", "--is-ancestor", sha, "refs/heads/dev");
		for (const flag of [
			"MERGE_HEAD",
			"REBASE_HEAD",
			"CHERRY_PICK_HEAD",
			"REVERT_HEAD",
			"rebase-merge",
			"rebase-apply",
			"sequencer",
		]) {
			check(!io.existsSync(await git("rev-parse", "--git-path", flag)), "存在未结束的 Git 操作");
		}
		check(
			!(await git("ls-files", "--unmerged")) && !/gcq\||rebase2main\|/.test(await git("stash", "list", "--format=%s")),
			"索引冲突或提交队列非空",
		);
	}
	async function remote(branch) {
		const ref = "refs/heads/" + branch;
		const rows = (await git("ls-remote", "--exit-code", "--heads", "origin", ref))
			.split(/\r?\n/)
			.map((line) => line.split("\t"))
			.filter(([, name]) => name === ref);
		check(rows.length === 1 && /^[0-9a-f]{40}$/.test(rows[0][0]), "远端分支不唯一或无效 " + ref);
		return rows[0][0];
	}
	for (const a of [[], ["--push"]]) {
		const url = await git("remote", "get-url", ...a, "--all", "origin");
		check(
			/^(https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)ruan-cat\/monorepo(\.git)?$/.test(url),
			"origin 不匹配",
		);
	}
	await local(!!integrateBase);
	await git("diff", "--check", sha + "^", sha);
	if ((await io.checkReleaseCatalog(sha)) === false) log("技能目录待刷新，单独补生成并复核，无需重复升版");
	const dev = await remote("dev");
	// A reviewed task chain may start directly at remote dev. Otherwise include every local dev commit through the baseline.
	if (integrateBase && dev !== integrateBase) {
		check(included.length > 0, "远端 dev 与整合基线不符，不快进");
		check(included.at(-1) === integrateBase, "附带提交末尾必须是本地 dev 基线");
	}
	// 每个提交都必须恰好有一个已审阅的父提交，不按范围隐式带入其他会话的工作。
	let parent = dev;
	for (const id of [...included, sha]) {
		check(
			id !== dev && (await git("rev-list", "--parents", "-1", id)) === id + " " + parent,
			"待推提交与远端 dev 或审阅清单不符，先查进度，不重复运行",
		);
		parent = id;
	}
	if (included.length) {
		await git("diff", "--check", dev, sha);
		log("已核对完整提交链", dev, ...included, sha);
	}
	const paths = await git("diff", "--name-only", dev, sha);
	const ids = new Set([...paths.matchAll(/^ai-plugins\/[^/]+\/skills\/([^/]+)\//gm)].map((m) => m[1]));
	check(ids.size > 0, "没有技能变更");
	log("待发布技能", [...ids].join(", "));
	const main = await remote("main");
	check((await git("rev-parse", "main")) === main, "本地 main 与远端不一致");
	await git("merge-base", "--is-ancestor", main, sha);
	io.syncMain(integrateBase ?? sha, main, false, "dev", false, { release: true });
	check(io.existsSync(machine), "找不到主力机更新脚本");
	check(
		(await git("-C", commonRoot, "remote", "get-url", "origin")) === "https://github.com/ruan-cat/common.git",
		"主力机更新脚本不属于预期的 common 仓库",
	);
	const library = resolve(homedir(), ".config/magpie/library.json");
	const configured = io.existsSync(library);
	async function desktopStopped() {
		const state = await cmd(
			"powershell",
			"-NoProfile",
			"-Command",
			"if (Get-Process -Name magpie -ErrorAction SilentlyContinue) { 'running' } else { 'stopped' }",
		);
		check(state.trim() === "stopped", "请先退出 Windows Magpie 桌面端，避免覆盖安装期间分发半套文件");
	}
	if (configured) await desktopStopped();
	log("Windows Magpie", configured ? "安装成功后自动检查已有分配" : "未配置资料库，跳过分发");
	await cmd("gh", "auth", "status", "--hostname", "github.com");
	await cmd("powershell", "-NoProfile", "-Command", "Get-Command skills -ErrorAction Stop | Out-Null");
	const codexStep = resolve(import.meta.dirname, "sync-codex-plugin.mjs");
	for (const name of ["sync-codex-plugin.mjs", "codex-hook-check.mjs"]) {
		const path = "ai-plugins/common-tools/skills/release-ai-plugins/scripts/" + name;
		check(
			(await git("rev-parse", sha + ":" + path)) ===
				(await git("hash-object", "--no-filters", resolve(import.meta.dirname, name))),
			"Codex 验收脚本与发布提交不符 " + name,
		);
	}
	log("Codex 插件", "Release 成功后只更新正式市场已启用的插件，核对 Hook 信任和正反例");
	log("预检通过", sha, "main 待同步范围", main + ".." + sha);
	if (!apply) return;
	async function workflows(branch, names) {
		const done = new Set();
		for (let i = 0; i < 60; i++) {
			const rows = JSON.parse(
				await cmd(
					"gh",
					"run",
					"list",
					"--repo",
					repo,
					"--branch",
					branch,
					"--commit",
					sha,
					"--event",
					"push",
					"--limit",
					"50",
					"--json",
					"workflowName,headSha,headBranch,status,conclusion,url,event,databaseId,attempt",
				),
			);
			for (const name of names) {
				const row = rows.find(
					(r) => r.event === "push" && r.workflowName === name && r.headSha === sha && r.headBranch === branch,
				);
				if (!row || row.status !== "completed") {
					done.delete(name);
					continue;
				}
				if (done.has(name) && row.conclusion === "success") continue;
				log(name, row.conclusion, row.url);
				check(row.conclusion === "success", name + " 未通过");
				if (branch === "dev") {
					const { databaseId, attempt } = row;
					check(
						Number.isSafeInteger(databaseId) && databaseId > 0 && Number.isSafeInteger(attempt) && attempt > 0,
						"CI 运行编号或轮次无效",
					);
					const { jobs } = JSON.parse(
						await cmd("gh", "api", `repos/${repo}/actions/runs/${databaseId}/attempts/${attempt}/jobs?per_page=100`),
					);
					for (const required of [
						"tester",
						"Creator regression and review",
						"transition (Windows PowerShell 5.1)",
						"transition (PowerShell 7)",
					]) {
						const matches = jobs.filter((job) => job.name === required);
						const job = matches[0];
						check(
							matches.length === 1 &&
								job.run_id === databaseId &&
								job.run_attempt === attempt &&
								job.head_sha === sha &&
								job.status === "completed" &&
								job.conclusion === "success",
							`CI ${databaseId} 第 ${attempt} 次未通过必要检查 ${required}`,
						);
					}
				}
				done.add(name);
			}
			if (done.size === names.length) return;
			if (i % 4 === 0) log("等待", names.filter((n) => !done.has(n)).join(", "));
			await io.delay(15000);
		}
		throw Error(branch + " 工作流超时，请按 SHA 核实");
	}
	await local(!!integrateBase);
	check((await remote("dev")) === dev && (await remote("main")) === main, "推送前远端已变化，请交回模型核对");
	if (integrateBase) {
		await local(true);
		log("按审阅提交快进 dev", integrateBase, "→", sha);
		await git("merge", "--ff-only", "--no-autostash", "--no-overwrite-ignore", sha);
		check((await git("rev-parse", "HEAD")) === sha, "快进后 HEAD 异常，停止推送");
		await local();
		check((await remote("dev")) === dev && (await remote("main")) === main, "快进后远端已变化，停止推送");
	}
	log("推送 dev", sha);
	await git("push", "origin", sha + ":refs/heads/dev");
	await workflows("dev", ["CI"]);
	check((await remote("dev")) === sha, "dev 已变化，停止安装");
	await local();
	const ps = (...args) => io.run("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", ...args], 600000);
	async function install() {
		if (configured) await desktopStopped();
		let blocked = false;
		for (const group of ["dev-skills", "common-tools"]) {
			const line =
				"skills add https://github.com/" +
				repo +
				"/tree/dev/ai-plugins/" +
				group +
				"/skills --skill '*' -g -y -a claude-code -a codex";
			const r = await ps("-Command", line + "; exit $LASTEXITCODE");
			const out = clean(r.out + "\n" + r.err);
			const hit = /safe-delete|SAFE_DELETE_BULK_CONFIRM_REQUIRED/i.test(out);
			const summary = out
				.split(/\r?\n/)
				.filter((l) => /installed\s+\d+\s+skills?|safe-delete|SAFE_DELETE_BULK_CONFIRM_REQUIRED/i.test(l))
				.slice(-3);
			log(group, r.code, summary.join(" ") || out.slice(-250));
			if (hit && typeof r.code === "number") blocked = true;
			else
				check(r.code === 0 && /installed\s+[1-9]\d*\s+skills?/i.test(summary.join(" ")), group + " 安装失败或缺少摘要");
		}
		return blocked;
	}
	const [client, server] = await Promise.allSettled([install(), ps("-File", machine)]);
	const result = server.value;
	log("主力机", result?.code ?? "异常", result ? clean(result.out + "\n" + result.err).slice(-280) : "");
	if (client.status === "rejected") throw client.reason;
	check((await remote("dev")) === sha && (await remote("main")) === main, "远端提交变化，停止同步");
	await local();
	if (client.value) {
		log("Windows Magpie", "安装被拦截，跳过分发");
	} else if (configured) {
		await desktopStopped();
		check(io.existsSync(library), "Windows Magpie 资料库已变化，停止分发");
		const root = resolve(homedir(), ".agents/skills/init-ai-md");
		const entry = "scripts/sync-instructions.mjs";
		for (const file of [entry, "scripts/optional-clients.mjs", "scripts/compare-outside.mjs", "distribution.json"]) {
			const path = resolve(root, file);
			check(io.existsSync(path), "Windows Magpie 缺少安装文件 " + file);
			const expected = await git("rev-parse", sha + ":ai-plugins/common-tools/skills/init-ai-md/" + file);
			check(
				/^[a-f0-9]{40}$/.test(expected) && (await git("hash-object", "--no-filters", path)) === expected,
				"Windows Magpie 安装文件与发布提交不符 " + file,
			);
		}
		async function instructions(mode) {
			const r = await io.run(process.execPath, [resolve(root, entry), mode]);
			const summary = clean(r.out + "\n" + r.err).slice(-400);
			log("Windows Magpie", mode, r.code, summary);
			check(
				r.code === 0 || (mode === "--check" && r.code === 2),
				"Windows Magpie " + mode + " 失败，dev 已推送，不要重跑发布：" + summary,
			);
			return r.code;
		}
		if ((await instructions("--check")) === 2) {
			await instructions("--sync");
			check((await instructions("--check")) === 0, "Windows Magpie 同步后仍有差异");
		}
		await local();
	}
	check((await git("rev-parse", "main")) === main, "main 已变化");

	try {
		io.syncMain(sha, main, true, "dev", true, { release: true });
		log("main", sha);
	} catch (e) {
		throw Error("交回模型：dev 和安装阶段已执行，先核对远端 main 和 Release，不得重跑。" + e.message);
	}
	await workflows("main", ["Release"]);
	try {
		const res = await (io.fetch ?? fetch)("https://skills.sh/api/search?q=ruan-cat/monorepo&limit=50", {
			signal: AbortSignal.timeout(3000),
		});
		const data = await res.json();
		check(res.ok && Array.isArray(data.skills), "无索引");
		for (const id of ids) {
			const entry = data.skills.find((s) => s.source === repo && (s.skillId === id || s.name === id));
			log("索引", id, entry ? entry.version || "已收录，版本未知" : "本次未检出，可能尚未同步");
		}
	} catch {
		log("索引暂不可核实，跳过，不影响发布");
	}
	check(
		!client.value &&
			result?.code === 0 &&
			/SUMMARY dev-skills=0 common-tools=0\b/.test(result.out) &&
			/SSH_RC=0\b/.test(result.out),
		"发布已推送，安装拦截或主力机异常或缺少摘要，禁止重跑",
	);
	const codex = await io.run(process.execPath, [codexStep, sha, "--apply"], 300000);
	check(codex.code === 0, "已发布，单独恢复 Codex 插件阶段，禁止重推 " + sha + " " + clean(codex.err).slice(-380));
	const receipt = JSON.parse(codex.out);
	check(receipt.sha === sha && ["verified", "skipped"].includes(receipt.status), "Codex 插件回执无效");
	if (receipt.status === "verified") {
		check(receipt.plugins?.length, "Codex 未返回已验收插件");
		if (receipt.plugins.some((name) => name.startsWith("common-tools@"))) {
			check(
				["unchanged", "renewed"].includes(receipt.hook?.trust) && JSON.stringify(receipt.hook.hits) === "[1,0]",
				"Codex Hook 缺少信任或实际执行证据",
			);
		}
	} else check(receipt.reason, "Codex 跳过原因缺失");
	log("CODEX_PLUGIN_CHECK", JSON.stringify(receipt));
	const targets = {};
	for (const branch of ["dev", "main"]) {
		try {
			const tip = await remote(branch);
			await git("merge-base", "--is-ancestor", sha, tip);
			targets[branch] = tip;
		} catch (error) {
			throw Error("RELEASED_CLEANUP_PENDING 远端 " + branch + " 包含关系未证实，保留现场，不重发：" + error.message);
		}
	}
	log("RELEASE_TARGET_CHECK", JSON.stringify({ sha, ...targets }));
	// Only the publishing host can inspect live turns and send authorized messages.
	// Hand off the pinned change set, never the entire set installed on both machines.
	log("SKILL_RELOAD_CHECK", JSON.stringify({ base: dev, sha, skills: [...ids] }));
	log(
		"发布主代理待办：退出码为 0 后执行 release-ai-plugins 完整流程的「发布后复查在用线程」，只提醒仍使用旧规则且事项未完成的线程。",
	);
	log("发布流程通过", sha, "主代理仍需按完整流程核对任务检出、本地分支与远端分支的去留。");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
	const [sha, ...args] = process.argv.slice(2);
	try {
		const apply = args.at(-1) === "--apply";
		if (apply) args.pop();
		const included = args.at(-2) === "--include" ? args.splice(-2)[1].split(",") : [];
		check(
			!args.length || (args.length === 2 && args[0] === "--integrate"),
			"仅支持 SHA [--integrate dev基线SHA] [--include 已审阅SHA列表] [--apply]",
		);
		await release(sha, apply, undefined, args[1], included);
	} catch (e) {
		console.error("停止", e.message);
		process.exitCode = 1;
	}
}
