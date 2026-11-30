# 设计：解耦 vercel 依赖

## Context

现状关键事实（详见 proposal.md）：

- `@ruan-cat/vercel-deploy-tool` 源码仅用 `spawnSync("vercel", ...)` 调用 CLI 二进制（见 `packages/vercel-deploy-tool/src/core/vercel.ts`），无 `import "vercel"`。
- `package.json` 已把 `vercel` 列入 `peerDependencies`（≥50.5.0），但**未**在 `peerDependenciesMeta` 标 `optional: true`，导致 pnpm 在宿主未装 vercel 时打印 unmet peer 警告。
- monorepo 根 `package.json` `devDependencies` 锁定 `vercel: ^51.8.0`，是 `pnpm audit` 中多条高危/critical 漏洞链（tar、path-to-regexp、minimatch 等）的来源。
- `@ruan-cat/vitepress-preset-config`、`@ruan-cat/taze-config` 与 vercel 无任何源码或依赖耦合（已核实）。
- `src/core/vercel.ts` 内置 `assertVercelCliAvailable()`，运行时已对「CLI 未安装/版本过低」给出中文友好报错。

## Goals / Non-Goals

**Goals:**

1. 安装期：`vercel-deploy-tool` 的 peer 依赖在未安装 vercel 时零警告。
2. 依赖树：monorepo 根不再持有 vercel devDependency；`pnpm audit --audit-level=high` 中 vercel 相关链消失。
3. 运行时：CLI 缺失时仍给出与现状一致的友好报错；`init` 命令继续提示 `pnpm add -D vercel@latest`。
4. 测试：新增/扩展测试锁定「peer optional 声明」「CLI 缺失报错」「版本解析」三点行为。
5. 文档：安装文档/README 明确「宿主需自装 vercel@>=50.5.0」。

**Non-Goals:**

- 不改动 `vercel-deploy-tool` 的实际部署/清理逻辑、命令行接口与配置 schema。
- 不调整其他包（`vitepress-preset-config`、`vuepress-preset-config`、`taze-config` 等）与 vercel 的关系，它们本来就不依赖。
- 不处理 vercel 全局缓存、`~/.vercel`、CI 部署工作流的重构（本仓库用 vercel-deploy-tool 自身做部署，删除根 devDep 后由 `pnpm dlx` 调用，属于使用方式变化而非能力变化）。
- 不引入新的包管理器 hook 或运行时 fallback 实现（保持「无 CLI 即报错」这一简单策略）。

## Decisions

### D1：用 `peerDependenciesMeta.optional` 而非移除 peerDependencies

**选择**：保留 `peerDependencies.vercel: ">=50.5.0"`，同时新增 `peerDependenciesMeta.vercel.optional: true`。

**理由**：

- peerDep 保留可以让 pnpm 在宿主安装了低版本 vercel（< 50.5.0）时仍然给出警告，起到版本护栏作用。
- `optional: true` 解除「宿主未装 vercel」的安装期警告，符合「工具型包不强绑 CLI」的惯例（如 `release-it` / `semantic-release` 处理 CLI 工具的方式）。
- 备选方案：直接删除 peerDependencies。被否决——删除后宿主安装过低版本 vercel 时不会有任何提示，版本下限护栏失效。

### D2：monorepo 根改用 `pnpm dlx` 而非保留 devDep

**选择**：删除根 `package.json` `devDependencies.vercel`；本仓库需要使用 vercel CLI 的脚本/文档改为 `pnpm dlx vercel@latest`（或明确的外部全局安装），不引入本地 fallback。

**理由**：

- 根目录 `vercel` devDep 的所有调用点都是命令行用法（`vercel-deploy-tool` 的 deploy / `vercel deployment ls` 等），都是「宿主二进制调用」形态，天然适合 `pnpm dlx` 按需拉起。
- 保留 devDep 只能在本地机器隐藏 audit 噪音，代价是锁文件持续膨胀、CI 缓存成本持续付出，不符合「按需调用」原则。
- 备选方案：把根 devDep 换成 `pnpmfile`/`overrides` 锁定补丁版本。被否决——治标不治本，漏洞链会随 vercel 更新反复出现，仍要长期维护 overrides。

### D3：版本下限护栏保留在 `assertVercelCliAvailable`，不在 install 期强制

**选择**：继续使用现有 `assertVercelCliAvailable()` 做运行时版本检查，新增测试锁定其行为；不在 `preinstall` 或 `postinstall` 钩子里添加 vercel 检测脚本。

