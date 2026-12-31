# 让搬到仓库根目录的 Vercel 函数独立运行

[从交接入口开始](handoff.md) · [实验设计](design.md) · [验收契约](specs/vercel-output-portability/spec.md) · [唯一任务清单](tasks.md)

## Why

贡献站构建成功、部署就绪，真实路由却报缺包。在 [旧版 Linux 产物对照](https://github.com/ruan-cat/monorepo/blob/ae43f2d68a006753f862158ce357d57a3a606810/docs/reports/26-1231-vercel-output-symlinks.md#L115-L155) 中，默认复制保留了 924 个普通文件，却将 12 条内部相对链接改写为指回源树的绝对链接，隐藏源后导入失败。

## What Changes

- 给 `@ruan-cat/utils` 的 `move-vercel-output-to-root` 建立可观察的交付条件。原件自足时，副本在源目录离线后仍从自身加载正确版本。保留已有显式 `--dereference`、自定义路径、清理和预演语义。
- 用同一份构建结果验证搬运策略。优先验证 `verbatimSymlinks: true`，用 Node 24.24.0 和 26.15.1 分开检验解引用，Node 22 只作历史对照。选择依据是隔离后仍可运行，详情见设计。
- 用八个外部仓库区分原件缺陷、复制损坏、平台差异和应用问题。先让最能否定假设的样本参与。尤其核查 eams 11 月修复前的原件是否已经缺包。
- 按导入者核对版本并实测请求和渲染，形成可重复的回归方法。逐条验证哪些 `noExternal`、`inline`、`overrides` 可以撤去，列出必须保留的理由。

### 范围与非目标

2026-12-31 评审约定将公共行为、跨仓证据和验收放进一个变更。所有批次回答同一个问题，即只改复制能否让本来自足的产物独立运行。本轮只准备规划和审阅材料，未启动云端批次，未修改实现。

不要求所有仓库统一升级 Node，不预先移除任何补丁，不强制所有项目采用根目录回迁。构建内存、内容索引、框架版本冲突只作反例和分流依据。公共包发布、生产变更及其他仓库的业务迁移另行决策。不创建定时任务。

## Capabilities

### New Capabilities

- `vercel-output-portability` — 保证可移植输入在搬运后仍能从目标树独立解析，保留显式解引用和已有输出布局。

### Modified Capabilities

无。现有 `vercel-cli-decoupling` 处理部署命令的依赖检测，与函数产物的可移植性分开维护。

## Impact

- 公共仓负责 [复制实现](../../../packages/utils/src/node-esm/scripts/move-vercel-output-to-root/index.ts)、[回归测试](../../../packages/utils/src/node-esm/scripts/move-vercel-output-to-root/index.test.ts) 和用户说明。新增规格只描述目标行为，尚未进入正式规格。
- [实验仓](https://github.com/ruan-cat/shadcn-docs-nuxt-production-repro) 长期保存分轮 Markdown、失败样本和阶段报告。其余仓库提供历史输入及验收场景。跨仓记录以提交和相对路径相互引用，避免复制大产物或另开一份待办。
- 对原件内部自足的用户，预期修复独立运行。依赖树外资源、绝对链接、目录联接及特殊清理策略仍有兼容风险。若需要改变原有行为，先补影响、回退与迁移评审。
