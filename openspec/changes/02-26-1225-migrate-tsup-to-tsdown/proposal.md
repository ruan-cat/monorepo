# 2/3 发布包构建

## Why

12 个包依赖 tsup，包含多格式、资源复制和基于构建元数据的许可证生成。先在旧编译环境验证打包差异。

## What Changes

- **BREAKING** 以独立 tsdown 替换 tsup 的配置、CLI、监听和生成脚本，逐包核对实际消费结果。
- 七个发布包的 tsdown 配置只描述构建与业务资源，不收集、校验、复制或拼接许可。以实际打包内容核对必要声明，不新增生成脚本。
- 经用户审核并正式启动后，按一个面向 dev 的草稿 PR 在 Dot 隔离云电脑执行，Codex 只协调、通知和汇总，Dot 内部 Astra（effort = X High）独立审核。核对 12 包的独立验收及三站视觉证据，按包拆分提交并复测所有退回项。公开包如需改变兼容承诺，暂停并提交差异供讨论。

## Capabilities

### New Capabilities

- `package-build-outputs` — 支持从干净检出构建可安装、可加载且许可证完整的产物。

### Modified Capabilities

无。沿用现有 Node 运行基线和技能隔离要求。

## Impact

涉及共享配置、Vite 插件、工具包、Creator 生成物和仓内建包规则。保留源码导出及公布的运行时与类型入口。

按顺序验收，前一阶段未通过不得切换下一阶段。[1 脚本](../01-26-1225-migrate-tsx-to-vpx/design.md) → [2 构建](../02-26-1225-migrate-tsup-to-tsdown/design.md) → [3 类型与标签](../03-26-1225-upgrade-typescript-7-1/design.md)。
