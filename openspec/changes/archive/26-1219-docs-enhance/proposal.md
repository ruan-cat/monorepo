## Why

Common（Docus / Nuxt / Vue）和 QQ Bot Task（Fumadocs / React）各自维护表格复制和图表查看。近期要让两个来源项目都能消费同一份 npm 产物，同时让本仓 VitePress 预设能复用。原型仍依赖手写工具栏、测试专用颜色和合成 SSR 页面。

## What Changes

- 新增 `@ruan-cat/docs-enhance` 和三个私有 playground。统一跨框架工具栏、主题、静态预览和导出。
- 内容插件保留原文，浏览器在水合后渐进增强。Vue / React 独立入口，VitePress 通过现有钩子接入。
- 建立可公开复现的文档语料与两站私有回接验收，分开记录。

## Capabilities

### New Capabilities

- `docs-enhance` 文档交互、内容编译、主题与跨宿主分发验证。

### Modified Capabilities

无。

## Impact

新增 packages/docs-enhance 与 demos/docs-enhance-*，更新 pnpm 锁。保留 PR 原型作为行为基线。私有站源码、运行数据与凭据不得进入公开示例。发布、站点部署及替换原查看器独立决策。
