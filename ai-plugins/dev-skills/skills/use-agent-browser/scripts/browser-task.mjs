import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	constants,
	copyFileSync,
	existsSync,
	lstatSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	realpathSync,
	rmSync,
	rmdirSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";
import { delimiter, join, relative, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { backgroundTask } from "./background-task.mjs";
import { browserEndpoint } from "./browser-route.mjs";
import { linuxRuntime, linuxLaunch } from "./linux-runtime.mjs";

function cliEntry() {
	if (process.platform !== "win32") return ["agent-browser"];
	for (const directory of (process.env.PATH ?? "").split(delimiter).filter(Boolean)) {
		const exe = join(directory, "agent-browser.exe");
		if (existsSync(exe)) return [exe];
		const shim = join(directory, "agent-browser.cmd");
		if (!existsSync(shim)) continue;
		// Read npm/pnpm's entry point without evaluating cmd syntax or forwarding user arguments to cmd.exe.
		const entry = readFileSync(shim, "utf8").match(/"%~dp0\\([^"\r\n]+\\agent-browser\.js)"/i)?.[1];
		if (entry && existsSync(resolve(directory, entry))) return [process.execPath, resolve(directory, entry)];
		throw new Error("无法识别 agent-browser.cmd，请使用 npm/pnpm 标准 shim 或 agent-browser.exe。");
	}
	throw new Error("PATH 中没有 agent-browser.exe 或 agent-browser.cmd。");
}

function directory(path) {
	if (!existsSync(path)) mkdirSync(path);
	const info = lstatSync(path);
	if (!info.isDirectory() || info.isSymbolicLink() || relative(path, realpathSync(path)))
		throw new Error("任务目录含非目录或链接。");
	return path;
}

function directoryIdentity(path, task) {
	const info = lstatSync(path, { bigint: true });
	if (!info.isDirectory() || info.isSymbolicLink() || relative(path, realpathSync(path))) {
		throw new Error("Windows 任务目录含非目录或链接：" + path);
	}
	return JSON.stringify({ task, dev: String(info.dev), ino: String(info.ino), birthtime: String(info.birthtimeNs) });
}

function ownedDirectory(path, owner, task) {
	if (!lstatSync(owner, { throwIfNoEntry: false })) {
		try {
			mkdirSync(path);
		} catch (error) {
			if (error.code === "EEXIST") throw new Error("Windows 任务目录已存在且没有本任务归属记录：" + path);
			throw error;
		}
		writeFileSync(owner, directoryIdentity(path, task), { flag: "wx" });
	}
	const readOwner = () => {
		const info = lstatSync(owner);
		if (!info.isFile() || info.nlink !== 1) throw new Error("Windows 目录归属记录格式异常：" + owner);
		return readFileSync(owner, "utf8");
	};
	const expected = readOwner();
	const verify = () => {
		if (readOwner() !== expected || directoryIdentity(path, task) !== expected) {
			throw new Error("Windows 任务目录归属不匹配：" + path);
		}
	};
	verify();
	return verify;
}

function verifyProfileTree(path) {
	for (const name of readdirSync(path)) {
		const child = join(path, name);
		const info = lstatSync(child);
		const protectedName =
			/^(?:\.git|\.hg|\.svn|\.lifecycle\.json|\.agent-keep|\.env(?:\..*)?|\.ssh|\.npmrc)$|\.(?:pem|key)$/i;
		if (info.isSymbolicLink() || protectedName.test(name)) {
			throw new Error("Chrome profile 包含链接或保护项：" + child);
		}
		if (info.isDirectory()) {
			if (relative(child, realpathSync(child))) throw new Error("Chrome profile 目录被重定向：" + child);
			verifyProfileTree(child);
		} else if (!info.isFile() || info.nlink !== 1) {
			throw new Error("Chrome profile 包含异常文件：" + child);
		}
	}
}

