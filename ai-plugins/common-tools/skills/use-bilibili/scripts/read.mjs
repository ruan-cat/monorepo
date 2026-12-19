import { pack } from "./pack.mjs";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [video, target, option, ...extra] = process.argv.slice(2);
const replay = video === "--replay";
const cli = fileURLToPath(new URL("./cli.mjs", import.meta.url));

function run() {
	if (!video || !target || (option && option !== "--comments") || extra.length) {
		throw Error("node scripts/read.mjs <BV/URL|--replay> <目录> [--comments]");
	}
	const out = resolve(target);
	if (!replay) {
		if (!existsSync(cli)) throw Error("缺少 scripts/cli.mjs，请恢复完整技能");
		if (existsSync(out)) throw Error("输出目录已存在，换新目录或用 --replay");
		mkdirSync(out, { recursive: true });
	}

	function load(name) {
		const file = join(out, name + ".json");
		if (!replay) {
			const args = [cli, "tool", name, JSON.stringify({ video })];
			if (name === "comments") args.push("--compact");
			const result = spawnSync(process.execPath, args, {
				maxBuffer: 128 * 1024 ** 2,
				stdio: ["ignore", "pipe", "inherit"],
			});
			if (result.stdout?.length) writeFileSync(file, result.stdout, { flag: "wx" });
			if (result.error || result.status !== 0) throw Error(name + " 进程失败，检查 stderr 和原始输出");
		}
		const data = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
		const { success, outcome, acquisition, error } = data;
		if (
			success !== true ||
			(outcome !== undefined && outcome !== "success") ||
			!["success", "partial"].includes(acquisition?.status) ||
			(error?.apiCode && error.retryable === false) ||
			(data.apiCode && data.retryable === false)
		) {
			throw Error(
				[name, outcome, acquisition?.status, acquisition?.reasonCode, error?.apiCode ?? data.apiCode]
					.filter(Boolean)
					.join(" "),
			);
		}
		return data;
	}

	const meta = load("metadata");
	const { bvid, pages, title } = meta.metadata ?? {};
	if (!/^BV[a-zA-Z0-9]{10}$/.test(bvid) || (meta.video?.bvid && meta.video.bvid !== bvid))
		throw Error("无有效 BV 或元数据不一致");
	const sub = load("subtitle");
	const { source, segments } = sub.transcript ?? {};
	if (sub.outcome !== "success" || !Array.isArray(segments) || !segments.length || !source) throw Error("无有效字幕");
	const page = pages?.find((p) => String(p.cid) === String(sub.video?.cid));
	if (sub.video?.bvid !== bvid || (pages?.length && !page)) throw Error("字幕 BV 或分 P 不匹配");
	const chunks = [];
	let chunk = "";
	let last = -1;
	for (const { startSeconds: t, text } of segments) {
		if (!Number.isFinite(t) || t < 0 || t < last || typeof text !== "string" || !text.trim())
			throw Error("字幕时间或内容异常");
		last = t;
		const prefix = "[" + t + "s] ";
		const chars = Array.from(text.replace(/[\r\n]+/g, " "));
		for (let i = 0; i < chars.length; i += 2900) {
			const line = prefix + chars.slice(i, i + 2900).join("") + "\n";
			if (chunk && chunk.length + line.length > 6000) {
				chunks.push(chunk);
				chunk = "";
			}
			chunk += line;
		}
	}
	chunks.push(chunk);
	const dir = join(out, "chunks");
	mkdirSync(dir);
	for (const [index, body] of chunks.entries()) {
		writeFileSync(join(dir, String(index + 1).padStart(4, "0") + ".txt"), body, { flag: "wx" });
	}
	const summary = {
		bvid,
		title,
		page: page?.page,
		durationSeconds: page?.durationSeconds ?? meta.metadata.durationSeconds,
		source,
		metadataStatus: meta.acquisition.status,
		status: sub.acquisition.status,
		warnings: [meta, sub].flatMap((x) => x.acquisition.warnings ?? []),
		segments: segments.length,
		firstStart: segments[0].startSeconds,
		lastEnd: segments.at(-1).endSeconds,
		chunks: chunks.length,
		dir,
	};
	let sampled = [];
	if (option) {
		try {
			const comments = load("comments");
			const c = comments.collection;
			if (comments.video?.bvid !== bvid || !Array.isArray(c?.sampled)) throw Error("评论来源或格式异常");
			sampled = c.sampled;
			summary.comments = {
				status: comments.acquisition.status,
				count: c.sampled.length,
				total: c.totalReported,
				complete: c.complete === true,
			};
		} catch (e) {
			summary.comments = { unavailable: e.message };
		}
	}
	summary.compact = pack(out, summary, segments, sampled);
	console.log(JSON.stringify(summary));
}

try {
	run();
} catch (e) {
	console.error(e.message);
	process.exitCode = 1;
}
