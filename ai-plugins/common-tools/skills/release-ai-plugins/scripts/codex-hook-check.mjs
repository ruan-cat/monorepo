import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { realpathSync } from "node:fs";

export const plugin = "common-tools@ruan-cat-tools";
const local = "sk9_probe";
const event = "userPromptSubmit";
const positive =
	"你过一下这堆表呗，报销超标的、考勤少算的都给我捋出来，哪个人差多少，最后各自合计一下就行了。只看当前目录里的资料，不改东西。";
const negative = "看一下表里编号 031 的名称，直接告诉我就行。";

// Use the actual installed plugin, but never send a probe to a model. Port zero has no listener.
export async function withCodex(bin, cwd, operation) {
	const child = spawn(
		bin,
		[
			"app-server",
			"-c",
			"model_provider='sk9_probe'",
			"-c",
			"model_providers.sk9_probe={name='sk9_probe',wire_api='responses',base_url='http://127.0.0.1:0/v1',request_max_retries=0,stream_max_retries=0,requires_openai_auth=false}",
		],
		{
			cwd,
			windowsHide: true,
			stdio: ["pipe", "pipe", "ignore"],
			env: { ...process.env, CODEX_API_KEY: "", RUST_LOG: "error" },
		},
	);
	const closed = once(child, "close").catch(() => {});
	const timer = setTimeout(() => child.kill(), 45000);
	const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
	const iter = lines[Symbol.asyncIterator]();
	let seq = 0;
	child.stdin.on("error", () => child.kill());
	function send(method, params, id) {
		child.stdin.write(JSON.stringify({ method, params, id }) + "\n");
	}
	async function read() {
		const line = await iter.next();
		if (line.done) throw Error("Codex app-server 提前结束或超时");
		const msg = JSON.parse(line.value);
		if (msg.method && msg.id != null) throw Error("验收遇到意外的宿主请求");
		return msg;
	}
	async function call(method, params) {
		const id = ++seq;
		send(method, params, id);
		for (;;) {
			const msg = await read();
			if (msg.id !== id) continue;
			if (msg.error) throw Error("Codex " + method + " 失败 " + msg.error.code);
			return msg.result;
		}
	}
	try {
		await call("initialize", {
			clientInfo: { name: "sk9_release", version: "1.0" },
			capabilities: { experimentalApi: true },
		});
		send("initialized", {});
		return await operation({ call, read, send, cwd });
	} finally {
		lines.close();
		child.stdin.end();
		clearTimeout(timer);
		const grace = setTimeout(() => child.kill(), 3000);
		await closed;
		clearTimeout(grace);
	}
}

export async function inventory({ call, cwd }, threadId) {
	const { data } = await call("hooks/list", threadId ? { threadId } : { cwds: [cwd] });
	if (data.length !== 1 || data[0].errors?.length) throw Error("Codex 钩子清单不完整");
	const rows = data[0].hooks;
	const own = rows.filter((h) => h.pluginId === plugin);
	const h = own[0];
	if (
		own.length !== 1 ||
		h.eventName !== event ||
		h.source !== "plugin" ||
		h.handlerType !== "command" ||
		h.isManaged ||
		!h.currentHash ||
		!h.key ||
		!h.sourcePath ||
		h.timeoutSec !== 3 ||
		!h.enabled
	)
		throw Error("Codex 消息钩子缺失、已禁用或来源不符");
	if (rows.some((x) => x !== h && x.eventName === event && x.enabled && x.command === h.command))
		throw Error("Codex 消息钩子重复注册");
	return h;
}

// Thread inventories may omit the bundle part of currentHash. Only cwd inventories are used for review.
function sameSource(a, b) {
	return a.key === b.key && a.command === b.command && realpathSync(a.sourcePath) === realpathSync(b.sourcePath);
}

export async function probe(server, expected) {
	const { call, send, read, cwd } = server;
	const t = await call("thread/start", {
		ephemeral: true,
		sandbox: "read-only",
		approvalPolicy: "never",
		allowProviderModelFallback: false,
		modelProvider: local,
		model: local,
		cwd,
	});
	if (t.modelProvider !== local || !t.thread?.id) throw Error("Codex 未采用本地验收环境");
	const threadId = t.thread.id;
	const active = await inventory(server, threadId);
	if (active.trustStatus !== "trusted" || !sameSource(active, expected)) throw Error("新会话未加载已核对的钩子");
	const hits = [];
	for (const text of [positive, negative]) {
		const { turn } = await call("turn/start", { threadId, input: [{ type: "text", text }] });
		const runs = [];
		for (;;) {
			const { method, params } = await read();
			if (params?.threadId !== threadId) continue;
			if (method === "turn/completed" && params.turn?.id === turn.id) break;
			if (method !== "hook/completed" || params.turnId !== turn.id || params.run?.eventName !== event) continue;
			const r = params.run;
			if (r.source !== "plugin" || realpathSync(r.sourcePath) !== realpathSync(active.sourcePath)) continue;
			runs.push(r);
			if (runs.length === 1) send("turn/interrupt", { threadId, turnId: turn.id }, text === positive ? 100 : 101);
		}
		const [run] = runs;
		if (runs.length !== 1 || run.status !== "completed" || run.entries.some((e) => e.kind !== "context"))
			throw Error("Codex 消息钩子实际执行异常");
		const entry = run.entries[0]?.text;
		if (
			text === positive &&
			(!entry?.includes("use-other-model") || !entry.includes("spawn_agent") || entry.includes(text))
		)
			throw Error("多项核对未注入固定调度请求");
		hits.push(run.entries.length);
	}
	if (hits[0] !== 1 || hits[1] !== 0) throw Error("Codex 正反例注入次数异常");
	return hits;
}
