# Commitlint 的 ESM 配置与 Utils 的 CJS 兼容债务

## Why

[PR #179](https://github.com/ruan-cat/monorepo/pull/179) 保留了 Commitlint 的 CJS 入口。本变更单独跟踪后续迁移，当前只交付规划，实施和验收均待后续任务。

在 [08ac1cf6](https://github.com/ruan-cat/monorepo/commit/08ac1cf6d9c15223c31440b3db418969cb1f25d8) 对应的迁移验证中，`@commitlint/cli` 19.8.1 直接读取等价的 CJS 和 MJS 配置，合法消息均退出 0，非法消息均退出 3。本仓 `scopes --config` 只接受项目内相对 `.cjs` 路径，CJS 查询退出 0，MJS 在加载前被拒并退出 1。

## What Changes

- 同一工件跟踪 Utils 的兼容导出，分别判断项目配置、预设包格式和工具包子路径能否退役。先查消费关系与替代入口，本轮不删除任何路径。

- 让范围查询和初始化支持显式选择 `.mjs` 配置，保留原有 `.cjs` 项目的使用方式。
- 先验证两种格式在真实提交链上行为一致，再切换仓库根配置。预设包的 CJS 导出、声明和 CLI 是否退役需另行决定。

## Capabilities

### New Capabilities

- `commitlint-config-loading` 约定受信配置的加载、初始化和迁移行为。

### Modified Capabilities

无。继续遵守 `skill-commit-scopes` 对受信配置和只读查询的约束。

## Impact

后续涉及预设包 CLI、模板、消费端文档和测试，根迁移还涉及 Git 钩子、提交助手和 CI。详见 [迁移与回滚设计](./design.md)、[行为要求](./specs/commitlint-config-loading/spec.md) 和 [待办清单](./tasks.md)。
