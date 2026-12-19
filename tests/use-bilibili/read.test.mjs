import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
	new URL("../../ai-plugins/common-tools/skills/use-bilibili/scripts/read.mjs", import.meta.url),
);
const bvid = "BV1Mock00001";
function fixture(t) {
	const dir = mkdtempSync(join(tmpdir(), "use-bilibili-test-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const meta = { success: true, acquisition: { status: "success" }, metadata: { bvid, pages: [{ cid: "1" }] } };
	const sub = {
		success: true,
		outcome: "success",
		acquisition: { status: "partial", warnings: ["gap"] },
		video: { bvid, cid: "1" },
		transcript: { source: "asr", segments: [{ startSeconds: 0, text: "第一段" }] },
	};
	function replay() {
		for (const [name, data] of Object.entries({ metadata: meta, subtitle: sub })) {
			writeFileSync(join(dir, name + ".json"), JSON.stringify(data));
		}
		return spawnSync(process.execPath, [script, "--replay", dir, "--comments"], { encoding: "utf8" });
	}
	return { meta, sub, replay, chunks: join(dir, "chunks") };
}

test("部分 ASR 与超长段不丢字，缺评论不影响字幕，复跑不覆盖", (t) => {
	const { sub, replay, chunks } = fixture(t);
	const text = "例🦊".repeat(10000);
	sub.transcript.segments.push({ startSeconds: 7200, text });
	const result = replay();
	assert.equal(result.status, 0, result.stderr);
	const info = JSON.parse(result.stdout);
	assert.equal(info.status, "partial");
	assert.deepEqual(info.warnings, ["gap"]);
	assert.ok(info.comments.unavailable);
	assert.ok(info.chunks > 1);
	const files = readdirSync(chunks)
		.sort()
		.map((name) => readFileSync(join(chunks, name), "utf8"));
	assert.ok(files.every((body) => body.length <= 6000));
	assert.equal(files.join("").replace(/\[\d+s\] |\n/g, ""), "第一段" + text);
	assert.equal(replay().status, 1);
});

for (const [name, change] of Object.entries({
	业务失败: ({ meta }) => Object.assign(meta, { success: false, retryable: false, apiCode: -404 }),
	空字幕: ({ sub }) => (sub.transcript.segments = []),
	"待选分 P": ({ sub }) => (sub.outcome = "selection_required"),
	"错误 CID": ({ sub }) => (sub.video.cid = "2"),
	"错误 BV": ({ sub }) => (sub.video.bvid = "BV1Mock00002"),
	采集失败: ({ sub }) => (sub.acquisition.status = "failed"),
})) {
	test(name, (t) => {
		const data = fixture(t);
		change(data);
		assert.equal(data.replay().status, 1);
		assert.equal(existsSync(data.chunks), false);
	});
}

test("紧凑材料合并时间、隔离评论、拒绝错引并支持断点校验", (t) => {
	const { meta, sub, chunks, replay } = fixture(t);
	const dir = join(chunks, "..");
	meta.metadata.title = "测试";
	sub.transcript.segments.push({ startSeconds: 4, text: "第二段内容" }, { startSeconds: 12, text: "第三段内容" });
	writeFileSync(
		join(dir, "comments.json"),
		JSON.stringify({
			success: true,
			acquisition: { status: "success" },
			video: { bvid },
			collection: { complete: true, totalReported: 19, sampled: [{ id: "123", content: "评论样本测试" }] },
		}),
	);
	const r = replay();
	assert.equal(r.status, 0, r.stderr);
	assert.equal(JSON.parse(r.stdout).compact.groups, 2);
	const file = join(dir, "note.md");
	const check = (...extra) =>
		spawnSync(process.execPath, [join(script, "..", "note.mjs"), dir, dir, ...extra], { encoding: "utf8" });
	const answer = (n, id, quote, idea = "提炼") =>
		writeFileSync(join(dir, n + ".json"), JSON.stringify({ points: [{ id, quote, idea }], action: "试做" }));
	answer("0001", "S1", "第二段内容");
	assert.deepEqual(JSON.parse(check().stdout).retry, [["0002", "缺答案"]]);
	for (const [id, q, idea] of [
		["S1", "第二段内容"],
		["C1", "捏造原文"],
		["C1", "评论样本", "长".repeat(91)],
	]) {
		answer("0002", id, q, idea);
		assert.equal(check(file).status, 1);
		assert.ok(!existsSync(file));
	}
	answer("0002", "C1", "评论样本");
	assert.equal(check().status, 0);
	assert.ok(!existsSync(file));
	assert.equal(check(file).status, 0);
	const note = readFileSync(file, "utf8");
	for (const text of ["partial", "gap", "&t=0", "#reply123", "complete=true", "19"]) assert.ok(note.includes(text));
	assert.equal(check(file).status, 1);
});

test("长块要求前中后证据，不能仅靠首条通过", (t) => {
	const { sub, chunks, replay } = fixture(t);
	sub.transcript.segments = Array.from({ length: 9 }, (_, i) => ({ startSeconds: i * 12, text: "证据片段" + i }));
	assert.equal(replay().status, 0);
	const dir = join(chunks, "..");
	const check = (ids) => {
		writeFileSync(
			join(dir, "0001.json"),
			JSON.stringify({
				points: ids.map((i) => ({ id: "S" + i, quote: "证据片段" + (i - 1), idea: "例子" })),
				action: "练习",
			}),
		);
		return spawnSync(process.execPath, [join(script, "..", "note.mjs"), dir, dir]).status;
	};
	assert.equal(check([1]), 1);
	assert.equal(check([1, 2, 3]), 1);
	assert.equal(check([1, 4, 9]), 0);
});

test("唯一长引文可纠正同块错位，重试只显示指定任务", (t) => {
	const { sub, replay, chunks } = fixture(t);
	sub.transcript.segments.push({ startSeconds: 14, text: "只在第二组出现的原文" });
	assert.equal(replay().status, 0);
	const dir = join(chunks, "..");
	const run = (...args) =>
		spawnSync(process.execPath, [join(script, "..", "note.mjs"), dir, dir, ...args], { encoding: "utf8" });
	assert.match(run("--retry", "0001").stdout, /本区间选一条/);
	assert.equal(run("--retry", "0002").status, 1);
	writeFileSync(
		join(dir, "0001.json"),
		JSON.stringify({ points: [{ id: "S1", quote: "只在第二组出现", idea: "要点" }], action: "练习" }),
	);
	assert.deepEqual(JSON.parse(run().stdout).relocated, [["S1", "S2"]]);
});

test("九小时合成字幕并发调度、失败续跑与跨视频隔离", (t) => {
	const { sub, replay, chunks } = fixture(t);
	sub.transcript.segments = Array.from({ length: 2700 }, (_, i) => ({
		startSeconds: i * 12,
		endSeconds: (i + 1) * 12,
		text: "唯一证据" + String(i).padStart(4, "0") + "实践示例".repeat(10),
	}));
	const dir = join(chunks, "..");
	const result = replay();
	assert.equal(result.status, 0, result.stderr);
	const total = JSON.parse(result.stdout).compact.tasks;
	assert.ok(total > 20);
	const worker = join(dir, "worker.mjs");
	const answers = join(dir, "answers");
	writeFileSync(
		worker,
		`
 import fs from "node:fs";
 let s="";process.stdin.setEncoding("utf8");for await(const x of process.stdin)s+=x;
 const points=Array.from(s.matchAll(/本区间选一条，编号.*?\\n(S\\d+) (.{8})/g),m=>({id:m[1],quote:m[2],idea:"概括"}));
 if(points[0].id==="S1"&&!fs.existsSync(process.argv[1]+".ok"))process.exit(2);
 console.log(JSON.stringify({points,action:"练习"}));
 `,
	);
	const run = () =>
		spawnSync(process.execPath, [join(script, "..", "batch.mjs"), dir, answers, worker, "2"], { encoding: "utf8" });
	const first = run();
	assert.equal(first.status, 1);
	assert.equal(JSON.parse(first.stdout).done, total - 1);
	writeFileSync(worker + ".ok", "ok");
	const second = JSON.parse(run().stdout);
	assert.equal(second.reused, total - 1);
	assert.equal(second.calls, 1);
	assert.equal(JSON.parse(run().stdout).calls, 0);
	const file = join(dir, "evidence", "manifest.json");
	writeFileSync(file, readFileSync(file, "utf8") + " ");
	assert.equal(run().status, 1);
});
