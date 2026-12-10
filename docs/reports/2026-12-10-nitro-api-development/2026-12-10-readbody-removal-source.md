# 2026-12-10 readBody 去留调研

完成工具是 Cursor 的 agent team 子代理；探索与编辑模型是 grok-4.7-low；主代理是 Grok 4.7。

## 过期前提

本报告是 2026-12-10 的快照，会过期腐烂。它不是 `readBody` 是否存在的长期真值。

证据文件记录的抓取时刻 `main` SHA：

- antfu/skills：`4d26183aa3b91563455ad335ddaecd110711b59c`
- h3js/h3：`3bdc5d672d37c2c03ce8f8f4cc3dfb598c5d77e9`
- nitrojs/nitro：`a8929855d8cf432ce93d0f378258732e0f07315a`

证据写明仓库根 `node_modules` 没有 `h3/package.json`，也没有 `nitro/package.json`。workspace 包 `packages/skill-router-mcp` 与 `packages/cf-build-notifier` 装有 nitro `3.0.260610-beta`。这个 beta 不是 nitro main SHA `a8929855` 上的 `3.0.261103-rc`。不要把本地 beta 的导出说成 main 的导出。本地安装版本和 GitHub main 的包版本不是同一个快照，任一变化都使报告过期。

证据里出现的文档 URL：

- https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/references/core-routing.md
- https://nitro.build/docs/routing
- https://nitro.build/docs/lifecycle
- https://nitro.build/config
- https://v3.nitro.build/
- https://nitro.build/ （证据记载 `https://v3.nitro.build/` 返回 `302`，`Location` 指向该地址）
- https://nitro.build/docs/utils
- https://h3.dev/
- https://h3.dev/utils/request
- https://h3.dev/migration
- https://h3.dev/blog

这些 SHA、版本或 URL 正文任一变化，本报告就过期。未来 agent 必须重新抓取同一批地址并对比 SHA，不得把本报告结论写进技能当作当前规范。若重抓结果与本报告不一致，以重抓结果为准。

## 问题

在上述 2026-12-10 快照上，需要分开回答两件事：

1. 说「`readBody` 已去掉」的是哪一份文档：Nitro 文档、H3 文档，还是只有 antfu 技能。
2. 过时的是本仓库 `nitro-api-development`，还是 antfu 技能。比较时点就是这一天的三个 SHA。本地安装的 nitro `3.0.260610-beta` 与 GitHub main 的 `3.0.261103-rc` 不是同一个快照。

## 主张

证据第 5 节提出的主张，本报告只保留能被同文件逐字引用托住的部分：

- 写出「H3 v2 已经去掉 `readBody`」的，只有 antfu/skills 的 `skills/nitro/references/core-routing.md`。
- H3 源码仍导出 `readBody`；Nitro `lib/h3.mjs` 从 `"h3"` 整包再导出；H3 utils 文档和 Nitro utils 文档仍写 `readBody`。
- 因此过时的是 antfu 技能。本仓库技能继续要求使用 `readBody`，与这份快照里的导出和上述两份 utils 文档一致。
- Nitro 路由文档示范 `event.req.json()`，证据记载它没有宣布删除。这是 Web `Request` 读法，与仍然导出的 `readBody` 同时存在。

## 证据

材料来自 `docs/reports/2026-12-10-nitro-api-development/evidence/readbody-removal.md`。下面只搬该文件已经写下的原句和代码。

### antfu 技能

抓取 URL：https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/references/core-routing.md

SHA `4d26183aa3b91563455ad335ddaecd110711b59c` 下的原句：

> Read the body with native `Request` methods (H3 v2 dropped `readBody`):

紧接着的示例是 `event.req.json()`、`event.req.text()`、`event.req.formData()`。

同文件 Key Points 还有一句。证据写明这一句和上一句主语不一致：

> Use `event.req.json()/text()/formData()` instead of v2 `readBody`.

该文件底部 Source references 只有三条，都指向 Nitro，没有 H3 文档：

- https://nitro.build/docs/routing
- https://nitro.build/docs/lifecycle
- https://nitro.build/config

### Nitro 文档与仓库稿

证据记载这三页都打开了，都没有写 dropped `readBody`：

