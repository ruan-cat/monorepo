import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";

const producers = ["use-agent-browser", "use-other-model"];
const markerName = ".lifecycle.json";
const taskPattern = /^task-\d{8}-[a-z0-9]+(?:-[a-z0-9]+)*-[0-9a-f]{16}$/;
const protectedName =
	/^(?:\.git|\.hg|\.svn|\.env(?:\..*)?|\.ssh|\.aws|\.npmrc|\.netrc|\.agent-keep|\.lifecycle\.pending|.+\.(?:sqlite3?|db|pem|key|pfx|kdbx)(?:-(?:wal|shm|journal))?)$/i;
const day = 86400000;
const defaultDays = { "use-agent-browser": 7, "use-other-model": 30 };
const digest = (value) => createHash("sha256").update(value).digest("hex");
const canonical = (name) => fs.realpathSync.native(name);
const inside = (base, name) => {
	const relative = path.relative(base, name);
	return relative === "" || (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep));
};

function parse(args) {
	const options = {};
	const mode = ["audit", "plan", "apply"].includes(args[0]) ? args.shift() : "audit";
	while (args.length) {
		const flag = args.shift();
		const value = args.shift();
		if (!["--project", "--producer", "--plan"].includes(flag) || !value || options[flag])
			throw Error("invalid-arguments");
		options[flag] = value;
	}
	const project = options["--project"];
	const producer = options["--producer"];
	const approval = options["--plan"];
	if (
		!project ||
		!path.isAbsolute(project) ||
		/(?:^|[\x2f\x5c])\.\.(?:[\x2f\x5c]|$)/.test(project) ||
		(producer && !producers.includes(producer)) ||
		(mode === "apply" ? !/^[0-9a-f]{64}$/.test(approval ?? "") : approval)
	)
		throw Error("invalid-arguments");
	return { mode, project, producer, approval };
}

function git(project, args, allowMissing = false) {
	const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
	const result = spawnSync("git", ["-C", project, ...args], {
		env,
		encoding: "utf8",
		maxBuffer: 16 * 1024 * 1024,
		windowsHide: true,
	});
	if (allowMissing && result.status === 1) return "";
	if (result.status !== 0) throw Error("git-observation-failed");
	return result.stdout;
}

function mountedPaths() {
	if (process.platform === "win32") return new Set();
	if (process.platform !== "linux") throw Error("unsupported-platform");
	return new Set(
		fs
			.readFileSync("/proc/self/mountinfo", "utf8")
			.trim()
			.split("\n")
			.map((line) => line.split(" ")[4].replace(/\\([0-7]{3})/g, (_, n) => String.fromCharCode(parseInt(n, 8)))),
	);
}

function stat(name, mounts, device) {
	const entry = fs.lstatSync(name, { bigint: true });
	if (
		entry.isSymbolicLink() ||
		path.relative(name, canonical(name)) ||
		!entry.ino ||
		(device !== undefined && entry.dev !== device) ||
		mounts.has(name)
	)
		throw Error("link-or-mount");
	if (!(entry.isDirectory() || entry.isFile()) || (entry.isFile() && entry.nlink !== 1n))
		throw Error("special-file-or-hardlink");
	return entry;
}

function time(value) {
	if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value))
		throw Error("invalid-marker");
	const milliseconds = Date.parse(value);
	if (!Number.isFinite(milliseconds) || new Date(milliseconds).toISOString() !== value) throw Error("invalid-marker");
	return milliseconds;
}

function validateMarker(raw, producer, taskId, now) {
	let marker;
	try {
		marker = JSON.parse(raw);
	} catch {
		throw Error("invalid-marker");
	}
	if (
		!marker ||
		Object.keys(marker).sort().join(",") !== "createdAt,expiresAt,finishedAt,producer,schemaVersion,state,taskId" ||
		marker.schemaVersion !== 1 ||
		marker.producer !== producer ||
		marker.taskId !== taskId
	)
		throw Error("invalid-marker");
	const created = time(marker.createdAt);
	if (created > now || marker.createdAt.slice(0, 10).replaceAll("-", "") !== taskId.slice(5, 13))
		throw Error("invalid-marker");
	if (marker.state === "active" && marker.finishedAt === null && marker.expiresAt === null) throw Error("active");
	const finished = time(marker.finishedAt);
	if (finished < created || finished > now) throw Error("invalid-marker");
	if (["failed", "keep"].includes(marker.state) && marker.expiresAt === null) throw Error(marker.state);
	const expires = time(marker.expiresAt);
	const ttl = (expires - finished) / day;
	if (marker.state !== "completed" || ![defaultDays[producer], 90].includes(ttl)) throw Error("invalid-marker");
	if (expires > now) throw Error("not-expired");
	return marker;
}

