---
date: "2026-12-28"
status: resolved
tags: ["TypeScript", "tsconfig.json", "TS2883", "Nitro", "H3"]
related_skills: ["nitro-api-development", "init-shadcn-docs-nuxt"]
---

# 2026-12-28 两个 Nitro Worker 重复参与声明生成导致 TS2883

## 症状

修复 Docs Enhance 测试后，根类型检查继续执行到 TypeScript 7.1.2，Skill Router 两个路由报 5 条 TS2883。默认导出的推断类型需要引用 pnpm 内部路径中的 H3。没有发现请求处理失败的证据。

## 误导信号与首条可信线索

错误位置在处理器。仅调换项目输入顺序，错误就转移到通知服务，变为 2 条。单独检查 `tsconfig.test.json` 通过。这个对照提示应先检查哪个项目同时编译了两个 Worker。

改成从 `h3` 导入的 `4233494a` 和根项目固定 H3 并写入 `types` 的 `ae37cae6` 都曾通过检查。两个方案均已撤回。后者额外要求维护者跟踪 Nitro 的传递依赖版本，还让根目录下原本未声明 H3 的消费者有机会解析到它。

## 根因

两个 Worker 都从 `nitro/h3` 导入。普通 pnpm 布局下，两份 Nitro 3.0.260610-beta 位于不同的物理目录，运行时入口和类型入口均重导出 H3，最终解析到同一份 H3 2.0.1-rc.22。

`tsconfig.path.json` 的广泛匹配把两个 Worker 放入同一声明项目，又重复收录了 `tsconfig.test.json` 已完整检查的 Skill Router。该组合触发了声明生成时的类型引用问题。[TypeScript #65601](https://github.com/microsoft/TypeScript/issues/65601) 有类似复现，具体编译器内部原因仍待上游确认。Nuxt 文档站的 H3 跨代运行时冲突需另查实际解析链。

## 有效修复

保留两个 Worker 的 `nitro/h3` 入口，将测试检查与文档声明生成分开。[测试项目](../../tsconfig.test.json) 跟随测试实际导入，只做类型检查。业务源码由包内配置覆盖，[文档项目](../../tsconfig.docs.json) 负责 Vue 声明。已退役 `tsconfig.path.json`，无需逐个排除 Worker 或在根单独固定 H3。详见 [迁移与验收](../../openspec/changes/archive/26-1229-03-26-1225-upgrade-typescript-7-1/tasks.md#15-退役路径项目分开测试检查与文档声明)。

## 复验实证

Windows、Node.js 24.24.0、pnpm 12.31.0，普通布局冻结安装。先准备工作区构建产物，再按顺序验证。

以下为退役前定位问题的历史对照，旧命令不适用于当前检出。当前复验使用 `pnpm run typecheck` 和下述强制检查。

1. 对两份配置分别执行 `pnpm exec tsc -p <配置> --listFilesOnly`。剔除 node_modules 后，前后仓库文件并集均为 520 个。路径项目减少的 48 个 TypeScript 输入逐一出现在测试项目中。根检查图仍为 32 项。
2. `pnpm exec tsc -p tsconfig.path.json --emitDeclarationOnly` 通过。移走测试项目增量记录和两份生成的路由声明后，`pnpm run typecheck` 重新生成声明。三份处理器声明均引用 `nitro/h3`。
3. 临时在 favicon 路由给数字变量赋字符串，根命令报 TS2322，退出 1。还原后根命令和 `pnpm exec tsc -b tsconfig.check.json --noEmit --force` 均退出 0。两个 Worker 单测 74 项通过。

### 退役路径项目后的复验

按相同口径比较调整前后的 Git 跟踪文件，受检集合均为同一批 595 项，根图仍有 32 个项目。旧项目独有的 25 个输入分别由根工具项目接管 17 个、文档项目接管 7 个、测试项目接管 1 个。移走文档声明和增量记录后，根检查重新生成 4 份 Vue 声明，根检查和强制检查均通过，Docs Enhance 与两个 Worker 的 91 项单测通过。

临时增加第三个 Worker 时，只登记项目引用，无需扩展排除名单。分别向新测试和未被导入的源码注入错误，根检查两处均报 TS2322。测试因两个项目覆盖而重复报告。判断是否漏检要核对文件集合和错误位置，不能只比较诊断总数。

## 后续约束

先看实际报错项目及其 `tsconfig.json` 继承链。用 `--showConfig`、`--listFilesOnly` 和按需的 `--traceResolution` 核对输入、别名、项目引用和声明输出。分别复现包级检查、跨包检查和声明生成。调整项目边界时必须证明文件仍受检查、真实错误仍被拒绝、声明消费者仍有可用产物。

1. **不要先给上游打声明补丁。** 先证明公开入口确实缺少约定类型，排查测试文件是否误入发布项目。见 [前次工具链事故](./26-1227-toolchain-migration-overengineering.md)。
2. **不要先安装或锁定传递依赖。** 先从实际导入方验证解析链，区分直接消费、框架重导出和编译器生成的引用。仅为消除诊断而增加依赖会引入额外的版本维护责任。
3. **不要先改变业务语义或框架惯用写法。** 保留公开入口、处理器推断、返回值和原测试。禁止仅为消除声明错误改用底层导入、手写复杂泛型或削弱检查。
