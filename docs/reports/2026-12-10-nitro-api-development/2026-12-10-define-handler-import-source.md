# 2026-12-10 defineHandler 导入路径调研

完成工具是 Cursor 的 agent team 子代理。探索与编辑模型是 grok-4.7-low。主代理是 Grok 4.7。

本报告只转写证据文件 `docs/reports/2026-12-10-nitro-api-development/evidence/define-handler-import.md` 里已经写下的抓取结果。证据结论段和逐字引用不一致时，以引用为准，并记入「缺口」。

## 过期前提

本报告是 **2026-12-10** 的快照，会过期腐烂。它不是 Nitro 导入规范的长期真值。

证据文件写明：下面任一变化，该快照即过期。这些 SHA、版本或 URL 正文任一变化，本报告就过期。未来 agent 必须重新抓取同一批地址并对比 SHA，不得把本报告结论写进技能当作当前规范。若重抓结果与本报告不一致，以重抓结果为准。

证据记录的 commit SHA：

- antfu/skills 默认分支 `main`：`4d26183aa3b91563455ad335ddaecd110711b59c`
- nitrojs/nitro 默认分支 `main`：`a8929855d8cf432ce93d0f378258732e0f07315a`
- 该 nitro main 提交里 `src/runtime/nitro.ts` 的 blob SHA：`e628757f7fd28ae6e96e6e31758a66d30c3f4610`
- 该 nitro main 提交里 `lib/h3.mjs` 的 blob SHA：`2371d1877ef619ed721cc82f9d9cc6d5bd5c70c2`
- 证据作为背景记下的 PR https://github.com/nitrojs/nitro/pull/4097 merge commit：`e1f0057d3356a0762c2c2cf908100e17a5d71ccd`（证据写明这只作背景，不以该 PR 代替本次 main 源码）

证据记录的包版本：

- 上述 nitro main 提交的 `package.json` `version`：`3.0.261103-rc`
- antfu 技能头写的基线：`The skill is based on Nitro v3 (beta, 3.0.260903), generated at 2026-09-25.`
- 本仓库已安装 nitro：`3.0.260610-beta`（`packages/skill-router-mcp` 与 `packages/cf-build-notifier` 的 `node_modules/nitro`；pnpm 实体目录为 `node_modules/.pnpm/nitro@3.0.260610-beta_doten_43f8b1095d609822cafd798926c09fbd`）
- 该已安装树同树的 h3：`2.0.1-rc.22`

证据打开或抓取过的 URL：

- https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/SKILL.md
- https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/references/core-routing.md
- https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/references/advanced-migration.md
- https://nitro.build/docs
- https://nitro.build/guide
- https://v3.nitro.build/
- https://nitro.build/docs/utils
- https://nitro.build/docs/routing
- https://nitro.build/docs/migration
- https://nitro.build/blog/v3-beta
- https://v2.nitro.build/guide/utils
- https://github.com/nitrojs/nitro/pull/4097

证据还写到 https://nitro.build/guide 的 og 图为 `https://nitro.build/_og/docs.png`。这是该页属性，不是另一份独立打开的 API 文档。官方文档页面本身没有单独的 git SHA，只有 2026-12-10 的打开记录。

证据关联的抓取命令是 `gh api repos/antfu/skills/commits/main --jq .sha`。证据没有附上该命令的原始 stdout，只把结果写成上面的 antfu/skills SHA。本报告不补造命令输出。

## 问题

用户要判断的是：官方文档过时了，还是 antfu 技能过时了。比较对象是 `defineHandler` 该从 `"nitro"` 导入，还是必须从 `"nitro/h3"` 导入。比较时点是 2026-12-10 这一次快照：antfu/skills `4d26183aa3b91563455ad335ddaecd110711b59c`、nitro main `a8929855d8cf432ce93d0f378258732e0f07315a`（`package.json` 版本 `3.0.261103-rc`），以及当日打开的上列文档 URL。

## 主张

在这一时点上，就 `defineHandler` 的推荐导入路径而言，官方 v3 文档和 antfu 技能写的是同一层，都不能被判成过时。两边都把处理器写成 `import { defineHandler } from "nitro"`，把 H3 工具放到 `nitro/h3`。