function signature(entry) {
	return [
		entry.dev,
		entry.ino,
		entry.mode,
		entry.size,
		entry.nlink,
		entry.birthtimeNs,
		entry.mtimeNs,
		entry.ctimeNs,
	].join("/");
}

function inspectTask(project, root, producer, taskId, mounts, device, now, tracked) {
	if (!taskPattern.test(taskId)) throw Error("unmanaged-entry");
	const dir = path.join(root, taskId);
	const relative = path.relative(project, dir).split(path.sep).join("/");
	const compare = process.platform === "win32" ? relative.toLowerCase() : relative;
	if (
		tracked.some((file) => {
			const key = process.platform === "win32" ? file.toLowerCase() : file;
			return key === compare || key.startsWith(compare + "/");
		})
	)
		throw Error("tracked-content");
	if (!git(project, ["check-ignore", "--no-index", "--", relative + "/"], true)) throw Error("not-ignored");
	const top = stat(dir, mounts, device);
	if (!top.isDirectory()) throw Error("not-task-directory");
	const markerPath = path.join(dir, markerName);
	let markerStat;
	try {
		markerStat = stat(markerPath, mounts, device);
	} catch (error) {
		if (error.code === "ENOENT") throw Error("missing-marker");
		throw error;
	}
	if (!markerStat.isFile() || markerStat.size > 4096n) throw Error("invalid-marker");
	const raw = fs.readFileSync(markerPath, "utf8");
	// Never infer ownership of a path in /tmp from a marker, including on a copied project.
	if (producer === "use-agent-browser") {
		const runtime = path.join(dir, "runtime");
		if (fs.lstatSync(runtime, { throwIfNoEntry: false })) {
			if (!stat(runtime, mounts, device).isDirectory()) throw Error("invalid-browser-runtime");
			if (fs.lstatSync(path.join(runtime, "linux-runtime.json"), { throwIfNoEntry: false }))
				throw Error("linux-runtime-present");
			const tmp = path.join(runtime, "tmp");
			if (fs.lstatSync(tmp, { throwIfNoEntry: false })) {
				if (!stat(tmp, mounts, device).isDirectory() || fs.readdirSync(tmp).length) throw Error("browser-temp-residue");
			}
		}
	}
	const marker = validateMarker(raw, producer, taskId, now);
	if (producer === "use-agent-browser") {
		// Preserve the ownership marker while the Windows short-path sidecar exists.
		const sidecar = path.join(root, ".tmp-" + taskId.slice(-16));
		if (fs.lstatSync(sidecar, { throwIfNoEntry: false })) throw Error("browser-short-temp-present");
	}
	if (top.mtimeNs > markerStat.ctimeNs + 100_000_000n) throw Error("changed-after-marker");
	checkUsage({ dir });
	const entries = [];
	let bytes = 0n;
	function visit(name, entry) {
		if (
			name !== dir &&
			name !== markerPath &&
			(entry.mtimeNs > markerStat.mtimeNs || entry.ctimeNs > markerStat.ctimeNs)
		)
			throw Error("changed-after-marker");
		if (entries.length >= 10000 || (bytes += entry.isFile() ? entry.size : 0n) >= 500n * 1024n * 1024n)
			throw Error("large-task");
		entries.push({ name, directory: entry.isDirectory(), signature: signature(entry) });
		if (entry.isDirectory()) {
			for (const child of fs.readdirSync(name).sort()) {
				if (protectedName.test(child) || (child === markerName && name !== dir)) throw Error("protected-data");
				const file = path.join(name, child);
				visit(file, stat(file, mounts, device));
			}
		}
	}
	visit(dir, top);
	if (signature(stat(markerPath, mounts, device)) !== signature(markerStat)) throw Error("changed-marker");
	return {
		dir,
		producer,
		taskId,
		expiresAt: marker.expiresAt,
		entries,
		entriesCount: entries.length - 1,
		logicalBytes: Number(bytes),
		fingerprint: digest(JSON.stringify([raw, entries])),
	};
}

