// Move a reviewed, completed evidence directory as a unit. Never copy/delete across devices.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, renameSync, rmdirSync, unlinkSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { ensureRoot, evidenceRoot, git, taskPattern, verifyIgnored } from "./artifact-marker.mjs";
import { inspectEvidence } from "../../cleanup-agent-resources/scripts/project-artifacts.mjs";

const hash = (value) => createHash("sha256").update(value).digest("hex");
const exists = (file) => !!lstatSync(file, { throwIfNoEntry: false });
function check(ok, reason) {
	if (!ok) throw Error(reason);
}

function inventory(base, task) {
	const { dir, entries, entriesCount, logicalBytes, expiresAt } = inspectEvidence(base, task);
	const rows = entries.map(({ name, directory, signature }) => {
		const stat = lstatSync(name, { bigint: true });
		// Moving a directory may change its ctime. Bind the same inode and all child contents.
		const identity = name === dir ? [stat.dev, stat.ino, stat.mode, stat.mtimeNs].join("/") : signature;
		return [relative(dir, name), identity, directory ? null : hash(readFileSync(name))];
	});
	return { expiresAt, entries: entriesCount, bytes: logicalBytes, digest: hash(JSON.stringify(rows)) };
}

function run() {
	const { values, tokens } = parseArgs({
		options: { project: { type: "string" }, task: { type: "string" }, apply: { type: "string" } },
		tokens: true,
	});
	const { project, task, apply } = values;
	check(
		tokens.length === Object.keys(values).length && project && isAbsolute(project) && task && taskPattern.test(task),
		"expected --project <linked root> --task <id> [--apply <planId>]",
	);
	const linked = resolve(project),
		main = evidenceRoot(linked);
	check(relative(main, linked) !== "", "requires-linked-checkout");
	const from = join(linked, ".use-other-model"),
		to = join(main, ".use-other-model");
	const source = join(from, task),
		destination = join(to, task);
	const checkRoot = (path, base) => {
		if (exists(path)) ensureRoot(base, false);
		else check(!git(base, "ls-files", "-z", "--", ".use-other-model"), "tracked-root");
	};
	checkRoot(from, linked);
	checkRoot(to, main);
	const moved = !exists(source);
	check(!moved || (apply && exists(destination)), "source-not-found");
	check(moved || !exists(destination), "destination-exists");
	const inspect = (dir, base) => {
		verifyIgnored(base, dir);
		const details = inventory(base, task);
		const planId = hash(JSON.stringify([linked, main, task, details]));
		return { source, destination, task, planId, ...details };
	};
	const plan = moved ? inspect(destination, main) : inspect(source, linked);
	if (apply === undefined) return { status: "PREVIEW", ...plan };
	check(apply === plan.planId, "plan-mismatch");
	if (!moved) {
		ensureRoot(main, true);
		verifyIgnored(main, destination);
		check(
			evidenceRoot(linked) === main && ensureRoot(linked, false) === from && ensureRoot(main, false) === to,
			"project-changed",
		);
		check(inspect(source, linked).planId === apply && !exists(destination), "task-or-destination-changed");
		renameSync(source, destination);
	}
	check(!exists(source) && inspect(destination, main).planId === apply, "moved-but-verification-failed");
	// Never recurse into the producer root. Keep other tasks and every unknown entry in place.
	if (!moved && exists(from)) {
		ensureRoot(linked, false);
		if (readdirSync(from).join() === ".gitignore") {
			unlinkSync(join(from, ".gitignore"));
			rmdirSync(from);
		}
	}
	return { status: moved ? "ALREADY_MOVED" : "MOVED", ...plan, sourceRootRetained: exists(from) };
}

try {
	console.log(JSON.stringify(run()));
} catch (err) {
	console.error(JSON.stringify({ status: "BLOCKED", reason: err.code ?? err.message }));
	process.exitCode = 1;
}
