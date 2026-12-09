/**
 * git worktree 清洁的纯规划。不读进程，不调用 git，不删除目录。
 */

/** @typedef {"main" | "sibling-branch" | "sibling-pr-base" | "internal" | "other"} WorktreeLayout */

/**
 * @param {string | null | undefined} input 原始路径
 * @param {NodeJS.Platform} [platform] 路径比较所用平台
 * @returns {string} 去掉 NT 前缀和末尾斜杠后的可比路径
 */
export function normalizePath(input, platform = process.platform) {
	let value = String(input ?? "").trim();
	value = value.replace(/^\\\\\?\\/, "").replace(/^\\\?\?\\/, "");
	value = value.replaceAll("\\", "/");
	if (platform === "win32") value = value.toLowerCase();
	if (value.length > 1 && value.endsWith("/")) value = value.slice(0, -1);
	return value;
}

/**
 * @param {string} child 待判断路径
 * @param {string} parent 父目录
 * @param {NodeJS.Platform} [platform] 路径比较所用平台
 * @returns {boolean} child 是否就是 parent，或位于它的下级
 */
export function isInsidePath(child, parent, platform = process.platform) {
	const left = normalizePath(child, platform);
	const right = normalizePath(parent, platform);
	if (!left || !right) return false;
	return left === right || left.startsWith(`${right}/`);
}

/**
 * @param {string} value 路径或进程名
 * @returns {string} 最后一段
 */
function baseName(value) {
	const normalized = value.replaceAll("\\", "/").replace(/\/+$/, "");
	const index = normalized.lastIndexOf("/");
	return index < 0 ? normalized : normalized.slice(index + 1);
}

/**
 * @param {string} value 已规范化的路径
 * @returns {string} 父目录
 */
function parentPath(value) {
	const index = value.lastIndexOf("/");
	if (index <= 0) return value;
	return value.slice(0, index);
}

/**
 * @param {{ path: string, branch?: string | null, detached?: boolean }} worktree git worktree 记录
 * @param {string} mainPath 主检出路径
 * @param {NodeJS.Platform} [platform] 路径比较所用平台
 * @returns {WorktreeLayout} 布局分类
 */
export function classifyLayout(
	worktree,
	mainPath,
	platform = process.platform,
) {
	const main = normalizePath(mainPath, platform);
	const target = normalizePath(worktree.path, platform);
	if (!main || !target) return "other";
	if (target === main) return "main";

	const parent = parentPath(main);
	const repoName = baseName(main);
	const directSibling = parentPath(target) === parent;
	if (directSibling && baseName(target).startsWith(`${repoName}-`)) {
		if (worktree.branch) {
			const expected = normalizePath(
				`${parent}/${repoName}-${worktree.branch}`,
				platform,
			);
			if (target === expected) return "sibling-branch";
		}
		if (worktree.detached && baseName(target).endsWith("-pr-base"))
			return "sibling-pr-base";
	}

	if (!target.startsWith(`${main}/`)) return "other";
	const relative = target.slice(main.length + 1);
	if (
		relative === ".worktrees" ||
		relative.startsWith(".worktrees/") ||
		relative === "worktrees" ||
		relative.startsWith("worktrees/")
	) {
		return "internal";
	}
	return "other";
}

/**
 * @param {string} text `git worktree list --porcelain` 的原文
 * @returns {Array<{ path: string, head: string | null, branch: string | null, detached: boolean, locked: boolean, isMain: boolean }>} 解析结果
 */
export function parseWorktreePorcelain(text) {
	/** @type {Array<{ path: string, head: string | null, branch: string | null, detached: boolean, locked: boolean, isMain: boolean }>} */
	const records = [];
	/** @type {{ path: string, head: string | null, branch: string | null, detached: boolean, locked: boolean, isMain: boolean } | null} */
	let current = null;

	for (const line of String(text ?? "").split(/\r?\n/)) {
		if (line.startsWith("worktree ")) {
			if (current) records.push(current);
			current = {
				path: line.slice("worktree ".length),
				head: null,
				branch: null,
				detached: false,
				locked: false,
				isMain: false,
			};
			continue;
		}
		if (!current || line === "") continue;
		if (line.startsWith("HEAD ")) current.head = line.slice("HEAD ".length);
		else if (line.startsWith("branch ")) {
			const ref = line.slice("branch ".length);
			current.branch = ref.startsWith("refs/heads/")
				? ref.slice("refs/heads/".length)
				: ref;
		} else if (line === "detached") current.detached = true;
		else if (line.startsWith("locked")) current.locked = true;
	}
	if (current) records.push(current);
	if (records[0]) records[0].isMain = true;
	return records;
}

const PROTECTED_NAMES = new Set([
	"code",
	"code-insiders",
	"cursor",
	"windsurf",
	"idea",
	"idea64",
	"pycharm",
	"pycharm64",
	"devenv",
	"powershell",
	"pwsh",
	"cmd",
	"bash",
	"sh",
	"zsh",
	"fish",
	"windowsterminal",
	"wt",
	"gnome-terminal",
	"gnome-terminal-server",
	"konsole",
	"terminal",
]);

