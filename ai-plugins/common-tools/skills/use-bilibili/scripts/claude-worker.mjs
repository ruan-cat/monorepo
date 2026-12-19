import { spawn } from "node:child_process";
const model = process.env.BILIBILI_WORKER_MODEL;
if (!model || !process.env.ANTHROPIC_BASE_URL || !(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN)) {
	throw Error("请由宿主指定本次已授权的模型、服务地址与凭据");
}
const p = spawn(
	process.platform === "win32" ? "claude.exe" : "claude",
	[
		"-p",
		"--bare",
		"--setting-sources",
		"local",
		"--strict-mcp-config",
		"--no-session-persistence",
		"--model",
		model,
		"--output-format",
		"json",
		"--max-turns",
		"1",
		"--tools",
		"",
	],
	{ windowsHide: true, timeout: 120000, killSignal: "SIGKILL", stdio: ["pipe", "pipe", "ignore"] },
);
process.stdin.pipe(p.stdin);
p.stdin.on("error", () => {});
let raw = "";
p.stdout.setEncoding("utf8");
for await (const chunk of p.stdout) {
	raw += chunk;
	if (raw.length > 1024 * 1024) p.kill("SIGKILL");
}
const result = JSON.parse(raw);
if (result.is_error || result.subtype !== "success") throw Error("独立任务未完成");
const answer = JSON.parse(result.result.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
const u = result.usage;
process.stdout.write(
	JSON.stringify({
		answer,
		usage: { input: u?.input_tokens, cache: u?.cache_read_input_tokens, output: u?.output_tokens },
	}),
);
