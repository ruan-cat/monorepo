import { describe, expect, test } from "vitest";
import { GitHubSkillSource, type GitHubTransport } from "../repositories/github-skill-source.ts";
import { SkillRouter } from "../services/skill-router.ts";

const SHA_A = "a".repeat(40);
const SHA_B = "b".repeat(40);
const base64 = (value: string) => Buffer.from(value).toString("base64");
const skillText = (sha: string) =>
	`---\nname: demo\ndescription: Nitro demo\nmetadata:\n  version: 1.0.0\n---\n# Demo @ ${sha}`;

function fixtureTransport(
	statusFor?: (url: URL) => number | undefined,
	missing = false,
	movingHead?: () => string,
): {
	transport: GitHubTransport;
	paths: string[];
} {
	const paths: string[] = [];
	const transport: GitHubTransport = async ({ url, init }) => {
		const body = init?.body;
		const parsed = new URL(url);
		paths.push(`${parsed.pathname}${parsed.search}`);
		const status = statusFor?.(parsed);
		if (status) return new Response(JSON.stringify({ message: "upstream" }), { status });
		if (!parsed.pathname.endsWith("/graphql")) {
			if (parsed.pathname.endsWith("/demo/reference.md"))
				return Response.json({
					content: base64(`reference @ ${parsed.searchParams.get("ref") ?? SHA_A}`),
					encoding: "base64",
				});
			return new Response(JSON.stringify({ message: "not found" }), { status: 404 });
		}
		const request = JSON.parse(String(body)) as { query: string; variables: Record<string, string> };
		const pinned = request.query.includes("object(expression:$ref)");
		const sha = pinned ? request.variables.ref : (movingHead?.() ?? SHA_A);
		const candidate = (root: number) => {
			if (root !== 0 || missing) return { object: { entries: [] } };
			return {
				type: "tree",
				object: {
					entries: [
						{
							name: "demo",
							type: "tree",
							object: {
								entries: [
									{
										name: "SKILL.md",
										type: "blob",
										mode: 33188,
										object: { isTruncated: false, isBinary: false, text: skillText(sha) },
									},
								],
							},
						},
					],
				},
			};
		};
		const commit: Record<string, unknown> = { oid: sha };
		for (let index = 0; index < 3; index += 1) {
			if (request.query.includes(`r${index}:file`)) {
				commit[`r${index}`] = { type: "tree" };
				commit[`d${index}`] =
					missing || index > 0
						? null
						: { type: "blob", mode: 33188, object: { isTruncated: false, isBinary: false, text: skillText(sha) } };
			} else {
				commit[`d${index}`] = candidate(index);
			}
		}
		const repository = pinned ? { object: commit } : { ref: { target: commit } };
		return Response.json({ data: { repository } });
	};
	return { transport, paths };
}

