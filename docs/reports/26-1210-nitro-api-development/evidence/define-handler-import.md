# defineHandler 导入取证快照

这是 **2026-12-10** 抓取的会过期快照，不是长期 API 真值。

过期前提：下面任一变化，本文件即过期。未来 agent 必须重抓这些 URL 与 SHA，不得把本文件当作当前导入规范。

- antfu/skills 默认分支 `main` commit：`4d26183aa3b91563455ad335ddaecd110711b59c`
- nitrojs/nitro 默认分支 `main` commit：`a8929855d8cf432ce93d0f378258732e0f07315a`（该提交 `package.json` 的 `version` 为 `3.0.261103-rc`）
- 本文件打开过的每个文档 URL（见下文）
- 本仓库已安装 nitro 版本：`3.0.260610-beta`（`packages/skill-router-mcp` 与 `packages/cf-build-notifier` 的 `node_modules/nitro`；pnpm 实体目录为 `node_modules/.pnpm/nitro@3.0.260610-beta_doten_43f8b1095d609822cafd798926c09fbd`）

## 1. antfu/skills（commit `4d26183aa3b91563455ad335ddaecd110711b59c`）

抓取命令：`gh api repos/antfu/skills/commits/main --jq .sha`

技能头（https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/SKILL.md）：

> The skill is based on Nitro v3 (beta, 3.0.260903), generated at 2026-09-25.

`SKILL.md` 正文没有 `import { defineHandler }` 代码行，只把 routing 指到 `defineHandler`。

### core-routing.md

URL：https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/references/core-routing.md

逐字：

```ts
import { defineHandler } from "nitro";
```

同文件另有：

```ts
import { defineHandler, HTTPError } from "nitro";
```

以及分层示例：

```ts
import { defineHandler } from "nitro";
import { basicAuth } from "nitro/h3";
```

请求体原句：`Read the body with native Request methods (H3 v2 dropped readBody):` 随后是 `event.req.json()` / `text()` / `formData()`。

### advanced-migration.md

URL：https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/references/advanced-migration.md

迁移表原文：

| Capability                        | v3 import                                                                                                                                                                     |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Handlers, config, plugins, errors | `nitro` (`defineHandler`, `defineConfig`, `definePlugin`, `defineErrorHandler`, `HTTPError`, `defineWebSocketHandler`, `defineRouteMeta`, `defineServerEntry`, `serverFetch`) |
| H3 utilities                      | `nitro/h3`                                                                                                                                                                    |

同文件示例：

```ts
import { defineHandler, definePlugin, defineErrorHandler, HTTPError, serverFetch } from "nitro";
import { getQuery, getCookie } from "nitro/h3";
```

Handler 迁移 diff 原文：

```diff
- import { eventHandler, defineEventHandler, createError } from "nitro/h3"
+ import { defineHandler, HTTPError } from "nitro"
```

原句：`All H3 utils import from nitro/h3.`

## 2. Nitro 官方文档（2026-12-10 打开）

| 打开的 URL                         | 打开后看到的页面                                                       | 与 defineHandler 相关的原句                                                                                                                                                   |
| ---------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| https://nitro.build/docs           | 标题 Introduction - Nitro，地址仍为该 URL                              | 本页示例是 `import { nitro } from "nitro/vite"`，没有 `defineHandler`                                                                                                         |
| https://nitro.build/guide          | 正文与 Introduction 相同（og 图为 `https://nitro.build/_og/docs.png`） | 未出现独立 guide 文档树，也没有 `defineHandler`                                                                                                                               |
| https://v3.nitro.build/            | 营销首页，标题 Build Full-Stack Servers                                | 示例是 `import { defineCachedHandler } from "nitro/cache"` 与 `import { H3 } from "h3"`，没有 `defineHandler` 的 import                                                       |
| https://nitro.build/docs/utils     | 标题 Server Utilities - Nitro                                          | `Define an event handler` 对应 `` `import { defineHandler } from "nitro"` ``；`Read the body, query, cookies, ...` 对应 `` `import { readBody, getQuery } from "nitro/h3"` `` |
| https://nitro.build/docs/routing   | 标题 Routing - Nitro                                                   | `import { defineHandler } from "nitro";`                                                                                                                                      |
| https://nitro.build/docs/migration | 标题 Migration Guide - Nitro                                           | 见下                                                                                                                                                                          |
| https://nitro.build/blog/v3-beta   | 搜索摘要打开，标题 Nitro v3 Beta is here!                              | `import { defineHandler } from "nitro";`                                                                                                                                      |
| https://v2.nitro.build/guide/utils | 标题 Server Utils，这是 v2                                             | `Nitro enables all h3 utils as auto imports so you can use defineEventHandler, readBody, etc. without manually importing them.` 没有 `defineHandler`，也没有 `nitro/h3`       |

