---
date: "2026-12-27"
status: resolved
tags: ["框架迁移", "过度工程化", "tsdown", "Nitro", "TypeScript"]
related_skills: []
---

# 2026-12-27 工具链迁移过度工程化与 Nitro 接口语义退化

## 症状

[PR #179](https://github.com/ruan-cat/monorepo/pull/179) 升级到 TypeScript 7.1.2 和 tsdown 0.23.12，用户要求保留业务行为和代码可读性。代理为消除 TS2883，在 Nitro 路由手写 `EventHandlerWithFetch` 泛型，读者得先理解框架类型才能看懂一次重定向。多个包还重复实现了许可归属扫描、文件复制和 watch 钩子。

## 误导信号与首条可信线索

报错指向处理器，容易让人怀疑回调签名。保留 `packages/cf-build-notifier/server.ts` 原写法，包内检查通过，仅根复合项目生成声明时触发 TS2883。单改 `moduleDetection` 无效。只把 `defineHandler` 的导入来源换成 `nitro/h3`，声明就能引用可命名的类型。这个对照把问题缩小到该入口的声明导出。

## 根因

代理把类型检查通过和防御所有极端情况当成迁移目标，忽略了框架已有的类型推断和构建器已有的复制能力。另一个独立问题出在 utils 的生产编译范围。测试引入 Vitest，再经 optional-types 引入 happy-dom，指定 `types` 仍会沿依赖链加载这些声明。

## 有效修复

[修复快照](https://github.com/ruan-cat/monorepo/commit/08ac1cf6d9c15223c31440b3db418969cb1f25d8) 保留通知服务的回调写法，将 `packages/skill-router-mcp` 下的 `server/routes/favicon.ico.get.ts` 和 `server/api/mcp.post.ts` 恢复到 dev 原文。图标路由直接表达跳转语义。

```ts
export default defineHandler(() => redirect("/favicon.svg", 302));
```

`packages/utils/tsconfig.build.json` 分离生产编译和测试环境后，移除了 `happy-dom@20.14.6` 的声明补丁。19 个测试文件及 Vitest 配置仍由根项目按严格模式检查。

把普通资源复制交还给 tsdown 的 `copy`，删除重复的许可扫描和构建钩子。六份配置从 369 行降至 203 行，没有把逻辑搬到新的辅助文件。通知素材的链接检查仍保留，因为直接复制会把指向素材树外的链接带入产物。

内联依赖的许可文件随包分发。实测 pnpm 12.31.0 将 `dist` 子目录中名为 `LICENSE` 的第三方文件当成包自身的许可，导致 `docs-enhance` 和 `utils` 的压缩包漏掉仓根 `LICENSE.md`。仅给第三方许可文件名加上包名前缀，重新装包即同时保留两者。

## 复验实证

在 Node 24.24.0 新进程中运行 `pnpm run ci`，代码构建 23/23、文档构建 13/13 通过。用 `pnpm pack` 打出 12 个包并独立安装，逐包比对根许可原文，验证 11 个 CLI 和 37 个运行时及源码入口。MCP 单测 41 项、Worker 测试 2 项、集成测试 4 项通过。健康检查返回 200，图标请求返回 302，目标为 `/favicon.svg`。

本案例解决的是迁移引入的额外复杂度和接口可读性问题。`pnpm run typecheck` 仍有 9 条已知测试诊断，装包类型正例仍有 5 组延期，原始结果保留在 PR 中。

## 后续约束

1. 保留惯用的框架入口，先用原业务代码复现。分别跑包级检查、根项目声明生成和实际请求，判断在哪一步失效。
2. 每次只改一个变量。先查公开类型入口、编译范围与测试依赖引入链，再决定是否需要显式类型或补丁。生产和测试分开时核对原文件仍受检。
3. 先试工具自带能力。审查配置和辅助脚本的总复杂度。每个特殊分支都应能回答「删掉它，哪个真实用例会失败」。确实要保留的补丁应记录触发条件、复验方法和移除条件。
4. 解开压缩包核对许可、静态资源和导出，再独立安装并调用真实入口。构建成功只能证明构建步骤通过。