- https://nitro.build/docs/routing 的 POST 示例是 `const body = await event.req.json();`。证据记载页面正文没有 `readBody`，也没有 “dropped”。
- https://nitro.build/docs/lifecycle 只出现 `event.req.url` 和 `event.req.context.nitro.errors`，没有 `readBody`。
- https://nitro.build/config 打开后没有 `readBody`。
- https://v3.nitro.build/ 返回 `302`，`Location: https://nitro.build/`。证据记载 v3 站点本身没有独立正文。

同一 Nitro SHA 的仓库稿：`docs/1.docs/5.routing.md` 使用 `event.req.json()`。

Nitro 另一页仍把 `readBody` 写成现行 API：

- https://nitro.build/docs/utils
- 原句：`Re-exports all H3 v2 utilities: readBody, getQuery, getCookie, setCookie, proxy, redirect, and many more.`
- 同页示例：`import { readBody, getCookie } from "nitro/h3";` 以及 `const body = await readBody(event);`
- 同页表格：`import { readBody, getQuery } from "nitro/h3"`

同一 SHA 的仓库稿 `docs/1.docs/62.utils.md` 仍文档化 `readBody` 再导出。

### H3 文档

- https://h3.dev/ 首页这次抓到的 HTML 没有 `readBody`。
- https://h3.dev/utils/request 有现行小节，原句：`### readBody(event, options?)`，示例 `const body = await readBody(event);`。仓库稿是 `docs/2.utils/1.request.md`。
- https://h3.dev/migration 没有写删除 `readBody`。原句仍把它当作存在的工具：`` `readBody(event)` utility will use `JSON.parse` or `URLSearchParams` ... ``，以及 `Native request.json and readBody does not use unjs/destr anymore.` 仓库稿是 `MIGRATION.md`。
- https://h3.dev/blog 这次打开的索引页没有 `readBody`。
- GitHub `CHANGELOG.md` 仍在记 `readBody` 的行为变更，不是删除。代码搜索命中原句：`Match form content type case-insensitively in readBody`。证据没有给出该文件的 URL。

### 源码

H3 `src/utils/body.ts`（SHA `3bdc5d672d37c2c03ce8f8f4cc3dfb598c5d77e9`）的逐字引用：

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

Nitro 侧，证据给出的逐字材料是：`package.json` 的导出 `"./h3": "./lib/h3.mjs"`，以及 `lib/h3.mjs` 全文：

```js
export * from "h3";
```

证据据此写道：Nitro 没有自己实现一份 `readBody`；`nitro/h3` 的 `readBody` 就是 H3 的再导出。Nitro 模板和 `docs/1.docs/62.utils.md` 仍要求从 `"nitro/h3"` 导入它。

证据还写了一句函数内部行为：「函数内部读取 JSON 时走的就是 `event.req` 的原生方法；`readBody` 是包在上面的工具，不是被删掉的别名。」这段没有对应的函数体逐字引用。本报告不把它升成结论，见「缺口」。

### 本仓库技能

`ai-plugins/dev-skills/skills/nitro-api-development/SKILL.md` 冲突表「请求体」行：上游索引写 H3 v2 已去掉 `readBody`，本技能继续使用 `readBody`。细则指向 `references/request-params-handling.md`。

`references/request-params-handling.md` 开头要求：

> 使用 `readBody` 读取请求体。注意 `readBody` 是异步的，必须使用 `await`。

示例是 `import { defineHandler, readBody } from "nitro/h3"`。

本快照没有命令输出。证据没有附带终端日志，这里不补造 `log` 块。

## 结论

比较时点是 2026-12-10，三个 SHA 为 antfu/skills `4d26183aa3b91563455ad335ddaecd110711b59c`、h3js/h3 `3bdc5d672d37c2c03ce8f8f4cc3dfb598c5d77e9`、nitrojs/nitro `a8929855d8cf432ce93d0f378258732e0f07315a`。仓库根 `node_modules` 没有 nitro/h3 的 package.json；`packages/skill-router-mcp` 与 `packages/cf-build-notifier` 装有 nitro `3.0.260610-beta`，不是 nitro main SHA `a8929855` 上的 `3.0.261103-rc`。

说「`readBody` 已去掉」的不是 Nitro 文档，也不是 H3 文档，只有 antfu 技能 `skills/nitro/references/core-routing.md`。支撑这句的逐字原文是：

