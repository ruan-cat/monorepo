# 02 跨技能依赖与影响分析 · 持续发现

- resolved · **增量漏检**。用 `packages/skill-check/src/index.ts` 的 `checkSnapshot` 仅改名 `optional-clients.mjs`，`install-skills` 被跳过，退出 0。`connect-client.mjs` 第 17 行仍静态导入旧路径。新入口在整仓快照中返回 1，指出第 17 行；修正后为 0，两调用者均复核。

- resolved · **清单缺少输入路径**。独立审核发现 `discover.ts`、`history.ts` 与 `github.ts` 只收集技能和锁文件。任务 2.7–2.10 及 3.6–3.7 已补三类快照和检查点测试。固定提交键已涵盖清单。旧实现不含清单且单款意外带入，修复后本地与中央 32 项通过。

- resolved · **安装元数据**。`pnpm --offline --frozen-lockfile --ignore-scripts` 核对 importer 后报 `ERR_PNPM_NO_OFFLINE_META`，缺 `@bramus/specificity` 发布时间。仅变更现有已锁 Acorn 的直接引用，在私有包使用 `--prefer-offline --ignore-scripts --frozen-lockfile` 补齐 npm 元数据后，纯离线冻结安装复验通过。未降低策略。

- resolved · **分发副本漂移**。Oxfmt 处理新增源码后 `creator:check` 正确报告漂移。已从格式化后的源码构建并重生，通过 creator:check 和独立分发回归。不要手改。

- resolved · **跨插件平铺误报**。独立审查复现同插件引用通过而跨插件同级安装路径误报 missing-module。已按分发全集唯一技能名还原安装后路径，局部副本不能替代。独立复审 9 组样本两入口 JSON 一致。
