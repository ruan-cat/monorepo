#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { closeSync, openSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { cpus, freemem, homedir, tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as delay } from "node:timers/promises";
import { parseArgs } from "node:util";
import { command } from "./dual-search.mjs";

const data = process.env.MEMORIX_DATA_DIR ?? join(homedir(), ".memorix", "data");
const slot = join(tmpdir(), "use-memorix-" + (process.getuid?.() ?? "user") + ".lock");

function present(path) {
	return Boolean(statSync(path, { throwIfNoEntry: false }));
}

function ticks() {
	let idle = 0,
		total = 0;
	for (const { times } of cpus()) {
		idle += times.idle;
		total += Object.values(times).reduce((sum, value) => sum + value, 0);
	}
	return { idle, total };
}

async function sample() {
	const before = ticks();
	await delay(350);
	const after = ticks();
	const elapsed = after.total - before.total;
	const cpuPercent = elapsed > 0 ? Math.round(100 * (1 - (after.idle - before.idle) / elapsed)) : null;
	const stats = { cpuPercent, freeMiB: Math.floor(freemem() / 1048576) };
	const remote = join(homedir(), ".memorix", "remote.json");
	if (present(remote) && JSON.parse(readFileSync(remote, "utf8").replace(/^\uFEFF/, "")).enabled !== false)
		return { ...stats, unavailable: "remote" };
	if (!isAbsolute(data)) return { ...stats, unavailable: "data" };
	const backfillLock = present(join(data, ".memorix-vector-backfill.lock"));
	// 同一个 worker 能领取其他项目的任务。只读汇总，不读取正文、项目名或载荷。
	try {
		const db = new DatabaseSync(join(data, "memorix.db"), { readOnly: true });
		try {
			const counts = db
				.prepare(`SELECT
				count(*) FILTER (WHERE status='running') AS running,
				count(*) FILTER (WHERE status IN ('pending','retry') AND run_after<=? AND attempts<max_attempts) AS due
				FROM maintenance_jobs WHERE kind='vector-backfill'`)
				.get(Date.now());
			return { ...stats, backfillLock, ...counts };
		} finally {
			db.close();
		}
	} catch {
		return { ...stats, backfillLock, unavailable: "queue" };
	}
}

async function main() {
	const { values, positionals: args } = parseArgs({
		options: { cli: { type: "string" }, "max-cpu": { type: "string" } },
		allowPositionals: true,
	});
	if (!args.length) {
		console.log(JSON.stringify({ ...(await sample()), occupied: present(slot) }));
		return;
	}
	const ceiling = Number(values["max-cpu"] ?? 100);
	const write = args[0] === "memory" && ["store", "resolve"].includes(args[1]);
	const dual = args[0] === "dual-search";
	const root = args.indexOf("--cwd");
	if (
		!(ceiling > 0 && ceiling <= 100) ||
		root < 0 ||
		!isAbsolute(args[root + 1] ?? "") ||
		!(write || dual || ["context", "resume", "search"].includes(args[0]))
	) {
		throw new Error("invalid arguments");
	}
	const [bin, ...prefix] = dual
		? [process.execPath, join(import.meta.dirname, "dual-search.mjs")]
		: command(values.cli);
	if (dual && values.cli) prefix.push("--cli", values.cli);
	const fd = openSync(slot, "wx", 0o600);
	try {
		writeFileSync(fd, JSON.stringify({ pid: process.pid, startedAt: Date.now() }));
		const before = await sample();
		console.error(JSON.stringify({ before }));
		if (
			before.unavailable ||
			before.cpuPercent === null ||
			before.cpuPercent >= ceiling ||
			before.backfillLock ||
			before.running ||
			(write && before.due)
		) {
			console.error("资源检查未通过，本次未启动");
			process.exitCode = 75;
			return;
		}
		const result = spawnSync(bin, [...prefix, ...(dual ? args.slice(1) : args)], {
			stdio: "inherit",
			windowsHide: true,
		});
		process.exitCode = result.status ?? 1;
		// 命令执行后不可再返回“未启动”。回执与资源状态独立，尤其不能引导重发写入。
		const after = await sample().catch(() => ({ unavailable: "sample" }));
		console.error(JSON.stringify({ after }));
	} finally {
		closeSync(fd);
		unlinkSync(slot);
	}
}

try {
	await main();
} catch (error) {
	if (error.code === "EEXIST") {
		console.error("本机计算槽被占用，本次未启动");
		process.exitCode = 75;
	} else {
		console.error("请核对运行环境、CLI 路径、参数和本机资源状态。写入结果不明时先查回执，禁止重发。");
		process.exitCode = 1;
	}
}
