import { describe, expect, test } from "vitest";
import { querySkills } from "../repositories/github-skills-query.ts";

const SHA_A = "a".repeat(40);
const SHA_B = "b".repeat(40);
const skillText = `---\nname: foo\ndescription: Test\nmetadata:\n  version: "1.0.0"\n---\n`;

type QueryRequest = (query: string, variables: Record<string, string>) => Promise<unknown>;

function trackedRequest(response: unknown): {
	request: QueryRequest;
	calls: Array<{ query: string; variables: Record<string, string> }>;
} {
	const calls: Array<{ query: string; variables: Record<string, string> }> = [];
	const request: QueryRequest = async (query, variables) => {
		calls.push({ query, variables });
		return response;
	};
	return { request, calls };
}

function skillEntry(name = "foo", overrides: Record<string, unknown> = {}) {
	const mode = overrides.mode ?? 33188;
	const isTruncated = overrides.isTruncated ?? false;
	const isBinary = overrides.isBinary ?? false;
	return {
		name,
		type: "tree",
		object: {
			entries: [
				{
					name: "SKILL.md",
					mode,
					type: "blob",
					object: { text: skillText, isTruncated, isBinary },
				},
			],
		},
	};
}

function listingCommit(overrides: Record<string, unknown> = {}) {
	return {
		oid: SHA_A,
		d0: { object: { entries: [skillEntry()] } },
		d1: { object: { entries: [] } },
		d2: { object: { entries: [] } },
		...overrides,
	};
}

function listingResponse(commit: Record<string, unknown> = listingCommit()) {
	return { repository: { ref: { target: commit } } };
}

function pinnedResponse(commit = listingCommit()) {
	return { repository: { object: commit } };
}

function idResponse(overrides: Record<string, unknown> = {}) {
	return listingResponse({
		...listingCommit(),
		d0: skillEntry().object.entries[0],
		d1: null,
		d2: null,
		r0: { type: "tree" },
		r1: { type: "tree" },
		r2: { type: "tree" },
		...overrides,
	});
}

describe("querySkills", () => {
	test("lists skills from all roots with one request", async () => {
		const { request, calls } = trackedRequest(listingResponse());

		const result = await querySkills(request, "dev");

		expect(calls).toHaveLength(1);
		expect(calls[0].query).toContain("$ref:String!");
		expect(calls[0].query).toContain("... on Commit");
		for (const root of [
			"ai-plugins/common-tools/skills",
			"ai-plugins/dev-skills/skills",
			"ai-plugins/low-frequency-skill/skills",
		])
			expect(calls[0].query).toContain(root);
		expect(calls[0].variables.ref).toBe("refs/heads/dev");
		expect(result).toEqual({
			sourceCommitSha: SHA_A,
			files: [
				{
					id: "foo",
					plugin: "common-tools",
					entry: "ai-plugins/common-tools/skills/foo/SKILL.md",
					content: skillText,
				},
			],
		});
	});

	test("reads a pinned commit and returns its SHA", async () => {
		const { request, calls } = trackedRequest(pinnedResponse(listingCommit({ oid: SHA_B })));

		const result = await querySkills(request, "dev", undefined, SHA_B);

		expect(calls).toHaveLength(1);
		expect(calls[0].query).toContain("object(expression:$ref)");
		expect(result.sourceCommitSha).toBe(SHA_B);
	});

	test("resolves an unambiguous abbreviated SHA to the full commit", async () => {
		const { request } = trackedRequest(pinnedResponse());
		expect((await querySkills(request, "dev", undefined, SHA_A.slice(0, 8))).sourceCommitSha).toBe(SHA_A);
	});
	test("rejects a missing skills root", async () => {
		const { request } = trackedRequest(listingResponse(listingCommit({ d1: null })));

		await expect(querySkills(request, "dev")).rejects.toThrow();
	});

	test("rejects duplicate skill IDs across roots", async () => {
		const { request } = trackedRequest(listingResponse(listingCommit({ d1: { object: { entries: [skillEntry()] } } })));

		await expect(querySkills(request, "dev")).rejects.toThrow();
	});

	test.each([
		["truncated", { isTruncated: true }],
		["binary", { isBinary: true }],
		["non-regular mode", { mode: 33188 + 4096 }],
	])("rejects a %s entry", async (_label, entryOverrides) => {
		const invalidEntry = skillEntry("foo", entryOverrides);
		const { request } = trackedRequest(listingResponse(listingCommit({ d0: { object: { entries: [invalidEntry] } } })));

		await expect(querySkills(request, "dev")).rejects.toThrow();
	});

	test.each(["../foo", "foo/bar", "", ".", "foo?bar"])(
		"rejects invalid skill ID %j without a request",
		async (skillId) => {
			const { request, calls } = trackedRequest(idResponse());

			await expect(querySkills(request, "dev", skillId)).rejects.toThrow();
			expect(calls).toHaveLength(0);
		},
	);

	test("accepts a unique skill candidate in a verified root", async () => {
		const { request, calls } = trackedRequest(idResponse());

		const result = await querySkills(request, "dev", "foo");

		expect(calls).toHaveLength(1);
		expect(calls[0].variables.ref).toBe("refs/heads/dev");
		expect(calls[0].variables.path0).toBe("ai-plugins/common-tools/skills/foo/SKILL.md");
		expect(calls[0].variables.path1).toBe("ai-plugins/dev-skills/skills/foo/SKILL.md");
		expect(calls[0].variables.path2).toBe("ai-plugins/low-frequency-skill/skills/foo/SKILL.md");
		expect(result.sourceCommitSha).toBe(SHA_A);
		expect(result.files).toHaveLength(1);
		expect(result.files[0]).toMatchObject({ id: "foo", content: skillText });
	});

	test("rejects a missing root in an ID lookup", async () => {
		const { request } = trackedRequest(idResponse({ r0: null }));

		await expect(querySkills(request, "dev", "foo")).rejects.toThrow();
	});

	test("rejects duplicate ID candidates across roots", async () => {
		const { request } = trackedRequest(idResponse({ d1: skillEntry().object.entries[0] }));

		await expect(querySkills(request, "dev", "foo")).rejects.toThrow();
	});

	test("rejects a pinned response whose commit SHA differs from the requested pin", async () => {
		const { request } = trackedRequest(pinnedResponse(listingCommit({ oid: SHA_A })));

		await expect(querySkills(request, "dev", undefined, SHA_B)).rejects.toThrow();
	});
});
