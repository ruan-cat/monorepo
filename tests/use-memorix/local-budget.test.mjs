import { strict as assert } from "node:assert";
import { mkdtempSync, rmSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { execFileSync, spawnSync } from "node:child_process";
import { test } from "node:test";

const script = resolve(
	import.meta.dirname,
	"../../ai-plugins/common-tools/skills/use-memorix/scripts/local-budget.mjs",
);
function fixture(t) {
	const dir = mkdtempSync(join(tmpdir(), "memorix-budget-"));

	const db = new DatabaseSync(join(dir, "memorix.db"));
	db.exec("CREATE TABLE maintenance_jobs(kind, project_id, status, run_after, attempts, max_attempts)");
	const job = (status, due = 0, kind = "vector-backfill") =>
		db.prepare("INSERT INTO maintenance_jobs VALUES (?, 'other-project', ?, ?, 1, 3)").run(kind, status, due);
	t.after(() => {
		db.close();
		rmSync(dir, { recursive: true, force: true });
	});
	const cli = join(dir, "mock.mjs");
	const log = join(dir, "calls");
	const lock = join(dir, ".memorix-vector-backfill.lock");
	writeFileSync(
		cli,
		`import { appendFileSync, writeFileSync } from "node:fs";
appendFileSync("calls", JSON.stringify(process.argv.slice(2))+"\\n");
if(process.argv[3]==="store")writeFileSync(".memorix-vector-backfill.lock","{}");
if(process.argv.includes("lost-receipt"))process.exit(9);
console.log(process.argv[2]==="search" ? JSON.stringify({project:{id:"p",rootPath:process.cwd()},entries:[]}) : '{"id":42}');`,
	);
	// 固定为 45% 的整机采样，不制造真实负载，也不依赖测试机当时的忙闲。
	writeFileSync(
		join(dir, "cpu.mjs"),
		`import os from "node:os";
import { syncBuiltinESMExports } from "node:module";
let n = 0;
os.cpus = () => [{times:{idle:55 * ++n, user:45 * n}}];
syncBuiltinESMExports();`,
	);
	function run(...args) {
		const budget = args[0] === "--max-cpu" ? args.splice(0, 2) : [];
		const env = {
			...process.env,
			MEMORIX_DATA_DIR: dir,
			TMPDIR: dir,
			TEMP: dir,
			TMP: dir,
			HOME: dir,
			USERPROFILE: dir,
		};
		return spawnSync(
			process.execPath,
			["--import", "./cpu.mjs", script, ...budget, ...(args.length ? ["--cli", cli, "--", ...args, "--cwd", dir] : [])],
			{
				cwd: dir,
				env,
				encoding: "utf8",
				timeout: 5000,
			},
		);
	}
	return { dir, job, run, log, lock, db };
}

test("遵守用户指定的启动上限，低于上限才发出请求", (t) => {
	const { run, log } = fixture(t);
	assert.equal(JSON.parse(run().stdout).cpuPercent, 45);
	assert.equal(run("--max-cpu", "45", "search").status, 75);
	assert.equal(existsSync(log), false);
	assert.equal(run("--max-cpu", "46", "search").status, 0);
});

test("写入丢回执仍保留退出码和写后状态，不重发", (t) => {
	const { run, log } = fixture(t);
	const result = run("memory", "store", "--title", "lost-receipt");
	assert.equal(result.status, 9);
	assert.equal(result.stdout, "");
	assert.match(result.stderr, /after.*backfillLock.*true/);
	assert.equal(readFileSync(log, "utf8").trim().split("\n").length, 1);
	assert.equal(JSON.parse(run().stdout).occupied, false);
});

test("到期的其他项目重试只阻止写入，允许串行查询且保留原参数", (t) => {
	const { run, job, log, dir } = fixture(t);
	job("retry");
	assert.equal(run("memory", "store").status, 75);
	assert.equal(existsSync(log), false);
	const args = ["search", "--query", "标题 & 空格", "--quality", "thorough"];
	const result = run(...args);
	assert.equal(result.status, 0, result.stderr);
	assert.deepEqual(JSON.parse(readFileSync(log, "utf8")), [...args, "--cwd", dir]);
});

test("忽略失败、未到期和无关任务，写后锁出现保留成功回执，阻止叠加", (t) => {
	const { run, job, log, lock } = fixture(t);
	job("failed");
	job("retry", Date.now() + 60000);
	job("running", 0, "other");
	const result = run("memory", "store");
	assert.equal(result.status, 0, result.stderr);
	assert.deepEqual(JSON.parse(result.stdout), { id: 42 });
	assert.match(result.stderr, /after.*backfillLock.*true/);
	assert.equal(run("search").status, 75);
	assert.equal(readFileSync(log, "utf8").trim().split("\n").length, 1);
	assert.equal(readFileSync(lock, "utf8"), "{}");
});

test("同机其他会话占用时不启动，也不删除对方的名额", (t) => {
	const { run, log, dir } = fixture(t);
	const slot = join(dir, "use-memorix-" + (process.getuid?.() ?? "user") + ".lock");
	writeFileSync(slot, "other");
	assert.equal(run("search").status, 75);
	assert.equal(existsSync(log), false);
	assert.equal(readFileSync(slot, "utf8"), "other");
});

test("受保护的双查询保留原问、同句深查和一次改写", (t) => {
	const { run, dir } = fixture(t);
	execFileSync("git", ["init", "-q"], { cwd: dir });
	const result = run("dual-search", "--query", "导出错误", "--rewrite", "报表导出失败");
	assert.equal(result.status, 0, result.stderr);
	assert.deepEqual(
		JSON.parse(result.stdout).queries.map(({ query, quality }) => [query, quality]),
		[
			["导出错误", "balanced"],
			["导出错误", "thorough"],
			["报表导出失败", "balanced"],
		],
	);
});

test("运行中、队列未知都不启动，快照不泄露项目或记忆", (t) => {
	const { run, job, log, db } = fixture(t);
	job("running");
	const report = JSON.parse(run().stdout);
	assert.equal(report.running, 1);
	assert.equal(typeof report.cpuPercent, "number");
	assert.ok(!JSON.stringify(report).includes("other-project"));
	assert.equal(run("search").status, 75);
	db.exec("DROP TABLE maintenance_jobs");
	assert.equal(run("memory", "store").status, 75);
	assert.equal(existsSync(log), false);
});
