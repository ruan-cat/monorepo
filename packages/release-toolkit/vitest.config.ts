import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		name: "release-toolkit",
		// emoji-commit-parsing.test.ts 由包内 run-tests.ts 执行。
		include: ["src/tests/changelog-parsing.test.ts", "src/tests/sync-github-release.test.ts"],
	},
});
