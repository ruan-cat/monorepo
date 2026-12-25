#!/usr/bin/env vpx

/**
 * GitHub Release 同步脚本
 * 从仓库根目录运行：pnpm exec vpx ./scripts/sync-github-release.ts
 */

import { runSync } from "@ruan-cat/release-toolkit/src/scripts/sync-github-release.ts";

// 直接运行同步函数
runSync().catch((error) => {
	console.error("Sync failed:", error);
	process.exit(1);
});
