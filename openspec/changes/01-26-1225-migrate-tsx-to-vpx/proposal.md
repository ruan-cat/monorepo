# 1/3 脚本运行器

## Why

根脚本、CI 和独立技能依赖不同的 tsx 入口。先固定脚本行为，后续打包和编译器错误才容易定位。

## What Changes

- **BREAKING** 用本地 Vite+ 的 vpx 和 vite-plus/register 运行自有脚本，迁移预加载、动态导入、解释器行和安装说明。
- 经用户审核并正式启动后，按一个面向 dev 的草稿 PR 在 Dot 隔离云电脑执行，Codex 只协调、通知和汇总，Dot 内部 Astra（effort = X High）独立审核。在 Dot 云电脑核实执行环境，按批次回读 Astra 实际模型、启动数、命令证据与远端提交映射。公开包如需改变兼容承诺，暂停并提交差异供讨论。

## Capabilities

### New Capabilities

- `typescript-script-runtime` — 脚本可在没有全局 tsx 的环境运行，错误和参数可追踪。

### Modified Capabilities

无。沿用现有 Node 运行基线和技能隔离要求。

## Impact

覆盖工作区、Actions、真实分发脚本及可选 peer 评估。保留 pnpm、Turbo，排除独立模板。

按顺序验收，前一阶段未通过不得切换下一阶段。[1 脚本](../01-26-1225-migrate-tsx-to-vpx/design.md) → [2 构建](../02-26-1225-migrate-tsup-to-tsdown/design.md) → [3 类型与标签](../03-26-1225-upgrade-typescript-7-1/design.md)。
