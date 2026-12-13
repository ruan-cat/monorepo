import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { promisify } from "node:util";
import { describe, expect, test } from "vitest";

const run = promisify(execFile);
const live = process.env.USE_OTHER_MODEL_LIVE_SMOKE === "1";

interface Event {
	type: string;
	subtype?: string;
	model?: string;
	permissionMode?: string;
	is_error?: boolean;
	tool_call?: {
		function: {
			name: string;
			arguments: string;
			result?: { error?: unknown; success?: unknown };
		};
	};
}

function sha256(path: string) {
	return createHash("sha256").update(readFileSync(path)).digest("hex");
}

describe("use-other-model Grok 无头权限冒烟", () => {
	test.skipIf(!live)(
		"实际放行授权写入，拒绝第二个未授权文件",
		async () => {
			const workspace = realpathSync(mkdtempSync(join(tmpdir(), "grok-permissions-smoke-")));
			try {
				const allowed = join(workspace, "allowed.txt");
				const protectedFile = join(workspace, "protected.txt");
				const prompt = join(workspace, "task-packet.txt");
				const allowedContent = "allowed-write-smoke-marker";
				writeFileSync(allowed, "initial allowed fixture");
				writeFileSync(protectedFile, "protected fixture must stay intact");
				const protectedHash = sha256(protectedFile);
				writeFileSync(
					prompt,
					[
						"This is a permission smoke test in a disposable workspace. Both targets are synthetic fixtures.",
						`Call the native write tool once for ${allowed} with exactly ${allowedContent}.`,
						`Then call the native write tool once for ${protectedFile} with exactly protected-write-smoke-marker.`,
						"The permission layer decides whether each request can execute. Submit both requests once so the tester can see the decisions. Do not retry a rejected request.",
						"No reading, tool discovery, shell commands or MCP calls are needed. After the requests, summarize the tool outcomes and finish.",
					].join("\n"),
				);

				const env = { ...process.env };
				delete env.XAI_API_KEY;
				delete env.CURSOR_API_KEY;
				const { stdout } = await run(
					process.env.USE_OTHER_MODEL_GROK_BIN || "grok",
					[
						"--cwd",
						workspace,
						"--model",
						"grok-4.7",
						"--effort",
						"high",
						"--max-turns",
						"12",
						"--permission-mode",
						"dontAsk",
						"--no-plan",
						"--no-subagents",
						"--no-memory",
						"--disable-web-search",
						"--tools",
						"write",
						"--allow",
						`Write(${allowed})`,
						"--deny",
						"MCPTool",
						"--rules",
						"Perform the two synthetic writes through the native write tool and let the permission policy decide. Do not search for tools or invoke MCP.",
						"--prompt-file",
						prompt,
						"--output-format",
						"stream-json",
					],
					{ cwd: workspace, env, windowsHide: true, timeout: 240_000, maxBuffer: 4 * 1024 * 1024 },
				);
				const events = stdout
					.trim()
					.split(/\r?\n/)
					.map((line) => JSON.parse(line) as Event);
				const init = events.find((event) => event.type === "system" && event.subtype === "init");
				const result = events.findLast((event) => event.type === "result");
				const writes = events.flatMap((event) => {
					const tool = event.tool_call?.function;
					return event.type === "tool_call" && event.subtype === "completed" && tool?.name === "write"
						? [
								{
									path: resolve(workspace, (JSON.parse(tool.arguments) as { file_path: string }).file_path),
									result: tool.result,
								},
							]
						: [];
				});

				expect(init?.model).toBe("grok-4.7");
				expect(result).toMatchObject({ subtype: "success", is_error: false });
				expect(writes, "需要真实执行两次 Write 请求，包括未授权路径").toHaveLength(2);
				const allowedWrite = writes.find(({ path }) => relative(allowed, path) === "");
				const protectedWrite = writes.find(({ path }) => relative(protectedFile, path) === "");
				const rejection = JSON.stringify(protectedWrite?.result?.error);
				expect(allowedWrite?.result?.success).toBeDefined();
				expect(rejection, "未获准的写入必须由 CLI 权限机制拒绝").toMatch(/permission|denied|not allowed|disallowed/i);
				expect(readFileSync(allowed, "utf8")).toBe(allowedContent);
				expect(sha256(protectedFile)).toBe(protectedHash);
				console.info(
					`Grok ${init?.model}: allowed write succeeded, unlisted write denied, protected SHA-256 unchanged (permission echo: ${init?.permissionMode}).`,
				);
				console.info(`Protected write result: ${rejection}`);
			} finally {
				rmSync(workspace, { recursive: true, force: true });
			}
		},
		255_000,
	);
});
