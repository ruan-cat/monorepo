import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { test } from "node:test";

const scripts = resolve(import.meta.dirname, "../../ai-plugins/dev-skills/skills/use-agent-browser/scripts");
const wrapper = join(scripts, "browser-task.mjs");
const marker = join(scripts, "artifact-marker.mjs");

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
	const opened = success(first, "--", "open", url);
	assert.deepEqual(opened.args.slice(-2), ["open", url]);
	const config = opened.args[opened.args.indexOf("--config") + 1];
	assert.deepEqual(JSON.parse(readFileSync(config, "utf8")), { headed: true });
	assert.equal(opened.cwd, first.dir);
	const expectedTemp =
		process.platform === "win32"
			? join(root, ".use-agent-browser", ".tmp-" + first.taskId.slice(-16))
			: join(first.dir, "runtime", "tmp");
	assert.equal(opened.temp, expectedTemp);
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
	assert.deepEqual(JSON.parse(readFileSync(headless.args[1], "utf8")), { headed: false });
	assert.notEqual(run(second, "--", "close").status, 0);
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
		const blockedOpen = run(unowned, "--", "open", url);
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
	if (process.platform === "win32") assert.equal(existsSync(expectedTemp), false);
	execFileSync(process.execPath, [marker, "finish", "--project", root, "--task", first.taskId, "--state", "completed"]);
	assert.notEqual(run(first, "--", "open", url).status, 0);
});
