import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { validate } from "./validate.mjs";

function invoke(worker, prompt) {
	return new Promise((ok, fail) => {
		const child = spawn(process.execPath, [worker], {
			windowsHide: true,
			timeout: 150000,
			killSignal: "SIGKILL",
			stdio: ["pipe", "pipe", "ignore"],
		});
		let body = "";
		child.on("error", fail);
		child.stdin.on("error", () => {});
		child.stdout.setEncoding("utf8");
		child.stdout.on("data", (s) => {
			body += s;
			if (body.length > 65536) child.kill("SIGKILL");
		});
		child.on("close", (code) => {
			if (code !== 0 || body.length > 65536) return fail(Error("worker"));
			try {
				ok(JSON.parse(body));
			} catch {
				fail(Error("json"));
			}
		});
		child.stdin.end(prompt);
	});
}
async function run() {
	const [root, out, adapter, limit = "2", ...extra] = process.argv.slice(2);
	if (!root || !out || !adapter || !["1", "2", "3", "4"].includes(limit) || extra.length || !existsSync(adapter))
		throw Error("node scripts/batch.mjs <材料目录> <专用答案目录> <可信本地 worker.mjs> [1-4]");
	const worker = resolve(adapter),
		dir = join(root, "evidence");
	const manifest = readFileSync(join(dir, "manifest.json"));
	const { tasks, refs, info } = JSON.parse(manifest);
	const digest = createHash("sha256").update(manifest).digest("hex");
	const marker = join(out, ".batch");
	if (!existsSync(out)) {
		mkdirSync(out, { recursive: true });
		writeFileSync(marker, digest, { flag: "wx" });
	}
	if (readFileSync(marker, "utf8") !== digest) throw Error("材料已变化，请换新答案目录");
	const queue = [],
		failed = [];
	const usage = { input: 0, cache: 0, output: 0 };
	let reused = 0,
		calls = 0,
		done = 0;
	for (const task of tasks) {
		if (!/^\d{4,}$/.test(task.name)) throw Error("任务编号错误");
		const file = join(out, task.name + ".json");
		if (existsSync(file)) {
			try {
				validate(JSON.parse(readFileSync(file, "utf8")), task, refs);
				reused++;
			} catch {
				failed.push([task.name, "已有答案无效，请先复核"]);
			}
		} else queue.push({ file, task });
	}
	let next = 0;
	async function lane() {
		while (next < queue.length) {
			const { file, task } = queue[next++];
			let prompt = readFileSync(join(dir, task.name + ".txt"), "utf8");
			for (const r of task.ranges)
				prompt = prompt.replace("\n" + r[0] + " ", "\n本区间选一条，编号" + r[0] + "至" + r.at(-1) + "\n" + r[0] + " ");
			prompt += "\n按区间各一条，照抄行号和连续8个原字，短行取全文。idea 和 action 各不超过45字。";
			for (let attempt = 0; attempt < 2; attempt++) {
				let answer;
				try {
					calls++;
					const result = await invoke(worker, prompt);
					if (result?.answer && result.usage) {
						for (const k of Object.keys(usage)) if (Number.isSafeInteger(result.usage[k])) usage[k] += result.usage[k];
						answer = result.answer;
					} else answer = result;
					validate(structuredClone(answer), task, refs);
				} catch (e) {
					const reason = e.message === "worker" ? "执行器失败或超时" : "格式、引用或区间不合格";
					if (attempt || reason.startsWith("执行器")) {
						failed.push([task.name, reason]);
						break;
					}
					prompt += "\n上次校验未通过。每个区间严格选一行，quote 复制该行开头连续原字，不润色，禁止重复或编造编号。";
					continue;
				}
				writeFileSync(file, JSON.stringify(answer), { flag: "wx" });
				done++;
				break;
			}
		}
	}
	await Promise.all(Array.from({ length: Number(limit) }, lane));
	console.log(
		JSON.stringify({
			bvid: info.bvid,
			page: info.page,
			total: tasks.length,
			done,
			reused,
			calls,
			usage,
			failed: failed.length,
			retry: failed.slice(0, 8),
		}),
	);
	if (failed.length) process.exitCode = 1;
}
run().catch((e) => {
	console.error(e.message.slice(0, 200));
	process.exitCode = 1;
});
