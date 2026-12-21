# Pi SDK 最小文件会话与空闲退出示例

Agent：Codex Cloud `gpt-6.1-terra`；2026-12-20。此文档包含一次已在 Linux / Node 24.22.3 / `@earendil-works/pi-coding-agent` 1.8.0 上执行的本地回环示例。它不请求真实模型，不更改技能或生产配置。执行环境需要 Node 和 npm，在临时空目录安装 `npm install @earendil-works/pi-coding-agent@1.8.0`，把下列三个代码块分别保存为所示文件名后运行 `node verify.mjs`。验证程序只监听随机本机回环端口，使用合成响应和假密钥。

| 文件         | 作用                                       | 非空、非注释行 |
| ------------ | ------------------------------------------ | -------------: |
| `host.mjs`   | 示例所需的会话生命周期、任务输入与空闲退出 |             75 |
| `model.mjs`  | 本地假模型与资源加载配置                   |             51 |
| `verify.mjs` | 假模型、进程启动和断言                     |            103 |

行数来自 Prettier 3.6.2 格式化结果，计入只有括号的非空行，示例没有注释。它是这份示例的测量，不能作为生产系统所需代码量下限。三个文件共同组成可运行的演示，模型配置中的假密钥和地址不可用于生产。

`verify.mjs` 是临时调用方，保留子进程句柄、发送任务、等待退出并拉起新进程。它没有后台守护服务。worker 同时持有三个 SDK 会话，首次请求触发文件写入；新的 worker 从索引中的三个原生 SessionManager 文件恢复。验证覆盖空闲定时重置、超过 1 秒阈值的 1.5 秒忙任务不退出、空闲退出、新 PID 及三个标记恢复。**1 秒阈值仅为本地功能自检**，不是 1、5、15 分钟真实时间试验。

验证输出为 `PASS: three file sessions, busy timeout, idle reset, exit and restore`。该回环服务按历史消息构造回答，只证明 SDK 与宿主的功能边界，不能证明真实模型理解、用户数据安全或性能。

未实现的生产能力包括任务排队与多调用方协调、忙时取消与故障恢复、并发写锁、访问控制、密钥管理、崩溃恢复、上游超时与退避、可观测性、输入校验和可靠持久化。示例使用 `process.exit` 演示生命周期，生产环境应自行设计清理及退出协议。

## host.mjs

```js
import {
	createAgentSession,
	SessionManager,
} from "@earendil-works/pi-coding-agent";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import readline from "node:readline";
import { modelConfiguration } from "./model.mjs";

const cwd = process.env.EXAMPLE_ROOT;
const idleMs = Number(process.env.IDLE_MS || 1000);
await mkdir(cwd, { recursive: true });
const options = await modelConfiguration(cwd, process.env.MODEL_URL);
const indexPath = cwd + "/sessions.json";
let paths;
try {
	paths = JSON.parse(await readFile(indexPath, "utf8"));
} catch (error) {
	if (error.code !== "ENOENT") throw error;
	paths = [];
}
const sessions = [];
for (let i = 0; i < 3; i++) {
	const manager = paths[i]
		? SessionManager.open(paths[i])
		: SessionManager.create(cwd, cwd + "/sessions");
	const { session } = await createAgentSession({
		cwd,
		agentDir: cwd,
		...options,
		sessionManager: manager,
		noTools: "all",
	});
	sessions.push(session);
	paths[i] = session.sessionFile;
}
await writeFile(indexPath, JSON.stringify(paths));
let timer;
let busy = false;
function armIdle() {
	clearTimeout(timer);
	timer = setTimeout(() => {
		if (busy) return;
		for (const session of sessions) session.dispose();
		process.exit(0);
	}, idleMs);
}
console.log(JSON.stringify({ type: "ready", pid: process.pid }));
armIdle();
for await (const line of readline.createInterface({ input: process.stdin })) {
	clearTimeout(timer);
	busy = true;
	try {
		const prompts = JSON.parse(line);
		if (!Array.isArray(prompts) || prompts.length !== 3)
			throw Error("expected three prompts");
		const results = await Promise.all(
			prompts.map(async (prompt, i) => {
				await sessions[i].prompt(prompt);
				const message = sessions[i].state.messages.at(-1);
				return {
					stop: message.stopReason,
					text: message.content
						.filter((x) => x.type === "text")
						.map((x) => x.text)
						.join(""),
				};
			}),
		);
		console.log(JSON.stringify({ type: "batch", results }));
	} finally {
		busy = false;
		armIdle();
	}
}
clearTimeout(timer);
for (const session of sessions) session.dispose();
```

## model.mjs