和这一层不一致的，是本仓库 `nitro-api-development` 冲突表「本技能」列，以及「`defineHandler` 必须从 `nitro/h3` 导入」这句写法。nitro main 源码和已安装的 `3.0.260610-beta` 都同时再导出这个名字：根入口点名再导出，`nitro/h3` 用 `export * from "h3"`。因此「必须从 `nitro/h3` 导入」对不上当前文档的推荐入口；证据没有写「只能从其中一个导入」。

## 证据

### antfu/skills

技能头原句：

> The skill is based on Nitro v3 (beta, 3.0.260903), generated at 2026-09-25.

证据写明：`SKILL.md` 正文没有 `import { defineHandler }` 代码行，只把 routing 指到 `defineHandler`。分层示例在 references 里。

`core-routing.md` 逐字：

```ts
import { defineHandler } from "nitro";
```

同文件另有：

```ts
import { defineHandler, HTTPError } from "nitro";
```

以及：

```ts
import { defineHandler } from "nitro";
import { basicAuth } from "nitro/h3";
```

请求体原句：`Read the body with native Request methods (H3 v2 dropped readBody):` 随后是 `event.req.json()` / `text()` / `formData()`。

`advanced-migration.md` 迁移表把 Handlers, config, plugins, errors 的 v3 import 写成 `` `nitro` (`defineHandler`, `defineConfig`, `definePlugin`, `defineErrorHandler`, `HTTPError`, `defineWebSocketHandler`, `defineRouteMeta`, `defineServerEntry`, `serverFetch`) ``，把 H3 utilities 写成 `nitro/h3`。

同文件示例：

```ts
import { defineHandler, definePlugin, defineErrorHandler, HTTPError, serverFetch } from "nitro";
import { getQuery, getCookie } from "nitro/h3";
```

Handler 迁移 diff：

```diff
- import { eventHandler, defineEventHandler, createError } from "nitro/h3"
+ import { defineHandler, HTTPError } from "nitro"
```

原句：`All H3 utils import from nitro/h3.`

### 2026-12-10 打开的官方文档

| 打开的 URL                         | 证据记录的页面                            | 与 defineHandler 相关的原句                                                                                                                                                   |
| ---------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| https://nitro.build/docs           | 标题 Introduction - Nitro，地址仍为该 URL | 本页示例是 `import { nitro } from "nitro/vite"`，没有 `defineHandler`                                                                                                         |
| https://nitro.build/guide          | 正文与 Introduction 相同                  | 未出现独立 guide 文档树，也没有 `defineHandler`                                                                                                                               |
| https://v3.nitro.build/            | 营销首页，标题 Build Full-Stack Servers   | 示例是 `import { defineCachedHandler } from "nitro/cache"` 与 `import { H3 } from "h3"`，没有 `defineHandler` 的 import                                                       |
| https://nitro.build/docs/utils     | 标题 Server Utilities - Nitro             | `Define an event handler` 对应 `` `import { defineHandler } from "nitro"` ``；`Read the body, query, cookies, ...` 对应 `` `import { readBody, getQuery } from "nitro/h3"` `` |
| https://nitro.build/docs/routing   | 标题 Routing - Nitro                      | `import { defineHandler } from "nitro";`                                                                                                                                      |
| https://nitro.build/docs/migration | 标题 Migration Guide - Nitro              | 见下方原句                                                                                                                                                                    |
| https://nitro.build/blog/v3-beta   | 标题 Nitro v3 Beta is here!               | `import { defineHandler } from "nitro";`                                                                                                                                      |
| https://v2.nitro.build/guide/utils | 标题 Server Utils，这是 v2                | `Nitro enables all h3 utils as auto imports so you can use defineEventHandler, readBody, etc. without manually importing them.` 没有 `defineHandler`，也没有 `nitro/h3`       |

https://nitro.build/docs/utils 原句：

> Nitro has no auto-imports: every utility must be explicitly imported from the main `nitro` entry or one of its subpaths.

同页：`defineHandler` — Define an event handler for a route or middleware file。

`nitro/h3` 原句：

> Re-exports all H3 v2 utilities: `readBody`, `getQuery`, `getCookie`, `setCookie`, `proxy`, `redirect`, and many more.

