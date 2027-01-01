import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
	existsSync,
	lstatSync,
	mkdirSync,
	readFileSync,
	realpathSync,
	renameSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const producer = basename(dirname(dirname(fileURLToPath(import.meta.url))));
const defaultDays = { "use-agent-browser": 7, "use-other-model": 30 };
const dayMs = 86400000;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const taskPattern = /^task-\d{8}-[a-z0-9]+(?:-[a-z0-9]+)*-[a-f0-9]{16}$/;

export function verifyPath(path, kind) {
	const stat = lstatSync(path);
	const matches = kind === "directory" ? stat.isDirectory() : stat.isFile() && stat.nlink === 1;
	if (!matches || stat.isSymbolicLink() || relative(path, realpathSync(path)) !== "") {
		throw new Error("Unexpected or redirected path: " + path);
	}
}

export function git(project, ...args) {
	const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
	return execFileSync("git", ["-C", project, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env });
}

export function evidenceRoot(project) {
	const input = resolve(project);
	verifyPath(input, "directory");
	if (git(input, "rev-parse", "--is-bare-repository").trimEnd() !== "false") {
		throw new Error("A non-bare Git checkout is required");
	}
	const top = resolve(git(input, "rev-parse", "--show-toplevel").trimEnd());
	if (relative(input, top) !== "") throw new Error("--project must be the Git root");
	const records = git(input, "worktree", "list", "--porcelain", "-z").split("\0\0").filter(Boolean);
	const entries = records.map((record) => record.split("\0"));
	if (!entries.length || entries[0].includes("bare") || entries[0].includes("prunable")) {
		throw new Error("Cannot identify a non-bare main checkout");
	}
	const paths = entries.map((entry) => {
		if (!entry[0].startsWith("worktree ")) throw new Error("Unexpected Git worktree listing");
		return resolve(entry[0].slice("worktree ".length));
	});
	if (paths.filter((path) => relative(path, input) === "").length !== 1) {
		throw new Error("The project is not a registered Git worktree");
	}
	const main = paths[0];
	verifyPath(main, "directory");
	const mainGit = join(main, ".git");
	verifyPath(mainGit, "directory");
	const common = resolve(git(input, "rev-parse", "--path-format=absolute", "--git-common-dir").trimEnd());
	verifyPath(common, "directory");
	if (relative(input, main)) {
		const admin = resolve(git(input, "rev-parse", "--absolute-git-dir").trimEnd());
		const backlink = join(admin, "gitdir");
		verifyPath(admin, "directory");
		verifyPath(backlink, "file");
		verifyPath(join(input, ".git"), "file");
		if (
			relative(join(common, "worktrees"), dirname(admin)) ||
			relative(join(input, ".git"), resolve(admin, readFileSync(backlink, "utf8").trimEnd()))
		) {
			throw new Error("Linked checkout registration mismatch");
		}
	}
	const mainTop = resolve(git(main, "rev-parse", "--show-toplevel").trimEnd());
	const mainGitDir = resolve(git(main, "rev-parse", "--absolute-git-dir").trimEnd());
	const mainCommon = resolve(git(main, "rev-parse", "--path-format=absolute", "--git-common-dir").trimEnd());
	if (
		relative(main, mainTop) !== "" ||
		relative(mainGit, common) !== "" ||
		relative(common, mainGitDir) !== "" ||
		relative(common, mainCommon) !== ""
	) {
		throw new Error("The main checkout does not match the Git common directory");
	}
	return main;
}

export function verifyIgnored(project, dir) {
	const path = relative(project, dir).replaceAll("\\", "/");
	if (git(project, "ls-files", "-z", "--", path) !== "") throw new Error("Tracked task data: " + path);
	const probe = path + "/.lifecycle.json";
	for (const target of [path + "/", probe]) {
		git(project, "check-ignore", "--quiet", "--", target);
	}
}

export function ensureRoot(project, create) {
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

function locateTask(project, main, taskId) {
	const projects = relative(project, main) === "" ? [main] : [project, main];
	const matches = projects.filter((candidate) => {
		const root = join(candidate, "." + producer);
		if (!lstatSync(root, { throwIfNoEntry: false })) return false;
		ensureRoot(candidate, false);
		return Boolean(lstatSync(join(root, taskId), { throwIfNoEntry: false }));
	});
	if (matches.length !== 1) throw new Error("Expected exactly one task location for " + taskId);
	return matches[0];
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
	const main = evidenceRoot(project);
	const linked = relative(project, main) !== "";

	if (command === "create") {
		if (!values.slug || values.slug.length > 80 || !slugPattern.test(values.slug)) throw new Error("Invalid --slug");
		return { ...(linked ? { project: main } : {}), ...createTask(main, values.slug) };
	}
	if (!values.task || !taskPattern.test(values.task)) throw new Error("Invalid --task");
	if (!["completed", "failed", "keep"].includes(values.state)) throw new Error("Invalid --state");
	if (
		values.days !== undefined &&
		(values.state !== "completed" || ![String(defaultDays[producer]), "90"].includes(values.days))
	) {
		throw new Error("--days must be the producer default or 90, and is only valid for completed tasks");
	}
	const location = locateTask(project, main, values.task);
	return {
		...(linked ? { project: location } : {}),
		...finishTask(location, values.task, values.state, Number(values.days ?? defaultDays[producer])),
	};
}

if (
	process.argv[1] &&
	existsSync(process.argv[1]) &&
	relative(realpathSync(process.argv[1]), fileURLToPath(import.meta.url)) === ""
) {
	try {
		console.log(JSON.stringify(run()));
	} catch (error) {
		console.error(error.message);
		process.exitCode = 1;
	}
}