```js
import {
	DefaultResourceLoader,
	ModelRuntime,
	SettingsManager,
} from "@earendil-works/pi-coding-agent";

export async function modelConfiguration(cwd, baseUrl) {
	const settings = SettingsManager.inMemory({
		retry: { enabled: false },
		compaction: { enabled: false },
	});
	const runtime = await ModelRuntime.create({
		authPath: cwd + "/auth.json",
		modelsPath: cwd + "/models.json",
	});
	runtime.registerProvider("local-test", {
		baseUrl,
		api: "openai-completions",
		apiKey: "fake-local",
		models: [
			{
				id: "mock",
				name: "mock",
				reasoning: false,
				input: ["text"],
				cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
				contextWindow: 32768,
				maxTokens: 256,
			},
		],
	});
	await runtime.setRuntimeApiKey("local-test", "fake-local");
	const model = runtime.getModel("local-test", "mock");
	const loader = new DefaultResourceLoader({
		cwd,
		agentDir: cwd,
		settingsManager: settings,
		noExtensions: true,
		noSkills: true,
		noPromptTemplates: true,
		noThemes: true,
		noContextFiles: true,
		systemPrompt: "Answer only with the requested JSON.",
	});
	await loader.reload();
	return {
		model,
		modelRuntime: runtime,
		resourceLoader: loader,
		settingsManager: settings,
	};
}
```

## verify.mjs

```js
import http from "node:http";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { once } from "node:events";
import readline from "node:readline";

const root = await mkdtemp(tmpdir() + "/pi-example-");
const server = http.createServer(async (request, response) => {
	assert.equal(request.url, "/v1/chat/completions");
	let raw = "";
	for await (const part of request) raw += part;
	const body = JSON.parse(raw);
	assert.equal(body.model, "mock");
	assert.ok(!body.tools?.length);
	const all = JSON.stringify(body.messages);
	const marker = all.match(/MARK-[A-Z]+/)?.[0] || "none";
	const last = JSON.stringify(body.messages.at(-1));
	if (last.includes("slow"))
		await new Promise((resolve) => setTimeout(resolve, 1500));
	const content = JSON.stringify({ marker });
	const chunk = {
		id: "mock",
		object: "chat.completion.chunk",
		created: 1,
		model: "mock",
	};
	response.writeHead(200, { "content-type": "text/event-stream" });
	response.write(
		`data: ${JSON.stringify({ ...chunk, choices: [{ index: 0, delta: { role: "assistant", content }, finish_reason: null }] })}\n\n`,
	);
	response.write(
		`data: ${JSON.stringify({ ...chunk, choices: [{ index: 0, delta: {}, finish_reason: "stop" }] })}\n\n`,
	);
	response.end("data: [DONE]\n\n");
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
function start() {
	const env = {
		PATH: process.env.PATH,
		EXAMPLE_ROOT: root,
		IDLE_MS: "1000",
		MODEL_URL: `http://127.0.0.1:${port}/v1`,
	};
	const child = spawn(
		process.execPath,
		[new URL("./host.mjs", import.meta.url).pathname],
		{ env, stdio: ["pipe", "pipe", "inherit"] },
	);
	const lines = readline
		.createInterface({ input: child.stdout })
		[Symbol.asyncIterator]();
	return { child, lines };
}
async function next(worker) {
	const result = await worker.lines.next();
	assert.equal(result.done, false);
	return JSON.parse(result.value);
}
function send(worker, prompts) {
	worker.child.stdin.write(JSON.stringify(prompts) + "\n");
}
function check(batch, markers) {
	assert.equal(batch.type, "batch");
	for (let i = 0; i < 3; i++) {
		assert.equal(batch.results[i].stop, "stop");
		assert.equal(JSON.parse(batch.results[i].text).marker, markers[i]);
	}
}
let worker;
try {
	worker = start();
	const ready = await next(worker);
	const markers = ["MARK-ALPHA", "MARK-BETA", "MARK-GAMMA"];
	send(
		worker,
		markers.map((x) => `remember ${x}`),
	);
	check(await next(worker), markers);
	await new Promise((resolve) => setTimeout(resolve, 600));
	send(worker, ["slow recall", "slow recall", "slow recall"]);
	await new Promise((resolve) => setTimeout(resolve, 1100));
	assert.equal(worker.child.exitCode, null, "worker exited while busy");
	check(await next(worker), markers);
	assert.equal(worker.child.pid, ready.pid, "PID changed before idle timeout");
	const [exitCode] = await once(worker.child, "exit");
	assert.equal(exitCode, 0);
	worker = start();
	const resumed = await next(worker);
	assert.notEqual(resumed.pid, ready.pid);
	send(worker, ["recall", "recall", "recall"]);
	check(await next(worker), markers);
	const [secondExit] = await once(worker.child, "exit");
	assert.equal(secondExit, 0);
	console.log(
		"PASS: three file sessions, busy timeout, idle reset, exit and restore",
	);
} finally {
	if (worker?.child.exitCode === null) worker.child.kill();
	server.close();
	await rm(root, { recursive: true, force: true });
}
```