> Read the body with native `Request` methods (H3 v2 dropped `readBody`):

它列出的三份 Nitro 页，证据记载都没有这句话。H3 `https://h3.dev/utils/request` 仍有 `### readBody(event, options?)` 和 `const body = await readBody(event);`。H3 `https://h3.dev/migration` 的逐字句仍把 `` `readBody(event)` `` 当作存在的工具，并写 `Native request.json and readBody does not use unjs/destr anymore.`。Nitro `https://nitro.build/docs/utils` 的逐字句是 `Re-exports all H3 v2 utilities: readBody, getQuery, getCookie, setCookie, proxy, redirect, and many more.`，同页还有 `const body = await readBody(event);`。

源码侧，H3 在该 SHA 的 `src/utils/body.ts` 仍有 `export async function readBody` 签名，`src/index.ts` 仍导出 `readBody`。Nitro `lib/h3.mjs` 的全文引用是 `export * from "h3";`。在这两段引用的范围内，`readBody` 还在，并且 `nitro/h3` 再导出的是 H3 这一份。

过时的是 antfu 技能，不是本仓库 `nitro-api-development`。antfu 把路由示例写成了 H3 v2 dropped `readBody`，而这与同一快照的 H3 导出、H3 utils 文档、H3 迁移指南、Nitro `nitro/h3` 再导出和 `https://nitro.build/docs/utils` 相反。本仓库 `references/request-params-handling.md` 的原句是「使用 `readBody` 读取请求体」，示例从 `"nitro/h3"` 导入 `readBody`，与上述导出和 utils 文档一致。

同一 antfu 文件里还有第二句：`Use event.req.json()/text()/formData() instead of v2 readBody.` 证据记载它和 dropped 那句主语不一致。本报告只确认这两句并排存在、主语不一致；不把第二句改写成另一份「已删除」声明。

Nitro 路由页的逐字示例是 `const body = await event.req.json();`。证据记载该页没有宣布删除 `readBody`。因此在这个时点，路由文档的 `event.req.json()` 与 utils 文档、源码里的 `readBody` 同时被写下。不一致的是 antfu 技能把路由示例升级成了「已经删除」。

## 对 nitro-api-development 冲突表的含义

只说明，不改技能。

冲突表「请求体」行把「上游索引写 H3 v2 已去掉 `readBody`」和「本技能继续使用 `readBody`」记成一对冲突，细则指向 `references/request-params-handling.md`。按本快照，前半句的出处是 antfu 的 `core-routing.md`，不是 Nitro 文档，也不是 H3 文档。H3 导出、H3 utils、H3 迁移指南和 Nitro utils 都还在写 `readBody`。所以这行冲突的含义是：表里称为「上游索引」的那一侧，在 2026-12-10 这三个 SHA 上，记的是 antfu 技能自己的过时说法；本技能继续使用 `readBody` 的一侧，与同一时点的导出和 utils 文档一致。Nitro 路由文档同时示范 `event.req.json()`，证据记载那是另一种读法，不是删除声明。本报告不把这个判断写回技能。

## 缺口

1. 证据只写了仓库根 `node_modules` 没有 `h3/package.json` 和 `nitro/package.json`。同仓库 `packages/skill-router-mcp` 与 `packages/cf-build-notifier` 装有 nitro `3.0.260610-beta`。这个 beta 不是 nitro main SHA `a8929855` 上的 `3.0.261103-rc`。不要把本地 beta 的导出说成 main 的导出。
2. 证据第 3 节叙述「函数内部读取 JSON 时走的就是 `event.req` 的原生方法；`readBody` 是包在上面的工具，不是被删掉的别名。」逐字引用只有函数签名和 `src/index.ts` 的再导出，没有函数体。叙述超出引用。结论只采用「签名与导出仍在」，不采用内部实现这句。
3. `CHANGELOG.md` 只有搜索命中原句 `Match form content type case-insensitively in readBody`，证据没有给出该文件 URL。本报告不补写 URL，也不把这句升级成带链接的 changelog 条目。
4. 证据第 5 节把 antfu 原句压缩成 `H3 v2 dropped readBody`。第 1 节的逐字整句是 `Read the body with native Request methods (H3 v2 dropped readBody):`。两处打架时以第 1 节整句为准。结论使用整句。
