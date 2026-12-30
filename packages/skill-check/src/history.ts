import { realpath } from "node:fs/promises";
import { posix } from "node:path";
import { isDeepStrictEqual } from "node:util";
import {
	blockedPath,
	distributionRoot,
	git,
	lockEntry,
	parseEntry,
	readLock,
	record,
	registryPath,
	safePath,
	sameContent,
	skillFiles,
	skillPath,
	sourceRoot,
	type Snapshot,
} from "./discover.ts";
import type { Finding } from "./lifecycle.ts";
import { parseQuestions } from "./validate.ts";

const objectId = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;

async function blobs(root: string, ids: string[]): Promise<Map<string, Buffer>> {
	if (!ids.length) return new Map();
	const output = await git(root, ["cat-file", "--batch"], `${ids.join("\n")}\n`);
	const byId = new Map<string, Buffer>();
	let offset = 0;
	for (const id of ids) {
		const headerEnd = output.indexOf(10, offset);
		const match = headerEnd >= offset && /^([a-f0-9]+) blob (\d+)$/.exec(output.toString("ascii", offset, headerEnd));
		if (!match || match[1] !== id) throw new Error("baseline-blob-unavailable");
		const size = Number(match[2]);
		const next = headerEnd + 1 + size;
		if (!Number.isSafeInteger(size) || output[next] !== 10) throw new Error("baseline-blob-unavailable");
		byId.set(id, output.subarray(headerEnd + 1, next));
		offset = next + 1;
	}
	if (offset !== output.length) throw new Error("baseline-blob-unavailable");
	return byId;
}

export async function readBaseline(
	root: string,
	base?: string,
	single?: string,
	distribution = false,
): Promise<{ files?: Snapshot; reason?: string }> {
	if (base !== undefined && /^0+$/.test(base)) return { reason: "baseline-zero" };
	if (base !== undefined && (!base || base.startsWith("-") || /[\0-\x20\x7f]/.test(base)))
		return { reason: "baseline-invalid" };
	if (single !== undefined && single !== "." && !safePath(single)) return { reason: "baseline-invalid-path" };
	try {
		const top = (await git(root, ["rev-parse", "--show-toplevel"])).toString("utf8").replace(/\r?\n$/, "");
		if ((await realpath(top)) !== (await realpath(root))) return { reason: "baseline-wrong-root" };
	} catch (error) {
		return {
			reason: (error as { code?: unknown }).code === 128 ? "baseline-not-a-repository" : "baseline-git-unavailable",
		};
	}
	let commit: string;
	try {
		commit = (await git(root, ["rev-parse", "--verify", "--end-of-options", `${base ?? "HEAD"}^{commit}`]))
			.toString("ascii")
			.trim();
		if (!objectId.test(commit)) return { reason: "baseline-unavailable" };
	} catch {
		if (base === undefined) {
			try {
				const head = (await git(root, ["symbolic-ref", "-q", "HEAD"])).toString("utf8").trim();
				const refs = await git(root, ["for-each-ref", "--count=1", "--format=%(objectname)", head]);
				if (!refs.length) return { reason: "baseline-unborn" };
			} catch {
				return { reason: "baseline-unavailable" };
			}
		}
		return { reason: "baseline-unavailable" };
	}
	try {
		const scope =
			single === "."
				? []
				: single
					? [single, "skills-lock.json"]
					: [".agents/skills", "ai-plugins", "skills-lock.json"];
		const tree = await git(root, ["ls-tree", "-r", "-z", commit, "--", ...scope]);
		const files: Snapshot = new Map();
		const entries = new Map<string, string>();
		const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
		for (const field of utf8.decode(tree).split("\0")) {
			if (!field) continue;
			const tab = field.indexOf("\t");
			const match = /^(100644|100755|120000|160000) (blob|commit) ([a-f0-9]+)$/.exec(field.slice(0, tab));
			const path = field.slice(tab + 1);
			if (!match || !objectId.test(match[3])) throw new Error("baseline-tree-unavailable");
			if (!safePath(path)) {
				if (distribution && distributionRoot(path)) throw new Error("invalid-distribution-path");
				continue;
			}
			if (
				distribution &&
				!single &&
				path.startsWith("ai-plugins/") &&
				path !== registryPath &&
				!path.startsWith(`${registryPath}/`)
			) {
				if (!distributionRoot(path)) continue;
				if (!sourceRoot(path)) {
					files.set(path, null);
					continue;
				}
			}
			if (path.startsWith(`${registryPath}/`)) {
				if (single === undefined) files.set(registryPath, null);
				continue;
			}
			if (path === registryPath) {
				if (single !== undefined) continue;
			} else if (
				path !== "skills-lock.json" &&
				!(single === "." || (single ? path.startsWith(`${single}/`) : sourceRoot(path)))
			)
				continue;
			if (match[1] === "120000" || match[1] === "160000") files.set(path, null);
			else if (match[2] === "blob") entries.set(path, match[3]);
			else throw new Error("baseline-tree-unavailable");
		}
		for (const path of entries.keys()) if (blockedPath(files, path)) entries.delete(path);
		const byId = await blobs(root, [...new Set(entries.values())]);
		for (const [path, id] of entries) files.set(path, byId.get(id)!);
		return { files };
	} catch {
		return { reason: "baseline-tree-unavailable" };
	}
}