describe("SkillRouter source consistency and safety", () => {
	test.each([
		[403, "GITHUB_AUTH_FAILED"],
		[429, "GITHUB_RATE_LIMITED"],
		[401, "GITHUB_AUTH_FAILED"],
	] as const)("maps GraphQL endpoint HTTP %d", async (status, code) => {
		const { transport, paths } = fixtureTransport(() => status);
		const source = new GitHubSkillSource({ owner: "owner", repository: "repo", token: "demo", transport });
		await expect(source.querySkills("dev")).rejects.toMatchObject({ code });
		expect(paths).toHaveLength(1);
	});

	test.each(["NOT_FOUND", "RATE_LIMITED", "UNKNOWN"])("GraphQL partial response: %s", async (type) => {
		const { transport, paths } = fixtureTransport();
		const source = new GitHubSkillSource({
			owner: "owner",
			repository: "repo",
			token: "test",
			transport: async (req) => {
				const body = (await (await transport(req)).json()) as Record<string, unknown>;
				return Response.json({
					...body,
					errors: [{ type, message: "hidden", path: ["repository", "ref", "target", "d1"] }],
				});
			},
		});
		const result = source.querySkills("dev", "demo");
		if (type === "NOT_FOUND") await expect(result).resolves.toMatchObject({ sourceCommitSha: SHA_A });
		else
			await expect(result).rejects.toMatchObject({
				code: type === "RATE_LIMITED" ? "GITHUB_RATE_LIMITED" : "GITHUB_UPSTREAM_FAILED",
			});
		expect(paths).toHaveLength(1);
	});

	test("list/search/load use one GraphQL request each at the exact snapshot SHA", async () => {
		const { transport, paths } = fixtureTransport();
		const source = new GitHubSkillSource({ owner: "ruan-cat", repository: "monorepo", token: "fake-token", transport });
		const router = new SkillRouter({ source, ref: "main" });
		const listed = await router.listSkills();
		const searched = await router.searchSkills("Nitro");
		const loaded = await router.loadSkill("demo");
		expect(listed[0].sourceCommitSha).toBe(SHA_A);
		expect(searched[0].sourceCommitSha).toBe(SHA_A);
		expect(loaded.content).toContain(`Demo @ ${SHA_A}`);
		expect(paths).toHaveLength(3);
		expect(paths.every((path) => path === "/graphql")).toBe(true);
	});

	test("reads related files from the same pinned snapshot", async () => {
		const { transport } = fixtureTransport();
		const router = new SkillRouter({
			source: new GitHubSkillSource({ owner: "owner", repository: "repo", transport }),
			ref: "main",
		});
		const snapshot = await router.snapshot(SHA_A);
		await expect(router.readRelatedFile("demo", "reference.md", snapshot)).resolves.toContain(`reference @ ${SHA_A}`);
	});

	test("pinned calls validate without resolving the mutable ref", async () => {
		let resolves = 0;
		const { transport } = fixtureTransport();
		const source = new GitHubSkillSource({ owner: "owner", repository: "repo", transport });
		const original = source.resolveRef.bind(source);
		source.resolveRef = async (ref: string) => {
			resolves += 1;
			return original(ref);
		};
		const router = new SkillRouter({ source, ref: "main" });
		const loaded = await router.loadSkill("demo", SHA_A);
		expect(loaded.sourceCommitSha).toBe(SHA_A);
		expect(resolves).toBe(0);
	});

	test("rejects mutable branch names as source commit pins", () => {
		const source = new GitHubSkillSource({
			owner: "owner",
			repository: "repo",
			transport: fixtureTransport().transport,
		});
		for (const value of ["main", "feature/demo"]) {
			try {
				source.validateCommitSha(value);
				throw new Error("expected mutable ref to be rejected");
			} catch (error) {
				expect(error).toMatchObject({ code: "SOURCE_COMMIT_INVALID" });
			}
		}
		expect(source.validateCommitSha(SHA_A)).toBe(SHA_A);
		expect(source.validateCommitSha("0123456789abcdef0123456789abcdef01234567")).toContain("0123");
	});

	test("keeps an in-flight call on A while the next unpinned call sees B", async () => {
		let head = SHA_A;
		const { transport } = fixtureTransport(undefined, false, () => head);
		const router = new SkillRouter({
			source: new GitHubSkillSource({ owner: "owner", repository: "repo", transport }),
			ref: "main",
		});
		const first = await router.snapshot((await router.listSkills())[0].sourceCommitSha);
		head = SHA_B;
		const firstLoaded = await router.loadSkill("demo", undefined, first);
		const secondLoaded = await router.loadSkill("demo");
		expect(firstLoaded.sourceCommitSha).toBe(SHA_A);
		expect(firstLoaded.content).toContain(`@ ${SHA_A}`);
		expect(secondLoaded.sourceCommitSha).toBe(SHA_B);
		expect(secondLoaded.content).toContain(`@ ${SHA_B}`);
	});

	test("returns NOT_FOUND for GraphQL 200 responses with no candidate", async () => {
		const { transport } = fixtureTransport(undefined, true);
		const source = new GitHubSkillSource({ owner: "owner", repository: "repo", transport });
		await expect(source.querySkills("main", "missing")).rejects.toMatchObject({ code: "SKILL_NOT_FOUND" });
		const router = new SkillRouter({ source, ref: "main" });
		await expect(router.loadSkill("missing", SHA_A)).rejects.toMatchObject({ code: "SKILL_NOT_FOUND" });
	});

	test("rejects paths outside the selected skill root", async () => {
		const { transport } = fixtureTransport();
		const router = new SkillRouter({
			source: new GitHubSkillSource({ owner: "owner", repository: "repo", transport }),
			ref: "main",
		});
		const snapshot = await router.snapshot(SHA_A);
		await expect(router.readRelatedFile("demo", "../other.md", snapshot)).rejects.toMatchObject({
			code: "INVALID_PATH",
		});
		await expect(router.readRelatedFile("demo", "nested/../../other.md", snapshot)).rejects.toMatchObject({
			code: "INVALID_PATH",
		});
	});

	test("maps upstream rate limits without leaking credentials", async () => {
		for (const [status, code] of [
			[401, "GITHUB_AUTH_FAILED"],
			[403, "GITHUB_RATE_LIMITED"],
			[404, "GITHUB_NOT_FOUND"],
		] as const) {
			const { transport } = fixtureTransport(() => status);
			const source = new GitHubSkillSource({ owner: "owner", repository: "repo", token: "fake-token", transport });
			await expect(source.resolveRef("main")).rejects.toMatchObject({ code });
			try {
				await source.resolveRef("main");
			} catch (error) {
				expect(String((error as Error).message)).not.toContain("fake-token");
				expect(String((error as Error).stack)).not.toContain("fake-token");
			}
		}
	});

	test("rejects empty search input as a stable domain error", async () => {
		const { transport } = fixtureTransport();
		const router = new SkillRouter({
			source: new GitHubSkillSource({ owner: "owner", repository: "repo", transport }),
			ref: "main",
		});
		await expect(router.searchSkills("   ")).rejects.toMatchObject({ code: "INVALID_QUERY" });
	});
});