function linuxUsage(task) {
	for (const pid of fs.readdirSync("/proc").filter((name) => /^\d+$/.test(name) && Number(name) !== process.pid)) {
		const proc = path.join("/proc", pid);
		try {
			const owner = fs.statSync(proc).uid;
			if (owner !== process.getuid() && process.getuid() !== 0) continue;
			const links = ["cwd", "root", "exe", ...fs.readdirSync(path.join(proc, "fd")).map((fd) => "fd/" + fd)];
			for (const link of links) {
				try {
					const target = fs.readlinkSync(path.join(proc, link)).replace(/ \(deleted\)$/, "");
					if (path.isAbsolute(target) && inside(task.dir, target)) return "in-use";
				} catch (error) {
					if (error.code !== "ENOENT") throw error;
				}
			}
			const maps = fs.readFileSync(path.join(proc, "maps"), "utf8");
			for (const line of maps.split("\n")) {
				const start = line.indexOf("/");
				if (start >= 0 && inside(task.dir, line.slice(start).replace(/ \(deleted\)$/, ""))) return "in-use";
			}
			const args = fs.readFileSync(path.join(proc, "cmdline"), "utf8");
			if (args.includes(task.dir)) return "in-use";
		} catch (error) {
			if (error.code !== "ENOENT" && error.code !== "ESRCH") return "usage-unknown";
		}
	}
}

const windowsProbe = String.raw`
$ErrorActionPreference = 'Stop'
$dir = $env:PROJECT_ARTIFACTS_PROBE
try {
  foreach ($process in Get-CimInstance Win32_Process) {
    if ($process.ProcessId -eq $PID -or $process.ProcessId -eq [int]$env:PROJECT_ARTIFACTS_PID) { continue }
    if ($process.CommandLine -and $process.CommandLine.Replace('/', '\').IndexOf($dir, [StringComparison]::OrdinalIgnoreCase) -ge 0) {
      Write-Output 'in-use'
      exit
    }
  }
  $drive = [IO.DriveInfo]::new([IO.Path]::GetPathRoot($dir))
  if ($drive.DriveType -ne [IO.DriveType]::Fixed) { Write-Output 'usage-unknown'; exit }
  $ancestor = [IO.Directory]::GetParent($dir)
  while ($ancestor) {
    if ($ancestor.Attributes -band [IO.FileAttributes]::ReparsePoint) { Write-Output 'link-or-mount'; exit }
    $ancestor = $ancestor.Parent
  }
  $stack = New-Object 'System.Collections.Generic.Stack[string]'
  $stack.Push($dir)
  $count = 0
  while ($stack.Count) {
    if (++$count -ge 10000) { Write-Output 'large-task'; exit }
    $item = $stack.Pop()
    $attr = [IO.File]::GetAttributes($item)
    if ($attr -band [IO.FileAttributes]::ReparsePoint) { Write-Output 'link-or-mount'; exit }
    if ($attr -band [IO.FileAttributes]::Directory) {
      foreach ($child in [IO.Directory]::EnumerateFileSystemEntries($item)) { $stack.Push($child) }
    } else {
      $stream = [IO.File]::Open($item, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::None)
      $stream.Dispose()
    }
  }
  Write-Output 'available'
} catch { Write-Output 'usage-unknown' }
`;

function windowsUsage(task) {
	const result = spawnSync("powershell.exe", ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", windowsProbe], {
		encoding: "utf8",
		windowsHide: true,
		timeout: 10000,
		env: { ...process.env, PROJECT_ARTIFACTS_PROBE: task.dir, PROJECT_ARTIFACTS_PID: String(process.pid) },
	});
	const output = result.stdout?.trim();
	return result.status === 0 && ["available", "in-use", "link-or-mount", "usage-unknown", "large-task"].includes(output)
		? output === "available"
			? undefined
			: output
		: "usage-unknown";
}

function checkUsage(task) {
	if (inside(task.dir, canonical(process.cwd()))) throw Error("in-use");
	const blocker = process.platform === "win32" ? windowsUsage(task) : linuxUsage(task);
	if (blocker) throw Error(blocker);
}

