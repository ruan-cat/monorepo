import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { lstat, open, readdir } from "node:fs/promises";
import { join, posix } from "node:path";
import { glob } from "tinyglobby";
import { parseDocument } from "yaml";
import type { Finding } from "./lifecycle.ts";

export type Snapshot = Map<string, Buffer | null>;

const lockPath = "skills-lock.json";
export const registryPath = "ai-plugins/skill-registry.json";
export const distributionRoots = ["common-tools", "dev-skills", "low-frequency-skill"].map(
	(plugin) => `ai-plugins/${plugin}/skills`,
);

export function distributionRoot(path: string) {
	return distributionRoots.find((root) => path === root || path.startsWith(`${root}/`));
}

const markers = new Set(["SKILL.md", "evals/evals.json", "evals/triggers.json"]);
const reserved = /^(?:templates?|examples?|fixtures?|__fixtures__|node_modules)$/i;
type TextPolicy = "text" | "auto";
const worktreePolicies = new WeakMap<Snapshot, Map<string, TextPolicy>>();

export function git(root: string, args: string[], input?: string): Promise<Buffer> {
	const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^GIT_/i.test(name)));
	return new Promise((resolve, reject) => {
		const child = execFile(
			"git",
			["--no-optional-locks", "--literal-pathspecs", ...args],
			{
				cwd: root,
				env: { ...env, GIT_NO_REPLACE_OBJECTS: "1", GIT_NO_LAZY_FETCH: "1" },
				encoding: "buffer",
				maxBuffer: 128 * 1024 * 1024,
				timeout: 30_000,
				windowsHide: true,
			},
			(error, stdout) => (error ? reject(error) : resolve(stdout)),
		);
		if (input !== undefined) {
			child.stdin?.on("error", reject);
			child.stdin?.end(input);
		}
	});
}

