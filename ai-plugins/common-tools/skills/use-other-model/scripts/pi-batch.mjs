import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

const [prefix, modelId] = process.argv.slice(2);
const key = process.env.MAGPIE_KEY;
const emit = (event) => process.stdout.write(JSON.stringify(event) + "\n");

async function run(cwd) {
	const pkg = resolve(prefix, "node_modules/@earendil-works/pi-coding-agent");
	const manifest = JSON.parse(await readFile(join(pkg, "package.json"), "utf8"));
	if (manifest.name !== "@earendil-works/pi-coding-agent" || manifest.version !== "1.8.0") {
		throw Error("SDK_VERSION");
	}
	process.env.PI_CODING_AGENT_DIR = cwd;
	const { createAgentSession, DefaultResourceLoader, ModelRuntime, SessionManager, SettingsManager } = await import(
		pathToFileURL(join(pkg, manifest.exports["."].import)).href
	);
	const settingsManager = SettingsManager.inMemory({ retry: { enabled: false }, compaction: { enabled: false } });
	const modelRuntime = await ModelRuntime.create({
		authPath: join(cwd, "auth.json"),
		modelsPath: join(cwd, "models.json"),
	});
	modelRuntime.registerProvider("magpie", {
		baseUrl: "https://magpie.ruan-cat.com",
		api: "anthropic-messages",
		apiKey: "MAGPIE_KEY",
		models: [
			{
				id: modelId,
				name: modelId,
				reasoning: false,
				input: ["text"],
				cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
				contextWindow: 200000,
				maxTokens: 1024,
			},
		],
	});
	await modelRuntime.setRuntimeApiKey("magpie", key);
	const model = modelRuntime.getModel("magpie", modelId);
	if (!model) throw Error("MODEL");
	const resourceLoader = new DefaultResourceLoader({
		cwd,
		agentDir: cwd,
		settingsManager,
		noExtensions: true,
		noSkills: true,
		noPromptTemplates: true,
		noThemes: true,
		noContextFiles: true,
		systemPrompt: "只处理用户提供的文本。不得使用工具、执行命令、声明验收通过或扩大任务范围。",
	});
	await resourceLoader.reload();

	async function execute({ id, prompt }) {
		const { session } = await createAgentSession({
			cwd,
			agentDir: cwd,
			model,
			modelRuntime,
			settingsManager,
			resourceLoader,
			sessionManager: SessionManager.inMemory(),
			noTools: "all",
		});
		try {
			await session.prompt(prompt);
			const message = session.state.messages.at(-1);
			if (
				message?.role !== "assistant" ||
				message.stopReason !== "stop" ||
				message.provider !== "magpie" ||
				message.model !== modelId
			)
				throw Error("TERMINAL");
			const text = message.content
				.filter((part) => part.type === "text")
				.map((part) => part.text)
				.join("");
			if (!text.trim() || text.includes(key)) throw Error("EMPTY_OR_SENSITIVE");
			const { input, output, cacheRead, cacheWrite } = message.usage;
			return { id, status: "candidate", text, model: modelId, usage: { input, output, cacheRead, cacheWrite } };
		} finally {
			session.dispose();
		}
	}

	const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
	const seen = new Set();
	const idle = () =>
		setTimeout(() => {
			input.close();
			process.stdin.pause();
		}, 300_000);
	let timer = idle();
	try {
		for await (const line of input) {
			clearTimeout(timer);
			const tasks = JSON.parse(line);
			if (!Array.isArray(tasks) || tasks.length < 1 || tasks.length > 3) throw Error("INVALID_BATCH");
			for (const task of tasks) {
				if (
					typeof task?.id !== "string" ||
					!/^[a-zA-Z0-9_-]{1,64}$/.test(task.id) ||
					seen.has(task.id) ||
					typeof task.prompt !== "string" ||
					!task.prompt.trim() ||
					Object.keys(task).length !== 2 ||
					task.prompt.includes(key) ||
					task.id.includes(key)
				)
					throw Error("INVALID_BATCH");
				seen.add(task.id);
			}
			const results = await Promise.allSettled(tasks.map(execute));
			for (const [i, result] of results.entries()) {
				if (result.status === "fulfilled") emit(result.value);
				else {
					emit({ id: tasks[i].id, status: "failed" });
					process.exitCode = 1;
				}
			}
			if (process.exitCode) break;
			timer = idle();
		}
	} finally {
		clearTimeout(timer);
		input.close();
		process.stdin.pause();
	}
}

let dir;
try {
	if (!prefix || !modelId || !/^[\w.-]+\/[\w.-]+$/.test(modelId) || !key?.trim() || modelId.includes(key))
		throw Error("PREFLIGHT");
	dir = await mkdtemp(join(tmpdir(), "pi-text-"));
	await run(dir);
} catch (error) {
	const known = ["PREFLIGHT", "SDK_VERSION", "INVALID_BATCH", "MODEL"];
	emit({ status: "failed", reason: known.includes(error.message) ? error.message : "BATCH_ERROR" });
	process.exitCode = 1;
} finally {
	if (dir) await rm(dir, { recursive: true, force: true });
}
