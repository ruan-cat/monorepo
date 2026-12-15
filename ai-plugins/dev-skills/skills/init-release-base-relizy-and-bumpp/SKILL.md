---
name: init-release-base-relizy-and-bumpp
description: >-
  Use when 需要为 pnpm monorepo 从零接入 relizy + bumpp 组合发版方案，或处理
  init relizy、init bumpp、接入发版、monorepo 发版初始化、relizy + bumpp、
  relizy.config、bump.config、changelog.config、独立版本、GitHub Release 自动化。
  也用于单应用或私有站点的轻量发版接入。仅部署或只讨论版本时跳过。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "3.1.0"
---

# Init Release Base — 单应用与 Monorepo 发版配置

先核对仓库根、实际发布单元、分支、标签、已有脚本和工作流。只读请求交付判断后停止。冲突或发布范围不清时先确认，重复接入只补缺项。接入与预演不授权提交、打标签、推送、创建 Release、部署或发包。

- 只管理一个私有应用或站点的版本，即使位于 pnpm workspace，也只走 [轻量模式](references/site-release.md)。版本与 CHANGELOG 在应用目录，保留 `private: true`，使用 Bumpp + Changelogen 和标签触发的 GitHub Release。无需 relizy，不发 npm 包。验证后停止。
- 需要子包独立版本、根包联发，或已有 relizy 链路需要补齐或排障时，走下方完整模式。保留原有发布工具，未经确认不迁移。

## 可以直接这样说

- 「只给 web 里的私有文档站接入版本记录。保留现有部署，先预演首版，不打标签。」
- 「给这个 pnpm monorepo 接入 relizy + bumpp，子包各走自己的版本线。配好后在本地做 dry-run，先不发版。」
- 「这里已经接过 relizy，帮我补齐根包的 bumpp 和 GitHub Release 工作流。保留现有 scripts 和工作流的自定义步骤，遇到冲突先说明。」
- 「Windows 上预演 release 报 grep 找不到，帮我只读排查 runner 和基线 tag，给出诊断和下一步。」
- 「只校验新子包的 package.json、tsup 和 tsconfig」交给 `package-linter`。

## 接入导航

以下章节仅适用于完整模式。单应用的脚本、验证和停止条件见 [轻量模式](references/site-release.md)。

