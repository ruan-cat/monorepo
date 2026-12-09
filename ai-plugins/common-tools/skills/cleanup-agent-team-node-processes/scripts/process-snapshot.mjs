/**
 * 读取本机进程快照。Windows 走同目录 PowerShell；Linux 走 /proc。
 * 查询失败时 observation 为 unknown，调用方不得当成没有占用。
 */
import { spawn } from "node:child_process";
import {
	mkdtempSync,
	readFileSync,
	readdirSync,
	readlinkSync,
	rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));

/**
 * @param {unknown} value JSON 里可能被拆成单值的数组
 * @returns {unknown[]} 数组
 */
function asArray(value) {
	if (value == null) return [];
	return Array.isArray(value) ? value : [value];
}

/**
 * @param {string} outputPath 快照 JSON 路径
 * @returns {Promise<{ status: number | null, stderr: string }>} PowerShell 结果
 */
function runWindowsSnapshot(outputPath) {
	const script = path.join(scriptDirectory, "read-process-snapshot.ps1");
	return new Promise((resolve, reject) => {
		const child = spawn(
			"powershell.exe",
			[
				"-NoProfile",
				"-ExecutionPolicy",
				"Bypass",
				"-File",
				script,
				"-OutputPath",
				outputPath,
			],
			{ windowsHide: true },
		);
		let stderr = "";
		child.stderr.setEncoding("utf8");
		child.stderr.on("data", (chunk) => {
			stderr += chunk;
		});
		child.on("error", reject);
		child.on("close", (status) => resolve({ status, stderr }));
	});
}

/**
 * @returns {Promise<{ observation: "known" | "unknown", error: string | null, processes: Array<{ pid: number, ppid: number, name: string, commandLine: string, cwd: string | null }>, listeningPids: number[] }>} 进程快照
 */
async function loadWindowsSnapshot() {
	const directory = mkdtempSync(path.join(tmpdir(), "worktree-cleanup-"));
	const outputPath = path.join(directory, "snapshot.json");
	try {
		const result = await runWindowsSnapshot(outputPath);
		if (result.status !== 0) {
			return {
				observation: "unknown",
				error: result.stderr.trim() || "PowerShell 快照失败",
				processes: [],
				listeningPids: [],
			};
		}
		const parsed = JSON.parse(
			readFileSync(outputPath, "utf8").replace(/^\uFEFF/, ""),
		);
		return {
			observation: parsed.observation === "known" ? "known" : "unknown",
			error: parsed.error ?? null,
			processes: asArray(parsed.processes).map((proc) => {
				const record =
					/** @type {{ pid?: number, ppid?: number, name?: string, commandLine?: string, cwd?: string }} */ (
						proc
					);
				return {
					pid: Number(record.pid),
					ppid: Number(record.ppid),
					name: String(record.name ?? ""),
					commandLine: String(record.commandLine ?? ""),
					cwd: record.cwd ? String(record.cwd) : null,
				};
			}),
			listeningPids: asArray(parsed.listeningPids).map((pid) => Number(pid)),
		};
	} catch (error) {
		return {
			observation: "unknown",
			error: error instanceof Error ? error.message : String(error),
			processes: [],
			listeningPids: [],
		};
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
}

/**
 * @param {string} filePath /proc/net/tcp 路径
 * @returns {Set<string>} 监听中的 socket inode
 */
function readListenInodes(filePath) {
	const text = readFileSync(filePath, "utf8");
	const inodes = new Set();
	for (const line of text.split("\n").slice(1)) {
		const parts = line.trim().split(/\s+/);
		if (parts.length < 10 || parts[3] !== "0A") continue;
		inodes.add(parts[9]);
	}
	return inodes;
}

/**
 * @returns {{ observation: "known" | "unknown", error: string | null, processes: Array<{ pid: number, ppid: number, name: string, commandLine: string, cwd: string | null }>, listeningPids: number[] }} Linux 进程快照
 */
function loadLinuxSnapshot() {
	try {
		const inodes = new Set([
			...readListenInodes("/proc/net/tcp"),
			...readListenInodes("/proc/net/tcp6"),
		]);
		/** @type {Array<{ pid: number, ppid: number, name: string, commandLine: string, cwd: string | null }>} */
		const processes = [];
		/** @type {number[]} */
		const listeningPids = [];

		for (const entry of readdirSync("/proc")) {
			if (!/^\d+$/.test(entry)) continue;
			const pid = Number(entry);
			let status = "";
			try {
				status = readFileSync(`/proc/${pid}/status`, "utf8");
			} catch {
				continue;
			}
			const name = /^Name:\s*(.+)$/m.exec(status)?.[1]?.trim() ?? "";
			const ppid = Number(/^PPid:\s*(\d+)$/m.exec(status)?.[1] ?? "0");
			let cwd = null;
			try {
				cwd = readlinkSync(`/proc/${pid}/cwd`);
			} catch {
				cwd = null;
			}
			let commandLine = "";
			try {
				commandLine = readFileSync(`/proc/${pid}/cmdline`)
					.toString("utf8")
					.replaceAll("\0", " ")
					.trim();
			} catch {
				commandLine = name;
			}
			processes.push({ pid, ppid, name, commandLine, cwd });

			let fds = [];
			try {
				fds = readdirSync(`/proc/${pid}/fd`);
			} catch {
				fds = [];
			}
			for (const fd of fds) {
				try {
					const link = readlinkSync(`/proc/${pid}/fd/${fd}`);
					const inode = /^socket:\[(\d+)\]$/.exec(link)?.[1];
					if (inode && inodes.has(inode)) {
						listeningPids.push(pid);
						break;
					}
				} catch {
					// 文件描述符在扫描期间关闭。
				}
			}
		}

		return { observation: "known", error: null, processes, listeningPids };
	} catch (error) {
		return {
			observation: "unknown",
			error: error instanceof Error ? error.message : String(error),
			processes: [],
			listeningPids: [],
		};
	}
}

/**
 * @returns {Promise<{ observation: "known" | "unknown", error: string | null, processes: Array<{ pid: number, ppid: number, name: string, commandLine: string, cwd: string | null }>, listeningPids: number[] }>} 当前平台的进程快照
 */
export async function loadProcessSnapshot() {
	if (process.platform === "win32") return loadWindowsSnapshot();
	if (process.platform === "linux") return loadLinuxSnapshot();
	return {
		observation: "unknown",
		error: `未支持的平台 ${process.platform}`,
		processes: [],
		listeningPids: [],
	};
}
