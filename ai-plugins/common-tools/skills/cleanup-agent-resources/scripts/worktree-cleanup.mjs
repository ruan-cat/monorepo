/**
 * 当前仓库的 git worktree 清洁。
 * 默认只输出计划。`--apply` 才停止孤儿进程并删除通过门禁的 worktree。
 */
import { spawn } from "node:child_process";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadProcessSnapshot } from "./process-snapshot.mjs";
import {
	classifyLayout,
	decideBranchAction,
	leftoverBranchName,
	normalizePath,
	parseWorktreePorcelain,
	partitionOccupants,
	selfChain,
} from "./worktree-plan.mjs";

/**
 * @param {string} cwd git 工作目录
 * @param {string[]} args git 参数
 * @returns {Promise<{ code: number, stdout: string, stderr: string }>} git 结果
 */
export function runGit(cwd, args) {
	const removesByForce =
		args[0] === "worktree" && (args.includes("-f") || args.includes("prune") || args.includes("--prune"));
	if (args[0] === "push" || args.includes("--force") || args.includes("-D") || removesByForce) {
		return Promise.reject(new Error("禁止 git push、--force、git worktree prune 和 git branch -D"));
	}
	return new Promise((resolve, reject) => {
		const child = spawn("git", args, { cwd, windowsHide: true });
		let stdout = "";
		let stderr = "";
		child.stdout.setEncoding("utf8");
		child.stderr.setEncoding("utf8");
		child.stdout.on("data", (chunk) => {
			stdout += chunk;
		});
		child.stderr.on("data", (chunk) => {
			stderr += chunk;
		});
		child.on("error", reject);
		child.on("close", (code) => resolve({ code: code ?? 1, stdout, stderr }));
	});
}

/**
 * @param {string[]} argv 命令行参数，不含 node 和脚本名
 * @returns {{ apply: boolean, repo: string, worktree: string | null, help: boolean }} 解析结果
 */
export function parseArgs(argv) {
	const options = {
		apply: false,
		repo: process.cwd(),
		worktree: null,
		help: false,
	};
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index];
		if (arg === "--apply") options.apply = true;
		else if (arg === "--help" || arg === "-h") options.help = true;
		else if (arg === "--repo") {
			const value = argv[index + 1];
			if (!value) throw new Error("--repo 缺少路径");
			options.repo = value;
			index += 1;
		} else if (arg === "--worktree") {
			const value = argv[index + 1];
			if (!value) throw new Error("--worktree 缺少路径");
			options.worktree = value;
			index += 1;
		} else if (arg === "--force" || arg === "--prune") {
			throw new Error(`禁止参数 ${arg}`);
		} else {
			throw new Error(`未知参数 ${arg}`);
		}
	}
	return options;
}

/**
 * @param {string} repo 仓库路径
 * @param {string} cwd 调用者当前目录
 * @param {(cwd: string, args: string[]) => Promise<{ code: number, stdout: string, stderr: string }>} execGit git 执行器
 * @param {NodeJS.Platform} platform 平台
 * @returns {Promise<{ mainPath: string, mainHead: string | null, common: string, currentPath: string | null, worktrees: ReturnType<typeof parseWorktreePorcelain> }>} 仓库事实
 */
async function readRepo(repo, cwd, execGit, platform) {
	const listed = await execGit(repo, ["worktree", "list", "--porcelain"]);
	if (listed.code !== 0) throw new Error(listed.stderr.trim() || "git worktree list 失败");
	const worktrees = parseWorktreePorcelain(listed.stdout);
	const main = worktrees.find((item) => item.isMain);
	if (!main) throw new Error("git worktree list 没有主检出");

	const repoCommon = await execGit(repo, ["rev-parse", "--path-format=absolute", "--git-common-dir"]);
	const top = await execGit(cwd, ["rev-parse", "--path-format=absolute", "--show-toplevel"]);
	let currentPath = null;
	if (top.code === 0 && repoCommon.code === 0) {
		const cwdCommon = await execGit(top.stdout.trim(), ["rev-parse", "--path-format=absolute", "--git-common-dir"]);
		if (
			cwdCommon.code === 0 &&
			normalizePath(cwdCommon.stdout, platform) === normalizePath(repoCommon.stdout, platform)
		) {
			currentPath = top.stdout.trim();
		}
	}
	if (repoCommon.code !== 0 || !repoCommon.stdout.trim()) throw new Error("无法核对 Git 公共目录");
	return { mainPath: main.path, mainHead: main.head, common: repoCommon.stdout.trim(), currentPath, worktrees };
}

