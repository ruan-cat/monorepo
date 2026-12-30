import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, test } from "vitest";
import { createServer } from "../mcp/create-server.ts";
import { toolCatalog, toolNames } from "../mcp/tool-definitions.ts";
import { GitHubSkillSource } from "../repositories/github-skill-source.ts";
import { MCP_PACKAGE_VERSION } from "../runtime/package-info.ts";
import { SkillRouter } from "../services/skill-router.ts";

describe("MCP canonical server", () => {
	test("exposes the Stage 2 tool catalog", () => {
		expect(toolCatalog().map((tool) => tool.name)).toEqual(toolNames);
		expect(toolCatalog()).toHaveLength(6);
	});
	test("creates isolated server instances", () => {
		expect(createServer({ version: MCP_PACKAGE_VERSION })).not.toBe(createServer({ version: MCP_PACKAGE_VERSION }));
	});
	test("rejects invalid skill identifiers without contacting GitHub and keeps server info safe", async () => {
		const fakeToken = "skill-router-test-secret";
		let upstreamRequests = 0;
		const source = new GitHubSkillSource({
			owner: "ruan-cat",
			repository: "monorepo",
			token: fakeToken,
			transport: async () => {
				upstreamRequests += 1;
				return new Response("{}", { status: 200 });
			},
		});
		const server = createServer({
			version: MCP_PACKAGE_VERSION,
			router: new SkillRouter({ source, ref: "main" }),
		});
		const client = new Client({ name: "mcp-server-test-client", version: "0.0.1" });
		const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

		try {
			await server.connect(serverTransport);
			await client.connect(clientTransport);

			const invalidSkill = await client.callTool({ name: "load_skill", arguments: { skillId: "../foo" } });
			expect(invalidSkill.isError).toBe(true);

			await expect(
				client.readResource({ uri: `skill://common-tools/${"a".repeat(40)}/foo%2Fbar/references/x.md` }),
			).rejects.toThrow();

			expect(upstreamRequests).toBe(0);

			const serverInfo = await client.callTool({ name: "get_server_info", arguments: {} });
			expect(JSON.stringify(serverInfo)).not.toContain(fakeToken);
			expect(upstreamRequests).toBe(0);
		} finally {
			await client.close();
			await server.close();
		}
	});
});
