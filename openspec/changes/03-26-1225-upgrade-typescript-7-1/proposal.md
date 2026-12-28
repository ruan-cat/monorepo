# 3/3 工作区类型检查与根里程碑

## Why

根使用 TS 5.9，Vite 插件仍声明 4.9。统一直接工具版本可让维护者用同一套诊断复现问题。

## What Changes

- 由现有 Turbo 调度并缓存类型准备，日常检查可增量运行。保持 Vue、Nuxt、Nitro 和 TypeScript 项目引用的检查范围。
- 以普通 pnpm 布局下的构建、根类型检查、强制检查和相关测试作为日常验收依据。独立装包保留严格正反例，新增回归阻止验收。对照复现且已逐项评估的存量问题按 [处置记录](tasks.md#12-独立装包的五组已知失败) 收尾，保留失败结果和公开兼容承诺。
- **BREAKING** 将工作区自有 TypeScript 工具固定在 7.1 补丁线，适配配置、类型生成和文档工具，验收根私有包 5.0.0。
- 经用户审核并正式启动后，按一个面向 dev 的草稿 PR 在 Dot 隔离云电脑执行，Codex 只协调、通知和汇总，Dot 内部 Astra（effort = X High）独立审核。核实最终远端 SHA、跨平台覆盖和证据清单，未通过时保留草稿状态。公开包如需改变兼容承诺，暂停并提交差异供讨论。

## Capabilities

### New Capabilities

- `workspace-type-checking` — 每个适用项目均可核对编译器版本、诊断和消费侧声明。

### Modified Capabilities

无。沿用现有 Node 运行基线和技能隔离要求。

## Impact

含根、示例、练习、插件、测试和共享配置。排除独立模板、历史样本与第三方私有依赖。公开包独立定版。

按顺序验收，前一阶段未通过不得切换下一阶段。[1 脚本](../archive/26-1228-01-26-1225-migrate-tsx-to-vpx/design.md) → [2 构建](../archive/26-1228-02-26-1225-migrate-tsup-to-tsdown/design.md) → [3 类型与标签](../03-26-1225-upgrade-typescript-7-1/design.md)。
