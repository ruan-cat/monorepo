# readBody 是否已删除

这是 2026-12-10 的快照，会过期。过期前提是：antfu/skills SHA、h3js/h3 SHA、nitrojs/nitro SHA、你打开的文档 URL 内容、本地包版本任一变化。未来 agent 不得把本文件当作 readBody 是否存在的当前真值，必须重抓同一批 URL。

抓取时刻的 `main` SHA：

- antfu/skills：`4d26183aa3b91563455ad335ddaecd110711b59c`
- h3js/h3：`3bdc5d672d37c2c03ce8f8f4cc3dfb598c5d77e9`
- nitrojs/nitro：`a8929855d8cf432ce93d0f378258732e0f07315a`

## 1. antfu 原句

文件就是 `skills/nitro/references/core-routing.md`，抓取 URL：

https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/references/core-routing.md

该 SHA 下的原句：

> Read the body with native `Request` methods (H3 v2 dropped `readBody`):

紧接着的示例是 `event.req.json()`、`event.req.text()`、`event.req.formData()`。

同文件 Key Points 还有一句，主语和上一句不一致：

> Use `event.req.json()/text()/formData()` instead of v2 `readBody`.

文件底部 Source references 只有三条，都指向 Nitro，没有 H3 文档：

- https://nitro.build/docs/routing
- https://nitro.build/docs/lifecycle
- https://nitro.build/config

## 2. 上游文档有没有写「已删除」

这三条 Nitro 页都打开了。结论：都没有写 dropped `readBody`。

- https://nitro.build/docs/routing 的 POST 示例是 `const body = await event.req.json();`。页面正文没有 `readBody`，也没有 “dropped”。
- https://nitro.build/docs/lifecycle 只出现 `event.req.url` 和 `event.req.context.nitro.errors`，没有 `readBody`。
- https://nitro.build/config 打开后没有 `readBody`。
- https://v3.nitro.build/ 返回 `302`，`Location: https://nitro.build/`。v3 站点本身没有独立正文。

Nitro 另一页仍把 `readBody` 写成现行 API：

- https://nitro.build/docs/utils
- 原句：`Re-exports all H3 v2 utilities: readBody, getQuery, getCookie, setCookie, proxy, redirect, and many more.`
- 同页示例：`import { readBody, getCookie } from "nitro/h3";` 以及 `const body = await readBody(event);`
- 同页表格：`import { readBody, getQuery } from "nitro/h3"`

仓库内对应源稿（同一 nitro SHA）：

- `docs/1.docs/5.routing.md` 使用 `event.req.json()`
- `docs/1.docs/62.utils.md` 仍文档化 `readBody` 再导出

H3 文档：

- https://h3.dev/ 首页这次抓到的 HTML 没有 `readBody`。
- https://h3.dev/utils/request 有现行小节，原句：`### readBody(event, options?)`，示例 `const body = await readBody(event);`。仓库稿是 `docs/2.utils/1.request.md`。
- https://h3.dev/migration 没有写删除 `readBody`。原句仍把它当作存在的工具：`` `readBody(event)` utility will use `JSON.parse` or `URLSearchParams` ... ``，以及 `Native request.json and readBody does not use unjs/destr anymore.` 仓库稿是 `MIGRATION.md`。
- https://h3.dev/blog 这次打开的索引页没有 `readBody`。
- GitHub `CHANGELOG.md` 仍在记 `readBody` 的行为变更，不是删除。代码搜索命中原句：`Match form content type case-insensitively in readBody`。

因此：「H3 v2 已经去掉 readBody」只出现在 antfu 技能自己的 `core-routing.md`。Nitro 路由文档只示范了 `event.req.json()`，没有宣布删除。H3 文档和 Nitro utils 文档都还在写 `readBody`。

## 3. 源码里现在还有没有

有。

H3 `src/utils/body.ts`（SHA `3bdc5d672d37c2c03ce8f8f4cc3dfb598c5d77e9`）：

```ts
export async function readBody<T, _Event extends HTTPEvent = HTTPEvent, _T = InferEventInput<"body", _Event, T>>(
	event: _Event,
	options?: ReadBodyOptions,
): Promise<undefined | _T>;
```

`src/index.ts` 再导出：

```ts
export { readBody, readValidatedBody, assertBodySize, type ReadBodyOptions } from "./utils/body.ts";
```

函数内部读取 JSON 时走的就是 `event.req` 的原生方法；`readBody` 是包在上面的工具，不是被删掉的别名。

Nitro 没有自己实现一份 `readBody`。`package.json` 的导出是 `"./h3": "./lib/h3.mjs"`。`lib/h3.mjs` 全文是：

```js
export * from "h3";
```

所以 `nitro/h3` 的 `readBody` 就是 H3 的再导出。Nitro 模板和 `docs/1.docs/62.utils.md` 仍要求从 `"nitro/h3"` 导入它。

本仓库 `node_modules` 里没有 `h3/package.json`，也没有 `nitro/package.json`。未安装。没有本地包版本可记。

## 4. 本仓库技能怎么写

`ai-plugins/dev-skills/skills/nitro-api-development/SKILL.md` 冲突表「请求体」行：上游索引写 H3 v2 已去掉 `readBody`，本技能继续使用 `readBody`。细则指向 `references/request-params-handling.md`。

`references/request-params-handling.md` 开头要求：

> 使用 `readBody` 读取请求体。注意 `readBody` 是异步的，必须使用 `await`。

示例是 `import { defineHandler, readBody } from "nitro/h3"`。

## 5. 分开的判断

谁说了「readBody 已删除」：只有 antfu/skills 的 `skills/nitro/references/core-routing.md`。URL 是 https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/references/core-routing.md 。原句是 `H3 v2 dropped readBody`。它引用的三份 Nitro 页都没有这句话。H3 迁移指南和 utils 页也没有这句话。

源码里现在还有 `readBody`：H3 `src/utils/body.ts` 有上述签名，`src/index.ts` 导出它；Nitro `lib/h3.mjs` 是 `export * from "h3"`，没有另一份实现。

谁过时：antfu 技能过时，而且和它自己的 Key Points 冲突（一处说 v2 dropped，一处说 instead of v2 `readBody`）。本仓库技能要求继续用 `readBody`，和当前 H3 导出、H3 utils 文档、Nitro `nitro/h3` 再导出、https://nitro.build/docs/utils 一致，这项没有过时。两边不是各说各的已删除版本：Nitro 路由文档确实在示范 `event.req.json()`，那是 Web `Request` 的读法，和仍然导出的 `readBody` 同时存在。文档和导出在「`readBody` 仍可用」上是一致的；不一致的是 antfu 技能把路由示例升级成了「已经删除」。