function collect(project, selected, onlyTask) {
	const mounts = mountedPaths();
	const projectStat = stat(project, mounts);
	if (!projectStat.isDirectory() || path.relative(project, git(project, ["rev-parse", "--show-toplevel"]).trim()))
		throw Error("project-not-git-root");
	const roots = [];
	const tasks = [];
	for (const producer of selected ? [selected] : producers) {
		const root = path.join(project, "." + producer);
		const candidates = [];
		const record = { producer, root, candidates };
		roots.push(record);
		try {
			const entry = stat(root, mounts, projectStat.dev);
			if (!entry.isDirectory()) throw Error("unsafe-root");
			const ignore = path.join(root, ".gitignore");
			const ignoreEntry = stat(ignore, mounts, projectStat.dev);
			if (!ignoreEntry.isFile() || ignoreEntry.size > 3n || !/^\*(?:\r?\n)?$/.test(fs.readFileSync(ignore, "utf8")))
				throw Error("invalid-root-gitignore");
			const tracked = git(project, ["ls-files", "-z", "--", "." + producer]).split("\0");
			const now = Date.now();
			for (const taskId of onlyTask ? [onlyTask] : fs.readdirSync(root).sort()) {
				if (taskId === ".gitignore") continue;
				try {
					const task = inspectTask(project, root, producer, taskId, mounts, projectStat.dev, now, tracked);
					tasks.push(task);
					candidates.push({
						taskId,
						expiresAt: task.expiresAt,
						fingerprint: task.fingerprint,
						entries: task.entriesCount,
						logicalBytes: task.logicalBytes,
						decision: "eligible",
					});
				} catch (error) {
					candidates.push({ taskId, decision: "keep", blocker: error.code ?? error.message });
				}
			}
		} catch (error) {
			record.blocker = error.code ?? error.message;
		}
	}
	return { tasks, roots };
}

function planId(project, producer, tasks) {
	return tasks.length
		? digest(JSON.stringify([project, producer ?? null, tasks.map((task) => task.fingerprint)]))
		: null;
}

function removeTask(task, mounts) {
	// Work from the verified inventory. Unexpected entries stop rmdir and are never recursively removed.
	const inventory = new Map(task.entries.map((entry) => [entry.name, entry]));
	for (const entry of [...task.entries].reverse()) {
		for (let parent = path.dirname(entry.name); inside(task.dir, parent); parent = path.dirname(parent)) {
			const current = stat(parent, mounts);
			const evidence = inventory.get(parent).signature.split("/");
			if (
				!current.isDirectory() ||
				String(current.dev) !== evidence[0] ||
				String(current.ino) !== evidence[1] ||
				String(current.birthtimeNs) !== evidence[5]
			)
				throw Error("changed-parent");
		}
		const current = stat(entry.name, mounts);
		if (!entry.directory && signature(current) !== entry.signature) throw Error("changed-entry");
		// Removing children changes a directory's times and link count, so check its stable identity.
		const evidence = entry.signature.split("/");
		if (
			entry.directory &&
			(!current.isDirectory() ||
				String(current.dev) !== evidence[0] ||
				String(current.ino) !== evidence[1] ||
				String(current.birthtimeNs) !== evidence[5])
		)
			throw Error("changed-directory");
		if (entry.directory) fs.rmdirSync(entry.name);
		else fs.unlinkSync(entry.name);
	}
}

try {
	const { mode, project, producer, approval } = parse(process.argv.slice(2));
	const { roots, tasks } = collect(project, producer);
	const id = planId(project, producer, tasks);
	if (mode !== "apply") {
		console.log(JSON.stringify({ mode, project, roots, ...(mode === "plan" ? { planId: id } : {}) }, null, 2));
	} else {
		if (approval !== id) throw Error("plan-mismatch");
		const removed = [];
		const errors = [];
		for (const task of tasks) {
			try {
				const current = collect(project, task.producer, task.taskId).tasks[0];
				if (current?.fingerprint !== task.fingerprint) throw Error("task-changed-before-removal");
				removeTask(task, mountedPaths());
				removed.push(task.dir);
			} catch (error) {
				errors.push({ dir: task.dir, error: error.code ?? error.message });
			}
		}
		console.log(JSON.stringify({ mode, project, planId: id, removed, errors }, null, 2));
		if (errors.length) process.exitCode = 1;
	}
} catch (error) {
	console.error(error.code ?? error.message);
	process.exitCode = 1;
}
