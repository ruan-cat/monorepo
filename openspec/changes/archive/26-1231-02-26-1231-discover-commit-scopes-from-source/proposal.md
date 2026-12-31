# 从 Git 快照发现提交范围

[系列交接与实施顺序](../26-1231-01-26-1231-query-skills-from-github/handoff.md) · 本轮仅提案

## Why

`skill-scopes.ts` 在指定分发根时要求登记文件。直接删文件会让合法提交在进入 CI 之前失败。

## What Changes

- 增加显式配置分发根、未指定 Registry 的源码发现模式，暂存分析以索引为准。迁移本仓配置，保留显式旧配置及错误提示。
- 按公共包流程准备 Changeset 和发布验收。**兼容性** 本仓取消手工登记义务，旧项目声明的清单仍然有效。若需废弃旧选项，先重新评估破坏性版本。
- 排除 CJS 到 ESM 迁移及日志解析器重写。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `skill-commit-scopes` 更新合法范围、推荐及真实发布识别依据。

## Impact

影响 `@ruan-cat/commitlint-config`、根提交配置及钩子调用者。验证索引与工作区同名文件内容不同时是否仍推荐正确原名。另有 ESM 活跃提案，执行时核对实际入口。
