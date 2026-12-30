import type { PathLike } from "node:fs";
import { describe, expect, test } from "vitest";
import { release } from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/complete-release.mjs";

const sha = "a".repeat(40);
const old = "b".repeat(40);
const prior = "c".repeat(40);
const baseline = "d".repeat(40);
const catalog = "ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs";

function fixture(fault = "") {
	let branch = "dev";
	let dev = old;
	let main = old;
	let integrated = false;
	const calls: string[] = [];
	const logs: string[] = [];
	const io = {
		log: (...a: unknown[]) => logs.push(a.join(" ")),
		delay: async <T = void>(_delay?: number, value?: T) => value!,
		existsSync: (s: PathLike) =>
			typeof s === "string" &&
			((s === "D:/code/ruan-cat/common/.agents/skills/use-vps/scripts/update-main-skills.ps1" &&
				fault !== "missingScript") ||
				(s.endsWith("library.json") && fault !== "unconfigured") ||
				(fault !== "noEntry" && /[\\/]init-ai-md[\\/]/.test(s))),
		withSyncLock: (task: () => Promise<void>, waitMs?: number) => {
			expect(waitMs).toBeGreaterThan(0);
			return task();
		},
		checkReleaseCatalog: (target: string) => {
			expect(target).toBe(sha);
			calls.push(process.execPath + " " + catalog + " --check");
			if (fault === "invalid source") throw Error(fault);
			return !["catalog missing", "catalog stale"].includes(fault);
		},
		syncMain: (target: string, base: string, apply: boolean, source?: string, remote?: boolean, options?: unknown) => {
			expect([source, remote, options]).toEqual(["dev", apply, { release: true }]);
			if (!apply) return;
			if (fault === "race") throw Error("main 已移动");
			expect(base).toBe(main);
			expect(target).toBe(sha);
			calls.push("sync main");
			main = target;
		},
		fetch: async () => {
			calls.push("index");
			if (fault === "timeout") throw Error("timeout");
			return { ok: fault !== "http", json: async () => ({ skills: [] }) };
		},
		run: async (bin: string, args: string[]) => {
			const line = args.join(" ");
			calls.push(bin + " " + line);
			let out = "";
			if (line === "-C D:/code/ruan-cat/common remote get-url origin" && fault !== "wrongCommon") {
				out = "https://github.com/ruan-cat/common.git";
			}
			let code = 0;
			if (line.includes("Get-Process -Name magpie")) out = fault === "running" ? "running" : "stopped";
			if (line.startsWith("rev-parse " + sha + ":")) out = sha;
			if (line.startsWith("hash-object "))
				out =
					(fault === "wrongInstall" && line.includes("init-ai-md")) ||
					(fault === "pluginDrift" && line.includes("codex-hook-check.mjs"))
						? old
						: sha;
			if (bin === process.execPath && args[0]?.endsWith("sync-codex-plugin.mjs")) {
				if (fault === "lost-dev") dev = old;
				if (fault === "lost-main") main = old;
				if (fault === "advanced") dev = prior;
				expect(args.slice(1)).toEqual([sha, "--apply"]);
				if (fault === "pluginFail") code = 1;
				out = JSON.stringify(
					fault === "noPlugin"
						? { sha, status: "skipped", reason: "未安装" }
						: {
								sha: fault === "wrongSha" ? old : sha,
								status: "verified",
								plugins: ["common-tools@1.2.3"],
								hook: { trust: "unchanged", hits: fault === "noTrigger" ? [0, 0] : [1, 0] },
							},
				);
			}
			if (line.includes("sync-instructions.mjs")) {
				if (args.at(-1) === "--check") {
					if (fault === "badCheck") code = 1;
					if (
						fault === "stale" ||
						(["changed", "syncFail"].includes(fault) && !calls.some((c) => c.endsWith(" --sync")))
					)
						code = 2;
				}
				if (args.at(-1) === "--sync" && fault === "syncFail") code = 1;
			}
			if (line.startsWith("remote get-url")) out = "https://github.com/ruan-cat/monorepo.git";
			if (line === "branch --show-current") out = branch;
			if (line === "rev-parse HEAD") {
				out = integrated ? sha : old;
				if (fault === "chain" && !integrated) out = baseline;
				if (fault === "dirty" || fault === "baseMoved" || (integrated && fault === "wrongTip")) out = "c".repeat(40);
			}
			if (line.startsWith("merge ")) {
				if (fault === "overlap") code = 1;
				else integrated = true;
			}
			if (line === "merge-base --is-ancestor " + sha + " refs/heads/dev" && fault === "rewritten") code = 1;
			if (line === "merge-base --is-ancestor " + sha + " " + old && fault.startsWith("lost-")) code = 1;
			if (line === "rev-parse main") out = main;
			if (line.startsWith("rev-list --parents")) out = sha + " " + old + (fault === "merge" ? " " + old : "");
			if (["chain", "taskChain"].includes(fault) && line.startsWith("rev-list --parents")) {
				const id = args.at(-1)!;
				out = id + " " + (id === sha ? baseline : id === baseline ? prior : old);
			}
			if (line.startsWith("diff --name-only"))
				out = [
					"ai-plugins/common-tools/skills/use-other-model/SKILL.md",
					"ai-plugins/common-tools/skills/use-other-model/references/example.md",
					"ai-plugins/dev-skills/skills/use-pnpm/SKILL.md",
				].join("\n");
			if (line === "ls-files --unmerged" && fault === "conflict") out = "conflict";
			if (line === "diff --cached --name-only" && fault === "dirty") out = "personal.md";
			if (line.startsWith("ls-remote")) {
				out = line.endsWith("main") ? main : dev;
				if (fault === "remoteMoved" && integrated && line.endsWith("dev")) out = "c".repeat(40);
				const branch = line.endsWith("main") ? "main" : "dev";
				const extra = "d".repeat(40) + "\trefs/heads/changeset-release/" + branch;
				out = extra + "\n" + out + "\trefs/heads/" + branch;
			}
			if (line.startsWith("push origin")) {
				if (line.endsWith("main")) main = sha;
				else dev = sha;
			}
			if (line.startsWith("checkout")) branch = args[1];
			if (line.startsWith("status --porcelain") && fault === "dirty")
				out = " M ai-plugins/common-tools/skills/use-memorix/SKILL.md";
			if (line.startsWith("run list")) {
				const target = args[args.indexOf("--branch") + 1];
				out = JSON.stringify(
					[target === "dev" ? "CI" : "Release"].map((workflowName) => ({
						workflowName,
						databaseId: 42,
						attempt: 2,
						event: fault === "wrongEvent" ? "pull_request" : "push",
						headSha: fault === "wrong" ? old : sha,
						headBranch: target,
						status: "completed",
						conclusion: workflowName === fault ? "failure" : "success",
						url: "test",
					})),
				);
				if (fault === "drift") dev = old;
			}
			if (line === "api repos/ruan-cat/monorepo/actions/runs/42/attempts/2/jobs?per_page=100") {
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
				if (fault === "missingJob") jobs.pop();
				if (fault === "wrongAttempt") jobs[1].run_attempt = 1;
				if (fault === "wrongRun") jobs[1].run_id = 41;
				if (fault === "wrongJobSha") jobs[1].head_sha = old;
				if (fault === "failedJob") jobs[0].conclusion = "failure";
				if (fault === "skippedJob") jobs[2].conclusion = "skipped";
				out = JSON.stringify({ jobs });
			}
			if (line.includes("update-main-skills") && fault !== "missing") {
				out = "SUMMARY dev-skills=0 common-tools=0\nSSH_RC=0";
				if (fault === "server") code = 2;
			}
			if (line.includes("skills add")) {
				out = fault === "zero" ? "Installed 0 skills" : "Installed 7 skills";
				if (line.includes("dev-skills") && fault === "block") {
					code = 1;
					out = "SAFE_DELETE_BULK_CONFIRM_REQUIRED";
				}
				if (fault === "install") {
					code = 1;
					out = "failed";
				}
			}
			return { code, out, err: "" };
		},
	};
	return {
		calls,
		logs,
		reloadChecks: () => logs.filter((line) => line.startsWith("SKILL_RELOAD_CHECK")),
		start: (apply = true, base?: string, included?: string[]) => release(sha, apply, io, base, included),
	};
}

