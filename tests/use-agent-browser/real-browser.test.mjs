import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, watch } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, parse, resolve } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";

const exec = promisify(execFile);
const scripts = resolve(import.meta.dirname, "../../ai-plugins/dev-skills/skills/use-agent-browser/scripts");
const regressionParent = process.env.USE_AGENT_BROWSER_REAL_TEST_DIR;
const payload = "use-agent-browser fixture download\n";
const cacheSize = 6 * 1024 * 1024;
const html = `<!doctype html>
<meta charset="utf-8"><title>CacheStorage pending</title>
<a href="/download.txt" download>下载测试文件</a>
<script>
(async () => {
	const size = ${cacheSize};
	const cache = await caches.open("test");
	await cache.put("/cache-payload", new Response(new Uint8Array(size)));
	const stored = await cache.match("/cache-payload");
	const actual = (await stored.arrayBuffer()).byteLength;
	document.title = actual === size ? "CacheStorage " + size + " OK" : "CacheStorage unexpected bytes " + actual;
})().catch((error) => { document.title = "CacheStorage error: " + error.message; });
</script>`;

test(
	"真实 agent-browser 能使用任务内 Chrome profile 写缓存和交付工件",
	{
		skip: regressionParent ? false : "设置 USE_AGENT_BROWSER_REAL_TEST_DIR 后手动运行",
	},
	async (t) => {
		assert.ok(isAbsolute(regressionParent), "USE_AGENT_BROWSER_REAL_TEST_DIR 必须是已批准的现有目录的绝对路径");
		const parent = realpathSync(regressionParent);
		const root = mkdtempSync(join(parent, "ab-"));
		const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^git_/i.test(name)));
		const server = createServer((request, response) => {
			if (request.url === "/download.txt") {
				response.writeHead(200, {
					"Content-Type": "text/plain",
					"Content-Disposition": 'attachment; filename="download.txt"',
				});
				response.end(payload);
				return;
			}
			response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
			response.end(html);
		});
		const systemTemp = tmpdir();
		const tempEvents = [];
		let observer;
		if (process.platform === "win32" && /^c:\\$/i.test(parse(systemTemp).root)) {
			observer = watch(systemTemp, (_event, name) => {
				if (/^agent-browser/i.test(String(name ?? ""))) tempEvents.push(name);
			});
			observer.on("error", (error) => t.diagnostic("系统 TEMP 观察失败：" + error.code));
		}

		const runNode = async (script, ...args) => {
			const { stdout } = await exec(process.execPath, [join(scripts, script), ...args], { env, timeout: 45_000 });
			return stdout;
		};
		let task;
		let closed = false;
		let complete = false;
		let browser;
		try {
			await exec("git", ["init", "-q", root], { env, timeout: 10_000 });
			task = JSON.parse(await runNode("artifact-marker.mjs", "create", "--project", root, "--slug", "io"));
			browser = (...args) =>
				runNode("browser-task.mjs", "--project", root, "--task", task.taskId, "--headless", "--", ...args);
			await new Promise((resolve, reject) => {
				server.once("error", reject);
				server.listen(0, "127.0.0.1", resolve);
			});
			await browser("open", "http://127.0.0.1:" + server.address().port + "/");
			await browser("wait", "--fn", "document.title !== 'CacheStorage pending'");
			assert.match(await browser("get", "title"), new RegExp("CacheStorage " + cacheSize + " OK"));

			const browserTemp =
				process.platform === "win32"
					? join(root, ".use-agent-browser", ".tmp-" + task.taskId.slice(-16))
					: join(task.dir, "runtime", "tmp");
			if (process.platform === "linux") {
				assert.ok(existsSync(join(task.dir, "runtime", "linux-runtime.json")));
			}
			const longWindowsRoot =
				process.platform === "win32" &&
				join(browserTemp, "agent-browser-chrome-00000000-0000-0000-0000-000000000000").length > 128;
			const profiles = readdirSync(browserTemp, { withFileTypes: true }).filter(
				(entry) =>
					entry.isDirectory() && (longWindowsRoot ? entry.name === "p" : /^agent-browser-chrome-/.test(entry.name)),
			);
			assert.equal(profiles.length, 1, "应在本任务临时目录看到唯一的 Chrome profile");
			t.diagnostic(
				(longWindowsRoot ? "受控短 profile" : "原生临时 profile") + " 路径：" + join(browserTemp, profiles[0].name),
			);

			await browser("screenshot", "cache.png");
			const png = readFileSync(join(task.dir, "screenshots", "cache.png"));
			assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
			await browser("download", "a[download]", "download.txt");
			assert.equal(readFileSync(join(task.dir, "downloads", "download.txt"), "utf8"), payload);

			await browser("close");
			closed = true;
			if (process.platform === "win32") assert.equal(existsSync(browserTemp), false);
			else if (process.platform === "linux") {
				assert.equal(existsSync(browserTemp), false);
				assert.equal(existsSync(join(task.dir, "runtime", "linux-runtime.json")), false);
				assert.equal(existsSync(join("/tmp", "uab-" + process.getuid() + "-" + task.taskId.slice(-16))), false);
			} else assert.equal(existsSync(join(browserTemp, profiles[0].name)), false);
			await runNode("artifact-marker.mjs", "finish", "--project", root, "--task", task.taskId, "--state", "completed");
			complete = true;
		} finally {
			if (task && !complete) {
				if (!closed) await browser("close").catch((error) => t.diagnostic("专属会话收尾失败：" + error.message));
				await runNode(
					"artifact-marker.mjs",
					"finish",
					"--project",
					root,
					"--task",
					task.taskId,
					"--state",
					"failed",
				).catch((error) => t.diagnostic("失败状态登记失败：" + error.message));
			}
			server.closeAllConnections();
			await new Promise((resolve) => server.close(resolve));
			if (observer) {
				observer.close();
				t.diagnostic(
					"C 盘系统 TEMP 的 agent-browser 前缀目录项事件数：" + tempEvents.length + "（仅被动观察，不能归因其他任务）",
				);
			} else {
				t.diagnostic("当前系统 TEMP 不在 Windows C 盘，未启动 C 盘 TEMP 观察");
			}
			if (complete) {
				const finalRoot = realpathSync(root);
				assert.equal(dirname(finalRoot), parent, "只回收本次创建的测试仓");
				assert.equal(finalRoot, root, "测试仓路径被重定向");
				rmSync(finalRoot, { recursive: true, force: true });
			} else {
				t.diagnostic("本次失败的测试仓已保留：" + root);
			}
		}
	},
);
