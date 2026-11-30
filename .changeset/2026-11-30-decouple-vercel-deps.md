---
"@ruan-cat/vercel-deploy-tool": minor
---

1. 将 `vercel` 在 `@ruan-cat/vercel-deploy-tool` 的 `peerDependencies` 中标记为 `optional: true`，宿主未安装 vercel 时安装期不再出现 unmet peer 警告；保留版本下限 `>=50.5.0`。
2. 删除 monorepo 根 `devDependencies.vercel`，本仓库改用 `pnpm dlx vercel@latest` 按需调用 vercel CLI；`pnpm install` 体积与冷启动时间收敛。
3. 补充测试：`tests/peer-optional-meta.test.ts` 锁定 peer optional 元数据；`tests/vercel-cli-version.test.ts` 扩展 `vi.mock("node:child_process")` 两类用例（CLI 未安装、版本过低）。
4. 已知噪音：`pnpm audit` 中以 `vercel>` 开头的链因 pnpm `auto-install-peers` 自动解析 peer 而继续保留，不在本变更清除范围；如需清除，另开变更评估 `auto-install-peers=false` 的波及面。
