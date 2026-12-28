# 第三阶段 · TypeScript 7.1 与根版本 5.0.0

> **当前执行方式（2026-12-26）**　以下 Dot 调度方案是初始设计。现在由本地 Codex 和 Astra X High 执行、复核，在独立 Windows 检出中使用 pnpm 12.31.0 和真实 Chrome，按 PR 现有检查记录 Linux 覆盖。允许逐项核对的间接 peer 变化。只在有实际证据时勾选，不凭上一批结果推定新提交通过。详见 [进度快照](agent-progress.md)。

## Context

前置为 [构建阶段](../archive/26-1228-02-26-1225-migrate-tsup-to-tsdown/design.md) 通过。根 tsconfig.json 引用多份配置且排除 scripts 和 ai-plugins。当前 dev 的 PR 按路径选择检查，完整 tester 仅在 push dev 运行。推 main 可能启动 Changesets 发布。

## Goals / Non-Goals

所有自有工作区开发编译器使用同一 7.1 补丁，包含练习项目。保留公开 peer 支持范围。第三方工具内部编译器单独统计，禁止全局 override 强压所有传递依赖。独立模板不升级。

## Decisions

- 以 [TypeScript 7.1.2](https://registry.npmjs.org/typescript/7.1.2) 为候选精确固定，避免 ^7.1 跨到 7.2。用 pnpm -r list typescript --depth 0 和分包 pnpm exec tsc -v 交叉核对。对 TypeDoc、vue-tsc、声明生成插件单独验证实际 API 和 peer。必要升级仅限有复现的阻塞依赖，隔离旧工具不得替代 7.1 验收。
- 按宿主区分 NodeNext 与 Bundler，逐配置检查 node 旧解析、baseUrl、相对 paths、ignoreDeprecations、types、rootDir 和项目引用。使用 --showConfig 和 --listFilesOnly 对照输入集；纯引用项目按叶子检查，Markdown 辅助配置验证实际编辑器或文档消费者。不得以 noCheck、新增忽略或缩小 include 消除诊断。
- 根私有包 4.1.1 → 5.0.0 标记维护者工具链切换。公开包按实际交付独立评估 Changeset，不统一升主版本。保留 utils、release-toolkit 对 TS >=5 的已有承诺，消费测试覆盖最低 5.0、旧基线 5.9 和目标 7.1，失败先区分存量与新增。

## Risks / Trade-offs

缓存可能掩盖漏产物 → 独立空检出禁用 Turbo 缓存读取。文档工具可能绑定旧编译器 → 分别记录版本和调用结果。只有 PR 绿灯 → 授权的隔离云端提前重放完整流程，保持现有 CI 门禁不变。

## Migration Plan

### Dot 云机内的小样本与完整验证

1. 在 Dot 隔离检出中串行核对版本、变更配置及少量叶子项目，按项目运行 pnpm exec tsc -p <配置> --noEmit --pretty false。声明专用项目在隔离输出目录运行原声明任务。先记录旧诊断，复现新失败。避免本地全仓构建与 Vitest UI。
2. 云端 Linux 对基线和最终候选使用相同环境、干净检出、pnpm install --frozen-lockfile、TURBO_FORCE=true 和 pnpm run ci。运行 pnpm exec vitest run --reporter=default --reporter=github-actions，以及 .github/workflows/ci.yaml 的额外 Node 测试、changelog-parsing、release-toolkit 测试和 utils 入口检查。对照 Turbo 任务列表补跑未纳入的工作区、文档站和 Vue 类型检查。不得连接生产发布服务。
3. 云端逐项核对叶子配置、输入集、诊断、声明及压缩包矩阵，重放第一、二阶段。在 Dot 的真实 Windows 环境复验路径、CLI 和原生工具安装。所有必测项通过，既有异常有独立复现并获处置决定后才可验收。重排提交或机器人写回后复验最终 SHA。

### Git 里程碑

| 建议附注标签                  | 指向                           | 条件                                      |
| ----------------------------- | ------------------------------ | ----------------------------------------- |
| toolchain/v4.1.1-before       | 第一阶段实施前的干净基线       | 复核实际根版本，记录基线 SHA 和旧测试结果 |
| toolchain/v5.0.0-after        | 三阶段通过且根版本已变更的提交 | 与完整云端验收 SHA 一致                   |
| @ruan-cat-monorepo/root@5.0.0 | 与 after 相同                  | 核实根版本、迁移说明和回退点              |

沿用 short-date/v4.1.1-after 及根 4.1.0 的附注标签先例。当前未见根 4.1.1 标签，不补打。实施前核对 git tag、git ls-remote --tags origin 和工作流；版本漂移或同名冲突时暂停。先记录 SHA，标签创建和推送分别另行授权，之后核验本地及远端剥离后的提交。中间阶段只记 SHA。回退采用新的修复提交，已发布标签不移动。发布、合并和部署不在本计划执行范围。

每阶段使用 Node 24.24.0、根指定的 pnpm 12.4.1，记录基线与候选完整 SHA、锁文件摘要、平台、工具实际版本、命令、退出码、耗时、失败样本和产物差异。证据由 Dot 留存，交接快照只列最近三项索引。工作树漂移时重取基线。无证据的检查保持未勾选。

统一遵守 [Dot 调度和提交约定](../archive/26-1228-01-26-1225-migrate-tsx-to-vpx/design.md)。安装、构建、脚本及浏览器测试均在 Dot 隔离云电脑执行，无发布凭据、无生产写入。禁止用真实发布、清理、通知或部署验证脚本。每阶段通过后记录可回退提交，失败时停止扩展，按阶段恢复相应配置、脚本与锁文件并复跑基线，不改写共享历史。公开入口、peer、最低运行版本或行为如需破坏性变化，先给出最小复现和影响包，等用户决定。

## Dot 终验与交接

A14 对照工作区和叶子配置清单，A15 检查 Vue、TypeDoc 和实际声明，A16 独立装包复测支持范围，A17 在同一候选重放完整 CI，并记录真实操作系统覆盖。A18（Astra，X High）独立复查 SHA、清单、压缩包摘要、任务与提交映射，调用阶段 02 的 [三站矩阵](../archive/26-1228-02-26-1225-migrate-tsup-to-tsdown/design.md) 在最终候选复测。操作系统缺口不得由模拟路径代替。

只对已经包含根版本与最终工件改动的候选出具结论。PR 记录每阶段输入和输出 SHA、各项通过/失败/未测数量、是否可回退和剩余风险。测试后仅在 PR 追加结果，避免为记录自身 SHA 再改提交。任何新提交均按新候选处理。完整 CI、脚本、12 包、类型消费者、视觉与 Windows 必测项未齐时保持草稿，不宣称整体通过。完成后把唯一结论回传原 Dot 对话，Codex 仅转述 Astra 的结论和缺口，等待后续决定。

## 人工复审：原生配置与依赖边界

分别验证类型检查、声明生成和 SFC 运行时解析。对照实际加载的 Vue、插件和编译器版本，优先由公共类型入口、依赖解析和项目边界解决问题。配置消费端保留直接默认导出。横查工作区和测试夹具，保留既有延期项并单列新的上游问题。

经人工复审，只有 VitePress 预设的构建配置改用仓库的 `skipLibCheck: true` 策略。它跳过声明文件内部检查，仍使用这些声明严格检查源码。保留原输入、`strict: true` 和装包矩阵标准。用同一项目显式传 `--skipLibCheck false` 复查并单列第三方诊断。

## 根检查入口

由 Turbo 按工作区依赖关系调度四个已有的 `prepare:types`，只缓存能随输入正确失效、能还原给消费者的成功产物。不得以全仓构建替代类型准备，不增设编排脚本。可复用的构建仅在输入、输出和执行目标一致时共享。

根 `pretypecheck` 调用 Turbo。Docus 读取 Docs Enhance 的构建产物，且 Nuxt 生成配置含绝对路径，缓存键纳入 pnpm 提供的根脚本目录。测试应用依赖组件库的 JS 和声明，使用 `$TURBO_ROOT$` 收录根缓存目录下的应用声明，排除增量编译状态。

根项目继续用 vue-tsc 检查测试项目，用 TypeScript 7 构建模式检查原有项目引用及 Nitro、Nuxt。日常检查使用增量判断，`--force` 留给显式复验。根检查的失败必须可见，避免缓存不完整的跨项目输入。Vitest 负责测试运行与 UI。