function shortTemp(home, runtime, task) {
	const path = join(home, ".tmp-" + task.slice(-16));
	const verifyTemp = ownedDirectory(path, join(runtime, "windows-temp.json"), task);
	// agent-browser 0.41 creates an agent-browser-chrome-<UUID> directory by default.
	// Keep room for Chromium's nested storage paths on Windows.
	const explicitProfile = join(path, "agent-browser-chrome-00000000-0000-0000-0000-000000000000").length > 128;
	const profile = explicitProfile ? join(path, "p") : undefined;
	const verifyProfile = profile ? ownedDirectory(profile, join(runtime, "windows-profile.json"), task) : undefined;
	return {
		path,
		profile,
		close() {
			try {
				verifyTemp();
				if (profile) {
					if (readdirSync(path).some((entry) => entry !== "p")) {
						throw new Error("短临时目录中仍有 profile 以外的内容");
					}
					verifyProfile();
					verifyProfileTree(profile);
					verifyTemp();
					verifyProfile();
					rmSync(profile, { recursive: true, maxRetries: 3, retryDelay: 100 });
				}
				rmdirSync(path);
			} catch (error) {
				throw new Error("本次浏览器已关闭，Windows 临时目录保留：" + path + "。原因：" + error.message);
			}
		},
	};
}

async function downloadOnWindows(invoke, selector, downloads, destination) {
	const partial = (name) => /\.(?:crdownload|tmp)$/i.test(name);
	const downloadOwner = directoryIdentity(downloads, "downloads");
	const previous = readdirSync(downloads);
	if (previous.some(partial)) throw new Error("任务下载目录有未完成的文件，请确认状态后再发起下载。");
	const baseline = new Set(previous.map((name) => name.toLowerCase()));
	const click = invoke(["click", selector]);
	if (click.error) throw click.error;
	if (click.status !== 0) throw new Error("下载链接点击失败，未再次点击。");

	// Claim the CDP completion without giving agent-browser a writable destination.
	// Older completions may be queued, so the current directory delta is required.
	const wait = invoke(["wait", "--download", "--timeout", "12000", "--json"], {
		stdio: ["ignore", "pipe", "pipe"],
		encoding: "utf8",
		timeout: 14000,
	});
	for (let attempt = 0; attempt < 30; attempt += 1) {
		if (directoryIdentity(downloads, "downloads") !== downloadOwner) throw new Error("本任务下载目录已更换。");
		const added = readdirSync(downloads).filter((name) => !baseline.has(name.toLowerCase()));
		const finished = added.filter((name) => !partial(name));
		if (finished.length > 1) throw new Error("任务下载目录新增多个文件，无法确认所需工件：" + downloads);
		if (finished.length === 1 && added.length === 1) {
			const source = join(downloads, finished[0]);
			const info = lstatSync(source);
			if (!info.isFile() || info.nlink !== 1 || relative(source, realpathSync(source))) {
				throw new Error("新增下载不是任务目录中的独占普通文件：" + source);
			}
			if (relative(source, destination)) {
				copyFileSync(source, destination, constants.COPYFILE_EXCL);
				unlinkSync(source);
			}
			console.log("已确认下载：" + destination);
			return;
		}
		await delay(100);
	}
	throw new Error("单次点击后未确认完整下载：" + downloads + (wait.status === 0 ? "" : "（CLI 等待未成功）"));
}

