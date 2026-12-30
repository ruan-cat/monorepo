import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { GitHubSkillSource, type GitTreeEntry } from "../repositories/github-skill-source.ts";
import { ResourceResolver } from "../services/resource-resolver.ts";
import type { SkillRegistryEntry } from "../services/skill-registry.ts";
import type { SourceSnapshot } from "../services/source-snapshot.ts";

const REPO_ROOT = resolve(process.cwd(), "../..");
const SOURCE_SHA = "a".repeat(40);
const snapshot: SourceSnapshot = {
	owner: "ruan-cat",
	repository: "monorepo",
	ref: "dev",
	sourceCommitSha: SOURCE_SHA,
	pinned: true,
};

function commonToolsSkill(id: string): SkillRegistryEntry {
	return {
		id,
		plugin: "common-tools",
		name: id,
		description: `${id} resource contract fixture`,
		version: "1.0.0",
		entry: `ai-plugins/common-tools/skills/${id}/SKILL.md`,
	};
}

function localSource(extraFiles: Array<{ path: string; content: string }> = [], includeRepositoryFiles = true) {
	const blobs = new Map<string, Uint8Array>();
	const source = new GitHubSkillSource({
		owner: "ruan-cat",
		repository: "monorepo",
		transport: async () => new Response("unused", { status: 500 }),
	});

	const walk = async (directory: string, prefix = ""): Promise<GitTreeEntry[]> => {
		const entries: GitTreeEntry[] = [];
		for (const item of await readdir(directory, { withFileTypes: true })) {
			const relativePath = prefix ? `${prefix}/${item.name}` : item.name;
			const absolutePath = resolve(directory, item.name);
			if (item.isDirectory()) {
				entries.push(...(await walk(absolutePath, relativePath)));
				continue;
			}
			if (!item.isFile()) continue;
			const bytes = await readFile(absolutePath);
			const sha = createHash("sha1").update(relativePath).digest("hex");
			blobs.set(sha, bytes);
			entries.push({ path: relativePath, mode: "100644", type: "blob", sha, size: bytes.byteLength });
		}
		return entries;
	};

	const extraEntries: GitTreeEntry[] = extraFiles.map(({ path, content }) => {
		const bytes = new TextEncoder().encode(content);
		const sha = createHash("sha1").update(path).digest("hex");
		blobs.set(sha, bytes);
		return { path, mode: "100644", type: "blob", sha, size: bytes.byteLength };
	});

	source.listTree = async (skillRoot: string) => [
		...(includeRepositoryFiles ? await walk(resolve(REPO_ROOT, skillRoot)) : []),
		...extraEntries,
	];
	source.readBlob = async (sha: string) => blobs.get(sha) ?? new Uint8Array();
	return source;
}

async function assertReference(skill: SkillRegistryEntry, referencePath: string) {
	const resolver = new ResourceResolver(localSource());
	const listed = await resolver.listResources(skill, snapshot, { prefix: "references/" });
	expect(listed.resources.map((resource) => resource.path)).toContain(referencePath);

	const loaded = await resolver.loadResource(skill, snapshot, { path: referencePath });
	expect(loaded.contentType).toBe("text");
	if (loaded.contentType !== "text") throw new Error("expected text resource");
	const expected = await readFile(
		resolve(REPO_ROOT, skill.entry.slice(0, skill.entry.lastIndexOf("/")), referencePath),
		"utf8",
	);
	expect(loaded.content).toBe(expected);
	expect(loaded.sourceCommitSha).toBe(SOURCE_SHA);
	expect(loaded.uri).toContain(SOURCE_SHA);
}

describe("real Skill resource contracts", () => {
	test("loads git-commit commit-types reference from the checked-out repository", async () => {
		const skill = commonToolsSkill("git-commit");
		await assertReference(skill, "references/commit-types.ts");
	});

	test("loads every pr-ruancat-repo reference independently", async () => {
		const skill = commonToolsSkill("pr-ruancat-repo");
		const referencesDirectory = resolve(REPO_ROOT, skill.entry.slice(0, skill.entry.lastIndexOf("/")), "references");
		const referencePaths = (await readdir(referencesDirectory, { withFileTypes: true }))
			.filter((entry) => entry.isFile())
			.map((entry) => `references/${entry.name}`)
			.sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
		const listed = await new ResourceResolver(localSource()).listResources(skill, snapshot, { prefix: "references/" });
		expect(listed.resources.map((resource) => resource.path)).toEqual(referencePaths);
		for (const referencePath of referencePaths) {
			await assertReference(skill, referencePath);
		}
	});

	test("enumerates an in-memory reference and rejects a path outside the Skill root", async () => {
		const skill = commonToolsSkill("pr-ruancat-repo");
		const extraPath = "references/pr-body.md";
		const extraContent = "# Added only in memory\n";
		const resolver = new ResourceResolver(localSource([{ path: extraPath, content: extraContent }], false));
		const listed = await resolver.listResources(skill, snapshot, { prefix: "references/" });
		expect(listed.resources.map((resource) => resource.path)).toContain(extraPath);

		const loaded = await resolver.loadResource(skill, snapshot, { path: extraPath });
		expect(loaded.contentType).toBe("text");
		if (loaded.contentType !== "text") throw new Error("expected text resource");
		expect(loaded.content).toBe(extraContent);

		await expect(resolver.loadResource(skill, snapshot, { path: "../SKILL.md" })).rejects.toThrow(
			"Resource path must be a raw Skill-root relative POSIX path.",
		);
	});

	test("loads the use-memorix golden-set reference and rejects the removed legacy id", async () => {
		const skill = commonToolsSkill("use-memorix");
		expect(skill.plugin).toBe("common-tools");
		await assertReference(skill, "references/retrieval-and-golden-set.md");
		const formalSkillDirectories = await readdir(resolve(REPO_ROOT, "ai-plugins/common-tools/skills"), {
			withFileTypes: true,
		});
		expect(formalSkillDirectories.some((entry) => entry.name === "init-simple-memorix")).toBe(false);
	});
});
