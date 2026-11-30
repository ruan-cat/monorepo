# 提案：解耦 vercel 依赖

## Why

另一个 agent 反馈：本仓库的 `@ruan-cat/vercel-deploy-tool` 在依赖安装阶段对 `vercel` 包表现为「强依赖」，并且 monorepo 根目录 `devDependencies` 也直接锁定 `vercel: ^51.8.0`。由此引出两类问题：

1. 安装期警告：`vercel` 在 `@ruan-cat/vercel-deploy-tool` 的 `peerDependencies` 中声明为 `>=50.5.0`，但**未标记 `optional: true`**。凡安装本包的项目（含 monorepo 内部）若没装 vercel，pnpm 都会发出 unmet peer 警告；而本包实际运行路径只用 `spawnSync("vercel", ...)` 调 CLI 二进制，并不存在 `import "vercel"` 的代码路径，完全可在运行时缺 CLI 时友好报错，不必在安装期强制。
2. 安装体积与冷启动：`vercel` 是体量极大的 CLI 包。monorepo 根把它锁在 `devDependencies` 里，会持续推高 `pnpm install` 体积与冷启动时间，并让根依赖树额外挂载 `@vercel/*` 系列子依赖。注意：本变更**不承诺消除** `pnpm audit` 中以 `vercel>` 开头的漏洞链（详见 design.md 的「Goals / Non-Goals」与 Risks 一节）——pnpm 的 `auto-install-peers` 默认会把 `vercel-deploy-tool` 声明的 peer（即使标记了 `optional: true`）自动解析进依赖树，删根 devDep 并不能让 vercel 从 lockfile 消失；本变更聚焦「安装期警告可选化 + 根不再直接持有 vercel 依赖声明」两点。

解耦目标：让 `@ruan-cat/vercel-deploy-tool` 对 `vercel` 的依赖在安装期可选化，并把 monorepo 根从「直接持有 vercel devDependency」改为「按需调用」，消掉宿主安装本包时的 unmet peer 警告；audit 中 vercel 相关链作为已知噪音保留（pnpm `auto-install-peers` 行为所限，见 design.md）。

## What Changes

- **解耦 `@ruan-cat/vercel-deploy-tool` ↔ `vercel`**
  - 在 `peerDependenciesMeta` 中把 `vercel` 标记为 `optional: true`，允许宿主项目在未安装 vercel 时零警告地安装本包。
  - 运行时兜底：`assertVercelCliAvailable()`（`src/core/vercel.ts`）当前已对 CLI 缺失/版本过低给出明确报错，保持现有行为不变。
  - 文档对齐：在 `packages/vercel-deploy-tool/README.md`（或现有安装说明处）补充「宿主需自行安装 `vercel`，且版本 ≥ 50.5.0」的指引；`src/commands/init.ts` 已提示 `pnpm add -D vercel@latest`，保持。

- **从 monorepo 根除掉 vercel devDependency**
  - 从根 `package.json` `devDependencies` 中删除 `vercel: ^51.8.0`。
  - 部署链路改为按需调用：本仓库自己部署文档/文档站时改用 `pnpm dlx vercel@latest`（或明确的外部预装）而不是依赖 devDep 常驻；相关说明在根 `README.md` / `docs/` 中以注释/提示方式补充。
  - **BREAKING（仅内部 workflow）**：本地直接 `vercel` 命令不再由 monorepo 依赖树保证可用，开发者需改用 `pnpm dlx vercel` 或全局安装。对外发布的 npm 包接口不受影响。

- **安装期警告消除（audit 链保留为已知噪音）**
  - 宿主未安装 vercel 时，`pnpm add @ruan-cat/vercel-deploy-tool` 不再出现 unmet peer 警告。
  - monorepo 自身的 `pnpm audit --audit-level=high` 中，以 `vercel>` 开头的路径（`vercel>@vercel/fun>tar`、`vercel>@vercel/*>path-to-regexp` 等）会因 pnpm `auto-install-peers` 自动解析 peer 而继续存在，本变更将其归类为「已知噪音」、不再以「清零」为验收标准。若未来要真正清除，需要单独评估 `.npmrc` 设置 `auto-install-peers=false` 的波及面，不在本变更范围。

- **测试保障**
  - 在 `packages/vercel-deploy-tool/tests/` 补充测试用例：
    - 验证「`vercel` peer 标记为 optional 后，包元数据（`peerDependenciesMeta`）声明正确」。
    - 验证「`assertVercelCliAvailable` 在 spawn 报错（模拟未安装 CLI）时抛出包含 peerDependency 提示的错误」—— 新建 `vi.mock("node:child_process")` mock。
    - 验证「`parseVercelCliVersion` / `isVercelCliVersionSupported` 在典型版本字符串上行为稳定」（回归）。

## Capabilities

### New Capabilities

- `vercel-cli-decoupling`: 描述 `@ruan-cat/vercel-deploy-tool` 与 vercel CLI 的依赖形态约定（peer optional、运行时检测、报错口径、宿主安装要求）。

### Modified Capabilities

无。既有 specs（`automd-install-generator`、`changelog-parsing-verification`）与本变更无关。

## Impact

- **代码**：
  - `packages/vercel-deploy-tool/package.json`（新增 `peerDependenciesMeta`）
  - `packages/vercel-deploy-tool/tests/`（新增/扩展测试文件）
  - 根 `package.json`（删除 `devDependencies.vercel`）
  - 相关文档（README / docs 提示语）
- **依赖**：monorepo 根不再直接持有 `vercel` 依赖声明；但 pnpm `auto-install-peers` 会基于 `vercel-deploy-tool` 的 `peerDependencies.vercel` 继续把 vercel 解析进 lockfile（`packages/vercel-deploy-tool` importer 下出现 resolved peer），`pnpm-lock.yaml` 不会显著收缩。验收口径以「根 `package.json` 无 vercel 键、lockfile root importer 无 vercel 声明」为准。
- **CI / 发布**：无破坏性变更；`pnpm audit --audit-level=high` 中 vercel 链预期仍在（已知噪音，见上），不作为本变更验收项。
- **使用者**：宿主项目若仍需要本工具执行部署，需自行安装 vercel（与现状一致，只是不再有安装期警告）。
- **风险**：开发者若已习惯在本仓库直接运行 `vercel` 命令（未走 `pnpm dlx`），会短暂受影响，通过文档提示与 `assertVercelCliAvailable` 报错口径消除。
