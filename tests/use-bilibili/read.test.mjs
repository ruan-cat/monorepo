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