const markerScript = fileURLToPath(new URL("./artifact-marker.mjs", import.meta.url));
let finishOnClose;
let failedFlag;
async function run() {
	const [projectFlag, project, ...options] = process.argv.slice(2);
	let task;
	let automatic = false;
	if (options[0] === "--task") [, task] = options.splice(0, 2);
	const rest = options;
	const port = rest[0] === "--port" ? rest.splice(0, 2)[1] : undefined;
	if (port !== undefined && (!/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535))
		throw new Error("请输入有效的本机调试端口。");
	const headed = rest[0] === "--headed";
	const explicit = headed || rest[0] === "--headless";
	const [separator, ...args] = explicit ? rest.slice(1) : rest;
	const [command, subcommand] = args;
	if (
		projectFlag === "--project" &&
		project &&
		!task &&
		separator === "--" &&
		command === "open" &&
		args.length === 2
	) {
		automatic = true;
		task = JSON.parse(
			execFileSync(process.execPath, [markerScript, "create", "--project", project, "--slug", "preview"], {
				encoding: "utf8",
				windowsHide: true,
			}),
		).taskId;
		console.log("taskId=" + task);
	}
	if (
		projectFlag !== "--project" ||
		!project ||
		!/^task-\d{8}-[a-z0-9]+(?:-[a-z0-9]+)*-[a-f0-9]{16}$/.test(task ?? "") ||
		separator !== "--" ||
		!command
	) {
		throw new Error(
			"用法：node scripts/browser-task.mjs --project <root> [--task <id>] [--port <port>|--headless|--headed] -- <command>",
		);
	}
	const commands =
		/^(open|goto|back|forward|reload|get|snapshot|click|dblclick|fill|type|press|select|check|uncheck|hover|scroll|scrollintoview|wait|highlight|set|tab|find|eval|console|errors|screenshot|download|trace|record|close)$/;
	const overrides =
		/^(--(?:session|namespace|config|profile|restore(?:-[a-z-]+)?|state|session-name|cdp|auto-connect|extension(?:s)?|args|executable-path|provider|engine|screenshot-dir|download-path|headed|output|contact-sheet-path|init-script(?:s)?|plugin(?:s)?)(?:=|$)|-p$)/i;
	if (
		!commands.test(command) ||
		args.slice(1).some((arg) => overrides.test(arg)) ||
		(command === "close" && args.length !== 1) ||
		(command === "wait" && args.slice(1).some((arg) => /^(?:--download|-d)(?:=|$)/i.test(arg)))
	) {
		throw new Error("此命令或参数超出普通任务包装器范围，请查阅技能中的高级分流。");
	}

	const root = realpathSync(project);
	const gitEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^git_/i.test(name)));
	const git = (...args) =>
		execFileSync("git", ["-C", root, ...args], { env: gitEnv, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
	if (relative(root, realpathSync(git("rev-parse", "--show-toplevel").trimEnd()))) {
		throw new Error("--project 须指向 Git 根。");
	}
	const relativeTask = ".use-agent-browser/" + task;
	const relativeShortTemp = ".use-agent-browser/.tmp-" + task.slice(-16);
	if (git("ls-files", "-z", "--", relativeTask, relativeShortTemp)) throw new Error("任务目录内存在 Git 跟踪内容。");
	const ignoredPaths = [
		".lifecycle.json",
		"runtime/config.json",
		"runtime/background.json",
		"runtime/auto-finish",
		"runtime/failed",
		"runtime/windows-temp.json",
		"runtime/linux-runtime.json",
		"runtime/windows-profile.json",
		"runtime/tmp/probe",
		"screenshots/probe",
		"downloads/probe",
		"traces/probe",
		"recordings/probe",
	].map((name) => relativeTask + "/" + name);
	if (process.platform === "win32") {
		ignoredPaths.push(relativeShortTemp + "/probe", relativeShortTemp + "/p/probe");
	}
	const ignore = spawnSync("git", ["-C", root, "check-ignore", "-z", "--stdin"], {
		env: gitEnv,
		input: ignoredPaths.join("\0") + "\0",
		encoding: "utf8",
	});
	if (ignore.status !== 0 || ignore.stdout !== ignoredPaths.join("\0") + "\0") {
		throw new Error("本次任务目录或工件子目录未被 Git 忽略。");
	}
	const home = join(root, ".use-agent-browser");
	const taskDir = join(home, task);
	for (const path of [home, taskDir]) {
		const info = lstatSync(path);
		if (!info.isDirectory() || info.isSymbolicLink() || relative(path, realpathSync(path)))
			throw new Error("任务目录必须是本项目内的普通目录。");
	}
	const markerPath = join(taskDir, ".lifecycle.json");
	const info = lstatSync(markerPath);
	if (!info.isFile() || info.nlink !== 1) throw new Error("生命周期标记须为普通文件。");
	const marker = JSON.parse(readFileSync(markerPath, "utf8"));
	if (
		marker.schemaVersion !== 1 ||
		marker.producer !== "use-agent-browser" ||
		marker.taskId !== task ||
		marker.state !== "active"
	) {
		throw new Error("任务目录缺少相符的 active 生命周期标记。");
	}

	const runtime = directory(join(taskDir, "runtime"));
	const config = join(runtime, "config.json");
	const finishFlag = join(runtime, "auto-finish");
	if (automatic) writeFileSync(finishFlag, task, { flag: "wx" });
	failedFlag = join(runtime, "failed");
	if (
		command === "close" &&
		lstatSync(finishFlag, { throwIfNoEntry: false })?.isFile() &&
		readFileSync(finishFlag, "utf8") === task
	) {
		finishOnClose = () =>
			execFileSync(
				process.execPath,
				[
					markerScript,
					"finish",
					"--project",
					root,
					"--task",
					task,
					"--state",
					existsSync(failedFlag) ? "failed" : "completed",
				],
				{ windowsHide: true },
			);
	}
	const screenshots = directory(join(taskDir, "screenshots"));
	const downloads = directory(join(taskDir, "downloads"));
	function outputAt(index, outputDir, fallback) {
		const name = args[index] ?? fallback;
		const winDevice = process.platform === "win32" && /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(name);
		if (!/^[a-z0-9][a-z0-9._-]*$/i.test(name ?? "") || /[. ]$/.test(name) || winDevice) {
			throw new Error("工件路径须为单个文件名，选项放在文件名之后。");
		}
		const output = join(outputDir, name);
		if (lstatSync(output, { throwIfNoEntry: false })) throw new Error("工件已存在，请使用新文件名。");
		args[index] = output;
	}

	if (command === "screenshot") {
		if (args.slice(2).some((arg) => !/^(?:--full|--annotate|--if-changed|--json)$/.test(arg))) {
			throw new Error("普通截图支持文件名和 --full、--annotate、--if-changed、--json。");
		}
		outputAt(1, screenshots, "screenshot.png");
	}
	if (command === "download") {
		if (!subcommand || args.length !== 3) throw new Error("下载需要元素选择器和文件名。");
		outputAt(2, downloads);
	}
	if (command === "trace") {
		if (subcommand === "stop" && args.length <= 3) outputAt(2, directory(join(taskDir, "traces")), "trace.json");
		else if (subcommand !== "start" || args.length !== 2) throw new Error("trace 只支持 start 和 stop。");
	}
	if (command === "record") {
		if (subcommand === "start" || subcommand === "restart") outputAt(2, directory(join(taskDir, "recordings")));
		else if (subcommand !== "stop" || args.length !== 2) throw new Error("record 只支持 start、restart 和 stop。");
	}

	const configInfo = lstatSync(config, { throwIfNoEntry: false });
	if (configInfo && (!configInfo.isFile() || configInfo.nlink !== 1)) throw new Error("运行配置异常。");
	const previous = configInfo ? JSON.parse(readFileSync(config, "utf8")) : undefined;
	if (!previous?.port && lstatSync(join(runtime, "background.json"), { throwIfNoEntry: false }))
		throw new Error("后台记录与配置不一致，保留现场。");
	if (!configInfo && !["open", "goto"].includes(command)) throw new Error("请先用 open 启动本次任务。");
	if ((port && (explicit || (previous && previous.port !== port))) || (explicit && previous?.port))
		throw new Error("同一任务不能切换浏览器。");
	const firstOpen = !configInfo && (command === "open" || command === "goto");
	const cdpPort = previous?.port ?? port ?? "9222";
	if (!explicit && (previous?.port || (firstOpen && (port || process.platform !== "linux")))) {
		const endpoint = await browserEndpoint(cdpPort);
		if (endpoint) {
			if (firstOpen) writeFileSync(config, JSON.stringify({ port: cdpPort }), { flag: "wx" });
			return backgroundTask(endpoint, runtime, task, args, firstOpen);
		}
		if (previous?.port || port) throw new Error("指定的后台 Chrome 不可用，不切换实例。");
	}
	const configText = JSON.stringify({ headed, ...(process.platform === "linux" ? linuxLaunch() : {}) });
	if (!configInfo) writeFileSync(config, configText, { flag: "wx" });
	else if (readFileSync(config, "utf8") !== configText)
		throw new Error("运行配置不匹配，同一任务的所有命令都须沿用开工时的显示模式。");

	const windowsTemp = process.platform === "win32" ? shortTemp(home, runtime, task) : undefined;
	if (
		process.platform === "linux" &&
		command === "close" &&
		!lstatSync(join(runtime, "linux-runtime.json"), { throwIfNoEntry: false })
	) {
		throw new Error("没有本次 Linux 会话的运行登记，拒绝创建新会话代替关闭：" + runtime);
	}
	const linux = process.platform === "linux" ? linuxRuntime(runtime, task) : undefined;
	const temp = windowsTemp?.path ?? linux?.path ?? directory(join(runtime, "tmp"));
	const env = Object.fromEntries(
		Object.entries(process.env).filter(([key]) => !/^(?:agent_browser_.*|temp|tmp|tmpdir)$/i.test(key)),
	);
	Object.assign(env, { TEMP: temp, TMP: temp, TMPDIR: temp });
	linux?.prepare(env);
	// Keep upstream's usual IPC location so deep workspaces cannot exceed Unix socket path limits.
	const session = "uab-" + createHash("sha256").update(taskDir).digest("hex").slice(0, 20);
	const [binary, ...prefix] = cliEntry();
	const invoke = (commandArgs, options) =>
		spawnSync(
			binary,
			[
				...prefix,
				"--config",
				config,
				"--session",
				session,
				"--download-path",
				downloads,
				"--screenshot-dir",
				screenshots,
				"--input-mode",
				"human",
				...(windowsTemp?.profile ? ["--profile", windowsTemp.profile] : []),
				...commandArgs,
			],
			{ cwd: taskDir, env, stdio: "inherit", windowsHide: true, ...options },
		);
	if (command === "download" && process.platform === "win32") {
		await downloadOnWindows(invoke, subcommand, downloads, args[2]);
		return;
	}
	const result = invoke(args);
	if (linux?.fresh && (command === "open" || command === "goto") && result.status !== 0) {
		// An unsuccessful first navigation can leave a daemon behind. Never close a reused session here.
		const cleanup =
			result.error?.code === "ENOENT" ? { status: 0 } : invoke(["close"], { timeout: 10000, stdio: "ignore" });
		if (cleanup.status === 0) await linux.close();
		else console.error("首次导航失败且无法确认会话已关闭，保留运行目录：" + runtime);
	}
	if (result.error) throw result.error;
	if (command === "close" && result.status === 0) {
		windowsTemp?.close();
		await linux?.close();
	}
	process.exitCode = result.status ?? 1;
}

try {
	await run();
	if (!process.exitCode) finishOnClose?.();
} catch (error) {
	console.error(error.message);
	process.exitCode = 1;
} finally {
	if (process.exitCode && failedFlag && !lstatSync(failedFlag, { throwIfNoEntry: false }))
		writeFileSync(failedFlag, "", { flag: "wx" });
}
