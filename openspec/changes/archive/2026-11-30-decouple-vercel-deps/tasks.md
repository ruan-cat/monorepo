# 任务：解耦 vercel 依赖

## 1. 包元数据调整

- [x] 1.1 修改 `packages/vercel-deploy-tool/package.json`，新增 `peerDependenciesMeta.vercel.optional: true`；保留 `peerDependencies.vercel: ">=50.5.0"`。验证：`cat packages/vercel-deploy-tool/package.json` 可见新字段。
- [x] 1.2 删除根 `package.json` `devDependencies` 中的 `vercel: "^51.8.0"` 条目。验证：`grep '"vercel"' package.json` 无输出。

## 2. 依赖树重算

- [x] 2.1 在 monorepo 根执行 `pnpm install` 重新生成锁文件，确认无报错。验证：`grep '"vercel":' pnpm-lock.yaml` 无输出（确认 root importer 的 dependencies/devDependencies 段不再声明 vercel）。**已知噪音**：`grep -c 'vercel@' pnpm-lock.yaml` 保留为 2（来自 `packages/vercel-deploy-tool` importer 下由 pnpm `auto-install-peers` 自动解析的 resolved peer，以及 packages/resolution 两条快照条目），不作为失败判定。注意：`grep 'vercel'` 不可取，因为 `@ruan-cat/vercel-deploy-tool` 的名字会保留命中。
- [x] 2.2 执行 `pnpm audit --audit-level=high`，确认终端输出中以 `vercel>` 开头的路径（`vercel>@vercel/fun>tar`、`vercel>@vercel/*>path-to-regexp` 等）保留存在并归类为已知噪音。验证：输出中 `vercel>` 链仍在，但已记录来源为 pnpm `auto-install-peers` 自动解析 `vercel-deploy-tool` 的 peer，而非根 devDep 残留；不作为本变更验收项。

## 3. 测试编写

- [x] 3.1 新增 `packages/vercel-deploy-tool/tests/peer-optional-meta.test.ts`，用 vitest 断言 `peerDependencies.vercel` 存在且 `peerDependenciesMeta.vercel.optional === true`。验证：`pnpm -F @ruan-cat/vercel-deploy-tool exec vitest run tests/peer-optional-meta.test.ts` 全绿。
- [x] 3.2 在 `packages/vercel-deploy-tool/tests/vercel-cli-version.test.ts` 顶部新增 `vi.mock("node:child_process")`（参考同目录 `tests/git-diff-filter.test.ts` 的 spawnSync mock 写法），新增 mock `spawnSync` 返回 `error`（模拟 CLI 未安装）的用例，断言抛错信息包含「已将 vercel 改为 peerDependency」。验证：同一 `vitest run` 包含新用例且全绿。
- [x] 3.3 **不修改**既有 `parseVercelCliVersion` / `isVercelCliVersionSupported` 用例（只读核对）。验证：`git diff` 中 `vercel-cli-version.test.ts` 的既有 describe/test 块未被改动。

## 4. 文档对齐

- [x] 4.1 在 `packages/vercel-deploy-tool/README.md` 安装段落补充「宿主需自行安装 `vercel@>=50.5.0`，或使用 `pnpm dlx vercel@latest`」说明。验证：`grep -n 'pnpm dlx vercel' packages/vercel-deploy-tool/README.md` 命中。
- [x] 4.2 在 monorepo 根 `README.md`（或合适文档处）补充「本仓库使用 `pnpm dlx vercel` 按需调用 vercel CLI」说明。验证：`grep -n 'pnpm dlx vercel' README.md` 命中。

## 5. 验证

- [x] 5.1 冒烟（**禁止从 npm registry 拉取**，必须走本地 tgz）：
  - 前置：在 `packages/vercel-deploy-tool` 执行 `pnpm build && pnpm pack --pack-destination <临时目录>`，得到 `ruan-cat-vercel-deploy-tool-<version>.tgz`。
  - 冒烟：在临时空目录执行 `pnpm init && pnpm add <tgz 绝对路径>`，确认终端无 `unmet peer` 警告。验证：终端输出不含 `unmet peer`。
- [x] 5.2 完整测试：在 monorepo 根执行 `pnpm -F @ruan-cat/vercel-deploy-tool exec vitest run`，确认全部通过。验证：退出码 0。
- [x] 5.3 审计复核：再次执行 `pnpm audit --audit-level=high` 并保存输出到本任务评论/变更说明，确认 vercel 相关链仍在但已归类为已知噪音（来源为 pnpm `auto-install-peers`，见 tasks 2.2 与 design.md Risks）。验证：输出中 `vercel>` 链保留，且变更说明中明确标注为已知噪音。

## 6. 发版与提交

- [x] 6.1 生成 changeset：执行 `pnpm dlx @changesets/cli add --empty`，把生成的随机文件名改为 `2026-11-30-decouple-vercel-deps.md`，按 AGENTS.md 规范填 yaml（`@ruan-cat/vercel-deploy-tool: minor`，即 `2.1.0 → 2.2.0`）与有序列表正文（简述「peer optional + 根除 devDep + 测试补齐」）。也可选用 `pnpm changeset:add`（交互式）作为并列方式。验证：`.changeset/` 下出现对应文件且 yaml 合法。
- [x] 6.2 提交拆分（4 个提交，严格按以下顺序与范围）。**前置**：提交前先执行 `git status` 确认当前工作区与暂存区干净；如有与本提交无关的改动，先 `git stash` 或排除在 `git add` 之外。每个提交的 `git add` 只添加该提交范围内的文件，避免混入无关产物。
  - `fix(vercel-deploy-tool)`：仅含 `packages/vercel-deploy-tool/package.json`、测试新增/扩展、`packages/vercel-deploy-tool/README.md`。验证：`git show --stat` 只列出这三类文件。
  - `chore(root)`：仅含根 `package.json`、根 README/docs 提示。验证：`git show --stat` 只列出根级文件。
  - `chore(changeset)`：仅含 `.changeset/2026-11-30-decouple-vercel-deps.md`。验证：`git show --stat` 只列出该 changeset 文件。
  - `docs(openspec)`：仅含 `openspec/changes/2026-11-30-decouple-vercel-deps/**`。验证：`git show --stat` 只列出 openspec 目录。
- [x] 6.3 推送前复核：执行 `git fetch origin` 确认远端无新提交；本地 `git status` 干净。验证：`git push` 一次性成功、无 rebase 冲突。
