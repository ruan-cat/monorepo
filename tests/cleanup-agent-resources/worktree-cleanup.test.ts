import { readSkillSources } from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/read-skill-sources.mjs";
// worktree 清洁契约：布局、占用、脏目录、分支去留和继续处理下一棵。
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

import { loadProcessSnapshot } from "../../ai-plugins/common-tools/skills/cleanup-agent-resources/scripts/process-snapshot.mjs";
import {
	parseArgs,
	runGit,
	runWorktreeCleanup,
} from "../../ai-plugins/common-tools/skills/cleanup-agent-resources/scripts/worktree-cleanup.mjs";
import {
	classifyLayout,
	decideBranchAction,
	isInsidePath,
	normalizePath,
	parseWorktreePorcelain,
	partitionOccupants,
} from "../../ai-plugins/common-tools/skills/cleanup-agent-resources/scripts/worktree-plan.mjs";

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, "../..");
const skillPath = path.resolve(repoRoot, "ai-plugins/common-tools/skills/cleanup-agent-resources/SKILL.md");
const cliPath = path.resolve(
	repoRoot,
	"ai-plugins/common-tools/skills/cleanup-agent-resources/scripts/worktree-cleanup.mjs",
);

interface Snapshot {
	observation: "known" | "unknown";
	error: string | null;
	processes: Array<{
		pid: number;
		ppid: number;
		name: string;
		commandLine: string;
		cwd: string | null;
	}>;
	listeningPids: number[];
}

function git(cwd: string, args: string[]) {
	return execFileSync("git", args, { cwd, encoding: "utf8" });
}

function emptySnapshot(): Snapshot {
	return {
		observation: "known",
		error: null,
		processes: [],
		listeningPids: [],
	};
}

function initMain() {
	const parent = mkdtempSync(path.join(tmpdir(), "wt-skill-"));
	const main = path.join(parent, "monorepo");
	mkdirSync(main);
	git(main, ["init", "-b", "main"]);
	git(main, ["config", "user.email", "probe@example.com"]);
	git(main, ["config", "user.name", "probe"]);
	git(main, ["config", "core.autocrlf", "false"]);
	writeFileSync(path.join(main, ".gitignore"), "node_modules/\n");
	writeFileSync(path.join(main, "README.md"), "probe\n");
	git(main, ["add", ".gitignore", "README.md"]);
	git(main, ["commit", "-m", "init"]);
	return {
		parent,
		main,
		cleanup() {
			rmSync(parent, { recursive: true, force: true });
		},
	};
}

function branchNames(main: string) {
	return git(main, ["for-each-ref", "--format=%(refname:short)", "refs/heads"])
		.split(/\r?\n/)
		.map((item) => item.trim())
		.filter(Boolean);
}

