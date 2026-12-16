import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		name: "cleanup-agent-resources",
		environment: "node",
		include: [
			"agent-team-node-cleanup.test.ts",
			"agent-team-node-cleanup-structure.test.ts",
			"worktree-cleanup.test.ts",
		],
		testTimeout: 30_000,
	},
});
