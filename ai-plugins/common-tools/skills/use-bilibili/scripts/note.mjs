import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [root, answers, output, number] = process.argv.slice(2);
const read = (p) => JSON.parse(readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
import { validate } from "./validate.mjs";
const md = (s) =>
	String(s)
		.replace(/[\r\n]+/g, " ")
		.replace(/[\\*_`<>\[\]#|]/g, "\\$&");
function run() {
	if (!root || !answers) throw Error("node scripts/note.mjs <材料目录> <答案目录> [新笔记路径]");
	const { info, tasks, refs } = read(join(root, "evidence", "manifest.json"));
	if (output === "--retry") {
		const task = tasks.find((t) => t.name === number);
		if (!task) throw Error("无此任务编号");
		let prompt = readFileSync(join(root, "evidence", number + ".txt"), "utf8");
		for (const r of task.ranges) {
			prompt = prompt.replace("\n" + r[0] + " ", "\n本区间选一条，编号" + r[0] + "至" + r.at(-1) + "\n" + r[0] + " ");
		}
		console.log(
			prompt +
				"\n务必按每区一条输出，id照抄真实行号，不要自行从S1编号。quote只能为8个连续原字，短行取全文。action及idea各不超45字。",
		);
		return;
	}
	const { bvid, page, source, status, comments } = info;
	const url = "https://www.bilibili.com/video/" + bvid + "/?p=" + (page ?? 1);
	const lines = [
		"# " + md(info.title ?? bvid),
		"",
		"[" + bvid + "](" + url + ") · " + md(source) + " · 字幕 " + status + " · 元数据 " + info.metadataStatus,
		"",
		"共 " +
			info.segments +
			" 段，首段开始 " +
			info.firstStart +
			" 秒，末段结束 " +
			(info.lastEnd ?? "未知") +
			" 秒，视频时长 " +
			(info.durationSeconds ?? "未知") +
			" 秒。",
	];
	if (status === "partial" || info.metadataStatus === "partial") lines.push("仅据已取得部分整理。");
	for (const w of info.warnings) lines.push("", "> " + md(w));
	if (comments)
		lines.push(
			"",
			comments.unavailable
				? "评论未取得，见采集回执。"
				: "评论样本 " +
						comments.count +
						" 条，平台报告 " +
						(comments.total ?? "未知") +
						" 条，接口 complete=" +
						comments.complete +
						"，状态 " +
						comments.status +
						"。",
		);
	lines.push(
		"",
		"## 视频要点",
		"",
		"以下为模型归纳，括号中的时间指向字幕组开头。引文用于核对来源，未独立核实视频主张。",
	);
	const errors = [],
		actions = [];
	let count = 0;
	const relocated = [];
	for (const { name, ids, ranges } of tasks) {
		try {
			const { points, action, audience } = validate(
				read(join(answers, name + ".json")),
				{ ids, ranges },
				refs,
				relocated,
			);
			if (audience) lines.push("", "## 观众反馈");
			for (const { id, quote, idea } of points.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))) {
				const ref = refs[id];
				const link = audience
					? "[评论 " + ref.id + "](" + url + "#reply" + ref.id + ")"
					: "[" + ref.start + " 秒](" + url + "&t=" + Math.floor(ref.start) + ")";
				lines.push("", "- " + link + " " + md(idea), "  - 原文「" + md(quote) + "」");
				count++;
			}
			actions.push("- " + md(action));
		} catch (e) {
			errors.push([
				name,
				e.code === "ENOENT" ? "缺答案" : e instanceof SyntaxError ? "JSON 无效" : e.message.slice(0, 70),
			]);
		}
	}
	if (errors.length) {
		console.log(JSON.stringify({ invalid: errors.length, retry: errors.slice(0, 8) }));
		process.exitCode = 1;
		return;
	}
	if (output) writeFileSync(output, [...lines, "", "## 实践建议", "", ...actions, ""].join("\n"), { flag: "wx" });
	console.log(
		JSON.stringify({ bvid, status, tasks: tasks.length, points: count, relocated, verified: "引用与格式", output }),
	);
}
try {
	run();
} catch (e) {
	console.error(e.message);
	process.exitCode = 1;
}
