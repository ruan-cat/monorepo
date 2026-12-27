---
order: 10
dir:
  order: 10
---

# 工具包

<!-- automd:badges color="yellow" name="@ruan-cat/utils" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/utils?color=yellow)](https://npmjs.com/package/@ruan-cat/utils)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/utils?color=yellow)](https://npm.chart.dev/@ruan-cat/utils)

<!-- /automd -->

这是阮喵喵开发的工具包，提供了一些工具函数。

## 文档站部署

Cloudflare Workers Builds 的生产分支是 `dev`，root directory 是 `/`，previews 关闭。文档 VitePress 配置通过相对路径引用 `vitepress-preset-config`。

VitePress 会从本包目录解析预设源码导入的 `@ruan-cat/docs-enhance`。保留这项开发依赖，让独立的 Turbo 文档构建先生成增强包产物，同时避免工具包与预设包循环依赖。

build 为 `pnpm i && pnpm exec turbo run build:docs --filter=@ruan-cat/utils`

deploy 为 `pnpm --dir packages/utils exec wrangler deploy`

include paths 为 `turbo.json`、`packages/utils/**`、`packages/vitepress-preset-config/**`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`。

## Install

<!-- automd:pm-install name="@ruan-cat/utils" -->

```sh
# ✨ Auto-detect
npx nypm install @ruan-cat/utils

# npm
npm install @ruan-cat/utils

# yarn
yarn add @ruan-cat/utils

# pnpm
pnpm add @ruan-cat/utils

# bun
bun install @ruan-cat/utils

# deno
deno install npm:@ruan-cat/utils
```

<!-- /automd -->

## 随包说明

构建产物含 Rolldown 运行时及其源自 esbuild 的互操作代码，适用包内 `LICENSE.md` 的 MIT 条款。Copyright (c) 2024-present VoidZero Inc. & Contributors. Copyright (c) 2020 Evan Wallace.

以下内联依赖同样适用 MIT 条款。

- consola 及其内含代码，Copyright (c) Pooya Parsa <pooya@pi0.io>、Copyright (c) Nate Moore、Copyright © Jorge Bucaran <https://jorgebucaran.com>。
- js-yaml，Copyright (C) 2011-2015 by Vitaly Puzrin。
- tinyglobby，Copyright (c) 2024 Madeline Gurriarán。
- fdir，Copyright 2023 Abdullah Atta。
- picomatch，Copyright (c) 2017-present, Jon Schlinkert.
- pnpm-workspace-yaml，Copyright (c) 2025-PRESENT Anthony Fu <https://github.com/antfu>、Copyright (c) 2025-PRESENT 三咲智子 Kevin Deng <https://github.com/sxzz>。