const PROTECTED_COMMANDS = [
	/extensionhost/i,
	/tsserver/i,
	/typescript-language-server/i,
	/vue-language-server/i,
	/rust-analyzer/i,
	/gopls/i,
	/mcp-server/i,
	/--mcp\b/i,
	/modelcontextprotocol/i,
	/\bgateway\b/i,
	/(?:^|[\s/\\])vite(?:\s|$)/i,
	/next[/\\]dist|next-server|\bnext\s+dev\b/i,
	/storybook/i,
];

/**
 * @param {string | null | undefined} name 进程名或可执行路径
 * @returns {string} 去掉目录和 .exe 后的小写名字
 */
export function executableBase(name) {
	return baseName(String(name ?? ""))
		.replace(/\.exe$/i, "")
		.toLowerCase();
}

/**
 * @param {{ name?: string, commandLine?: string | null }} proc 进程
 * @returns {boolean} 是否属于 IDE、终端、语言服务、MCP 或 gateway
 */
export function isProtectedProcess(proc) {
	if (PROTECTED_NAMES.has(executableBase(proc.name))) return true;
	const command = proc.commandLine ?? "";
	return PROTECTED_COMMANDS.some((pattern) => pattern.test(command));
}

/**
 * @param {{ pid: number, ppid: number }} proc 待判断进程
 * @param {Array<{ pid: number }>} processes 同一次快照
 * @param {NodeJS.Platform} platform 平台。只有非 Windows 把 ppid 1 当成 init 收养
 * @returns {boolean} 父进程已死，或已被 init 收养
 */
export function isOrphan(proc, processes, platform) {
	const parentAlive = processes.some((item) => item.pid === proc.ppid);
	if (!parentAlive) return true;
	return platform !== "win32" && proc.ppid === 1;
}

/**
 * @param {Array<{ pid: number, ppid: number }>} processes 快照
 * @param {number} startPid 起始 PID
 * @returns {number[]} 从起始进程走到快照尽头的 PID 链
 */
export function selfChain(processes, startPid) {
	const byPid = new Map(processes.map((proc) => [proc.pid, proc]));
	/** @type {number[]} */
	const chain = [];
	const seen = new Set();
	let pid = startPid;
	while (pid && !seen.has(pid)) {
		seen.add(pid);
		chain.push(pid);
		const proc = byPid.get(pid);
		if (!proc) break;
		pid = proc.ppid;
	}
	return chain;
}

/**
 * @param {{ worktreePath: string, processes: Array<{ pid: number, ppid: number, name?: string, commandLine?: string | null, cwd?: string | null }>, selfPids: number[], listeningPids: number[], platform?: NodeJS.Platform }} input 占用判断输入
 * @returns {{ stopPids: number[], occupied: Array<{ pid: number, reason: "protected" | "listener" | "live-parent" }> }} 可停止的孤儿，以及阻断删除的占用
 */
export function partitionOccupants(input) {
	const platform = input.platform ?? process.platform;
	const self = new Set(input.selfPids);
	const listening = new Set(input.listeningPids);
	/** @type {number[]} */
	const stopPids = [];
	/** @type {Array<{ pid: number, reason: "protected" | "listener" | "live-parent" }>} */
	const occupied = [];

	for (const proc of input.processes) {
		if (!proc.pid || self.has(proc.pid)) continue;
		if (!proc.cwd || !isInsidePath(proc.cwd, input.worktreePath, platform))
			continue;
		if (isProtectedProcess(proc)) {
			occupied.push({ pid: proc.pid, reason: "protected" });
			continue;
		}
		if (listening.has(proc.pid)) {
			occupied.push({ pid: proc.pid, reason: "listener" });
			continue;
		}
		if (isOrphan(proc, input.processes, platform)) {
			stopPids.push(proc.pid);
			continue;
		}
		occupied.push({ pid: proc.pid, reason: "live-parent" });
	}

	return { stopPids, occupied };
}

/**
 * @param {{ detached?: boolean, branch?: string | null, currentBranch?: string | null, hasUpstream: boolean, uniqueCount: number, deleteRefused?: boolean }} input 分支事实
 * @returns {{ action: "none" | "delete-local" | "rename" | "skipped", reason: string | null }} 目录已经删掉之后的本地分支动作
 */
export function decideBranchAction(input) {
	if (input.detached || !input.branch) return { action: "none", reason: null };
	if (
		input.branch === input.currentBranch ||
		input.branch === "main" ||
		input.branch === "master"
	) {
		return { action: "skipped", reason: "protected-branch" };
	}
	if (input.hasUpstream && input.uniqueCount === 0 && !input.deleteRefused) {
		return { action: "delete-local", reason: null };
	}
	return { action: "rename", reason: null };
}

/**
 * @param {string} branch 原分支名
 * @param {string} sha 短或完整提交号
 * @returns {string} leftover 分支名
 */
export function leftoverBranchName(branch, sha) {
	return `leftover/${branch}-${sha}`;
}