// A damaged marker is still a veto. A missing marker must not turn a registered task into a generic checkout.
function taskRegistration(folder, common, platform) {
	const pointer = path.join(folder, ".git");
	const info = lstatSync(pointer);
	if (!info.isFile() || info.size > 8192) throw new Error("检出指针异常");
	const value = readFileSync(pointer, "utf8").trimEnd();
	if (!value.startsWith("gitdir: ")) throw new Error("检出指针异常");
	const gitDir = path.resolve(folder, value.slice(8));
	if (normalizePath(path.dirname(gitDir), platform) !== normalizePath(path.join(common, "worktrees"), platform))
		throw new Error("检出不属于本仓");
	const marker = path.join(gitDir, "task-owner.json");
	try {
		const stat = lstatSync(marker);
		if (!stat.isFile() || stat.size > 8192) return null;
		const id = JSON.parse(readFileSync(marker, "utf8"))?.task;
		return typeof id === "string" && /^[a-f0-9]{16}$/.test(id) ? id : null;
	} catch (error) {
		if (error.code !== "ENOENT") return null;
	}
	for (const name of readdirSync(common)) {
		if (!/^task-worktree-[a-f0-9]{16}\.json$/.test(name)) continue;
		const file = path.join(common, name);
		if (!lstatSync(file).isFile()) throw new Error("任务记录异常");
		const data = JSON.parse(readFileSync(file, "utf8"));
		if (
			normalizePath(data.gitDir, platform) === normalizePath(gitDir, platform) ||
			normalizePath(data.path, platform) === normalizePath(folder, platform)
		)
			return null;
	}
	return undefined;
}

/**
 * @param {{ path: string, branch: string | null, detached: boolean, locked: boolean }} worktree 一条 worktree
 * @param {{ mainPath: string, currentPath: string | null, namedPath: string | null, platform: NodeJS.Platform }} context 选择上下文
 * @returns {{ layout: ReturnType<typeof classifyLayout>, selected: boolean, keepReason: string | null }} 选择结果
 */
export function describeSelection(worktree, context) {
	const layout = classifyLayout(worktree, context.mainPath, context.platform);
	const isCurrent =
		context.currentPath != null &&
		normalizePath(worktree.path, context.platform) === normalizePath(context.currentPath, context.platform);
	if (layout === "main") return { layout, selected: false, keepReason: "main" };
	if (isCurrent) return { layout, selected: false, keepReason: "current" };
	if (
		context.namedPath &&
		normalizePath(worktree.path, context.platform) !== normalizePath(context.namedPath, context.platform)
	)
		return { layout, selected: false, keepReason: "not-requested" };
	if (layout === "sibling-branch" || layout === "sibling-pr-base") return { layout, selected: true, keepReason: null };
	if (layout === "internal") {
		const named =
			context.namedPath != null &&
			normalizePath(worktree.path, context.platform) === normalizePath(context.namedPath, context.platform);
		return { layout, selected: named, keepReason: named ? null : "needs-path" };
	}
	return { layout, selected: false, keepReason: "layout" };
}

