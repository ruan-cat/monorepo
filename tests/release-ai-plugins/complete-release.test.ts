import { describe, expect, test } from "vitest";
import { release } from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/complete-release.mjs";

const sha = "a".repeat(40);
const old = "b".repeat(40);

function fixture(fault = "") {
	let branch = "dev";
	let dev = old;
	let main = old;
	const dirty = fault === "dirty";
	const calls: string[] = [];
	const logs: string[] = [];
	const io = {
		log: (...a: unknown[]) => logs.push(a.join(" ")),
		delay: async () => {},
		existsSync: (s: string) => s.endsWith("update-main-skills.ps1"),
		withSyncLock: (task: () => Promise<void>) => task(),
		syncMain: (target: string, base: string, apply: boolean) => {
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
			let code = 0;
			if (line.startsWith("remote get-url"))
				out = "https://github.com/ruan-cat/monorepo.git";
			if (line === "branch --show-current") out = branch;
			if (line === "rev-parse HEAD") out = sha;
			if (line === "rev-parse main") out = main;
			if (line.startsWith("rev-list --parents"))
				out = sha + " " + old + (fault === "merge" ? " " + old : "");
			if (line.startsWith("diff --name-only"))
				out = "ai-plugins/common-tools/skills/use-other-model/SKILL.md";
			if (line === "diff --cached --name-only" && fault === "staged")
				out = "personal.md";
			if (line.startsWith("ls-remote"))
				out = line.endsWith("main") ? main : dev;
			if (line.startsWith("push origin")) {
				if (line.endsWith("main")) main = sha;
				else dev = sha;
			}
			if (line.startsWith("checkout")) branch = args[1];
			if (line === "status --porcelain" && dirty) out = " M personal.md";
			if (line.startsWith("run list")) {
				const target = args[args.indexOf("--branch") + 1];
				out = JSON.stringify(
					["CI", "AI Plugins Skill Registry Check", "Release"].map(
						(workflowName) => ({
							workflowName,
							headSha: fault === "wrong" ? old : sha,
							headBranch: target,
							status: "completed",
							conclusion: workflowName === fault ? "failure" : "success",
							url: "test",
						}),
					),
				);
				if (fault === "drift") dev = old;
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
	return { calls, logs, start: (apply = true) => release(sha, apply, io) };
}

describe("完整技能发布", () => {
	test("默认预检没有写入", async () => {
		const f = fixture();
		await f.start(false);
		expect(f.calls.join("\n")).not.toMatch(
			/git push|skills add|update-main-skills|git checkout/,
		);
	});
	test("本机按顺序安装，全程不动工作区", async () => {
		const f = fixture("dirty");
		await f.start();
		const installs = f.calls.filter((l) => l.includes("skills add"));
		expect(installs).toHaveLength(2);
		expect(installs[0]).toContain("dev-skills");
		expect(installs[1]).toContain("common-tools");
		expect(f.calls).toContain("sync main");
		expect(f.calls.join("\n")).not.toMatch(
			/git checkout|git stash (push|pop)|git rebase/,
		);
		expect(f.logs.join(" ")).toContain("发布流程通过");
	});
	test.each(["CI", "AI Plugins Skill Registry Check", "wrong", "drift"])(
		"%s 阻止安装",
		async (fault) => {
			const f = fixture(fault);
			await expect(f.start()).rejects.toThrow();
			expect(f.calls.join("\n")).not.toMatch(
				/skills add|update-main-skills|sync main/,
			);
		},
	);
	test.each(["block", "server", "missing"])(
		"%s 不取消同步也不报全绿",
		async (fault) => {
			const f = fixture(fault);
			await expect(f.start()).rejects.toThrow(/安装拦截或主力机异常/);
			expect(f.calls.filter((c) => c.includes("skills add"))).toHaveLength(2);
			expect(f.calls).toContain("sync main");
		},
	);
	test.each(["staged", "merge"])("%s 推送前停止", async (fault) => {
		const f = fixture(fault);
		await expect(f.start()).rejects.toThrow();
		expect(f.calls.join("\n")).not.toMatch(/git push/);
	});
	test.each(["zero", "install"])("%s 安装失败停止", async (fault) => {
		const f = fixture(fault);
		await expect(f.start()).rejects.toThrow(/安装失败/);
		expect(f.calls).not.toContain("sync main");
	});
	test.each(["timeout", "http", "empty"])(
		"索引 %s 只查一次且不影响成功",
		async (fault) => {
			const f = fixture(fault);
			await f.start();
			expect(f.calls.filter((s) => s === "index")).toHaveLength(1);
			expect(f.logs.join(" ")).toMatch(/未检出|不可核实/);
			expect(f.logs.join(" ")).toContain("发布流程通过");
		},
	);
	test("同步途中竞态交回模型，不重复发布", async () => {
		const f = fixture("race");
		await expect(f.start()).rejects.toThrow(/交回模型/);
		expect(f.calls.filter((s) => s.startsWith("git push"))).toHaveLength(1);
		expect(f.calls).not.toContain("index");
	});
	test("Release 红灯不报成功", async () => {
		const f = fixture("Release");
		await expect(f.start()).rejects.toThrow(/Release 未通过/);
	});
});
