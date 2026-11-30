# 阮喵喵的单仓

[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/ruan-cat/monorepo)

这里存放了阮喵喵封装的`依赖包`和`各种小工具`，以 monorepo 的形式存储。

## 文档站部署

本仓五个 VitePress 文档站不再用 Vercel 推送 dist。公开地址是 `utils.ruan-cat.com`、`vitepress-preset.ruan-cat.com`、`ccntf.ruan-cat.com`、`dm.ruan-cat.com`、`vc.ruan-cat.com`。main 合并不部署这五个文档站。Turbo 远程缓存仍使用 Vercel token。

本仓根目录不再锁定 `vercel` devDependency。需要在本仓直接调用 vercel CLI（例如 `vercel deployment ls`、`vercel-deploy-tool` 自检等）时，请使用 `pnpm dlx vercel@latest` 按需拉起，或在外部全局安装。

<!--
  带有ruan-cat风味的monorepo包仓库。一个基于pnpm+monorepo架构的node仓库。子项目包括vitepress预设配置、taze预设配置、claude code插件商城、claude code通知工具等。
 -->

## `@ruan-cat/utils`

工具包项目。

<!-- automd:badges color="yellow" name="@ruan-cat/utils" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/utils?color=yellow)](https://npmjs.com/package/@ruan-cat/utils)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/utils?color=yellow)](https://npm.chart.dev/@ruan-cat/utils)

<!-- /automd -->

## `@ruan-cat/vercel-deploy-tool`

vercel 部署工具。

<!-- automd:badges color="yellow" name="@ruan-cat/vercel-deploy-tool" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/vercel-deploy-tool?color=yellow)](https://npmjs.com/package/@ruan-cat/vercel-deploy-tool)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/vercel-deploy-tool?color=yellow)](https://npm.chart.dev/@ruan-cat/vercel-deploy-tool)

<!-- /automd -->

## `@ruan-cat/vitepress-preset-config`

vitepress 预设。

<!-- automd:badges color="yellow" name="@ruan-cat/vitepress-preset-config" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/vitepress-preset-config?color=yellow)](https://npmjs.com/package/@ruan-cat/vitepress-preset-config)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/vitepress-preset-config?color=yellow)](https://npm.chart.dev/@ruan-cat/vitepress-preset-config)

<!-- /automd -->

## `@ruan-cat/vuepress-preset-config`

vuepress 预设。

<!-- automd:badges color="yellow" name="@ruan-cat/vuepress-preset-config" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/vuepress-preset-config?color=yellow)](https://npmjs.com/package/@ruan-cat/vuepress-preset-config)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/vuepress-preset-config?color=yellow)](https://npm.chart.dev/@ruan-cat/vuepress-preset-config)

<!-- /automd -->

## `@ruan-cat/claude-notifier`

在 Claude Code 任务完成后，发送 Windows 系统通知。

<!-- automd:badges color="yellow" name="@ruan-cat/claude-notifier" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/claude-notifier?color=yellow)](https://npmjs.com/package/@ruan-cat/claude-notifier)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/claude-notifier?color=yellow)](https://npm.chart.dev/@ruan-cat/claude-notifier)

<!-- /automd -->

## `@ruan-cat/release-toolkit`

基于 changelogen 增强 changesets 工作流的发布工具包，提供语义化提交解析和 GitHub Release 同步功能。

<!-- automd:badges color="yellow" name="@ruan-cat/release-toolkit" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/release-toolkit?color=yellow)](https://npmjs.com/package/@ruan-cat/release-toolkit)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/release-toolkit?color=yellow)](https://npm.chart.dev/@ruan-cat/release-toolkit)

<!-- /automd -->

## `@ruan-cat/commitlint-config`

commitlint 配置。

<!-- automd:badges color="yellow" name="@ruan-cat/commitlint-config" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/commitlint-config?color=yellow)](https://npmjs.com/package/@ruan-cat/commitlint-config)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/commitlint-config?color=yellow)](https://npm.chart.dev/@ruan-cat/commitlint-config)

<!-- /automd -->

## `@ruan-cat/generate-code-workspace`

生成工作区配置文件。

<!-- automd:badges color="yellow" name="@ruan-cat/generate-code-workspace" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/generate-code-workspace?color=yellow)](https://npmjs.com/package/@ruan-cat/generate-code-workspace)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/generate-code-workspace?color=yellow)](https://npm.chart.dev/@ruan-cat/generate-code-workspace)

<!-- /automd -->

## `@ruan-cat/taze-config`

taze 配置。

<!-- automd:badges color="yellow" name="@ruan-cat/taze-config" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/taze-config?color=yellow)](https://npmjs.com/package/@ruan-cat/taze-config)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/taze-config?color=yellow)](https://npm.chart.dev/@ruan-cat/taze-config)

<!-- /automd -->

## `@ruan-cat/vite-plugin-ts-alias`

将 tsconfig.paths 配置转换成 vite 的 alias 路径别名。

<!-- automd:badges color="yellow" name="@ruan-cat/vite-plugin-ts-alias" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/vite-plugin-ts-alias?color=yellow)](https://npmjs.com/package/@ruan-cat/vite-plugin-ts-alias)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/vite-plugin-ts-alias?color=yellow)](https://npm.chart.dev/@ruan-cat/vite-plugin-ts-alias)

<!-- /automd -->

## AI 插件市场

[![Claude Code Plugin Version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fruan-cat%2Fmonorepo%2Fmain%2F.claude-plugin%2Fmarketplace.json&query=%24.metadata.version&label=Claude%20Code%20Plugin&color=blueviolet&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0id2hpdGUiPjxwYXRoIGQ9Ik0xMiAyQzYuNDggMiAyIDYuNDggMiAxMnM0LjQ4IDEwIDEwIDEwIDEwLTQuNDggMTAtMTBTMTcuNTIgMiAxMiAyem0wIDE4Yy00LjQyIDAtOC0zLjU4LTgtOHMzLjU4LTggOC04IDggMy41OCA4IDgtMy41OCA4LTggOHoiLz48cGF0aCBkPSJNMTIgNmMtMy4zMSAwLTYgMi42OS02IDZzMi42OSA2IDYgNiA2LTIuNjkgNi02LTIuNjktNi02LTZ6bTAgMTBjLTIuMjEgMC00LTEuNzktNC00czEuNzktNCA0LTQgNCAxLjc5IDQgNC0xLjc5IDQtNCA0eiIvPjwvc3ZnPg==)](https://github.com/ruan-cat/monorepo/tree/main/.claude-plugin)

本仓库提供多平台 AI 插件与技能分发，当前支持 Claude Code、Cursor 与 Codex。

### 文档入口

- [`ai-plugins/docs/use-vercel-skills-install.md`](./ai-plugins/docs/use-vercel-skills-install.md)
- [`ai-plugins/docs/README.md`](./ai-plugins/docs/README.md)
- [`.claude-plugin/README.md`](./.claude-plugin/README.md)
- [`.cursor-plugin/README.md`](./.cursor-plugin/README.md)
- [`.agents/plugins/README.md`](./.agents/plugins/README.md)