describe("worktree plan", () => {
	test("classifies sibling, pr-base, internal, and unrelated paths", () => {
		const main = "C:/src/monorepo";
		expect(classifyLayout({ path: main, branch: "main" }, main, "win32")).toBe("main");
		expect(classifyLayout({ path: "C:/src/monorepo-feature", branch: "feature" }, main, "win32")).toBe(
			"sibling-branch",
		);
		expect(
			classifyLayout(
				{
					path: "C:/src/monorepo-feature-pr-base",
					branch: null,
					detached: true,
				},
				main,
				"win32",
			),
		).toBe("sibling-pr-base");
		expect(classifyLayout({ path: "C:/src/monorepo-feature-pr-base", branch: "feature-pr-base" }, main, "win32")).toBe(
			"sibling-branch",
		);
		expect(classifyLayout({ path: "C:/src/monorepo/.worktrees/job", branch: "job" }, main, "win32")).toBe("internal");
		expect(classifyLayout({ path: "C:/src/monorepo/worktrees/job", branch: "job" }, main, "win32")).toBe("internal");
		expect(classifyLayout({ path: "C:/src/side-work", branch: "side" }, main, "win32")).toBe("other");
		expect(classifyLayout({ path: "C:/src/monorepo-feat/foo", branch: "feat/foo" }, main, "win32")).toBe("other");
	});

	test("does not treat a prefix-sibling directory as inside the main checkout", () => {
		expect(isInsidePath("C:/src/monorepo-feature", "C:/src/monorepo", "win32")).toBe(false);
		expect(isInsidePath("\\\\?\\C:\\src\\monorepo\\child", "C:/src/monorepo", "win32")).toBe(true);
		expect(normalizePath("\\??\\C:\\src\\monorepo\\", "win32")).toBe("c:/src/monorepo");
	});

	test("parses porcelain, including detached and locked records", () => {
		const records = parseWorktreePorcelain(
			[
				"worktree C:/src/monorepo",
				"HEAD abc",
				"branch refs/heads/main",
				"",
				"worktree C:/src/monorepo-base",
				"HEAD def",
				"detached",
				"locked",
				"",
			].join("\n"),
		);
		expect(records[0]?.isMain).toBe(true);
		expect(records[1]).toMatchObject({
			branch: null,
			detached: true,
			locked: true,
		});
	});

	test("stops only an orphan inside the worktree", () => {
		const worktree = "C:/src/monorepo-feature";
		const processes = [
			{ pid: 1, ppid: 0, name: "systemd", commandLine: "", cwd: "/" },
			{
				pid: 50,
				ppid: 1,
				name: "harness",
				commandLine: "harness",
				cwd: "C:/src/monorepo",
			},
			{
				pid: 51,
				ppid: 50,
				name: "node",
				commandLine: "node task.js",
				cwd: worktree,
			},
			{
				pid: 70,
				ppid: 1,
				name: "Code.exe",
				commandLine: "Code.exe",
				cwd: worktree,
			},
			{
				pid: 80,
				ppid: 1,
				name: "node",
				commandLine: "node server.js",
				cwd: worktree,
			},
			{
				pid: 90,
				ppid: 1,
				name: "node",
				commandLine: "node task.js",
				cwd: worktree,
			},
		];
		const live = partitionOccupants({
			worktreePath: worktree,
			processes,
			selfPids: [],
			listeningPids: [],
			platform: "linux",
		});
		expect(live.stopPids).not.toContain(51);
		expect(live.occupied.map((item) => item.reason)).toContain("live-parent");

		const protectedOnly = partitionOccupants({
			worktreePath: worktree,
			processes: [processes[3]!],
			selfPids: [],
			listeningPids: [],
			platform: "linux",
		});
		expect(protectedOnly.stopPids).toEqual([]);
		expect(protectedOnly.occupied).toEqual([{ pid: 70, reason: "protected" }]);

		const listening = partitionOccupants({
			worktreePath: worktree,
			processes: [processes[4]!],
			selfPids: [],
			listeningPids: [80],
			platform: "linux",
		});
		expect(listening.occupied).toEqual([{ pid: 80, reason: "listener" }]);

		const orphan = partitionOccupants({
			worktreePath: worktree,
			processes: [processes[0]!, processes[5]!],
			selfPids: [],
			listeningPids: [],
			platform: "linux",
		});
		expect(orphan.stopPids).toEqual([90]);
	});

	test("deletes a fully pushed local branch and renames everything else", () => {
		expect(
			decideBranchAction({
				detached: true,
				branch: null,
				hasUpstream: false,
				uniqueCount: 0,
			}),
		).toEqual({ action: "none", reason: null });
		expect(
			decideBranchAction({
				branch: "feature",
				currentBranch: "main",
				hasUpstream: true,
				uniqueCount: 0,
			}),
		).toEqual({ action: "delete-local", reason: null });
		expect(
			decideBranchAction({
				branch: "feature",
				currentBranch: "main",
				hasUpstream: true,
				uniqueCount: 2,
			}),
		).toEqual({ action: "rename", reason: null });
		expect(
			decideBranchAction({
				branch: "feature",
				currentBranch: "main",
				hasUpstream: false,
				uniqueCount: 0,
			}),
		).toEqual({ action: "rename", reason: null });
		expect(
			decideBranchAction({
				branch: "main",
				currentBranch: "dev",
				hasUpstream: true,
				uniqueCount: 0,
			}),
		).toEqual({ action: "skipped", reason: "protected-branch" });
		expect(
			decideBranchAction({
				branch: "feature",
				currentBranch: "main",
				hasUpstream: true,
				uniqueCount: 0,
				deleteRefused: true,
			}),
		).toEqual({ action: "rename", reason: null });
	});
});

