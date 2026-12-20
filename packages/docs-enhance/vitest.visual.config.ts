import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		environment: "node",
		include: ["tests/visual/*.test.ts"],
		fileParallelism: false,
		maxWorkers: 1,
		testTimeout: 45_000,
		hookTimeout: 30_000,
		retry: 0,
	},
});