紧随的代码是 `import { defineHandler } from "nitro"` 与 `import { readBody, getCookie } from "nitro/h3"`。该页没有写「defineHandler 必须从 nitro/h3 导入」。

https://nitro.build/docs/migration 原句：

```ts
import { defineHandler, definePlugin, defineErrorHandler, HTTPError } from "nitro";
import { getQuery, getCookie } from "nitro/h3";
```

> Nitro v3 upgrades to H3 v2, which includes API changes. All H3 utilities are imported from `nitro/h3`.

Handler Utils 的 diff：

```diff
-- import { eventHandler, defineEventHandler } from "nitro/h3"
++ import { defineHandler } from "nitro"
```

证据对抓取成败的正文是：本次列出的 URL 都返回了正文，没有抓取失败。https://v3.nitro.build/ 与 https://nitro.build/guide 没有给出另一套 v3 API 文档。

### nitro main 源码

commit `a8929855d8cf432ce93d0f378258732e0f07315a` 的 `package.json` exports：

- `"."` → `./dist/runtime/nitro.mjs`（源文件 `src/runtime/nitro.ts`）
- `"./h3"` → `./lib/h3.mjs`

`src/runtime/nitro.ts` 原文：

```ts
export { defineHandler, defineMiddleware, defineWebSocketHandler, html, HTTPError, HTTPResponse } from "h3";
```

`lib/h3.mjs` 全文：

```js
export * from "h3";
```

证据据此写道：main 上两边都有；根入口点名再导出 `defineHandler`；`nitro/h3` 用 `export *` 把 h3 的全部导出再导出。源码没有写「只能从其中一个导入」。

历史背景：PR https://github.com/nitrojs/nitro/pull/4097（merged 2026-03-11，merge commit `e1f0057d3356a0762c2c2cf908100e17a5d71ccd`）说明把 `defineHandler` 再导出到主入口，并把文档示例从 `"nitro/h3"` 改到 `"nitro"`。证据写明不以该 PR 代替本次 main 源码。证据没有贴出该 PR 改前的示例行。

### 本仓库已安装包与技能冲突表

已安装 `3.0.260610-beta` 的 exports 同样是 `"."` → `./dist/runtime/nitro.mjs`，`"./h3"` → `./lib/h3.mjs`。

`dist/runtime/nitro.mjs` 原文：`export { defineHandler, defineMiddleware, defineWebSocketHandler, html, HTTPError, HTTPResponse } from "h3";`

`lib/h3.mjs` 原文：`export * from "h3";`

同树 h3 `2.0.1-rc.22` 的 `dist/h3.mjs` 有 `function defineHandler(input)`，并在 export 列表里导出 `defineHandler`。

根 `node_modules/nitro/package.json` 不存在；nitro 装在上述两个 workspace 包里。

`ai-plugins/dev-skills/skills/nitro-api-development/SKILL.md` 冲突表第 40 行：

| 主题       | 上游原文                                | 本技能                                               |
| :--------- | :-------------------------------------- | :--------------------------------------------------- |
| 处理器导入 | `import { defineHandler } from "nitro"` | `import { defineHandler, readBody } from "nitro/h3"` |

第 49 行：`getQuery` 等 H3 工具从 `nitro/h3` 导入。

第 93–94 行：

```typescript
// ✅ 必须从 nitro/h3 导入，不是 h3
import { defineHandler, readBody } from "nitro/h3";
```

第 102 行：上游索引把 `defineHandler` 放在 `"nitro"`，这里仍从 `nitro/h3` 导入 `defineHandler` 与 `readBody`。

## 结论

比较时点就是上一节的 2026-12-10 快照。就「官方文档过时了，还是 antfu 技能过时了」这一句：两边都没有过时。当日写明 `defineHandler` 导入的 v3 页面（utils、routing、migration、v3 beta 博客）和 antfu 的 `core-routing.md`、`advanced-migration.md` 都写 `import { defineHandler } from "nitro"`，并把 `readBody`、`getQuery`、`getCookie` 这类 H3 工具放在 `nitro/h3`。antfu 迁移 diff 的加号侧、官方 migration 页的加号侧，都是从 `"nitro"` 导入 `defineHandler`。