**理由**：

- install 期钩子会拖慢所有使用方的 `pnpm install`，包括只想 `import defineConfig` 而不部署的场景。
- 现有 assert 已经在 deploy 链路入口处调用，覆盖足够。

### D4：测试以「包元数据 + spawn mock + 版本解析」三点为核心

**选择**（已与用户对齐，2026-11-30）：

1. 新增 `tests/peer-optional-meta.test.ts`：读取 `packages/vercel-deploy-tool/package.json`，断言 `peerDependencies.vercel` 存在且 `peerDependenciesMeta.vercel.optional === true`。
2. 扩展 `tests/vercel-cli-version.test.ts`（已存在）：该文件当前无 mock 体系，需新增 `vi.mock("node:child_process")`（可参考同目录 `tests/git-diff-filter.test.ts` 的 spawnSync mock 范式），并在该文件追加两类用例——
   - mock `spawnSync` 返回 `error`（模拟 CLI 未安装），断言抛错信息包含「已将 vercel 改为 peerDependency」；
   - mock `spawnSync` 返回 `stdout: "49.0.0"`（低于下限），断言抛错信息同时含当前版本与最低要求版本。
3. 既有 `parseVercelCliVersion` / `isVercelCliVersionSupported` 用例保留，作为回归护栏。

**理由**：复用现有测试文件与 mock 体系，不新增并行测试框架；测试点聚焦于本次解耦的「声明 + 报错 + 解析」三件事。

### D5：发版等级与提交拆分

**选择**（已与用户对齐，2026-11-30）：

- 版本号：`@ruan-cat/vercel-deploy-tool` 从 `2.1.0` → `2.2.0`（**minor**）。对外表现为「宿主未装 vercel 时安装期警告从有到无」的小型可感知行为调整，按仓库惯例记为 minor。
- 提交拆分（4 个提交）：
  1. `fix(vercel-deploy-tool)`：包配置（peer optional）+ 测试 + 包 README；
  2. `chore(root)`：根 devDep 删除 + 根 README/docs 提示；
  3. `chore(changeset)`：changeset 文件独立提交；
  4. `docs(openspec)`：本变更的 openspec 三件套。
- changeset：通过 `pnpm dlx @changesets/cli add --empty` 生成空 changeset 后手工命名为 `.changeset/2026-11-30-decouple-vercel-deps.md`，不混入上述前两类提交，以独立 `chore(changeset)` 收尾。

**理由**：避免一个巨型提交混合三类变更；changeset 独立可保证版本号与 changelog 由 changesets 流水线驱动。

## Risks / Trade-offs

- [开发者习惯根目录直接 `vercel` 命令] → 在根 README/docs 加「使用 `pnpm dlx vercel`」提示；`vercel-deploy-tool` 的 `assertVercelCliAvailable` 报错文案保持原样，已自带安装指引。
- [`pnpm dlx` 首次调用有冷启动成本] → 文档站部署属于低频操作，可接受；若后续频繁可在 CI 镜像/全局环境预装。
- [未来 vercel 大版本升级时，peer range 需手工维护] → 接受，`peerDependencies` 写 `>=50.5.0` 已是最小约束；升级时另开变更调整。
- [mock `spawnSync` 的测试依赖 Node 内部 API] → vitest `vi.mock` 已稳定支持，属于可控测试债。

## Migration Plan

1. 修改 `packages/vercel-deploy-tool/package.json`，新增 `peerDependenciesMeta`。
2. 删除根 `package.json` `devDependencies.vercel`。
3. `pnpm install` 重新生成锁文件。
4. 补充/扩展测试（见 D4）。
5. 根 README/docs 增加「部署时使用 `pnpm dlx vercel`」说明。
6. 验证：
   - `pnpm -F @ruan-cat/vercel-deploy-tool exec vitest run` 全绿。
   - `pnpm audit --audit-level=high` 输出中不再出现 vercel 相关链。
   - 在临时空目录 `pnpm add <本地 pack 产物 tgz>` 不出现 unmet peer 警告（冒烟）。
7. 回滚策略：还原两份 `package.json` 的编辑 + `pnpm install` 即可回到原状。

## Open Questions

- 是否需要在 `packages/vercel-deploy-tool` 的 README 安装段一并补充「使用 `pnpm dlx`」示例？倾向「补充」，但文字细节留给实现阶段。
- 后续是否要把「vercel 未安装时的友好报错」也纳入 `vdt` 命令的 `--help` 提示？暂不在本变更范围，作为后续 candidate。