1. 按 [侦察模板](templates/workspace-discovery.md) 核对根目录、工作区包和 tags，再按 [纳管清单](templates/package-eligibility.md) 确认范围。只读请求交付观察结果和待确认项即停止。
2. 按 [标准六阶段流程](#标准六阶段流程) 完成确认及 [遗留工具预检](references/dependency-conflict-precheck.md)。命中 [阻断条件](#显式阻断条件不得跳过) 时先保留现场，说明冲突和需确认的选择，再继续安装或写入。
3. 对照 [落盘模板](templates/config-writer.md) 与 [脚本模板](templates/package-scripts.md)。首次接入补缺失文件和键，路径 glob 只覆盖已核实的包目录。已接入时逐项比对，仅补缺失项或合并已授权的差异。保留已有项目名、包范围、自定义脚本和工作流步骤；同名项有语义冲突时先确认。再次执行且配置已满足约定时，直接验证并报告无变更。
4. 串行入口由根 `release` 脚本编排，子包用 `@ruan-cat/utils` 的 `relizy-runner`，根包用 `bumpp`，两步都不推送，最后才由 `git:push` 统一推送。禁止自建 runner。用 [验证命令基线](#验证命令基线根目录执行) 检查两条入口，再按 [文档同步模板](templates/docs-sync.md) 给出文件变更、已验证项和阻断项。

## 设计理念

1. **本地控制 tag 生成**：开发者在本地运行 `pnpm release` 一条命令完成所有版本管理
2. **云端负责 GitHub Release**：GitHub Actions 检测到 tag 推送后，自动从 CHANGELOG.md 提取内容创建 Release
3. **单次 push**：串行主链路中的所有 tags（子包 + 根包）在一次 `git push --follow-tags` 中推送
4. **根包有两种合法入口**：串行主链路使用 `release:root` + `--no-push`；单独根包发版使用 `release:bumpp` + `--push`
5. **两工具协作**：relizy 负责子包（independent 模式），bumpp 负责根包，各司其职

## 与 `package-linter` 的关系

若同时新建或规范化子包，请先或并行参考仓库内 **`package-linter`** 技能，保证 `package.json` / `tsup` / `tsconfig` 与 monorepo 约定一致；本技能聚焦**发版域**的配置与决策。

## Runner：必须使用 `@ruan-cat/utils` 的 `relizy-runner`（禁止自建脚本）

兼容层（Windows GNU 工具补齐 + independent 基线 tag 自动准备）由 **`@ruan-cat/utils`** 包实现，通过 **`relizy-runner` bin** 调用。**不得**在目标仓库内新建 `scripts/relizy-runner.ts` 或任何本地 runner 副本。

- **权威说明**：以安装到目标仓库的 `relizy-runner --help` 与 `@ruan-cat/utils` 包内 relizy-runner 文档为准。
- **调用约定**：须使用 `package.json` 的 `bin`（如 `npx relizy-runner …` / `pnpm exec relizy-runner …`），**禁止**使用 `tsx @ruan-cat/utils/relizy-runner` 等绕过 exports 的写法。
- **baseline 行为**：`release` / `bump` 在缺少 independent 基线 tag 时，会按当前 package.json 版本创建 annotated bootstrap tags。带 `--no-push` 时只保留本地 tag，后续 `git push --follow-tags` 会携带；不带 `--no-push` 时使用 atomic push 推送本轮 tags。
- **禁写行为**：`--dry-run` 或 `--no-commit` 下不会创建 tag，缺少基线时只打印手工兜底命令并停止。

## `--yes` 与非交互发版

relizy 在 `release` / `bump` 等流程中可能弹出交互；在无 TTY 或 CI 下会挂起。**串行主链路中的 `release:sub` 与 `release:root` 须显式写出 `--yes`**，包括 `package.json` 脚本、README、验证命令。单独入口 `release:bumpp` 默认保留 bumpp 的交互式版本选择，并通过 `--push` 立即推送根 tag；若目标仓库确实需要全非交互，再自行显式追加 `--yes`。

## 发版流程架构

```plain
pnpm release
    │
    ├── 1. pnpm run release:sub（relizy）
    │   ├── 必要时创建本地 annotated baseline tags（--no-push 下不推送）
    │   ├── 分析各子包 commits → bump → CHANGELOG → commit → tag
    │   └── 不 push（--no-push）
    │
    ├── 2. pnpm run release:root（bumpp）
    │   ├── bump 根包 patch → changelogen → commit → tag
    │   └── 不 push（--no-push）
    │
    └── 3. pnpm run git:push
        └── git push --follow-tags（一次性推送）
```

详细架构说明见 [`references/release-workflow-architecture.md`](references/release-workflow-architecture.md)。

单独根包发版时使用：

```plain
pnpm run release:bumpp
    ├── bumpp 交互式选择根包版本
    ├── 生成根包 commit + tag
    └── 立即 push（--push）
```

## 一次性落盘的配置文件

| 文件                             | 用途                  | 模板                                                                       |
| -------------------------------- | --------------------- | -------------------------------------------------------------------------- |
| `bump.config.ts`                 | 根包发版（bumpp）     | [`templates/bump.config.ts`](templates/bump.config.ts)                     |
| `changelog.config.ts`            | 共享 changelog 配置   | [`templates/changelog.config.ts`](templates/changelog.config.ts)           |
| `changelogithub.config.ts`       | changelogithub 集成   | [`templates/changelogithub.config.ts`](templates/changelogithub.config.ts) |
| `relizy.config.ts`               | 子包发版（relizy）    | [`templates/relizy.config.ts`](templates/relizy.config.ts)                 |
| `.github/workflows/release.yaml` | GitHub Release 自动化 | [`templates/release.yaml`](templates/release.yaml)                         |

## 依赖清单

接入时须安装以下 devDependencies（版本以 registry 最新为准）：

```bash
pnpm add -D bumpp changelogen changelogithub relizy @ruan-cat/commitlint-config @ruan-cat/utils @types/node pnpm-workspace-yaml
```

## 根包 scripts 模板

详见 [`templates/package-scripts.md`](templates/package-scripts.md)。关键命令：

```json
{
	"release": "pnpm run release:sub && pnpm run release:root && pnpm run git:push",
	"release:sub": "relizy-runner release --no-publish --no-provider-release --no-push --yes",
	"release:root": "bumpp --no-push --yes --release patch",
	"release:bumpp": "bumpp --push",
	"changelog:root": "changelogen --output CHANGELOG.md",
	"git:push": "git push --follow-tags"
}
```

## 三层目录

| 层级             | 路径                         | 用途                                           |
| ---------------- | ---------------------------- | ---------------------------------------------- |
| 流程与清单       | `SKILL.md`（本文件）         | 阶段划分、阻断条件、索引                       |
| 可复制片段与模板 | [`templates/`](templates/)   | 配置文件模板、侦察输出、确认清单、scripts 模板 |
| 原理与决策依据   | [`references/`](references/) | 决策树、陷阱、验证矩阵、故障预检、架构说明     |

## 非目标（必须遵守）

- 不默认执行 `npm publish`、不默认开启 provider release。
- 不把本技能写成某个私有或固定仓库的专用脚本。
- 在 **`private` 策略未确认、兼容策略未决** 时，不盲目落盘。
- **禁止**在目标仓库内新建本地 relizy runner 脚本。
- 不将 `selective` 与「各包独立版本线」混为一谈。

## 标准六阶段流程

```plain
Task Progress:
- [ ] 阶段 1 — 侦察：收集工作区、锁文件、现有发版工具、tag、private、README/CHANGELOG 边界（用 templates/workspace-discovery.md）
- [ ] 阶段 2 — 确认：仅对高风险项确认（versionMode、全量纳管、private、兼容策略）（用 templates/package-eligibility.md）
- [ ] 阶段 3 — 故障预检：检查是否存在 commit-and-tag-version、conventional-changelog-cli 等遗留根包发版工具（见 references/dependency-conflict-precheck.md）
- [ ] 阶段 4 — 落盘：依赖安装、5 个配置文件写入、根 scripts 配置、必要时最小 tsconfig（用 templates/config-writer.md + 各 templates/*.ts）
- [ ] 阶段 5 — 验证：help、changelog dry-run、release dry-run（见 references/verification-matrix.md）
- [ ] 阶段 6 — 收尾：修改清单、破坏性说明、残余风险、下一步（用 templates/docs-sync.md）
```

## 显式阻断条件（不得跳过）

以下任一成立时，**停止自动落盘**，改为只输出方案与用户确认：

- 用户要求「各子包独立版本」，却拟使用 `selective` 充当独立版本方案。
- 拟纳入 relizy 的包涉及 `private: true` 变更，但未获确认。
- 确认不使用 `relizy-runner`，但未完成手工 baseline tag 确认。
- Windows 下已观测到 `grep` / `head` / `sed` 类失败，但未选择兼容策略。
- **检测到遗留根包发版工具**（如 `commit-and-tag-version`、`conventional-changelog-cli`、`standard-version`、`release-it`），但尚未确认是删除还是隔离（见 [`references/dependency-conflict-precheck.md`](references/dependency-conflict-precheck.md)）。

## 核心决策（速查）

1. **versionMode**：「每包独立版本线」→ `independent`；「只 bump 变更包且共享一次发布语义」≠ 独立版本线。
2. **兼容策略**：**首选** `relizy-runner`（Windows GNU 工具 + baseline tag 自动准备）。
3. **文档边界**：`rootChangelog` 与 README 更新是两条链路；`formatCmd` 不应宽到误改 README。
4. **根包发版**：由 bumpp 独立负责，`bump.config.ts` 不写死 push；串行入口 `release:root` 用 `--no-push`，单独入口 `release:bumpp` 用 `--push`，并通过 `execute` 函数调用 `changelogen --output CHANGELOG.md -r <newVersion>`。
5. **GitHub Release**：由 CI 使用 `gh release create` 从 CHANGELOG.md 提取，不依赖 changelogithub / relizy provider-release。

## templates/ 索引

| 文件                                                                       | 用途                              |
| -------------------------------------------------------------------------- | --------------------------------- |
| [`templates/bump.config.ts`](templates/bump.config.ts)                     | bumpp 根包发版配置模板            |
| [`templates/changelog.config.ts`](templates/changelog.config.ts)           | 共享 changelog 配置模板           |
| [`templates/changelogithub.config.ts`](templates/changelogithub.config.ts) | changelogithub 配置模板           |
| [`templates/relizy.config.ts`](templates/relizy.config.ts)                 | relizy 子包发版配置模板           |
| [`templates/release.yaml`](templates/release.yaml)                         | GitHub Actions Release 工作流模板 |
| [`templates/package-scripts.md`](templates/package-scripts.md)             | 根包 scripts 完整模板与说明       |
| [`templates/workspace-discovery.md`](templates/workspace-discovery.md)     | 侦察结果结构化输出                |
| [`templates/package-eligibility.md`](templates/package-eligibility.md)     | 纳管范围与 private 确认           |
| [`templates/config-writer.md`](templates/config-writer.md)                 | 配置与脚本落盘骨架                |
| [`templates/runtime-compat.md`](templates/runtime-compat.md)               | 兼容策略记录                      |
| [`templates/docs-sync.md`](templates/docs-sync.md)                         | README 发版章节模板               |

## references/ 索引

| 文件                                                                                             | 内容                                 |
| ------------------------------------------------------------------------------------------------ | ------------------------------------ |
| [`references/overview.md`](references/overview.md)                                               | 技能知识地图与推荐落地顺序           |
| [`references/release-workflow-architecture.md`](references/release-workflow-architecture.md)     | relizy + bumpp 组合发版架构详解      |
| [`references/dependency-conflict-precheck.md`](references/dependency-conflict-precheck.md)       | 遗留根包发版工具预检                 |
| [`references/discovery-checklist.md`](references/discovery-checklist.md)                         | 侦察信号清单                         |
| [`references/version-mode-decision.md`](references/version-mode-decision.md)                     | independent / selective / 统一版本线 |
| [`references/config-templates.md`](references/config-templates.md)                               | 配置插槽与文件角色                   |
| [`references/type-compatibility.md`](references/type-compatibility.md)                           | types 与 changelogen 收口            |
| [`references/windows-compatibility.md`](references/windows-compatibility.md)                     | relizy-runner / patch / 无层         |
| [`references/baseline-tags.md`](references/baseline-tags.md)                                     | 独立模式与 package tags              |
| [`references/package-visibility.md`](references/package-visibility.md)                           | private 与扫描范围                   |
| [`references/readme-and-changelog-boundaries.md`](references/readme-and-changelog-boundaries.md) | 根 CHANGELOG 与 README               |
| [`references/verification-matrix.md`](references/verification-matrix.md)                         | 验证命令矩阵                         |
| [`references/rollback-and-risks.md`](references/rollback-and-risks.md)                           | 回滚与止损                           |
| [`references/validated-archetypes.md`](references/validated-archetypes.md)                       | 原型对照与期望决策检查项             |

## 验证命令基线（根目录执行）

详见 [`references/verification-matrix.md`](references/verification-matrix.md)。

先确认本地 bin 可用，再运行 dry-run。缺少命令、配置解析失败或出现平台错误时，停在失败项并给出具体错误；修复后重跑。若仅缺少 independent 基线 tag，记录「release dry-run 受基线阻断」，可继续验证互不依赖的 changelog 与 bumpp 项。实际发版、创建 tag 或推送须另获对应授权。验证中会写入 CHANGELOG 的命令仅在已获写入授权的目标或临时副本执行。远端 tag 检查用于已有 tag 的触发链路验收。

**relizy 子包验证（使用 relizy-runner）**：

```bash
pnpm exec relizy-runner --help
pnpm exec relizy-runner changelog --dry-run --yes
pnpm exec relizy-runner release --dry-run --no-publish --no-provider-release --no-push --no-commit --no-clean --yes
```

**bumpp 根包验证**：

```bash
pnpm exec bumpp --help
pnpm exec bumpp --dry-run --release patch
pnpm exec changelogen --output CHANGELOG.md -r 0.0.1
git ls-remote --tags origin "v0.0.1"
```

期望根包 changelog 生成版本标题 `## v0.0.1`，而不是区间标题 `## v0.0.0...main`。

若本地已有根包 tag，但 GitHub Actions 的 `release.yaml` 未触发，应先检查远程 tag 是否存在，而不是第一时间怀疑工作流的 CHANGELOG 提取逻辑。

若 `release:dry` 或验证矩阵中的 dry-run 提示缺少 independent 基线 tags，这是预期的禁写保护：dry-run 不会创建 tag。首次接入时应通过真实 `release:sub --no-push` 自动创建本地 annotated baseline tags，或按提示手工创建后再重新 dry-run。

若输出为「无可 bump 包」且无配置/跨平台错误，应解释为**验证通过但当前无变更可发**。