describe("完整技能发布", () => {
	test.each(["dev", "main"])("插件验收后远端 %s 不再包含发布提交，不能回收", async (branch) => {
		const f = fixture("lost-" + branch);
		await expect(f.start()).rejects.toThrow("RELEASED_CLEANUP_PENDING 远端 " + branch);
		expect(f.logs.some((line) => line.startsWith("CODEX_PLUGIN_CHECK"))).toBe(true);
		expect(f.logs.some((line) => line.startsWith("RELEASE_TARGET_CHECK"))).toBe(false);
		expect(f.reloadChecks()).toEqual([]);
	});

	test("后续快进仍包含发布提交，按两个实时 SHA 验收，不删除任务引用", async () => {
		const f = fixture("advanced");
		await f.start();
		expect(f.calls).toContain("git merge-base --is-ancestor " + sha + " " + prior);
		expect(f.calls).toContain("git merge-base --is-ancestor " + sha + " " + sha);
		expect(f.logs).toContain("RELEASE_TARGET_CHECK " + JSON.stringify({ sha, dev: prior, main: sha }));
		expect(f.calls.some((line) => line.includes("--delete") || line.includes(" finish "))).toBe(false);
	});

	test("预检不更新插件，正式发布通过后只执行一次，回执早于在用线程复查", async () => {
		const f = fixture();
		await f.start(false);
		expect(f.calls.some((c) => c.includes("sync-codex-plugin.mjs") && c.endsWith("--apply"))).toBe(false);
		await f.start();
		const calls = f.calls.filter((c) => c.includes("sync-codex-plugin.mjs") && c.endsWith("--apply"));
		expect(calls).toHaveLength(1);
		expect(f.calls.indexOf(calls[0])).toBeGreaterThan(
			f.calls.findIndex((c) => c.includes("run list") && c.includes("--branch main")),
		);
		const receipt = f.logs.findIndex((c) => c.startsWith("CODEX_PLUGIN_CHECK"));
		expect(receipt).toBeGreaterThan(-1);
		expect(receipt).toBeLessThan(f.logs.findIndex((c) => c.startsWith("SKILL_RELOAD_CHECK")));
	});
	test.each(["pluginFail", "pluginDrift", "noTrigger", "wrongSha"])(
		"插件验收 %s 时不能误报成功或通知",
		async (fault) => {
			const f = fixture(fault);
			await expect(f.start()).rejects.toThrow(/Codex/);
			expect(f.reloadChecks()).toEqual([]);
			expect(f.calls.filter((c) => c.startsWith("git push"))).toHaveLength(fault === "pluginDrift" ? 0 : 1);
		},
	);
	test("未配置插件要明确记录跳过原因", async () => {
		const f = fixture("noPlugin");
		await f.start();
		expect(f.logs.join(" ")).toMatch(/CODEX_PLUGIN_CHECK.*skipped.*未安装/);
	});
	test("通过完整引用查询目标分支，忽略同后缀的发布分支", async () => {
		const f = fixture("taskChain");
		await f.start(false, old, [prior, baseline]);
		for (const name of ["dev", "main"]) {
			expect(f.calls).toContain("git ls-remote --exit-code --heads origin refs/heads/" + name);
		}
	});
	test("允许逐笔核对的本地提交接续整合，只推最终 SHA", async () => {
		const f = fixture("chain");
		await f.start(true, baseline, [prior, baseline]);
		expect(f.calls).toContain("git diff --check " + old + " " + sha);
		expect(f.calls.filter((c) => c.startsWith("git push"))).toEqual(["git push origin " + sha + ":refs/heads/dev"]);
		expect(f.calls).toContain("sync main");
		expect(f.reloadChecks()).toEqual([
			"SKILL_RELOAD_CHECK " + JSON.stringify({ base: old, sha, skills: ["use-other-model", "use-pnpm"] }),
		]);
	});
	test("本地与远端 dev 相同时可以从已审阅的多笔任务链快进，漏项或错序不写入", async () => {
		const preview = fixture("taskChain");
		await preview.start(false, old, [prior, baseline]);
		expect(preview.calls.join("\n")).not.toMatch(/git merge |git push|skills add/);
		const f = fixture("taskChain");
		await f.start(true, old, [prior, baseline]);
		expect(f.calls).toContain("git merge --ff-only --no-autostash --no-overwrite-ignore " + sha);
		for (const ids of [[baseline], [baseline, prior], [old, prior, baseline]]) {
			const bad = fixture("taskChain");
			await expect(bad.start(true, old, ids)).rejects.toThrow();
			expect(bad.calls.join("\n")).not.toMatch(/git merge |git push|skills add/);
		}
	});
	test("默认不带入本地历史，漏项、乱序、重复或缩写均在快进前拒绝", async () => {
		for (const ids of [[], [baseline], [baseline, prior], [prior, prior, baseline], ["HEAD", baseline]]) {
			const f = fixture("chain");
			await expect(f.start(true, baseline, ids)).rejects.toThrow();
			expect(f.calls.join("\n")).not.toMatch(/git merge |git push|skills add/);
		}
	});
	test("独立任务仅在执行时快进主检出，先校验提交再快进再推送", async () => {
		const preview = fixture();
		await preview.start(false, old);
		expect(preview.calls.join("\n")).not.toMatch(/git merge |git push|skills add/);
		const f = fixture();
		await f.start(true, old);
		const merge = f.calls.indexOf("git merge --ff-only --no-autostash --no-overwrite-ignore " + sha);
		expect(merge).toBeGreaterThan(f.calls.indexOf(process.execPath + " " + catalog + " --check"));
		expect(f.calls.indexOf("git push origin " + sha + ":refs/heads/dev")).toBeGreaterThan(merge);
		expect(f.calls).toContain("sync main");
	});
	test.each(["baseMoved", "overlap", "wrongTip", "remoteMoved", "merge", "conflict"])(
		"独立任务 %s 停在推送之前，不重置或收走主检出修改",
		async (fault) => {
			const f = fixture(fault);
			await expect(f.start(true, old)).rejects.toThrow();
			expect(f.calls.join("\n")).not.toMatch(/git push|git reset|git stash (push|pop)|skills add/);
			if (["baseMoved", "merge", "conflict"].includes(fault)) expect(f.calls.join("\n")).not.toContain("git merge ");
		},
	);
	test("不接受把 HEAD 当作整合基线", async () => {
		const f = fixture();
		await expect(f.start(true, "HEAD")).rejects.toThrow("基线");
		expect(f.calls).toEqual([]);
	});
	test.each(["missingScript", "wrongCommon"])("%s 拒绝运行主力机更新", async (fault) => {
		const f = fixture(fault);
		await expect(f.start()).rejects.toThrow(/主力机更新脚本/);
		expect(f.calls.join("\n")).not.toMatch(/git push|skills add|powershell.*update-main-skills/);
	});
	test("默认预检没有写入", async () => {
		const f = fixture();
		await f.start(false);
		expect(f.reloadChecks()).toEqual([]);
		expect(f.calls.filter((c) => c.includes("generate-skill-"))).toEqual([`${process.execPath} ${catalog} --check`]);
		expect(f.calls.join("\n")).not.toMatch(/git push|skills add|update-main-skills|git checkout|sync-instructions/);
	});
	test.each(["catalog missing", "catalog stale"])("%s 允许预检和发布，独立回补目录", async (fault) => {
		for (const apply of [false, true]) {
			const f = fixture(fault);
			await f.start(apply);
			expect(f.calls.includes("sync main")).toBe(apply);
			expect(f.calls.some((line) => line.includes("generate-skill-") && !line.endsWith("--check"))).toBe(false);
		}
	});
	test.each(["invalid source"])("%s 在读取远端分支前阻断预检与执行", async (fault) => {
		for (const apply of [false, true]) {
			const f = fixture(fault);
			await expect(f.start(apply)).rejects.toThrow(fault);
			expect(f.calls.at(-1)).toBe(`${process.execPath} ${catalog} --check`);
			expect(f.calls.join("\n")).not.toMatch(/--apply|git ls-remote|git push|skills add|update-main-skills|sync main/);
		}
	});
	test("即使本次只改其他技能，也在安装后检查差异、按需同步并复核", async () => {
		const f = fixture("changed");
		await f.start();
		const calls = f.calls.filter((c) => c.includes("sync-instructions.mjs --"));
		expect(calls.map((c) => c.split(" ").at(-1))).toEqual(["--check", "--sync", "--check"]);
		expect(f.calls.indexOf(calls[0])).toBeGreaterThan(
			f.calls.findIndex((c) => c.includes("common-tools/skills --skill")),
		);
		expect(f.calls.lastIndexOf(calls[2])).toBeLessThan(f.calls.indexOf("sync main"));
	});
	test.each(["", "unconfigured"])("无漂移或无资料库时不调用写入 %s", async (fault) => {
		const f = fixture(fault);
		await f.start();
		expect(f.calls.filter((c) => c.includes("sync-instructions.mjs --"))).toHaveLength(fault ? 0 : 1);
		expect(f.calls.join(" ")).not.toMatch(/--sync|--link/);
	});
	test.each(["noEntry", "badCheck", "syncFail", "stale", "wrongInstall", "running"])(
		"Magpie %s 不报成功或继续同步 main",
		async (fault) => {
			const f = fixture(fault);
			await expect(f.start()).rejects.toThrow(/Magpie/);
			expect(f.calls).not.toContain("sync main");
			if (fault === "running") expect(f.calls.join(" ")).not.toContain("push origin");
			if (!["syncFail", "stale"].includes(fault)) expect(f.calls.join(" ")).not.toContain("--sync");
		},
	);
	test("本机按顺序安装，全程不动工作区", async () => {
		const f = fixture("dirty");
		await f.start();
		expect(f.calls).toContain("git push origin " + sha + ":refs/heads/dev");
		const check = f.calls.indexOf(`${process.execPath} ${catalog} --check`);
		expect(check).toBeGreaterThan(-1);
		expect(check).toBeLessThan(f.calls.findIndex((c) => c.startsWith("git ls-remote")));
		const runs = f.calls.filter((line) => line.startsWith("gh run list"));
		expect(runs).toHaveLength(2);
		for (const field of ["databaseId", "attempt", "event"]) expect(runs[0]).toContain(field);
		expect(f.calls).toContain("gh api repos/ruan-cat/monorepo/actions/runs/42/attempts/2/jobs?per_page=100");
		const installs = f.calls.filter((l) => l.includes("skills add"));
		expect(installs).toHaveLength(2);
		expect(installs[0]).toContain("dev-skills");
		expect(installs[1]).toContain("common-tools");
		expect(f.calls).toContain("sync main");
		expect(f.calls.join("\n")).not.toMatch(/git checkout|git stash (push|pop)|git rebase/);
		expect(f.logs.join(" ")).toContain("发布流程通过");
	});
	test.each([
		"CI",
		"wrong",
		"drift",
		"wrongEvent",
		"missingJob",
		"wrongAttempt",
		"wrongRun",
		"wrongJobSha",
		"failedJob",
		"skippedJob",
	])("%s 阻止安装", async (fault) => {
		const f = fixture(fault);
		await expect(f.start()).rejects.toThrow();
		expect(f.reloadChecks()).toEqual([]);
		expect(f.calls.some((line) => line.startsWith("gh run list"))).toBe(true);
		if (fault.endsWith("Job") || fault.startsWith("wrongJob") || ["wrongRun", "wrongAttempt"].includes(fault)) {
			expect(f.calls.some((line) => line.startsWith("gh api "))).toBe(true);
		}
		expect(f.calls.join("\n")).not.toMatch(/skills add|update-main-skills|sync main/);
	});
	test.each(["block", "server", "missing"])("%s 不取消同步也不报全绿", async (fault) => {
		const f = fixture(fault);
		await expect(f.start()).rejects.toThrow(/安装拦截或主力机异常/);
		expect(f.reloadChecks()).toEqual([]);
		if (fault === "block") expect(f.calls.join(" ")).not.toContain("sync-instructions.mjs");
		expect(f.calls.filter((c) => c.includes("skills add"))).toHaveLength(2);
		expect(f.calls).toContain("sync main");
	});
	test.each(["conflict", "rewritten", "merge"])("%s 推送前停止", async (fault) => {
		const f = fixture(fault);
		await expect(f.start()).rejects.toThrow();
		expect(f.calls.join("\n")).not.toMatch(/git push/);
	});
	test.each(["zero", "install"])("%s 安装失败停止", async (fault) => {
		const f = fixture(fault);
		await expect(f.start()).rejects.toThrow(/安装失败/);
		expect(f.reloadChecks()).toEqual([]);
		expect(f.calls).not.toContain("sync main");
	});
	test.each(["timeout", "http", "empty"])("索引 %s 只查一次且不影响成功", async (fault) => {
		const f = fixture(fault);
		await f.start();
		expect(f.calls.filter((s) => s === "index")).toHaveLength(1);
		expect(f.logs.join(" ")).toMatch(/未检出|不可核实/);
		expect(f.reloadChecks()).toEqual([
			"SKILL_RELOAD_CHECK " + JSON.stringify({ base: old, sha, skills: ["use-other-model", "use-pnpm"] }),
		]);
		expect(f.logs.join(" ")).toContain("发布流程通过");
	});
	test("同步途中竞态交回模型，不重复发布", async () => {
		const f = fixture("race");
		await expect(f.start()).rejects.toThrow(/交回模型/);
		expect(f.reloadChecks()).toEqual([]);
		expect(f.calls.filter((s) => s.startsWith("git push"))).toHaveLength(1);
		expect(f.calls).not.toContain("index");
	});
	test("Release 红灯不报成功", async () => {
		const f = fixture("Release");
		await expect(f.start()).rejects.toThrow(/Release 未通过/);
		expect(f.reloadChecks()).toEqual([]);
	});
});
