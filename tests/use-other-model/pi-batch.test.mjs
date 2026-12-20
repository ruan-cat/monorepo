import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
	new URL("../../ai-plugins/common-tools/skills/use-other-model/scripts/pi-batch.mjs", import.meta.url),
);
const key = "mock-pi-token";
const model = "auto/hy4flash-free";
function launch(input, token = key) {
	const mock = "data:text/javascript," + encodeURIComponent(`(${simulate.toString()})();`);
	const result = spawnSync(process.execPath, ["--import", mock, script, process.env.PI_SDK_PREFIX || ".", model], {
		input,
		encoding: "utf8",
		timeout: 20000,
		env: { ...process.env, MAGPIE_KEY: token },
	});
	assert.ifError(result.error);
	assert.doesNotMatch(result.stdout + result.stderr, /mock-pi-token/);
	return {
		code: result.status,
		rows: result.stdout
			.trim()
			.split("\n")
			.map((s) => JSON.parse(s)),
	};
}

// Preload in the child before the real SDK imports fetch. Never contact a provider.
function simulate() {
	const timer = globalThis.setTimeout;
	globalThis.setTimeout = (fn, ms, ...args) => timer(fn, ms === 300000 ? 120 : ms, ...args);
	globalThis.fetch = async (url, options) => {
		const req = new Request(url, options);
		const body = await req.json();
		const prompt = body.messages.at(-1).content[0].text;
		if (
			req.headers.get("x-api-key") !== "mock-pi-token" ||
			req.url.split("?")[0] !== "https://magpie.ruan-cat.com/v1/messages" ||
			body.tools?.length ||
			body.model !== "auto/hy4flash-free" ||
			body.messages.length !== 1
		) {
			console.error("unexpected model request", req.url, body.model, body.messages.length, body.tools?.length);
			throw Error("unexpected request");
		}
		if (prompt === "slow") await new Promise((resolve) => setTimeout(resolve, 250));
		const events = [
			{
				type: "message_start",
				message: {
					id: "m",
					model: body.model,
					role: "assistant",
					content: [],
					usage: { input_tokens: 1, output_tokens: 0 },
				},
			},
			{ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
			{ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: prompt === "empty" ? "" : prompt } },
			{ type: "content_block_stop", index: 0 },
			{
				type: "message_delta",
				delta: { stop_reason: prompt === "truncate" ? "max_tokens" : "end_turn" },
				usage: { output_tokens: 1 },
			},
			{ type: "message_stop" },
		];
		return new Response(events.map((e) => "event: " + e.type + "\ndata: " + JSON.stringify(e) + "\n\n").join(""), {
			headers: { "content-type": "text/event-stream" },
		});
	};
}
test("requires an explicit credential", () => {
	assert.equal(launch("[]", "").rows[0].reason, "PREFLIGHT");
});
const sdk = { skip: !process.env.PI_SDK_PREFIX && "set PI_SDK_PREFIX to a test installation of Pi 1.8.0" };
test("fresh sessions, multiple batches and EOF", sdk, () => {
	const input = [
		[
			{ id: "a", prompt: "first" },
			{ id: "b", prompt: "second" },
			{ id: "c", prompt: "third" },
		],
		[{ id: "d", prompt: "last" }],
	];
	const { code, rows } = launch(input.map((b) => JSON.stringify(b)).join("\n"));
	assert.deepEqual(
		rows.map((r) => [r.id, r.text, r.status]),
		input.flat().map((t) => [t.id, t.prompt, "candidate"]),
	);
	assert.equal(code, 0);
});
test("rejects a duplicate before dispatch", sdk, () => {
	const r = launch('[{"id":"x","prompt":"one"},{"id":"x","prompt":"two"}]');
	assert.equal(r.rows[0].reason, "INVALID_BATCH");
	assert.equal(r.code, 1);
});
test("truncation and empty replies fail the batch without losing siblings", sdk, () => {
	const r = launch('[{"id":"x","prompt":"empty"},{"id":"y","prompt":"truncate"},{"id":"z","prompt":"valid"}]');
	assert.deepEqual(
		r.rows.map((x) => x.status),
		["failed", "failed", "candidate"],
	);
	assert.equal(r.code, 1);
});

test("idle exit waits for active tasks with the input pipe still open", { ...sdk, timeout: 15000 }, async (t) => {
	const mock = "data:text/javascript," + encodeURIComponent(`(${simulate.toString()})();`);
	const child = spawn(process.execPath, ["--import", mock, script, process.env.PI_SDK_PREFIX, model], {
		env: { ...process.env, MAGPIE_KEY: key },
	});
	t.after(() => child.kill());
	let output = "";
	child.stdout.on("data", (chunk) => (output += chunk));
	child.stdin.write('[{"id":"a","prompt":"slow"}]\n');
	const code = await new Promise((resolve, reject) => {
		child.once("close", resolve);
		child.once("error", reject);
	});
	assert.equal(code, 0);
	assert.equal(JSON.parse(output).text, "slow");
});
