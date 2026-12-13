import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const all = args.includes("--all");
const list = args.includes("--list");
const base = "https://livebench.ai";
const safeId = /^auto\/[a-z0-9._/-]+$/i;

async function get(url, headers = {}) {
	const res = await fetch(url, {
		headers,
		redirect: "error",
		signal: AbortSignal.timeout(5000),
	});
	if (!res.ok) throw Error("HTTP " + res.status);
	return res.text();
}

async function inventory() {
	if (args.includes("--stdin"))
		return readFileSync(0, "utf8").trim().split(/\s+/);
	const key = process.env.MAGPIE_KEY;
	if (!key) throw Error("缺少本次 MAGPIE_KEY，未查询榜单");
	const url = "https://magpie.ruan-cat.com/v1/models";
	const body = JSON.parse(await get(url, { "x-api-key": key }));
	if (
		!Array.isArray(body.data) ||
		body.has_more ||
		body.next ||
		body.next_page ||
		body.total > body.data.length
	)
		throw Error("目录不完整，请核对分页");
	return body.data.map((item) => item.id);
}

async function scores() {
	const html = await get(base + "/");
	const asset = html.match(/src="\.?\/(static\/js\/main\.[\w.-]+\.js)"/)?.[1];
	if (!asset) throw Error("未识别榜单入口");
	const js = await get(base + "/" + asset);
	const releases = [...js.matchAll(/\["20\d{6}"(?:,"20\d{6}")*\]/g)];
	if (releases.length !== 1) throw Error("批次列表不明确");
	return JSON.parse(releases[0][0]).sort().reverse();
}

async function readBatch(release) {
	const csv = await get(base + "/data/" + release + "/table.csv");
	const [header, ...rows] = csv.trim().split(/\r?\n/);
	const columns = header.split(",");
	const fields = ["model", "coding", "long_agentic", "reasoning"].map((k) =>
		columns.indexOf(k),
	);
	if (fields.includes(-1) || !rows.length) throw Error("榜单字段异常");
	const table = new Map();
	for (const row of rows) {
		const cells = row.split(",");
		const [model, ...values] = fields.map((i) => cells[i]);
		if (
			!model ||
			cells.length !== columns.length ||
			values.some((v) => !/^\d+(\.\d+)?$/.test(v) || +v > 100)
		)
			continue;
		const id = model.toLowerCase();
		const [code, long, reason] = values.map(Number);
		const score = Math.round((35 * code + 45 * long + 20 * reason) / 10) / 10;
		table.set(id, table.has(id) ? null : { score, code, long, reason });
	}
	if (!table.size) throw Error("无有效评分");
	return { release, table };
}

async function main() {
	const raw = await inventory();
	const ids = [
		...new Set(
			raw.filter((id) => typeof id === "string" && id.startsWith("auto/")),
		),
	];
	if (!ids.length || ids.some((id) => !safeId.test(id)))
		throw Error("auto/ 目录为空或格式异常");
	if (list) return console.log(ids.join("\n"));
	const [release, ...previous] = await scores();
	const { table } = await readBatch(release);
	const matched = [],
		unknown = [];
	for (const id of ids) {
		const data = table.get(id.slice(5).toLowerCase());
		if (data) matched.push({ id, ...data });
		else unknown.push(id);
	}
	matched.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
	console.log(
		"LiveBench " +
			release +
			" | auto " +
			ids.length +
			" | 命中 " +
			matched.length +
			" | 当期未命中 " +
			unknown.length,
	);
	console.log("候选序 型号 支线分 编程 长任务 推理");
	for (const [i, m] of matched.slice(0, all ? matched.length : 3).entries())
		console.log(i + 1, m.id, m.score, m.code, m.long, m.reason);
	if (!all || !unknown.length) return;
	const history = await Promise.allSettled(previous.slice(0, 2).map(readBatch));
	if (history.some((r) => r.status === "rejected"))
		console.log("部分历史批次不可用");
	for (const id of unknown) {
		const name = id.slice(5).toLowerCase();
		const batch = history.find((r) => r.value?.table.get(name))?.value;
		if (!batch) console.log("未知", id);
		else {
			const m = batch.table.get(name);
			console.log(
				"历史",
				batch.release,
				id,
				"编程",
				m.code,
				"长任务",
				m.long,
				"推理",
				m.reason,
			);
		}
	}
}

main().catch((error) => {
	console.error(
		error instanceof SyntaxError
			? "目录格式错误"
			: error.cause?.code || error.message,
	);
	process.exitCode = 1;
});
