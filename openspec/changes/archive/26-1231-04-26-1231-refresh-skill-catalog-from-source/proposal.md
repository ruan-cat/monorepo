# 从源码独立刷新 GitHub 技能目录

[系列交接与实施顺序](../26-1231-01-26-1231-query-skills-from-github/handoff.md) · 本轮仅提案

## Why

第三方读者仍需要在 GitHub 直接浏览技能目录。现有生成程序先验证 JSON，完整发布还会因目录过期停止。

## What Changes

- 保留 `ai-plugins/docs/skills-catalog.md`、导航和 Release 生成入口，直接从正式入口读取内容与依赖，支持独立检查和异步补生成。
- **BREAKING** 目录单独陈旧不再阻塞发版，独立检查仍返回失败。无效技能源码继续阻断。最终切换随第 05 组完成。
- 不引入自动向正在发布的分支写入的机器人，不将 Markdown 反向用作服务数据源。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `skill-catalog` 调整目录新鲜度的判定和发布预检行为。

## Impact

影响目录生成 CLI、渲染器和读者入口。实际发布快照、钩子、CI 的强制切换由第 05 组负责。用“目录旧但源码合法”和“源码非法”验证两条路径不会混淆。