不能据此说每一张官方页面都出现了这行 import。Introduction、`/guide` 和 https://v3.nitro.build/ 的示例里没有 `defineHandler`。v2 页面 https://v2.nitro.build/guide/utils 讲的是自动导入 `defineEventHandler`，没有 `defineHandler`，也没有 `nitro/h3`。

和文档、antfu references 不一致的是「`defineHandler` 必须从 `nitro/h3` 导入」。官方 utils 页没有这句。官方 migration 与 antfu diff 的减号侧是 `defineEventHandler` / `eventHandler` 从 `nitro/h3` 离开，加号侧才是 `defineHandler` 从 `"nitro"` 进入。

源码侧，nitro main 与已安装 `3.0.260610-beta` 的根入口都从 `"h3"` 点名再导出 `defineHandler`，`lib/h3.mjs` 都是 `export * from "h3"`。已安装树的 h3 `2.0.1-rc.22` 导出了 `function defineHandler(input)`。证据写明源码没有「只能从其中一个导入」。所以本仓库技能仍从 `nitro/h3` 导入 `defineHandler`，对不上当前文档的推荐入口；这不等于证据已经证明该导入在 main 上做了一次运行时解析。

## 对 nitro-api-development 冲突表的含义

这里只说明含义，不改技能。

冲突表第 40 行把上游收成 `import { defineHandler } from "nitro"`，把「本技能」收成 `import { defineHandler, readBody } from "nitro/h3"`。按 2026-12-10 的文档和 antfu references，上游那一格与当时的推荐入口一致；「本技能」那一格把处理器和 `readBody` 捆在 `nitro/h3`。第 49 行把 `getQuery` 等 H3 工具放在 `nitro/h3`，这一格与官方 migration、utils 以及 antfu 的 `All H3 utils import from nitro/h3.` 同向。

第 93–94 行的注释「必须从 nitro/h3 导入，不是 h3」以及下面的 `import { defineHandler, readBody } from "nitro/h3"`，把 `defineHandler` 收成唯一入口。这句比冲突表更硬。第 102 行自己也写了：上游索引把 `defineHandler` 放在 `"nitro"`，这里仍从 `nitro/h3` 导入 `defineHandler` 与 `readBody`。

因此，若以后要改这张冲突表，证据支持改的是「本技能」列和「必须从 nitro/h3 导入 `defineHandler`」这句，使处理器示例与 2026-12-10 文档中的 `import { defineHandler } from "nitro"` 对齐；`readBody` 与 `getQuery` 仍留在 `nitro/h3` 有文档原句。本报告不做这个修改。在重抓并对比 SHA 之前，不要把本节写进技能当成当前规范。

## 缺口

1. 证据小节标题是「打不开的 URL」，正文却是「本次列出的 URL 都返回了正文，没有抓取失败」。以正文为准：这次没有抓取失败。标题不能用来声称有页面打不开。

2. 证据结论写 `import { defineHandler } from "nitro/h3"` 在包边界上也能解析。逐字引用能支撑的是 main 与已安装包的 `export * from "h3"`、根入口从 `"h3"` 点名再导出 `defineHandler`，以及已安装 h3 `2.0.1-rc.22` 的 `function defineHandler(input)`。证据没有 main commit 上的 import 解析命令输出，也没有写下 main `3.0.261103-rc` 所依赖的 h3 版本。已安装 h3 版本属于 nitro `3.0.260610-beta`，不能当成 main 的依赖版本。

3. 证据把用户记得的「从 nitro/h3 导入 defineHandler」说成与迁移 diff 减号一侧同形。官方 migration diff 减号原文是 `eventHandler` 与 `defineEventHandler`，antfu diff 减号还有 `createError`，都不是 `defineHandler`。不能把这句升成「官方文档曾经要求 `defineHandler` 从 `nitro/h3` 导入」。PR 4097 只说明文档示例从 `"nitro/h3"` 改到 `"nitro"`，证据没有贴出改前示例行。

4. antfu 技能头是 Nitro `3.0.260903`、生成于 2026-09-25；nitro main 的 `package.json` 版本是 `3.0.261103-rc`。两者版本号不同。本报告里「antfu 技能没有过时」只覆盖证据里已引用的 `defineHandler` / H3 工具分层，不覆盖该技能其余正文是否相对 main 过期。
