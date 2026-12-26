import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { readlinkSync, symlinkSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { linuxRuntime } from "../../ai-plugins/dev-skills/skills/use-agent-browser/scripts/linux-runtime.mjs";
import { delimiter, join, resolve } from "node:path";
import { test } from "node:test";

import { browserRoute } from "../../ai-plugins/dev-skills/skills/use-agent-browser/scripts/browser-route.mjs";

test("只探测一个回环 Chrome 端点，不跟随重定向或输出调试地址", async () => {
	const info = {
		Browser: "Chrome/159",
		"Protocol-Version": "1.3",
		webSocketDebuggerUrl: "ws://127.0.0.1:9222/devtools/browser/abc",
	};
	let called = 0;
	const result = await browserRoute(undefined, async (url, options) => {
		called++;
		assert.equal(url, "http://127.0.0.1:9222/json/version");
		assert.equal(options.redirect, "error");
		return Response.json(info);
	});
	assert.equal(called, 1);
	assert.deepEqual(result, { mode: "background-cdp", port: 9222 });
	assert.deepEqual(
		await browserRoute("922", async () =>
			Response.json({ ...info, webSocketDebuggerUrl: "ws://127.0.0.1:922/devtools/browser/test" }),
		),
		{ mode: "background-cdp", port: 922 },
	);
	for (const payload of [
		{},
		{ ...info, Browser: "Firefox/1" },
		{ ...info, webSocketDebuggerUrl: "ws://example.test/devtools/browser/abc" },
		{ ...info, webSocketDebuggerUrl: "ws://127.0.0.1:9222/devtools/page/abc" },
	]) {
		assert.deepEqual(await browserRoute(undefined, async () => Response.json(payload)), { mode: "headless" });
	}
	assert.deepEqual(
		await browserRoute(undefined, async () => {
			throw new Error("timeout");
		}),
		{ mode: "headless" },
	);
	await assert.rejects(browserRoute("65536"));
});

const scripts = resolve(import.meta.dirname, "../../ai-plugins/dev-skills/skills/use-agent-browser/scripts");
const wrapper = join(scripts, "browser-task.mjs");
const marker = join(scripts, "artifact-marker.mjs");

test("Linux 短入口被换成其他链接时不得删除或接管", { skip: process.platform !== "linux" }, async (t) => {
	const dir = mkdtempSync(join(realpathSync(tmpdir()), "uab-identity-"));
	const task = "task-20261217-test-" + randomBytes(8).toString("hex");
	const session = linuxRuntime(dir, task);
	const original = readlinkSync(session.path);
	const sentinel = join(dir, "keep");
	writeFileSync(sentinel, "protected");
	t.after(() => {
		if (readlinkSync(session.path) === dir) unlinkSync(session.path);
		rmdirSync(join(session.path, ".."));
		rmSync(dir, { recursive: true, force: true });
	});
	const env = { XDG_RUNTIME_DIR: join(dir, "missing") };
	session.prepare(env);
	assert.equal(env.XDG_RUNTIME_DIR, undefined);
	assert.equal(original, join(dir, "tmp"));
	unlinkSync(session.path);
	symlinkSync(dir, session.path);
	await assert.rejects(session.close());
	assert.throws(() => linuxRuntime(dir, task));
	assert.equal(readFileSync(sentinel, "utf8"), "protected");
	assert.equal(readlinkSync(session.path), dir);
});

test("隔离会话、子进程临时目录与工件路径", (t) => {
	const root = mkdtempSync(join(tmpdir(), "uab test-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	execFileSync("git", ["init", "-q", root]);
	const bin = join(root, "fixture bin");
	mkdirSync(bin);
	const fixture = String.raw`
const fs = require("node:fs");
const {join} = require("node:path");
const args = process.argv.slice(2);
if (process.platform === "linux" && args.at(-1) === "https://example.test/abort") {
	fs.writeFileSync(join(process.cwd(), "runtime", "fixture-failed"), "failed");
	process.exit(13);
}
if (process.platform === "linux" && args.at(-1) === "close") {
	fs.writeFileSync(join(process.cwd(), "runtime", "fixture-closed"), "closed");
}
if (args.at(-2) === "click") {
	const dir = args[args.indexOf("--download-path") + 1];
	fs.appendFileSync(join(process.cwd(), "runtime", "fixture-clicks"), args.at(-1) + "\n");
	fs.writeFileSync(join(dir, "server-name.txt"), "download contents");
	if (args.at(-1) === "@e4") fs.writeFileSync(join(dir, "second-file.txt"), "other contents");
}
if (args.includes("wait") && args.includes("--download")) {
	fs.writeFileSync(join(process.cwd(), "runtime", "fixture-download-wait.json"), JSON.stringify(args.slice(-5)));
	process.exit(1);
}
console.log(JSON.stringify({args,cwd:process.cwd(),temp:process.env.TEMP,tmp:process.env.TMP,tmpdir:process.env.TMPDIR,profile:process.env.AGENT_BROWSER_PROFILE,cdp:process.env.AGENT_BROWSER_CDP}));
`;
	if (process.platform === "win32") {
		writeFileSync(join(bin, "agent-browser.cmd"), '@node "%~dp0\\node_modules\\agent-browser.js" %*\r\n');
		mkdirSync(join(bin, "node_modules"));
		writeFileSync(join(bin, "node_modules", "agent-browser.js"), fixture);
	} else {
		writeFileSync(join(bin, "agent-browser"), "#!/usr/bin/env node\n" + fixture, { mode: 0o755 });
	}

	const env = {
		...process.env,
		PATH: bin + delimiter + process.env.PATH,
		GIT_DIR: join(root, "missing-git-dir"),
		GIT_WORK_TREE: join(root, "wrong-work-tree"),
		AGENT_BROWSER_PROFILE: "Default",
		AGENT_BROWSER_CDP: "9222",
	};
	const create = (slug) =>
		JSON.parse(
			execFileSync(process.execPath, [marker, "create", "--project", root, "--slug", slug], { encoding: "utf8" }),
		);
	const first = create("preview-check");
	const second = create("other-task");

	const run = (task, ...args) =>
		spawnSync(process.execPath, [wrapper, "--project", root, "--task", task.taskId, ...args], {
			env,
			encoding: "utf8",
		});
	const success = (task, ...args) => {
		const result = run(task, ...args);
		assert.equal(result.status, 0, result.stderr);
		return JSON.parse(result.stdout);
	};
	const session = (call) => call.args[call.args.indexOf("--session") + 1];
	const url = "https://example.test/foo/?a=1&b=%25#section";
	const noChrome =
		"data:text/javascript," + encodeURIComponent("globalThis.fetch = async () => {throw new Error('offline')}");
	const auto = spawnSync(process.execPath, ["--import", noChrome, wrapper, "--project", root, "--", "open", url], {
		env,
		encoding: "utf8",
	});
	assert.equal(auto.status, 0, auto.stderr);
	const [line, json] = auto.stdout.trim().split(/\r?\n/);
	const taskId = line.slice("taskId=".length);
	const isolated = JSON.parse(json);
	assert.equal(JSON.parse(readFileSync(isolated.args[1], "utf8")).headed, false);
	success({ taskId }, "--", "close");
	assert.equal(JSON.parse(readFileSync(join(isolated.cwd, ".lifecycle.json"), "utf8")).state, "completed");
	const opened = success(first, "--headless", "--", "open", url);
	assert.deepEqual(opened.args.slice(-2), ["open", url]);
	const config = opened.args[opened.args.indexOf("--config") + 1];
	const settings = JSON.parse(readFileSync(config, "utf8"));
	assert.equal(settings.headed, false);
	if (settings.executablePath) {
		assert.equal(process.platform, "linux");
		assert.equal(settings.executablePath, "/usr/bin/google-chrome");
	}
	assert.equal(opened.cwd, first.dir);
	const expectedTemp =
		process.platform === "win32"
			? join(root, ".use-agent-browser", ".tmp-" + first.taskId.slice(-16))
			: join(first.dir, "runtime", "tmp");
	if (process.platform === "linux") {
		assert.equal(realpathSync(opened.temp), expectedTemp);
		assert.ok(Buffer.byteLength(join(opened.temp, "com.google.Chrome.123456", "SingletonSocket")) < 108);
	} else assert.equal(opened.temp, expectedTemp);
	assert.equal(opened.temp, opened.tmp);
	assert.equal(opened.temp, opened.tmpdir);
	assert.equal(opened.profile, undefined);
	assert.equal(opened.cdp, undefined);
	const longWindowsRoot =
		process.platform === "win32" &&
		join(expectedTemp, "agent-browser-chrome-00000000-0000-0000-0000-000000000000").length > 128;
	const explicitProfileIndex = opened.args.indexOf("--profile");
	if (longWindowsRoot) assert.equal(opened.args[explicitProfileIndex + 1], join(expectedTemp, "p"));
	else assert.equal(explicitProfileIndex, -1);

	const headless = success(second, "--headless", "--", "open", url);
	assert.notEqual(session(headless), session(opened));
	assert.deepEqual(JSON.parse(readFileSync(headless.args[1], "utf8")), { ...settings, headed: false });
	assert.notEqual(run(second, "--headed", "--", "close").status, 0);
	const visible = create("explicit-visible");
	const shown = success(visible, "--headed", "--", "open", url);
	assert.equal(JSON.parse(readFileSync(shown.args[1], "utf8")).headed, true);
	success(visible, "--headed", "--", "close");
	if (process.platform === "linux") {
		const abort = create("abort");
		const failed = run(abort, "--headless", "--", "open", "https://example.test/abort");
		assert.equal(failed.status, 13);
		assert.equal(existsSync(join(abort.dir, "runtime", "fixture-closed")), true);
		assert.equal(existsSync(join(abort.dir, "runtime", "linux-runtime.json")), false);
		assert.equal(existsSync(join(abort.dir, "runtime", "tmp")), false);
		assert.notEqual(headless.temp, opened.temp);
		const sentinel = join(expectedTemp, "sentinel");
		writeFileSync(sentinel, "keep");
		assert.notEqual(run(first, "--", "close").status, 0);
		assert.equal(readFileSync(sentinel, "utf8"), "keep");
		rmSync(sentinel);
		success(second, "--headless", "--", "close");
		assert.equal(existsSync(headless.temp), false);
		assert.equal(realpathSync(opened.temp), expectedTemp);
	}
	const artifacts = [
		[["screenshot", "step.png", "--full"], "screenshots", "step.png"],
		[["record", "start", "demo.webm"], "recordings", "demo.webm"],
		[["trace", "stop", "trace.json"], "traces", "trace.json"],
	];
	for (const [args, folder, file] of artifacts) {
		const call = success(first, "--", ...args);
		assert.equal(session(call), session(opened));
		assert.ok(call.args.includes(join(first.dir, folder, file)));
	}
	if (process.platform === "win32") {
		const download = run(first, "--", "download", "@e3", "file.pdf");
		assert.equal(download.status, 0, download.stderr);
		assert.match(download.stdout, /已确认下载/);
		const output = join(first.dir, "downloads", "file.pdf");
		assert.equal(readFileSync(output, "utf8"), "download contents");
		assert.equal(existsSync(join(first.dir, "downloads", "server-name.txt")), false);
		assert.deepEqual(JSON.parse(readFileSync(join(first.dir, "runtime", "fixture-download-wait.json"), "utf8")), [
			"wait",
			"--download",
			"--timeout",
			"12000",
			"--json",
		]);
		assert.notEqual(run(first, "--", "download", "@e3", "file.pdf").status, 0);
		assert.equal(readFileSync(join(first.dir, "runtime", "fixture-clicks"), "utf8"), "@e3\n");
		const ambiguous = run(first, "--", "download", "@e4", "ambiguous.pdf");
		assert.notEqual(ambiguous.status, 0);
		assert.match(ambiguous.stderr, /新增多个文件/);
		assert.equal(existsSync(join(first.dir, "downloads", "ambiguous.pdf")), false);
		assert.equal(readFileSync(join(first.dir, "runtime", "fixture-clicks"), "utf8"), "@e3\n@e4\n");
	} else {
		const download = success(first, "--", "download", "@e3", "file.pdf");
		assert.equal(session(download), session(opened));
		assert.ok(download.args.includes(join(first.dir, "downloads", "file.pdf")));
	}
	for (const args of [
		["close", "--all"],
		["close", "--session", "default"],
		["open", url, "--cdp", "9222"],
		["open", url, "--profile", "Default"],
		["wait", "--download", "../outside.pdf"],
		["wait", "-d", "../outside.pdf"],
		["screenshot", "../outside.png"],
		["screenshot", "inside.png", "../outside.png"],
	]) {
		assert.notEqual(run(first, "--", ...args).status, 0);
	}
	if (process.platform === "win32") {
		const leftovers = join(opened.temp, "retained.txt");
		writeFileSync(leftovers, "retain this");
		const blockedClose = run(first, "--", "close");
		assert.notEqual(blockedClose.status, 0);
		assert.ok(blockedClose.stderr.includes(opened.temp));
		assert.equal(readFileSync(leftovers, "utf8"), "retain this");
		rmSync(leftovers);
		const unowned = create("unowned-temp");
		const unownedTemp = join(root, ".use-agent-browser", ".tmp-" + unowned.taskId.slice(-16));
		mkdirSync(unownedTemp);
		const blockedOpen = run(unowned, "--headless", "--", "open", url);
		assert.notEqual(blockedOpen.status, 0);
		assert.ok(blockedOpen.stderr.includes(unownedTemp));
		assert.ok(existsSync(unownedTemp));
	}
	if (longWindowsRoot) {
		const profile = join(expectedTemp, "p");
		const protectedFile = join(profile, ".env.local");
		writeFileSync(protectedFile, "retain fixture contents");
		const protectedClose = run(first, "--", "close");
		assert.notEqual(protectedClose.status, 0);
		assert.ok(protectedClose.stderr.includes(protectedFile));
		assert.equal(readFileSync(protectedFile, "utf8"), "retain fixture contents");
		rmSync(protectedFile);
		writeFileSync(join(profile, "example-browser-file"), "fixture browser data");
	}
	assert.equal(session(success(first, "--", "close")), session(opened));
	if (process.platform === "win32" || process.platform === "linux") assert.equal(existsSync(expectedTemp), false);
	if (process.platform === "linux") assert.equal(existsSync(join(first.dir, "runtime", "linux-runtime.json")), false);
	execFileSync(process.execPath, [marker, "finish", "--project", root, "--task", first.taskId, "--state", "completed"]);
	assert.notEqual(run(first, "--", "open", url).status, 0);
});