function entryParts(header: Record<string, unknown>) {
	const { description, metadata, ...rest } = header;
	if (!record(metadata)) return { description, implementation: metadata === undefined ? rest : { ...rest, metadata } };
	const { version, author, ...metadataRest } = metadata;
	return {
		description,
		version,
		author,
		implementation: Object.keys(metadataRest).length ? { ...rest, metadata: metadataRest } : rest,
	};
}

function ownership(files: Snapshot, root: string) {
	const locked = lockEntry(files, root);
	return locked === undefined ? undefined : { version: readLock(files)?.version, locked };
}

function renamedCopy(
	current: Snapshot,
	old: Snapshot,
	root: string,
	previous: string,
	equivalent: (path: string) => boolean,
): boolean {
	if (current.size !== old.size) return false;
	const from = posix.basename(previous);
	const to = posix.basename(root);
	const entry = current.get("SKILL.md");
	const oldEntry = old.get("SKILL.md");
	if (!entry || !oldEntry) return false;
	const sides = [parseEntry(entry), parseEntry(oldEntry)];
	if (!sides[0] || !sides[1]) return false;
	for (const [path, bytes] of current) {
		const before = old.get(path);
		if (!bytes || !before) return false;
		if (equivalent(path)) continue;
		if (path === "SKILL.md") {
			const [after, original] = sides;
			const { name, ...header } = after.header;
			const { name: originalName, ...originalHeader } = original.header;
			if (
				name === to &&
				originalName === from &&
				after.body === original.body &&
				isDeepStrictEqual(header, originalHeader)
			)
				continue;
		} else if (path === "evals/evals.json" || path === "evals/triggers.json") {
			const after = parseQuestions(bytes);
			const original = parseQuestions(before);
			if (record(after) && record(original)) {
				const { skill_name: name, ...suite } = after;
				const { skill_name: originalName, ...originalSuite } = original;
				if (name === to && originalName === from && isDeepStrictEqual(suite, originalSuite)) continue;
			}
		}
		return false;
	}
	return true;
}

export function compare(files: Snapshot, old: Snapshot, roots: string[], oldRoots: string[]) {
	const previous = new Map<string, string>();
	const changes = new Map<string, string[]>();
	const findings: Finding[] = [];
	const currentRoots = new Set(roots);
	const baselineRoots = new Set(oldRoots);
	const added = roots.filter((path) => !baselineRoots.has(path));
	const removed = oldRoots.filter((path) => !currentRoots.has(path));
	const current = new Map(roots.map((root) => [root, skillFiles(files, root)]));
	const before = new Map(oldRoots.map((root) => [root, skillFiles(old, root)]));
	const equivalent = (root: string, path: string, prior: string) =>
		sameContent(files, skillPath(root, path), old, skillPath(prior, path));
	const matches = new Map(
		added.map((path) => [
			path,
			removed.filter((oldPath) =>
				renamedCopy(current.get(path)!, before.get(oldPath)!, path, oldPath, (file) => equivalent(path, file, oldPath)),
			),
		]),
	);
	for (const root of roots) {
		const pair = matches.get(root) ?? [];
		const renamed =
			pair.length === 1 && [...matches.values()].filter((values) => values.includes(pair[0])).length === 1;
		const prior = baselineRoots.has(root) ? root : renamed ? pair[0] : undefined;
		if (prior === undefined) {
			changes.set(root, [old.has(skillPath(root, "SKILL.md")) ? "ownership" : "new"]);
			continue;
		}
		previous.set(root, prior);
		const categories = new Set<string>();
		const previousFiles = before.get(prior)!;
		const currentFiles = current.get(root)!;
		if (prior !== root || !isDeepStrictEqual(ownership(files, root), ownership(old, prior)))
			categories.add("ownership");
		for (const path of new Set([...previousFiles.keys(), ...currentFiles.keys()])) {
			const original = previousFiles.get(path);
			const latest = currentFiles.get(path);
			if (equivalent(root, path, prior) || renamed) continue;
			if (path === "SKILL.md") {
				const a = original && parseEntry(original);
				const b = latest && parseEntry(latest);
				if (!a || !b) categories.add("implementation");
				else {
					const previousFields = entryParts(a.header);
					const currentFields = entryParts(b.header);
					if (previousFields.description !== currentFields.description) categories.add("description");
					if (!isDeepStrictEqual(previousFields.version, currentFields.version)) categories.add("version");
					if (!isDeepStrictEqual(previousFields.author, currentFields.author)) categories.add("ownership");
					if (a.body !== b.body || !isDeepStrictEqual(previousFields.implementation, currentFields.implementation)) {
						categories.add("implementation");
					}
				}
			} else if (path === "evals/evals.json" || path === "evals/triggers.json") {
				const a = original && parseQuestions(original);
				const b = latest && parseQuestions(latest);
				if (a === undefined || b === undefined || !isDeepStrictEqual(a, b)) {
					categories.add(path === "evals/evals.json" ? "evals" : "triggers");
				}
			} else {
				categories.add(path.startsWith("scripts/") ? "implementation" : "assets");
			}
		}
		changes.set(root, [...categories]);
	}
	const matched = new Set(previous.values());
	for (const path of removed) {
		if (matched.has(path)) continue;
		const code = files.has(skillPath(path, "SKILL.md"))
			? "skill-ownership-changed"
			: added.length
				? "skill-removal-ambiguous"
				: "skill-removed";
		findings.push({ code, severity: "review", path });
	}
	return { previous, changes, findings };
}