export function record(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function safePath(path: string): boolean {
	return !/[\\:\0]/.test(path) && path.split("/").every((part) => part && part !== "." && part !== "..");
}

export function skillPath(root: string, path: string): string {
	return root === "." ? path : `${root}/${path}`;
}

export function sourceRoot(path: string): string | undefined {
	const root = /^(\.agents\/skills\/[^/]+|ai-plugins\/[^/]+\/skills\/[^/]+)(?:\/|$)/.exec(path)?.[1];
	if (root && !root.split("/").some((part) => reserved.test(part))) return root;
}

export function blockedPath(files: Snapshot, path: string): boolean {
	const parts = path.split("/");
	return parts.some((part, index) => {
		const parent = parts.slice(0, index).join("/");
		return (
			part.toLowerCase() === ".git" ||
			part === "node_modules" ||
			(parent !== "" && (files.has(`${parent}/.git`) || files.get(parent) === null))
		);
	});
}

export function skillFiles(files: Snapshot, root: string): Snapshot {
	const prefix = root === "." ? "" : `${root}/`;
	return new Map(
		[...files]
			.filter(
				([path]) =>
					path.startsWith(prefix) &&
					path !== lockPath &&
					path !== registryPath &&
					safePath(path) &&
					!blockedPath(files, path),
			)
			.map(([path, content]) => [path.slice(prefix.length), content]),
	);
}

export function normalizeText(bytes: Buffer): Buffer {
	if (bytes.includes(0) || !bytes.includes("\r\n")) return bytes;
	return Buffer.from(bytes.toString("latin1").replaceAll("\r\n", "\n"), "latin1");
}

function isGitText(bytes: Buffer): boolean {
	let printable = 0;
	let control = 0;
	for (let index = 0; index < bytes.length; index++) {
		const byte = bytes[index];
		if (byte === 0 || (byte === 13 && bytes[++index] !== 10)) return false;
		if (byte === 13 || byte === 10) continue;
		if (byte === 26 && index === bytes.length - 1) break;
		if (byte === 127 || (byte < 32 && byte !== 8 && byte !== 9 && byte !== 12 && byte !== 27)) control++;
		else printable++;
	}
	return Math.floor(printable / 128) >= control;
}

export function sameContent(files: Snapshot, path: string, old: Snapshot, oldPath = path): boolean {
	const left = files.get(path);
	const right = old.get(oldPath);
	if (left === right) return true;
	if (!left || !right) return false;
	if (left.equals(right)) return true;
	const policy = worktreePolicies.get(files)?.get(path);
	if (!policy || (policy === "auto" && (!isGitText(left) || !isGitText(right) || right.includes("\r\n")))) return false;
	return normalizeText(left).equals(normalizeText(right));
}

export function parseEntry(bytes: Buffer): { header: Record<string, unknown>; body: string } | undefined {
	try {
		const content = new TextDecoder("utf-8", { fatal: true }).decode(bytes).replaceAll("\r\n", "\n");
		const lines = content.split("\n");
		const end = lines.indexOf("---", 1);
		if (lines[0] !== "---" || end < 0) return;
		const document = parseDocument(lines.slice(1, end).join("\n"), { strict: true, uniqueKeys: true });
		if (document.errors.length || document.warnings.length) return;
		const header: unknown = document.toJS({ maxAliasCount: 0 });
		if (record(header)) return { header, body: lines.slice(end + 1).join("\n") };
	} catch {
		return;
	}
}

export function readLock(files: Snapshot): Record<string, unknown> | undefined {
	try {
		const bytes = files.get(lockPath);
		if (!bytes) return;
		const parsed: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
		if (record(parsed) && record(parsed.skills) && (parsed.version === 1 || parsed.version === 2)) return parsed;
	} catch {
		return;
	}
}

export function lockEntry(files: Snapshot, root: string): unknown {
	if (!root.startsWith(".agents/skills/")) return;
	const skills = readLock(files)?.skills;
	const name = posix.basename(root);
	if (record(skills) && Object.hasOwn(skills, name)) return skills[name];
}

function installedHash(files: Snapshot, root: string, version: number, onlyEntry: boolean): string | undefined {
	const assets = [...skillFiles(files, root)].filter(([path]) => {
		if (version === 1) return true;
		if (onlyEntry) return path === "SKILL.md";
		return !path.split("/").some((part) => /^(?:metadata\.json|__pycache__|__pypackages__)$/.test(part));
	});
	assets.sort(([a], [b]) => (version === 1 ? a.localeCompare(b) : Buffer.compare(Buffer.from(a), Buffer.from(b))));
	const hash = createHash("sha256");
	for (const [path, bytes] of assets) {
		if (!bytes) return;
		const content = version === 2 ? normalizeText(bytes) : bytes;
		hash.update(path);
		if (version === 2) hash.update(`\0${content.length}\0`);
		hash.update(content);
	}
	return hash.digest("hex");
}

export function discover(
	files: Snapshot,
	single?: string,
	distribution = false,
): { roots: string[]; findings: Finding[] } {
	const candidates = new Set<string>();
	const roots: string[] = [];
	const findings: Finding[] = [];
	for (const [path, bytes] of files) {
		if (!safePath(path) || blockedPath(files, path)) continue;
		const official = distribution && !single && path.startsWith("ai-plugins/");
		if (official && !distributionRoot(path)) continue;
		const root = single ?? sourceRoot(path);
		if (official && root) candidates.add(root);
		if (root === undefined || root.split("/").some((part) => reserved.test(part))) continue;
		const marker = root === "." ? path : path.slice(root.length + 1);
		if (path !== skillPath(root, marker) || !markers.has(marker)) continue;
		if (bytes || marker !== "SKILL.md") candidates.add(root);
	}
	const lock = readLock(files);
	if (files.has(lockPath) && !lock) findings.push({ code: "ownership-unknown", severity: "review", path: lockPath });
	for (const path of [...candidates].sort()) {
		const entry = lockEntry(files, path);
		if (entry !== undefined) {
			const expected =
				record(entry) &&
				typeof entry.source === "string" &&
				entry.source.trim() &&
				typeof entry.computedHash === "string" &&
				/^[0-9a-f]{64}$/.test(entry.computedHash)
					? entry.computedHash
					: undefined;
			const hash =
				expected && lock && record(entry)
					? installedHash(files, path, Number(lock.version), entry.computedHashScope === "skill-file")
					: undefined;
			if (hash && hash === expected) {
				findings.push({ code: "installed-copy", severity: "review", path });
				continue;
			}
			const localQuestions = files.get(`${path}/evals/evals.json`) || files.get(`${path}/evals/triggers.json`);
			findings.push({
				code: hash && localQuestions ? "customized-dependency" : "ownership-unknown",
				severity: "review",
				path,
			});
		}
		roots.push(path);
	}
	return { roots, findings };
}

async function pathInfo(path: string) {
	try {
		return await lstat(path);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
	}
}

async function readRegular(path: string): Promise<Buffer | null> {
	if (!(await pathInfo(path))?.isFile()) return null;
	const file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
	try {
		return (await file.stat()).isFile() ? await file.readFile() : null;
	} finally {
		await file.close();
	}
}

async function collect(root: string, directory: string, relative: string, files: Snapshot): Promise<void> {
	const entries = await readdir(directory, { withFileTypes: true });
	if (directory !== root && entries.some(({ name }) => name.toLowerCase() === ".git")) return;
	for (const entry of entries) {
		const path = skillPath(relative, entry.name);
		if (path === registryPath) continue;
		if (entry.name.toLowerCase() === ".git" || entry.name === "node_modules" || !safePath(path)) continue;
		const absolute = join(directory, entry.name);
		if (entry.isDirectory()) await collect(root, absolute, path, files);
		else files.set(path, entry.isFile() ? await readRegular(absolute) : null);
	}
}

async function readTextPolicies(root: string, files: Snapshot): Promise<void> {
	const paths = [...files].filter(([, bytes]) => bytes).map(([path]) => path);
	if (!paths.length || !(await pathInfo(join(root, ".git")))) return;
	const [attributes, config] = await Promise.all([
		git(root, ["check-attr", "-z", "--stdin", "text", "eol"], `${paths.join("\0")}\0`),
		git(root, ["config", "--get", "core.autocrlf"]).catch((error: { code?: unknown }) => {
			if (error.code === 1) return Buffer.alloc(0);
			throw error;
		}),
	]);
	const fields = attributes.toString("utf8").split("\0");
	const auto = /^(?:true|yes|on|1|input)$/i.test(config.toString("utf8").trim());
	const policies = new Map<string, TextPolicy>();
	for (let index = 0; index < fields.length - 1; index += 6) {
		const [path, attribute, text, eolPath, eolAttribute, eol] = fields.slice(index, index + 6);
		if (path !== eolPath || attribute !== "text" || eolAttribute !== "eol") throw new Error("invalid-git-attributes");
		if (text === "unset") continue;
		if (text === "set" || (text === "unspecified" && (eol === "lf" || eol === "crlf"))) policies.set(path, "text");
		else if (text === "auto" || auto) policies.set(path, "auto");
	}
	worktreePolicies.set(files, policies);
}

export async function readWorktree(root: string, single?: string, distribution = false): Promise<Snapshot> {
	if (single !== undefined && single !== "." && !safePath(single)) throw new Error("invalid-skill-path");
	const files: Snapshot = new Map();
	const lock = join(root, lockPath);
	if (await pathInfo(lock)) files.set(lockPath, await readRegular(lock));
	const patterns = [".agents/skills/*"];
	if (single === undefined) {
		const plugins = join(root, "ai-plugins");
		if ((await pathInfo(plugins))?.isDirectory() && !(await pathInfo(join(plugins, ".git")))) {
			if (distribution) {
				for (const path of distributionRoots) {
					const plugin = join(root, posix.dirname(path));
					const directory = join(root, path);
					if (!(await pathInfo(plugin))?.isDirectory() || (await pathInfo(join(plugin, ".git")))) continue;
					if (!(await pathInfo(directory))?.isDirectory() || (await pathInfo(join(directory, ".git")))) continue;
					for (const item of await readdir(directory, { withFileTypes: true })) {
						if (!safePath(item.name)) throw new Error("invalid-distribution-path");
						const candidate = skillPath(path, item.name);
						if (
							!item.isDirectory() ||
							reserved.test(item.name) ||
							(await pathInfo(join(directory, item.name, ".git")))
						) {
							files.set(candidate, null);
							continue;
						}
						const before = files.size;
						await collect(root, join(directory, item.name), candidate, files);
						if (files.size === before) files.set(candidate, null);
					}
				}
			} else patterns.push("ai-plugins/*/skills/*");
			const registry = join(root, registryPath);
			if (await pathInfo(registry)) files.set(registryPath, await readRegular(registry));
		}
	}
	const candidates =
		single === undefined
			? await glob(patterns, {
					cwd: root,
					ignore: [registryPath],
					dot: true,
					onlyDirectories: true,
					followSymbolicLinks: false,
					expandDirectories: false,
				})
			: [single];
	for (const candidate of candidates.sort()) {
		const path = candidate.replace(/\/$/, "");
		if (path !== "." && (!safePath(path) || path.split("/").some((part) => reserved.test(part)))) continue;
		let directory = root;
		let inProject = true;
		for (const part of path === "." ? [] : path.split("/")) {
			directory = join(directory, part);
			if (!(await pathInfo(directory))?.isDirectory() || (await pathInfo(join(directory, ".git")))) {
				inProject = false;
				break;
			}
		}
		if (!inProject) continue;
		const entry = await pathInfo(join(directory, "SKILL.md"));
		const evalDirectory = await pathInfo(join(directory, "evals"));
		const hasQuestions =
			evalDirectory?.isDirectory() &&
			((await pathInfo(join(directory, "evals", "evals.json"))) ||
				(await pathInfo(join(directory, "evals", "triggers.json"))));
		if (entry || hasQuestions) {
			await collect(root, directory, path, files);
		}
	}
	await readTextPolicies(root, files);
	return files;
}
