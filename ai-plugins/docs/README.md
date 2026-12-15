# AI Plugins 使用总览

在 `ai-plugins/` 中，插件按用途分组。可以从平台市场安装一整套插件，也可以只选一款技能。

## 按需求查找

- **找技能**。在 [技能目录](./skills-catalog.md) 中查名称、用途、版本和必要依赖，点击名称可读源码。
- **看公共规则**。直接阅读 [全局指令全文](../../docs/global-ai-instructions.md)，或了解 [全局、项目与局部指令的分工](./ai-instructions.md) 以及如何核验客户端。
- **改技能**。按 [技能开发与维护](./skills-development.md) 找到创建、整改、检查和发布入口。仓库的分发要求见 [维护细则](../../docs/agent-maintenance.md#技能分发与市场)。

## 可安装插件

- [common-tools](../common-tools/README.md) 提供常用的通用工具。
- [dev-skills](../dev-skills/README.md) 支持工程开发流程。
- [low-frequency-skill](../low-frequency-skill/README.md) 收录低频工具，遇到对应任务时再选装。

## 按平台安装

[Claude Code](../../.claude-plugin/README.md)、[Cursor](../../.cursor-plugin/README.md) 和 [Codex](../../.agents/plugins/README.md) 各有独立的市场入口。按对应说明安装和更新插件。

## 用 `npx skills` 安装技能

参阅 [安装、更新与卸载技能](./use-vercel-skills-install.md)，按插件组或技能名选择范围。