https://nitro.build/docs/utils 原句：

> Nitro has no auto-imports: every utility must be explicitly imported from the main `nitro` entry or one of its subpaths.

`nitro` 表：`defineHandler` — Define an event handler for a route or middleware file.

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

因此：当前文档把处理器放在 `"nitro"`，把 H3 工具放在 `"nitro/h3"`。迁移页把「从 nitro/h3 导入 defineEventHandler」标成旧写法。用户记得的「官方要求从 nitro/h3 导入 defineHandler」对不上这次打开的 v3 页面；它和迁移 diff 的减号一侧同形。

打不开的 URL：本次列出的 URL 都返回了正文，没有抓取失败。https://v3.nitro.build/ 与 https://nitro.build/guide 没有给出另一套 v3 API 文档。

## 3. nitrojs/nitro 源码（裁决）

commit：`a8929855d8cf432ce93d0f378258732e0f07315a`

`package.json` exports：

- `"."` → `./dist/runtime/nitro.mjs`（源文件 `src/runtime/nitro.ts`）
- `"./h3"` → `./lib/h3.mjs`

`src/runtime/nitro.ts` blob SHA：`e628757f7fd28ae6e96e6e31758a66d30c3f4610`

原文：

```ts
export { defineHandler, defineMiddleware, defineWebSocketHandler, html, HTTPError, HTTPResponse } from "h3";
```

`lib/h3.mjs` blob SHA：`2371d1877ef619ed721cc82f9d9cc6d5bd5c70c2`

全文：

```js
export * from "h3";
```

main 上两边都有：根入口点名再导出 `defineHandler`；`nitro/h3` 用 `export *` 把 h3 的全部导出再导出。h3 自己导出 `defineHandler` 时，`import { defineHandler } from "nitro/h3"` 在包边界上也能解析。源码没有写「只能从其中一个导入」。

历史：PR https://github.com/nitrojs/nitro/pull/4097（merged 2026-03-11，merge commit `e1f0057d3356a0762c2c2cf908100e17a5d71ccd`）说明把 `defineHandler` 再导出到主入口，并把文档示例从 `"nitro/h3"` 改到 `"nitro"`。这只作背景，不以该 PR 代替本次 main 源码。

## 4. 本仓库只读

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

已安装包（只读，未改）：

- 版本 `3.0.260610-beta`
- exports：`"."` → `./dist/runtime/nitro.mjs`，`"./h3"` → `./lib/h3.mjs`
- `dist/runtime/nitro.mjs` 原文：`export { defineHandler, defineMiddleware, defineWebSocketHandler, html, HTTPError, HTTPResponse } from "h3";`
- `lib/h3.mjs` 原文：`export * from "h3";`
- 同树 h3 `2.0.1-rc.22` 的 `dist/h3.mjs` 有 `function defineHandler(input)`，并在 export 列表里导出 `defineHandler`

根 `node_modules/nitro/package.json` 不存在；nitro 装在上述两个 workspace 包里。

## 5. 三行结论

1. 官方源码当前允许：`import { defineHandler } from "nitro"`（`src/runtime/nitro.ts` 从 `h3` 点名再导出），同时也允许 `import { defineHandler } from "nitro/h3"`（`lib/h3.mjs` 为 `export * from "h3"`，h3 导出 `defineHandler`）。
2. 官方文档当前写的是：处理器 `import { defineHandler } from "nitro"`；H3 工具（`readBody`、`getQuery`、`getCookie`）从 `nitro/h3`。迁移页把旧的 `defineEventHandler` 从 `nitro/h3` 改到 `defineHandler` 从 `nitro`。
3. antfu 技能写的是同一分层：Handlers 从 `nitro`，H3 utilities 从 `nitro/h3`，示例是 `import { defineHandler } from "nitro"`。相对当前文档与 main 源码，两边说的是同一层，不把文档或 antfu 技能判成过时。过时的是「defineHandler 必须从 nitro/h3 导入」这句记忆，以及本仓库技能冲突表的「本技能」列；那一列与当前文档推荐入口不一致，但在源码上仍能解析。
