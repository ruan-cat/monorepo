import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const producer = basename(dirname(dirname(fileURLToPath(import.meta.url))));
const defaultDays = { "use-agent-browser": 7, "use-other-model": 30 };
const dayMs = 86400000;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const taskPattern = /^task-\d{8}-[a-z0-9]+(?:-[a-z0-9]+)*-[a-f0-9]{16}$/;

function verifyPath(path, kind) {
	const stat = lstatSync(path);
	const matches = kind === "directory" ? stat.isDirectory() : stat.isFile() && stat.nlink === 1;
	if (!matches || stat.isSymbolicLink() || relative(path, realpathSync(path)) !== "") {
		throw new Error("Unexpected or redirected path: " + path);
	}
}

function git(project, ...args) {
	const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
	return execFileSync("git", ["-C", project, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env });
}

function verifyIgnored(project, dir) {
	const path = relative(project, dir).replaceAll("\\", "/");
	if (git(project, "ls-files", "-z", "--", path) !== "") throw new Error("Tracked task data: " + path);
	const probe = path + "/.lifecycle.json";
	for (const target of [path + "/", probe]) {
		git(project, "check-ignore", "--quiet", "--", target);
	}
}

function ensureRoot(project, create) {
	const root = join(project, "." + producer);
	const ignore = join(root, ".gitignore");
	if (create) {
		let created = false;
		try {
			mkdirSync(root);
			created = true;
		} catch (error) {
			if (error.code !== "EEXIST") throw error;
		}
		verifyPath(root, "directory");
		if (created) writeFileSync(ignore, "*\n", { flag: "wx" });
	}
	verifyPath(root, "directory");
	verifyPath(ignore, "file");
	if (!/^\*(?:\r?\n)?$/.test(readFileSync(ignore, "utf8"))) throw new Error("Expected a single * line in " + ignore);
	const path = relative(project, root).replaceAll("\\", "/");
	if (git(project, "ls-files", "-z", "--", path) !== "") throw new Error("Tracked producer data: " + path);
	return root;
}

function serialize(marker) {
	return JSON.stringify(marker, null, 2) + "\n";
}

function createTask(project, slug) {
	const root = ensureRoot(project, true);
	const createdAt = new Date().toISOString();
	const date = createdAt.slice(0, 10).replaceAll("-", "");
	const taskId = ["task", date, slug, randomBytes(8).toString("hex")].join("-");
	const dir = join(root, taskId);
	verifyIgnored(project, dir);
	mkdirSync(dir);
	verifyPath(dir, "directory");
	const marker = { schemaVersion: 1, producer, taskId, state: "active", createdAt, finishedAt: null, expiresAt: null };
	writeFileSync(join(dir, ".lifecycle.json"), serialize(marker), { flag: "wx" });
	return { dir, ...marker };
}

function readActiveMarker(path, taskId) {
	verifyPath(path, "file");
	const marker = JSON.parse(readFileSync(path, "utf8"));
	const keys = ["schemaVersion", "producer", "taskId", "state", "createdAt", "finishedAt", "expiresAt"];
	if (
		!marker ||
		Object.keys(marker).length !== keys.length ||
		!keys.every((key) => Object.hasOwn(marker, key)) ||
		marker.schemaVersion !== 1 ||
		marker.producer !== producer ||
		marker.taskId !== taskId ||
		marker.state !== "active" ||
		marker.finishedAt !== null ||
		marker.expiresAt !== null ||
		typeof marker.createdAt !== "string" ||
		new Date(marker.createdAt).toISOString() !== marker.createdAt ||
		!taskId.startsWith("task-" + marker.createdAt.slice(0, 10).replaceAll("-", "") + "-")
	) {
		throw new Error("Expected a matching active lifecycle marker: " + path);
	}
	return marker;
}

function finishTask(project, taskId, state, days) {
	const root = ensureRoot(project, false);
	const dir = join(root, taskId);
	const markerPath = join(dir, ".lifecycle.json");
	const pendingPath = join(dir, ".lifecycle.pending");
	verifyPath(dir, "directory");
	verifyIgnored(project, dir);
	readActiveMarker(markerPath, taskId);
	// An exclusive sibling file serializes finishes and keeps interrupted writes away
	// from the published marker. A stale pending file blocks further writes.
	writeFileSync(pendingPath, "", { flag: "wx" });
	try {
		const marker = readActiveMarker(markerPath, taskId);
		const now = new Date();
		if (now < new Date(marker.createdAt)) throw new Error("Finish time precedes task creation");
		marker.state = state;
		marker.finishedAt = now.toISOString();
		marker.expiresAt = state === "completed" ? new Date(now.getTime() + days * dayMs).toISOString() : null;
		verifyPath(root, "directory");
		verifyPath(dir, "directory");
		verifyPath(pendingPath, "file");
		writeFileSync(pendingPath, serialize(marker), { flag: "r+" });
		renameSync(pendingPath, markerPath);
		return { dir, ...marker };
	} catch (error) {
		verifyPath(root, "directory");
		verifyPath(dir, "directory");
		verifyPath(pendingPath, "file");
		unlinkSync(pendingPath);
		throw error;
	}
}

function run() {
	if (!Object.hasOwn(defaultDays, producer)) throw new Error("Unsupported skill installation path");
	const [command, ...args] = process.argv.slice(2);
	const definitions = {
		create: { project: { type: "string" }, slug: { type: "string" } },
		finish: {
			project: { type: "string" },
			task: { type: "string" },
			state: { type: "string" },
			days: { type: "string" },
		},
	};
	if (!Object.hasOwn(definitions, command)) throw new Error("Expected create or finish");
	const { values, tokens } = parseArgs({ args, options: definitions[command], tokens: true });
	if (new Set(tokens.map((token) => token.name)).size !== tokens.length) throw new Error("Duplicate option");
	if (!values.project) throw new Error("Expected --project <git root>");
	const project = resolve(values.project);
	verifyPath(project, "directory");
	if (relative(project, realpathSync(git(project, "rev-parse", "--show-toplevel").trimEnd())) !== "") {
		throw new Error("--project must be the Git root");
	}

	if (command === "create") {
		if (!values.slug || values.slug.length > 80 || !slugPattern.test(values.slug)) throw new Error("Invalid --slug");
		return createTask(project, values.slug);
	}
	if (!values.task || !taskPattern.test(values.task)) throw new Error("Invalid --task");
	if (!["completed", "failed", "keep"].includes(values.state)) throw new Error("Invalid --state");
	if (
		values.days !== undefined &&
		(values.state !== "completed" || ![String(defaultDays[producer]), "90"].includes(values.days))
	) {
		throw new Error("--days must be the producer default or 90, and is only valid for completed tasks");
	}
	return finishTask(project, values.task, values.state, Number(values.days ?? defaultDays[producer]));
}

try {
	console.log(JSON.stringify(run()));
} catch (error) {
	console.error(error.message);
	process.exitCode = 1;
}
