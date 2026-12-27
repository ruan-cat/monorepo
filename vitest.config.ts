import { defineConfig } from "vitest/config";

const cleanupProjectName = "cleanup-agent-resources";
const cleanupProjectSelected = process.argv.some(
	(arg, index) =>
		arg === `--project=${cleanupProjectName}` ||
		(arg === "--project" && process.argv[index + 1] === cleanupProjectName),
);

export default defineConfig({
	test: {
		reporters: cleanupProjectSelected ? ["default"] : ["html"],
		outputFile: cleanupProjectSelected ? undefined : "./.vitest-reporter-html/index.html",
		// Vitest projects 显式清单（等价迁移自 vitest.workspace.ts，消除 packages/* 宽 glob 隐式发现）。
		// 只收录具有独立 vitest 配置的包与明确列出的测试目录；skill-router-mcp（vitest4+cloudflare pool）
		// 与 release-toolkit（自研 runner）走独立轨道，不进根发现。
		projects: [
			"packages/utils/vitest.config.ts",
			"packages/domains/vitest.config.ts",
			"packages/cf-build-notifier/vitest.config.ts",
			"packages/vercel-deploy-tool/vitest.config.ts",
			"packages/vitepress-preset-config/vitest.config.ts",
			"configs-package/commitlint-config/vitest.config.ts",
			"configs-package/taze-config/vitest.config.ts",
			"tests/vitest.config.ts",
			"tests/useIconEffect/vitest.config.ts",
			"tests/cleanup-agent-resources/vitest.config.ts",
		],
	},
});