/**
 * @param {string} main 主检出
 * @param {{ detached: boolean, branch: string | null }} worktree 已删除目录的记录
 * @param {(cwd: string, args: string[]) => Promise<{ code: number, stdout: string, stderr: string }>} execGit git 执行器
 * @returns {Promise<{ action: string, from: string | null, to: string | null, error: string | null }>} 分支结果
 */
async function applyBranch(main, worktree, execGit) {
	const head = await execGit(main, ["rev-parse", "--abbrev-ref", "HEAD"]);
	const upstream = worktree.branch
		? await execGit(main, ["rev-parse", "--abbrev-ref", `${worktree.branch}@{upstream}`])
		: { code: 1, stdout: "", stderr: "" };
	const upstreamName = upstream.stdout.trim();
	const hasUpstream = upstream.code === 0 && upstreamName.length > 0 && !upstreamName.endsWith("@{upstream}");
	let uniqueCount = Number.NaN;
	if (hasUpstream && worktree.branch) {
		const listed = await execGit(main, ["rev-list", "--count", `${upstreamName}..${worktree.branch}`]);
		uniqueCount = listed.code === 0 ? Number(listed.stdout.trim()) : Number.NaN;
	}
	const decision = decideBranchAction({
		detached: worktree.detached,
		branch: worktree.branch,
		currentBranch: head.code === 0 ? head.stdout.trim() : null,
		hasUpstream,
		uniqueCount,
		deleteRefused: false,
	});
	if (decision.action === "none") return { action: "none", from: null, to: null, error: null };
	if (decision.action === "skipped") {
		return {
			action: "skipped",
			from: worktree.branch,
			to: null,
			error: decision.reason,
		};
	}
	if (!worktree.branch) return { action: "none", from: null, to: null, error: null };

	if (decision.action === "delete-local") {
		const deleted = await execGit(main, ["branch", "-d", worktree.branch]);
		if (deleted.code === 0)
			return {
				action: "delete-local",
				from: worktree.branch,
				to: null,
				error: null,
			};
	}

	const short = await execGit(main, ["rev-parse", "--short=12", worktree.branch]);
	const full = await execGit(main, ["rev-parse", worktree.branch]);
	if (short.code !== 0 || full.code !== 0) {
		return {
			action: "failed",
			from: worktree.branch,
			to: null,
			error: short.stderr.trim() || full.stderr.trim() || "无法解析提交号",
		};
	}
	const names = [
		leftoverBranchName(worktree.branch, short.stdout.trim()),
		leftoverBranchName(worktree.branch, full.stdout.trim()),
	];
	for (const name of names) {
		const exists = await execGit(main, ["show-ref", "--verify", "--quiet", `refs/heads/${name}`]);
		if (exists.code === 0) continue;
		const moved = await execGit(main, ["branch", "-m", worktree.branch, name]);
		if (moved.code === 0) return { action: "rename", from: worktree.branch, to: name, error: null };
		return {
			action: "failed",
			from: worktree.branch,
			to: name,
			error: moved.stderr.trim() || "分支改名失败",
		};
	}
	return {
		action: "failed",
		from: worktree.branch,
		to: null,
		error: "leftover 分支名都已被占用",
	};
}

/**
 * @param {{ repo?: string, cwd?: string, apply?: boolean, worktree?: string | null, platform?: NodeJS.Platform, selfPid?: number, execGit?: typeof runGit, loadProcesses?: typeof loadProcessSnapshot, stopProcess?: (pid: number) => void, sleep?: (ms: number) => Promise<void> }} options 运行参数
 * @returns {Promise<{ code: number, report: Record<string, unknown> }>} 退出码和报告
 */