describe("worktree cleanup", () => {
	test("本地独有提交不会因目录干净而进入通用删除计划，受管检出在预览与执行时一致", async () => {
		const repo = initMain();
		try {
			const tree = path.join(repo.parent, "monorepo-one");
			git(repo.main, ["worktree", "add", "-b", "one", tree, "HEAD"]);
			writeFileSync(path.join(tree, "data"), "only here");
			git(tree, ["add", "data"]);
			git(tree, ["commit", "-m", "local only"]);
			const dir = git(tree, ["rev-parse", "--absolute-git-dir"]).trimEnd();
			const task = "1234567890abcdef";
			const stopped: number[] = [];
			const assess = async (apply: boolean) => {
				const result = await runWorktreeCleanup({
					repo: repo.main,
					cwd: repo.main,
					worktree: tree,
					apply,
					loadProcesses: async () => ({
						...emptySnapshot(),
						processes: [{ pid: 9292, ppid: 9191, name: "node", commandLine: "test", cwd: tree }],
					}),
					stopProcess: (pid) => {
						stopped.push(pid);
					},
				});
				expect(result.report.summary).toMatchObject({ blocked: 1, wouldRemove: 0, removed: 0 });
				expect(stopped).toEqual([]);
				expect(git(tree, ["status", "--porcelain"])).toBe("");
				return result.report.worktrees;
			};
			writeFileSync(path.join(dir, "task-owner.json"), JSON.stringify({ task }));
			for (const apply of [false, true]) {
				expect(await assess(apply)).toContainEqual(
					expect.objectContaining({
						decision: "blocked",
						blockers: ["managed-task"],
						managedTask: task,
						next: "git-worktree status",
					}),
				);
			}
			rmSync(path.join(dir, "task-owner.json"));
			for (const apply of [false, true]) {
				expect(await assess(apply)).toContainEqual(
					expect.objectContaining({
						decision: "blocked",
						blockers: ["not-contained"],
					}),
				);
			}
			expect(branchNames(repo.main)).toContain("one");
		} finally {
			repo.cleanup();
		}
	});

	test("执行复检时新出现的本地提交必须保留", async () => {
		const repo = initMain();
		try {
			const tree = path.join(repo.parent, "monorepo-one");
			git(repo.main, ["worktree", "add", "-b", "one", tree, "HEAD"]);
			let reads = 0;
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				worktree: tree,
				apply: true,
				loadProcesses: async () => {
					if (++reads === 2) {
						writeFileSync(path.join(tree, "README.md"), "concurrent");
						git(tree, ["commit", "-am", "local only"]);
					}
					return emptySnapshot();
				},
			});
			expect(result.report.worktrees).toContainEqual(expect.objectContaining({ decision: "blocked" }));
			expect(readFileSync(path.join(tree, "README.md"), "utf8")).toBe("concurrent");
		} finally {
			repo.cleanup();
		}
	});

	test("缺失归属标记但仍有任务登记时保留检出", async () => {
		const repo = initMain();
		try {
			const tree = path.join(repo.parent, "monorepo-one");
			git(repo.main, ["worktree", "add", "-b", "one", tree, "HEAD"]);
			writeFileSync(
				path.join(repo.main, ".git", "task-worktree-1234567890abcdef.json"),
				JSON.stringify({ path: tree }),
			);
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				worktree: tree,
				apply: true,
				loadProcesses: async () => emptySnapshot(),
			});
			expect(result.report.worktrees).toContainEqual(
				expect.objectContaining({ decision: "blocked", managedTask: null, blockers: ["managed-task"] }),
			);
			expect(existsSync(tree)).toBe(true);
		} finally {
			repo.cleanup();
		}
	});

	test("复查仍有孤儿占用时保留检出", async () => {
		const repo = initMain();
		try {
			const tree = path.join(repo.parent, "monorepo-one");
			git(repo.main, ["worktree", "add", "-b", "one", tree, "HEAD"]);
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				worktree: tree,
				apply: true,
				stopProcess: () => {},
				sleep: async () => {},
				loadProcesses: async () => ({
					...emptySnapshot(),
					processes: [
						{ pid: 4242, ppid: process.platform === "win32" ? 4241 : 1, name: "node", commandLine: "test", cwd: tree },
					],
				}),
			});
			expect(result.report.worktrees).toContainEqual(
				expect.objectContaining({ decision: "blocked", blockers: ["still-occupied"] }),
			);
			expect(existsSync(tree)).toBe(true);
		} finally {
			repo.cleanup();
		}
	});

	test("通用清理不能绕过受管任务的负责人和交付检查", async () => {
		const repo = initMain();
		try {
			const tree = path.join(repo.parent, "monorepo-one");
			git(repo.main, ["worktree", "add", "-b", "one", tree, "HEAD"]);
			const dir = git(tree, ["rev-parse", "--absolute-git-dir"]).trimEnd();
			writeFileSync(path.join(dir, "task-owner.json"), "{}");
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				worktree: tree,
				apply: true,
				loadProcesses: async () => emptySnapshot(),
			});
			expect(result.report.worktrees).toContainEqual(
				expect.objectContaining({ decision: "blocked", blockers: ["managed-task"] }),
			);
			expect(existsSync(tree)).toBe(true);
		} finally {
			repo.cleanup();
		}
	});
	test("点名一棵同级检出不会连带选择另一棵", async () => {
		const repo = initMain();
		try {
			const first = path.join(repo.parent, "monorepo-one"),
				second = path.join(repo.parent, "monorepo-two");
			git(repo.main, ["worktree", "add", "-b", "one", first, "HEAD"]);
			git(repo.main, ["worktree", "add", "-b", "two", second, "HEAD"]);
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				worktree: first,
				loadProcesses: async () => emptySnapshot(),
			});
			const rows = result.report.worktrees as Array<{ branch: string; selected: boolean }>;
			expect(rows.filter((row) => row.selected).map((row) => row.branch)).toEqual(["one"]);
		} finally {
			repo.cleanup();
		}
	});
	test("rejects force, prune, and unknown arguments before touching git", async () => {
		await expect(runGit(process.cwd(), ["worktree", "remove", "-f", "anywhere"])).rejects.toThrow(/禁止/);
		await expect(runGit(process.cwd(), ["push", "origin", "feature"])).rejects.toThrow(/禁止/);
		expect(() => parseArgs(["--force"])).toThrow(/禁止/);
		expect(parseArgs(["--repo", "D:/repo", "--worktree", "D:/repo/.worktrees/job", "--apply"])).toMatchObject({
			apply: true,
			repo: "D:/repo",
			worktree: "D:/repo/.worktrees/job",
		});
	});

	test("dry-run reports a clean sibling and does not remove it", async () => {
		const repo = initMain();
		const wt = path.join(repo.parent, "monorepo-feature");
		try {
			git(repo.main, ["worktree", "add", "-b", "feature", wt, "HEAD"]);
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				loadProcesses: async () => emptySnapshot(),
				sleep: async () => {},
			});
			expect(result.code).toBe(0);
			expect(result.report.mode).toBe("dry-run");
			expect(existsSync(wt)).toBe(true);
			const entry = (result.report.worktrees as Array<{ path: string; decision: string }>).find(
				(item) => normalizePath(item.path) === normalizePath(wt),
			);
			expect(entry?.decision).toBe("would-remove");
		} finally {
			repo.cleanup();
		}
	});

	test("keeps ignored credentials even when Git reports a clean tree", async () => {
		const repo = initMain();
		const wt = path.join(repo.parent, "monorepo-feature");
		try {
			git(repo.main, ["worktree", "add", "-b", "feature", wt, "HEAD"]);
			writeFileSync(path.join(repo.main, ".git", "info", "exclude"), ".env\n");
			writeFileSync(path.join(wt, ".env"), "sentinel");
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				apply: true,
				loadProcesses: async () => emptySnapshot(),
				sleep: async () => {},
			});
			expect(JSON.stringify(result.report)).toContain("ignored-data");
			expect(existsSync(path.join(wt, ".env"))).toBe(true);
		} finally {
			repo.cleanup();
		}
	});
	test("保留未核实的 node_modules 内容，预览与执行一致", async () => {
		const repo = initMain();
		const wt = path.join(repo.parent, "monorepo-feature");
		try {
			git(repo.main, ["worktree", "add", "-b", "feature", wt, "HEAD"]);
			mkdirSync(path.join(wt, "node_modules"));
			writeFileSync(path.join(wt, "node_modules", "a.js"), "x\n");
			for (const apply of [false, true]) {
				const result = await runWorktreeCleanup({
					repo: repo.main,
					cwd: repo.main,
					apply,
					loadProcesses: async () => emptySnapshot(),
					sleep: async () => {},
				});
				expect(result.report.worktrees).toContainEqual(
					expect.objectContaining({ path: wt.replaceAll("\\", "/"), decision: "blocked", blockers: ["ignored-data"] }),
				);
				expect(existsSync(path.join(wt, "node_modules", "a.js"))).toBe(true);
				expect(branchNames(repo.main)).toContain("feature");
			}
		} finally {
			repo.cleanup();
		}
	});

	test("removes a detached pr-base sibling and does not invent a branch", async () => {
		const repo = initMain();
		const wt = path.join(repo.parent, "monorepo-feature-pr-base");
		try {
			git(repo.main, ["worktree", "add", "--detach", wt, "HEAD"]);
			const before = branchNames(repo.main);
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				apply: true,
				loadProcesses: async () => emptySnapshot(),
				sleep: async () => {},
			});
			expect(result.code, JSON.stringify(result.report)).toBe(0);
			expect(existsSync(wt)).toBe(false);
			expect(branchNames(repo.main)).toEqual(before);
		} finally {
			repo.cleanup();
		}
	});

	test("deletes the local branch when it is fully pushed and leaves the remote branch", async () => {
		const repo = initMain();
		const remote = path.join(repo.parent, "remote.git");
		const wt = path.join(repo.parent, "monorepo-feature");
		try {
			git(repo.parent, ["init", "--bare", "-b", "main", remote]);
			git(repo.main, ["remote", "add", "origin", remote]);
			git(repo.main, ["worktree", "add", "-b", "feature", wt, "HEAD"]);
			git(repo.main, ["push", "-u", "origin", "feature"]);
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				apply: true,
				loadProcesses: async () => emptySnapshot(),
				sleep: async () => {},
			});
			expect(result.code, JSON.stringify(result.report)).toBe(0);
			expect(branchNames(repo.main)).not.toContain("feature");
			const feature = (
				result.report.worktrees as Array<{
					branch: string | null;
					branchAction: string;
				}>
			).find((item) => item.branch === "feature");
			expect(feature?.branchAction).toBe("delete-local");
			expect(git(remote, ["show-ref", "--verify", "refs/heads/feature"])).toContain("refs/heads/feature");
		} finally {
			repo.cleanup();
		}
	});

	test("keeps a dirty sibling, a locked sibling, a live parent, and an unrelated worktree", async () => {
		const repo = initMain();
		const dirty = path.join(repo.parent, "monorepo-dirty");
		const locked = path.join(repo.parent, "monorepo-locked");
		const live = path.join(repo.parent, "monorepo-live");
		const side = path.join(repo.parent, "side-work");
		const stopped: number[] = [];
		try {
			git(repo.main, ["worktree", "add", "-b", "dirty", dirty, "HEAD"]);
			writeFileSync(path.join(dirty, "scratch.txt"), "keep\n");
			git(repo.main, ["worktree", "add", "-b", "locked", locked, "HEAD"]);
			git(repo.main, ["worktree", "lock", locked]);
			git(repo.main, ["worktree", "add", "-b", "live", live, "HEAD"]);
			git(repo.main, ["worktree", "add", "-b", "side", side, "HEAD"]);
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				apply: true,
				loadProcesses: async () => ({
					observation: "known",
					error: null,
					processes: [
						{
							pid: 50,
							ppid: 0,
							name: "harness",
							commandLine: "harness",
							cwd: repo.main,
						},
						{
							pid: 51,
							ppid: 50,
							name: "node",
							commandLine: "node task.js",
							cwd: live,
						},
					],
					listeningPids: [],
				}),
				stopProcess: (pid) => stopped.push(pid),
				sleep: async () => {},
			});
			expect(result.code, JSON.stringify(result.report)).toBe(0);
			expect(stopped).toEqual([]);
			expect(existsSync(dirty)).toBe(true);
			expect(existsSync(locked)).toBe(true);
			expect(existsSync(live)).toBe(true);
			expect(existsSync(side)).toBe(true);
		} finally {
			repo.cleanup();
		}
	});

	test("stops an orphan and still removes that worktree", async () => {
		const repo = initMain();
		const wt = path.join(repo.parent, "monorepo-feature");
		const stopped: number[] = [];
		let calls = 0;
		try {
			git(repo.main, ["worktree", "add", "-b", "feature", wt, "HEAD"]);
			const orphan = {
				pid: 4242,
				ppid: process.platform === "win32" ? 4241 : 1,
				name: "node",
				commandLine: "node task.js",
				cwd: wt,
			};
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				apply: true,
				loadProcesses: async () => {
					calls += 1;
					if (calls < 3) {
						return {
							observation: "known",
							error: null,
							processes:
								process.platform === "win32"
									? [orphan]
									: [
											{
												pid: 1,
												ppid: 0,
												name: "systemd",
												commandLine: "",
												cwd: "/",
											},
											orphan,
										],
							listeningPids: [],
						};
					}
					return emptySnapshot();
				},
				stopProcess: (pid) => stopped.push(pid),
				sleep: async () => {},
			});
			expect(result.code, JSON.stringify(result.report)).toBe(0);
			expect(stopped).toEqual([4242]);
			expect(existsSync(wt)).toBe(false);
		} finally {
			repo.cleanup();
		}
	});

	test("does not remove the worktree that contains the caller", async () => {
		const repo = initMain();
		const wt = path.join(repo.parent, "monorepo-feature");
		try {
			git(repo.main, ["worktree", "add", "-b", "feature", wt, "HEAD"]);
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: wt,
				apply: true,
				loadProcesses: async () => emptySnapshot(),
				sleep: async () => {},
			});
			expect(result.code).toBe(0);
			expect(existsSync(wt)).toBe(true);
			expect(result.report.currentWorktree).toBeTruthy();
		} finally {
			repo.cleanup();
		}
	});

	test("requires an explicit path for an internal worktree and removes only that path", async () => {
		const repo = initMain();
		const internal = path.join(repo.main, ".worktrees", "job");
		try {
			mkdirSync(path.dirname(internal), { recursive: true });
			git(repo.main, ["worktree", "add", "-b", "job", internal, "HEAD"]);
			const dry = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				loadProcesses: async () => emptySnapshot(),
				sleep: async () => {},
			});
			expect(existsSync(internal)).toBe(true);
			const kept = (
				dry.report.worktrees as Array<{
					path: string;
					decision: string;
					keepReason: string | null;
				}>
			).find((item) => normalizePath(item.path) === normalizePath(internal));
			expect(kept).toMatchObject({
				decision: "keep",
				keepReason: "needs-path",
			});

			const applied = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				apply: true,
				worktree: internal,
				loadProcesses: async () => emptySnapshot(),
				sleep: async () => {},
			});
			expect(applied.code, JSON.stringify(applied.report)).toBe(0);
			expect(existsSync(internal)).toBe(false);
			expect(branchNames(repo.main).some((name) => name.startsWith("leftover/job-"))).toBe(true);
		} finally {
			repo.cleanup();
		}
	});

	test("continues with the next sibling when one remove fails", async () => {
		const repo = initMain();
		const first = path.join(repo.parent, "monorepo-one");
		const second = path.join(repo.parent, "monorepo-two");
		let removes = 0;
		try {
			git(repo.main, ["worktree", "add", "-b", "one", first, "HEAD"]);
			git(repo.main, ["worktree", "add", "-b", "two", second, "HEAD"]);
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				apply: true,
				loadProcesses: async () => emptySnapshot(),
				sleep: async () => {},
				execGit: async (cwd, args) => {
					if (args[0] === "worktree" && args[1] === "remove") {
						removes += 1;
						if (removes === 1) return { code: 1, stdout: "", stderr: "busy" };
					}
					return runGit(cwd, args);
				},
			});
			expect(result.code).toBe(1);
			expect(existsSync(first)).toBe(true);
			expect(existsSync(second)).toBe(false);
			expect(removes).toBe(2);
		} finally {
			repo.cleanup();
		}
	});

	test("blocks removal when process observation is unknown", async () => {
		const repo = initMain();
		const wt = path.join(repo.parent, "monorepo-feature");
		try {
			git(repo.main, ["worktree", "add", "-b", "feature", wt, "HEAD"]);
			const result = await runWorktreeCleanup({
				repo: repo.main,
				cwd: repo.main,
				apply: true,
				loadProcesses: async () => ({
					observation: "unknown",
					error: "listen failed",
					processes: [],
					listeningPids: [],
				}),
				sleep: async () => {},
			});
			expect(result.code).toBe(0);
			expect(existsSync(wt)).toBe(true);
			const entry = (result.report.worktrees as Array<{ path: string; blockers: string[] }>).find(
				(item) => normalizePath(item.path) === normalizePath(wt),
			);
			expect(entry?.blockers).toContain("process-observation-unknown");
		} finally {
			repo.cleanup();
		}
	});

	test("the skill text tells agents to use the node entry and forbids prune", () => {
		const skill = readFileSync(skillPath, "utf8");
		expect(skill).toContain("scripts/worktree-cleanup.mjs");
		expect(skill).toContain("git worktree prune");
		const entries = readSkillSources(repoRoot).skills.filter(({ id }) => id === "cleanup-agent-resources");
		expect(entries).toHaveLength(1);
		const [entry] = entries;
		expect(path.resolve(repoRoot, entry.entry)).toBe(skillPath);
		expect(entry.version).toMatch(/^\d+\.\d+\.\d+$/);
		const header = skill.split(/^---\s*$/m)[1];
		expect(header?.match(/^  version: "([^"]+)"\s*$/m)?.[1]).toBe(entry.version);
	});

	test("the command entry rejects --force without scanning a repository", () => {
		const result = spawnSync(process.execPath, [cliPath, "--force"], {
			encoding: "utf8",
		});
		expect(result.status).toBe(2);
		expect(result.stdout).toContain("禁止");
	});
});

describe("process snapshot", () => {
	test("can see this process working directory", async () => {
		const snapshot = await loadProcessSnapshot();
		expect(snapshot.observation, snapshot.error ?? "").toBe("known");
		const self = snapshot.processes.find((proc) => proc.pid === process.pid);
		expect(self?.cwd).toBeTruthy();
		expect(normalizePath(self?.cwd)).toBe(normalizePath(process.cwd()));
	}, 90_000);
});
