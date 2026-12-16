import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { loadProcessSnapshot } from "./process-snapshot.mjs";

const [mode, ...args] = process.argv.slice(2);
const protect =
	/^(?:\.git|\.hg|\.svn|\.env(?:\..*)?|\.ssh|\.aws|\.npmrc|\.netrc|\.agent-keep|.+\.(?:sqlite3?|db|pem|key|pfx|kdbx))$/i;
function identity(dir) {
	const st = fs.lstatSync(dir, { bigint: true });
	if (!st.isDirectory() || st.isSymbolicLink() || !st.ino || path.relative(dir, fs.realpathSync.native(dir)))
		throw Error("unsafe-root");
	return [st.dev, st.ino, st.birthtimeNs].join("/");
}
function mountedPaths() {
	if (process.platform === "win32") return new Set();
	if (process.platform !== "linux") throw Error("unsupported-platform");
	const lines = fs.readFileSync("/proc/self/mountinfo", "utf8").trim().split("\n");
	return new Set(
		lines.map((line) => line.split(" ")[4].replace(/\\([0-7]{3})/g, (_, n) => String.fromCharCode(parseInt(n, 8)))),
	);
}
function inspect(dir) {
	const root = identity(dir),
		mounts = mountedPaths();
	const device = root.split("/")[0];
	if (dir === path.parse(dir).root || mounts.has(dir)) throw Error("unsafe-root");
	const stack = [dir],
		blockers = new Set();
	let entries = 0,
		logicalBytes = 0,
		links = 0;
	while (stack.length) {
		const parent = stack.pop();
		for (const item of fs.readdirSync(parent, { withFileTypes: true })) {
			entries++;
			if (protect.test(item.name)) blockers.add("protected-data");
			const file = path.join(parent, item.name);
			if (item.isSymbolicLink()) {
				links++;
				blockers.add("link");
				continue;
			}
			if (mounts.has(file)) {
				blockers.add("mount");
				continue;
			}
			const st = fs.lstatSync(file);
			if (st.isDirectory()) {
				if (String(st.dev) !== device || st.isSymbolicLink()) blockers.add("mount");
				else stack.push(file);
			} else if (st.isFile()) logicalBytes += st.size;
			else blockers.add("special-file");
		}
	}
	if (identity(dir) !== root) throw Error("changed-root");
	return {
		dir,
		entries,
		logicalBytes,
		links,
		large: entries >= 10000 || logicalBytes >= 500 * 1024 * 1024,
		blockers: [...blockers],
	};
}

async function run(command) {
	const parent = fs.realpathSync.native(tmpdir());
	const workspace = fs.mkdtempDisposableSync(path.join(parent, "agent-task-"));
	const dir = workspace.path,
		original = identity(dir);
	const result = { dir, decision: "keep", blockers: [] };
	try {
		const child = spawnSync(command[0], command.slice(1), {
			cwd: dir,
			shell: false,
			windowsHide: true,
			stdio: ["inherit", 2, 2],
			env: { ...process.env, TEMP: dir, TMP: dir, TMPDIR: dir },
		});
		result.exitCode = child.status;
		if (child.error || child.signal || child.status !== 0) {
			result.blockers.push(child.error?.code || child.signal || "command-failed");
			process.exitCode = child.status || 1;
			return;
		}
		if (identity(dir) !== original) throw Error("changed-root");
		Object.assign(result, inspect(dir));
		if (!result.blockers.length) {
			const snap = await loadProcessSnapshot();
			if (snap.observation !== "known") result.blockers.push("usage-unknown");
			else if (
				snap.processes.some(
					(p) =>
						p.pid !== process.pid &&
						[p.cwd, p.commandLine].some(
							(v) => v && v.replaceAll("\\", "/").toLowerCase().includes(dir.replaceAll("\\", "/").toLowerCase()),
						),
				)
			)
				result.blockers.push("active");
		}
		if (result.blockers.length) {
			process.exitCode = 2;
			return;
		}
		if (identity(dir) !== original) throw Error("changed-root");
		workspace.remove();
		if (fs.lstatSync(dir, { throwIfNoEntry: false })) throw Error("remaining");
		result.decision = "removed";
	} catch (error) {
		result.blockers.push(error.code || error.message);
		process.exitCode = 2;
	} finally {
		console.log(JSON.stringify(result));
	}
}

try {
	if (mode === "audit" && args.length === 1 && path.isAbsolute(args[0])) {
		console.log(JSON.stringify({ ...inspect(path.resolve(args[0])), decision: "audit-only" }));
	} else if (mode === "run" && args[0] === "--disposable" && args[1] === "--" && args[2]) {
		await run(args.slice(2));
	} else throw Error("audit <absolute-directory> | run --disposable -- <executable> [args...]");
} catch (error) {
	console.log(JSON.stringify({ decision: "blocked", reason: error.code || error.message }));
	process.exitCode = 2;
}