export async function runWorktreeCleanup(options = {}) {
	const platform = options.platform ?? process.platform;
	const cwd = options.cwd ?? process.cwd();
	const repo = options.repo ?? cwd;
	const apply = options.apply === true;
	const namedPath = options.worktree ? path.resolve(cwd, options.worktree) : null;
	const execGit = options.execGit ?? runGit;
	const loadProcesses = options.loadProcesses ?? loadProcessSnapshot;
	const stopProcess = options.stopProcess ?? ((pid) => process.kill(pid, "SIGTERM"));
	const sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
	const selfPid = options.selfPid ?? process.pid;

	const repoState = await readRepo(repo, cwd, execGit, platform);
	const selectionContext = {
		mainPath: repoState.mainPath,
		currentPath: repoState.currentPath,
		namedPath,
		platform,
	};
	const namedMatch =
		namedPath == null ||
		repoState.worktrees.some((item) => normalizePath(item.path, platform) === normalizePath(namedPath, platform));

	/**
	 * @param {typeof repoState.worktrees[number]} worktree 一条记录
	 * @param {{ observation: "known" | "unknown", processes: Array<{ pid: number, ppid: number, name: string, commandLine: string, cwd: string | null }>, listeningPids: number[] }} snapshot 进程快照
	 */
	async function assess(worktree, snapshot, recheck = false) {
		const selection = describeSelection(worktree, selectionContext);
		/** @type {string[]} */
		const blockers = [];
		/** @type {number[]} */
		let stopPids = [];
		/** @type {Array<{ pid: number, reason: string }>} */
		let occupied = [];
		let managedTask;
		if (selection.selected) {
			if (worktree.locked) blockers.push("locked");
			try {
				managedTask = taskRegistration(worktree.path, repoState.common, platform);
				if (managedTask !== undefined) blockers.push("managed-task");
			} catch {
				blockers.push("registration-error");
			}
			if (recheck) {
				const list = await execGit(repoState.mainPath, ["worktree", "list", "--porcelain"]);
				const fresh = list.code === 0 ? parseWorktreePorcelain(list.stdout) : [];
				const current = fresh.find((row) => row.path === worktree.path);
				if (
					!current ||
					current.locked ||
					current.head !== worktree.head ||
					current.branch !== worktree.branch ||
					fresh[0]?.head !== repoState.mainHead
				)
					blockers.push("checkout-changed");
			}
			if (!blockers.length) {
				const included =
					worktree.head &&
					repoState.mainHead &&
					(await execGit(repoState.mainPath, [
						"--no-replace-objects",
						"merge-base",
						"--is-ancestor",
						worktree.head,
						repoState.mainHead,
					]));
				if (!included || included.code !== 0) blockers.push("not-contained");
			}
			const status = await execGit(worktree.path, [
				"status",
				"--porcelain",
				"-z",
				"--untracked-files=normal",
				"--ignored=matching",
			]);
			if (status.code !== 0) blockers.push("status-error");
			else {
				const entries = status.stdout.split("\0").filter(Boolean);
				if (entries.some((row) => !row.startsWith("!! "))) blockers.push("dirty");
				if (entries.some((row) => row.startsWith("!! ") && !/(^|\/)node_modules\/$/.test(row.slice(3))))
					blockers.push("ignored-data");
			}
			if (snapshot.observation !== "known") blockers.push("process-observation-unknown");
			else {
				const part = partitionOccupants({
					worktreePath: worktree.path,
					processes: snapshot.processes,
					selfPids: selfChain(snapshot.processes, selfPid),
					listeningPids: snapshot.listeningPids,
					platform,
				});
				stopPids = part.stopPids;
				occupied = part.occupied;
				for (const item of part.occupied) {
					if (!blockers.includes(item.reason)) blockers.push(item.reason);
				}
			}
		}
		return {
			path: worktree.path,
			layout: selection.layout,
			branch: worktree.branch,
			detached: worktree.detached,
			selected: selection.selected,
			keepReason: selection.keepReason,
			...(managedTask !== undefined ? { managedTask, next: "git-worktree status" } : {}),
			blockers,
			occupied,
			stopPids,
			decision: selection.selected ? (blockers.length === 0 ? "would-remove" : "blocked") : "keep",
			directoryRemoved: false,
			branchAction: "none",
			branchFrom: null,
			branchTo: null,
			error: null,
		};
	}

	const initialSnapshot = await loadProcesses();
	const entries = [];
	for (const worktree of repoState.worktrees) entries.push(await assess(worktree, initialSnapshot));

	let failed = 0;
	if (apply) {
		for (const entry of entries) {
			if (entry.decision !== "would-remove") continue;
			const source = repoState.worktrees.find((item) => item.path === entry.path);
			if (!source) continue;
			const before = await loadProcesses();
			const again = await assess(source, before, true);
			Object.assign(entry, again);
			if (entry.decision !== "would-remove") continue;
			try {
				for (const pid of entry.stopPids) stopProcess(pid);
				if (entry.stopPids.length > 0) await sleep(500);
			} catch (error) {
				entry.decision = "failed";
				entry.error = error instanceof Error ? error.message : String(error);
				failed += 1;
				continue;
			}
			const afterStop = await loadProcesses();
			const occupiedAfter = await assess(source, afterStop, true);
			if (occupiedAfter.decision !== "would-remove" || occupiedAfter.stopPids.length) {
				Object.assign(entry, occupiedAfter, { decision: "blocked" });
				if (occupiedAfter.stopPids.length) entry.blockers.push("still-occupied");
				continue;
			}
			const removed = await execGit(repoState.mainPath, ["worktree", "remove", "--", source.path]);
			if (removed.code !== 0) {
				entry.decision = "failed";
				entry.error = removed.stderr.trim() || "git worktree remove 失败";
				failed += 1;
				continue;
			}
			entry.directoryRemoved = true;
			const branchResult = await applyBranch(repoState.mainPath, source, execGit);
			entry.branchAction = branchResult.action;
			entry.branchFrom = branchResult.from;
			entry.branchTo = branchResult.to;
			if (branchResult.action === "failed" || branchResult.action === "skipped") {
				entry.decision = "removed-branch-failed";
				entry.error = branchResult.error;
				failed += 1;
				continue;
			}
			entry.decision = "removed";
		}
	}

	if (namedPath && !namedMatch) failed += 1;
	const report = {
		ok: failed === 0,
		mode: apply ? "apply" : "dry-run",
		repo: repoState.mainPath,
		mainWorktree: repoState.mainPath,
		currentWorktree: repoState.currentPath,
		namedWorktree: namedPath,
		namedMatch,
		processObservation: initialSnapshot.observation,
		processObservationError: initialSnapshot.error,
		worktrees: entries,
		summary: {
			selected: entries.filter((item) => item.selected).length,
			wouldRemove: entries.filter((item) => item.decision === "would-remove").length,
			removed: entries.filter((item) => item.directoryRemoved).length,
			blocked: entries.filter((item) => item.decision === "blocked").length,
			kept: entries.filter((item) => item.decision === "keep").length,
			failed,
		},
	};
	return { code: failed === 0 ? 0 : 1, report };
}

/**
 * @returns {Promise<number>} 进程退出码
 */
async function main() {
	try {
		const options = parseArgs(process.argv.slice(2));
		if (options.help) {
			console.log("node scripts/worktree-cleanup.mjs [--repo <主检出>] [--worktree <路径>] [--apply]");
			return 0;
		}
		const result = await runWorktreeCleanup({
			repo: path.resolve(options.repo),
			worktree: options.worktree,
			apply: options.apply,
		});
		process.stdout.write(`${JSON.stringify(result.report, null, 2)}\n`);
		return result.code;
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		process.stdout.write(`${JSON.stringify({ ok: false, error: message }, null, 2)}\n`);
		return 2;
	}
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	main().then(
		(code) => {
			process.exitCode = code;
		},
		(error) => {
			const message = error instanceof Error ? error.message : String(error);
			process.stdout.write(`${JSON.stringify({ ok: false, error: message }, null, 2)}\n`);
			process.exitCode = 2;
		},
	);
}
