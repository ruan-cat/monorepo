import { isGithubBranch, isGithubSha, type Github, type GithubHead, type Repo } from "./github";

export interface CheckpointSource {
	repository: string;
	workflow: string;
	branch: string;
}

export interface StaticCheckpoint {
	sha: string;
	tree: string;
	rules: string;
}

export interface ModelCheckpoint {
	pending: string[];
	completed: string[];
	failed?: string[];
	offlinePermissions?: true;
	heldTree?: string;
	month: string;
	cursor?: string;
	compareBase?: string;
}

export interface CheckpointEntry {
	id: number;
	branch: string;
	baseline?: StaticCheckpoint;
	issues: string[];
	model?: ModelCheckpoint;
}

export interface Checkpoint {
	schemaVersion: 1;
	source: CheckpointSource;
	entries: CheckpointEntry[];
}

type History = "first" | "unchanged" | "comparable" | "rules-changed" | "branch-changed" | "diverged";
type CheckpointResult = { issues: readonly string[] } & ({ failed: true } | { baseline: StaticCheckpoint });

const maxSerializedBytes = 16 * 1024 * 1024;
const maxEntries = 20_000;
const maxModelSamples = 8192;
const codePattern = /^[a-z\d][a-z\d._-]{0,79}$/i;
const digestPattern = /^[a-f\d]{64}$/;

function object(value: unknown): Record<string, unknown> {
	if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("INVALID_CHECKPOINT");
	return value as Record<string, unknown>;
}

function strings(value: unknown, pattern: RegExp, max: number): string[] {
	if (!Array.isArray(value) || value.length > max) throw new Error("INVALID_CHECKPOINT");
	if (!value.every((item) => typeof item === "string" && pattern.test(item))) throw new Error("INVALID_CHECKPOINT");
	return [...new Set(value as string[])];
}

function parseEntry(value: unknown): CheckpointEntry {
	const entry = object(value);
	const { id, branch } = entry;
	if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0 || !isGithubBranch(branch)) {
		throw new Error("INVALID_CHECKPOINT");
	}
	const clean: CheckpointEntry = {
		id,
		branch,
		issues: strings(entry.issues, codePattern, 256),
	};
	if (entry.baseline !== undefined) {
		const { sha, tree, rules } = object(entry.baseline);
		if (!isGithubSha(sha) || !isGithubSha(tree) || typeof rules !== "string" || !codePattern.test(rules)) {
			throw new Error("INVALID_CHECKPOINT");
		}
		clean.baseline = { sha, tree, rules };
	}
	if (entry.model !== undefined) {
		const model = object(entry.model);
		if (typeof model.month !== "string" || !/^\d{4}-(?:0[1-9]|1[0-2])$/.test(model.month)) {
			throw new Error("INVALID_CHECKPOINT");
		}
		clean.model = {
			pending: strings(model.pending, digestPattern, maxModelSamples),
			completed: strings(model.completed, digestPattern, maxModelSamples),
			month: model.month,
		};
		if (model.failed !== undefined) clean.model.failed = strings(model.failed, digestPattern, maxModelSamples);
		if (model.offlinePermissions === true) clean.model.offlinePermissions = true;
		if (isGithubSha(model.heldTree)) clean.model.heldTree = model.heldTree;
		if (model.cursor !== undefined) {
			if (typeof model.cursor !== "string" || !digestPattern.test(model.cursor)) throw new Error("INVALID_CHECKPOINT");
			clean.model.cursor = model.cursor;
		}
		if (model.compareBase !== undefined) {
			if (!isGithubSha(model.compareBase)) throw new Error("INVALID_CHECKPOINT");
			clean.model.compareBase = model.compareBase;
		}
	}
	return clean;
}

/** The caller must first verify the Actions run that supplied the artifact. */
export function parseCheckpoint(value: unknown, source: CheckpointSource): Checkpoint | null {
	try {
		if (typeof value === "string" && Buffer.byteLength(value) > maxSerializedBytes) return null;
		const raw = object(typeof value === "string" ? JSON.parse(value) : value);
		const reported = object(raw.source);
		if (
			reported.repository !== source.repository ||
			reported.workflow !== source.workflow ||
			reported.branch !== source.branch ||
			raw.schemaVersion !== 1 ||
			!Array.isArray(raw.entries) ||
			raw.entries.length > maxEntries
		)
			return null;
		const ids = new Set<number>();
		const entries = raw.entries.map((item) => {
			const entry = parseEntry(item);
			if (ids.has(entry.id)) throw new Error("INVALID_CHECKPOINT");
			ids.add(entry.id);
			return entry;
		});
		return {
			schemaVersion: 1,
			source: {
				repository: source.repository,
				workflow: source.workflow,
				branch: source.branch,
			},
			entries,
		};
	} catch {
		return null;
	}
}

export async function baselineFor(
	github: Pick<Github, "ancestor">,
	repo: Repo,
	head: GithubHead,
	previous: CheckpointEntry | undefined,
	rules: string,
): Promise<{ baseline?: StaticCheckpoint; history: History }> {
	if (repo.private || previous?.id !== repo.id) return { history: "first" };
	if (previous.branch !== head.branch) return { history: "branch-changed" };
	const baseline = previous.baseline;
	if (!baseline) return { history: "first" };
	if (baseline.sha !== head.sha && !(await github.ancestor(repo, baseline.sha, head.sha)))
		return { history: "diverged" };
	if (baseline.rules !== rules) return { baseline, history: "rules-changed" };
	return {
		baseline,
		history: baseline.sha === head.sha ? "unchanged" : "comparable",
	};
}

export function nextCheckpointEntry(
	repo: Repo,
	head: GithubHead,
	previous: CheckpointEntry | undefined,
	result: CheckpointResult,
): CheckpointEntry {
	if (repo.private) throw new Error("CHECKPOINT_REPOSITORY_PRIVATE");
	const sameRepository = previous?.id === repo.id ? previous : undefined;
	const sameBranch = sameRepository?.branch === head.branch ? sameRepository : undefined;
	const entry: CheckpointEntry = {
		id: repo.id,
		branch: head.branch,
		issues: [...result.issues],
	};
	if ("failed" in result) {
		entry.issues.push(...(sameRepository?.issues ?? []));
		if (sameBranch?.baseline) entry.baseline = sameBranch.baseline;
	} else {
		if (result.baseline.sha !== head.sha) throw new Error("CHECKPOINT_COMMIT_MISMATCH");
		entry.baseline = result.baseline;
	}
	if (sameBranch?.model) entry.model = sameBranch.model;
	return parseEntry(entry);
}

export function mergeCheckpoint(
	source: CheckpointSource,
	previous: Checkpoint | null,
	verified: ReadonlyMap<number, Repo>,
	updates: ReadonlyMap<number, CheckpointEntry | null>,
): Checkpoint {
	const trusted = parseCheckpoint(previous, source);
	const byId = new Map(trusted?.entries.map((entry) => [entry.id, entry]));
	const entries: CheckpointEntry[] = [];
	for (const [id, repo] of verified) {
		if (repo.private || repo.id !== id) continue;
		const entry = updates.has(id) ? updates.get(id) : byId.get(id);
		if (entry?.id === id) entries.push(parseEntry(entry));
	}
	entries.sort((left, right) => left.id - right.id);
	return {
		schemaVersion: 1,
		source: {
			repository: source.repository,
			workflow: source.workflow,
			branch: source.branch,
		},
		entries,
	};
}
