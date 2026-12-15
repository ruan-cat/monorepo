# Nuxt Content / Nitro / H3 故障检修补充

## 版本漂移

已验证的 Nuxt 3 保守基线为：

```json
{
	"shadcn-docs-nuxt": "1.1.9",
	"@ztl-uwu/nuxt-content": "2.13.9",
	"nuxt": "3.21.2",
	"h3": "1.15.11",
	"nuxt-og-image": "5.1.9"
}
```

它不是生态中唯一正确的组合，但必须作为一组审查。fresh install 后运行：

```powershell
pnpm --filter <docs-package> list nuxt shadcn-docs-nuxt @ztl-uwu/nuxt-content h3 nitropack --depth 4
pnpm --filter <docs-package> why h3
```

`ERR_INVALID_URL`、H3 v2 不提供 `sendError`、Content cache/search API 500，优先指向 Content/H3/Nuxt 实际解析失配；不要先改 Markdown 或 CSS。

`nuxt-og-image` 也必须纳入同一世代审查。`5.1.9` 仍使用 Nuxt 3 的 `@nuxt/kit` 依赖线；`5.1.10+` 的依赖范围切到 Nuxt 4 `@nuxt/kit`，其裸 `h3` import 可能解析到 H3 v2。只在文档包声明 `h3: 1.15.11` 不能约束该传递模块；主题仍声明更宽版本时，在根 `package.json` 增加 `pnpm.overrides.nuxt-og-image: 5.1.9`，并用 `pnpm why nuxt-og-image @nuxt/kit h3` 复核实际树。

## `compatibilityDate` 统一契约

文档站与纯 Nitro API 使用同一平台兼容日期对象，不能退化为单字符串：

```ts
compatibilityDate: {
	// https://v3.nitro.build/deploy/providers/cloudflare
	cloudflare: "2024-09-19",
	// https://nitro.build/deploy/providers/vercel#observability
	vercel: "2024-09-19",
},
```

该对象只记录 Nitro provider 的兼容基线；它不会替代 `entities/decode` 的 manifest/trace/runtime closure 修复。修改日期或形状后，必须重新执行 `nuxt prepare`、构建和对应 provider 的 HTTP smoke。

## `prerender:routes` 的历史边界

旧配置曾使用：

```ts
prerender: {
  crawlLinks: false,
},
hooks: {
  "prerender:routes"(routes: Set<string>) {
    routes.clear();
  },
},
```

它的原始动机是绕过 Windows + pnpm workspace 的 Nitro/NFT 构建长尾和内存压力；因此这段知识不能删除。

但在 document-driven Nuxt Content 中，Content 需要在 prerender 阶段把 Markdown 解析为结构化对象并写入缓存。清空路由会让运行时 Content 数据库为空，并可能触发 `page._id` 相关错误。因此：

- 作为**历史排错线索**保留。
- 作为 `shadcn-docs-nuxt` 默认配置删除。
- 只有确认项目不使用 document-driven Content，且完成等价功能验证后，才可讨论重新启用。

## Windows 构建分层

1. 先清理残留 `pnpm -> cmd -> node -> nuxi` 进程。
2. 单进程、串行构建，临时使用 `NODE_OPTIONS=--max-old-space-size=8192`。
3. 观察 `.nuxt/dist/server/server.mjs`、`.output/server/index.mjs`、CPU、工作集、日志更新时间和最终退出码。
4. 只有证据确认 NFT trace 是 Windows 本地瓶颈时，才使用 `SHADCN_DOCS_SKIP_NFT_TRACE=1` 这类条件化 workaround。
5. Linux/Vercel 必须重新验证依赖追踪、workspace SSR 和 Content prerender。

## 其他高价值信号

| 信号                                        | 第一检查点                                                           |
| ------------------------------------------- | -------------------------------------------------------------------- |
| `entities/decode` 缺失                      | `entities` 多版本与 trace 产物                                       |
| `@vueuse/core` 缺失                         | workspace 包是否被 Vite SSR externalize                              |
| `registerMessageResolver is not a function` | `@intlify/*` 多版本与 workspace overrides                            |
| `.nuxt` 缺失或 `#app-manifest` 异常         | `predev`/`prebuild` 是否执行 `nuxt prepare`                          |
| MDC marker 裸文本                           | MDC 语法与 Prettier 是否改写了 content                               |
| `[unstorage] Invalid key: "/"`              | nitro ≥2.13.5（unstorage 1.17.6）× content v2 根路由键，见下文事故 C |

## 事故 A：Nuxt 3 / H3 v1 的版本失配链

### 上游 manifest 没有表达完整兼容边界

已核对到的 manifest 关系是：

| 包                             | Content 关系                     | 开发时 Nuxt | H3 声明 |
| ------------------------------ | -------------------------------- | ----------- | ------- |
| `shadcn-docs-nuxt@1.1.9`       | `@ztl-uwu/nuxt-content: ^2.13.9` | `^3.21.0`   | 未声明  |
| `shadcn-docs-nuxt@1.2.2`       | `@ztl-uwu/nuxt-content: ^2.14.1` | `^4.4.5`    | 未声明  |
| `@ztl-uwu/nuxt-content@2.13.9` | 不适用                           | `3.16.2`    | 未声明  |
| `@ztl-uwu/nuxt-content@2.14.1` | 不适用                           | `^4.4.5`    | 未声明  |

真正的问题不是“pnpm 随机坏了”，而是两个契约缺口叠加：

1. `^2.13.9` 允许安装 `2.14.1`，但上游 minor 更新已经跨过 Nuxt 3/Nuxt 4 运行时世代。
2. Content 运行时代码直接 `import { getQuery, getCookie } from "h3"`，却没有声明 H3 dependency 或 peer dependency。

因此不能只读 `package.json` 的版本范围，必须检查 fresh install 后的实际解析树。

### 已验证的坏组合

```text
shadcn-docs-nuxt 1.1.9
  -> 允许 @ztl-uwu/nuxt-content ^2.13.9
  -> 实际解析到 @ztl-uwu/nuxt-content 2.14.1
  -> Content 未声明 h3，但运行时直接 import h3
  -> pnpm monorepo 解析到 h3 2.0.1-rc.22
  -> Nuxt 3.21.2 / Nitro 2.13.3 的 H3 v1 事件和导出契约被破坏
  -> Content cache/search API 500
  -> Nitro prerender 失败
```

另一个独立但同类的坏组合是：

```text
shadcn-docs-nuxt 1.1.9
  -> nuxt-og-image ^5.1.13
  -> @nuxt/kit ^4.x / H3 v2
  -> Nuxt 3.21.2 / Nitro 2.13.3 的 H3 v1 运行时
  -> sendError 导出缺失或 Content prerender Invalid URL
```

两个错误信号要区分：

- `ERR_INVALID_URL`：H3 v2 的 `getQuery` 尝试对 Nitro 传入的相对 URL 执行 `new URL()`，没有 base URL。
- `sendError` 导出缺失：H3 v1/v2 的入口导出契约不同，属于更直接的 API 代际不兼容。

这两类错误都优先检查 Content/Nuxt/H3 实际解析，不要先改 Markdown、Tailwind 或页面组件。

### 已验证的好基线与未验证候选线

当前已通过 fresh API、单包构建和串行全量构建验证的保守基线是：

```json
{
	"shadcn-docs-nuxt": "1.1.9",
	"@ztl-uwu/nuxt-content": "2.13.9",
	"nuxt": "3.21.2",
	"h3": "1.15.11",
	"nuxt-og-image": "5.1.9"
}
```

`shadcn-docs-nuxt@1.2.2 + Content@2.14.1 + Nuxt 4` 曾只是 manifest 看起来同代的候选迁移线；2026-11-11 eams-component-lib 已完成生产级验证（nuxt 4.6.4 + nitropack 2.13.6，三环境真实浏览器与生产部署证据齐全），已验证矩阵与配置配方见 [`nuxt4-upgrade.md`](nuxt4-upgrade.md)。上文 Nuxt 3 保守基线仍是本技能模板的默认世代；repro 实验仓自身未执行 Nuxt 4 迁移验证。

不要把结论扩大成“任何 minor 漂移都会失败”。当前证据只能证明一个已复现坏组合和一个已完整验证的固定基线。

## 事故 A 的运行时错误与资源错误是两条线

Content API 的 H3 失配和 Windows 构建 OOM 不是同一个问题：

- 默认约 `4,144 MiB` V8 堆时，Nitro prerender 阶段可能真实 OOM，退出码为 `134`。
- 提高到 `8 GiB` 后，进程峰值工作集约 `7 GiB`，高 CPU 和较长无完成行仍可能是正常构建长尾。
- fresh 日志中的单包构建和两次串行全量构建可以成功完成，证明“日志停住”不等于永久死锁。

因此：

- 只提高堆不能修复 H3 失配，Content API 仍会 500。
- 只固定 H3/Content 不能保证构建资源足够，仍需要 Windows 资源门禁。
- 看到高 CPU 就杀进程，会把正常长尾误判为故障，并可能留下残留子进程。

## 事故 B：workspace 文档站的独立生产事故链

不要把这条 workspace 生产事故简单写成版本失配事故的复现。历史上，平台 workaround 泄漏到部署环境后形成了三层生产故障：

| 层级   | 现象                                                                 | 根因                                                                        |
| ------ | -------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 第一层 | `FUNCTION_INVOCATION_FAILED`、`Cannot find module 'entities/decode'` | 无条件 `trace:false` 让云函数缺少外部依赖；`entities` 多版本又造成追踪歧义  |
| 第二层 | `ERR_MODULE_NOT_FOUND`                                               | 实际部署包的依赖声明、Vite SSR transform 或产物追踪中至少有一层未闭合       |
| 第三层 | `Cannot read properties of null (reading '_id')`                     | `prerender:routes` 清空路由，document-driven Content 没有生成结构化内容缓存 |

### 事故 B 中几个配置的阶段边界

将 workspace/UI 依赖树整体加入 `vite.ssr.noExternal` 是历史误区：它会掩盖首个失败模块，扩大构建图，并把问题推迟到 bundle 或部署阶段。`vite.ssr.noExternal` 只处理 Vite SSR transform 的精确错误；每一项都应有可删除条件。

- `vite.ssr.noExternal`：只在 Vite SSR transform 已复现精确 externalization 错误时准入；不能替代 Nitro inline、追踪或 manifest。
- `nitro.externals.inline`：只在 Nitro Rollup 阶段为精确 bundle 闭包准入；不能替代已经发生的 Vite SSR transform、trace 或 manifest。
- `nitro.externals.trace`：只负责运行时文件追踪；条件化 workaround 不能关闭部署环境的正常追踪，也不能替代 Vite transform、inline 或 manifest。
- 实际部署包 manifest：负责直接运行时依赖声明；不能用根目录提升、其他 workspace 包或任一构建配置替代。
- `prerender:routes`：会影响 Content document-driven 数据生成；清空路由不能作为默认构建优化。

### 事故 B 的最终修复组合

1. 先由实际部署包 manifest 显式声明直接运行时依赖，并以 fresh install 检查解析树。
2. 仅将 Vite SSR transform 首个错误命中的模块加入 `vite.ssr.noExternal`，错误消失或入口修正后删除该项。
3. Nitro 只保留精准的 inline 列表，不使用 `inline: [/.*/]` 作为通用解。
4. Windows trace workaround 平台条件化，部署环境保留正常 trace，并检查最终 artifact manifest。
5. 恢复 `prerender: { crawlLinks: true }`，删除活动的 `prerender:routes` 清空钩子。
6. 用 workspace overrides 统一确实需要统一的多版本依赖；Nuxt 3 文档站应将 `nuxt-og-image` 固定为 `5.1.9`，并用 `pnpm why` 复核 `@nuxt/kit`/H3 世代；新项目仍必须先检查实际依赖树，不能盲目照搬。
7. `entities`、`std-env` 等代码实际 import 的包，在当前文档包显式声明。

## 推荐的故障排查顺序

### 1. 先创建 fresh 进程和 fresh 证据

- 停止当前文档包残留的 `pnpm -> cmd -> node -> nuxi` 进程。
- 不复用历史 dev server、历史日志或旧 API 响应。
- 清理 `.nuxt`、`.output` 后再单进程复现。

### 2. 先看实际依赖树

```powershell
pnpm --filter <docs-package> list nuxt shadcn-docs-nuxt @ztl-uwu/nuxt-content h3 nitropack --depth 4
pnpm --filter <docs-package> why h3
pnpm --filter <docs-package> why @ztl-uwu/nuxt-content
```

回答四个问题：主题使用哪个 Nuxt 世代、Content 使用哪个 Nuxt 世代、H3 由谁声明、运行时最终加载哪个 H3 实例。

### 3. 再做 Content 功能探针

```powershell
curl.exe -sS -i --max-time 10 http://127.0.0.1:<port>/api/_content/cache.json
curl.exe -sS -i --max-time 10 http://127.0.0.1:<port>/api/_content/search
```

两个接口都必须是 HTTP `200`，并且返回非空索引。首页 200 不能替代 Content API 200。

### 4. 再看浏览器 console 和 SSR 阶段

- 暗黑模式或侧栏失效：先查 ESM/CJS 导入错误和 hydration，不要先改 CSS。
- `@vueuse/core` 缺失：先查 `vite.ssr.noExternal`，不要只改 Nitro inline。
- `entities/decode` 缺失：先查 `entities` 多版本和 trace 产物，不要只删除 `trace:false`。
- `registerMessageResolver is not a function`：先用 `pnpm why` 查 `@intlify/*` 多版本，不要先堆 alias。
- MDC marker 裸文本：先查 MDC 语法和 Prettier 是否改写了 `content/**/*.md`。

### 5. 最后判断构建资源和平台 workaround

```powershell
$env:NODE_OPTIONS = "--max-old-space-size=8192"
pnpm exec nuxi build --logLevel=verbose
```

只有同时观察 PID、CPU、工作集、日志更新时间、阶段性产物和退出码后，才能判断是否真的卡死。Windows workaround 必须条件化，并在 Linux/Vercel 重新验证。

### 6. 最后做部署验证

本地构建成功只能证明本地链路。生产验收还要验证：

- Linux/Vercel 构建成功。
- 部署 URL 返回 200。
- Content API 和站内搜索正常。
- workspace 依赖没有 `FUNCTION_INVOCATION_FAILED` 或 `ERR_MODULE_NOT_FOUND`。
- Content prerender 没有被清空，页面数据不是空对象。

## 永远不要把这些结论混为一谈

- “Content/H3 版本失配”与“Windows NFT/OOM 长尾”是两个故障域。
- “workspace 生产环境缺包事故”与“Nuxt Content/H3 版本失配事故”是两条不同根因链。
- “当前固定基线已验证”不等于“Nuxt 4 候选线已验证”。
- “本地 Windows 构建成功”不等于“Linux/Vercel 生产成功”。
- “`prerender:routes` 历史 workaround 存在”不等于“它适合 document-driven Content 默认使用”。
- “云端构建 500”不等于“部署通道/平台不可靠”：闭包缺包指向配置（externals/inline），通道变更是最后手段；修复与基础设施同时落地时归因无效，须补单变量对照。→ 见 [`nuxt4-upgrade.md`](nuxt4-upgrade.md) §9 部署通道裁决与绕远路误区。

## 事故 C：unstorage 1.17.6 key 校验 × content v2 根路由键（2026-10-31 R46-R51 代码级定案）

**信号**：prerender 期 `[unstorage] Invalid key: "/"` → `[request error] [unhandled] [GET] http://localhost/` → 500 → `Errors prerendering` → build exit 1。失败路由固定从 `/` 开始（Linked from 子页面）。

**机理（字节级实锤）**：

- `unstorage@1.17.6`（**nitro ≥2.13.5 的传递依赖**）给 `prefixStorage` 新增 `itemKey(key)` 校验：`if (!normalizeKey(key)) throw`，而 `normalizeKey("/")` → `":"` → `""` ⇒ falsy ⇒ `"/"` 被判非法；**1.17.5 无任何校验**。
- **Nuxt 3 世代**：生成 renderer（`.nuxt/prerender/chunks/_/renderer.mjs:390`）的 payload 抽取写入键 = 内联三元 `ssrContext.url === "/" ? "/" : …` ⇒ 根路由键 = `"/"` ⇒ **prerender 500**（报错栈 `renderer.mjs:390:22`）。同文件 `:382` 的 payload 直渲路由键（如 `/guide/_payload.json`）合法——失败只在根路由的抽取写入。
- **Nuxt 4 世代（≥4.6.3）**：payload 写入实现迁入 `nuxt/dist/runtime/server/renderer/index.js` 的 `getPayloadCacheKey(url)`（`"/" + … + ".json"`）⇒ 根路由键 = **`"/.json"`** ⇒ 同一校验**通过**；`@nuxt/nitro-server@4.6.3` 的 renderer 模板仅剩 27 行薄壳（`createNuxtRenderer("nuxt/internal/renderer")`），payload 内联逻辑消失。
- content runtime（2.13.9/2.14.1）**自 import 的 unstorage 为 1.17.5（无校验）**⇒ 其 `storage.js:163` 的 `.catch(() => {})` 吞的**不是** `Invalid key`——「Nuxt 4 下该校验被吞导致内容库空」是错误归因。

**处置**：

1. **Nuxt 3 + nitro ≥2.13.5**：root override 钉 `unstorage: 1.17.5`（全保真、唯一语义零代价路径；nitro 未来升级须重评）或 `experimental.payloadExtraction: false`（调用点消除——prerender 11→7 路由、4 个 `_payload.json` 消失、SSR 完好）。
2. **content 升级（2.13.9→2.14.1）不能规避**——失败写入在 Nuxt 生成 renderer，与 content 版本无关。
3. **Nuxt 4 迁移**：该校验维度天然免疫，但 **content runtime 的「构建全绿 + Content API 全空集合」阻断独立存在**（与 unstorage 校验无关、机理未归因）——Nuxt 4 迁移 ≠ 解脱，升级后必须对 Content query 做**响应体内容断言**（HTTP 200 不足为证）。
4. 验收纪律：`[unstorage] Invalid key` 是**硬红**（build exit 1）；但同一依赖态在 Nuxt 4 是**假绿**（build 全绿 + 数据全空）——两个世代的表现形态完全不同，跨世代诊断必须先确认 renderer 世代。

`构建全绿 + 内容库为空` 的独立机理已于同日定案为 F50（buildDir 错位）——见下文事故 D。

## 事故 D：Nuxt 4 buildDir 改写 × content v2 预热目录错位 ⇒ 快照读空 ⇒ 生产内容库为空（2026-10-31 R52 代码级定案，F50）

**信号**：build exit 0、Prerendered 全绿（页面渲染成功）、但生产/产物运行时 Content API 全空集合（`contents: []` / `documentCount: 0` / `navigation: []`）；产物 `nitro:bundled:cache:content:*` 资产**零条**；`.nuxt/content-cache/parsed/*` 停留预热裸 markdown、缺 `content-index.json`。

**早期判别（构建后一条命令，无需启动）**：

```bash
grep -c "nitro:bundled:cache:content" apps/docs/.output/server/chunks/_/nitro.mjs
# Nuxt 3 正常 = 5 条；Nuxt 4 错位 = 0 条 → F50 中招
```

**机理（插桩实测）**：Nuxt 4 把主 bundle nitro 实例的 buildDir 改写为 `node_modules/.cache/nuxt/.nuxt`（Nuxt 3 恒 `.nuxt`）；content 的 `devStorage["cache:content"].base` 由 `nuxt.options.buildDir` 解析（module.mjs:261-264）→ 随实例错位；`build:before` 预热（写 source 原文到 parsed/*——**设计行为**）落在旧目录；主 bundle `_snapshot`（buildProduction 内、rollup 前）读新目录空 → bundled 零条；prerender 期 `content:source` 挂载指向绝对路径 `content/` 不受错位影响 → 页面渲染成功（假绿）；运行时 `setItem` 回写目标目录不存在 → 被 `storage.js:163` 的 `.catch(() => {})` 吞。

**插桩定位法**（nuxt.config.ts `nitro:init` 钩子）：

```ts
async "nitro:init"(nitro) {
  const dev = nitro.options.devStorage;
  console.log(`buildDir=${nitro.options.buildDir} cacheBase=${JSON.stringify(dev["cache:content"])}`);
  console.log(`keys=${JSON.stringify(await nitro.storage.getKeys("/cache/content"))}`);
}
```

双实例 base 不一致（一个 `.nuxt/content-cache`、一个 `node_modules/.cache/nuxt/.nuxt/content-cache`）即错位实锤。

**处置**：升级 Nuxt 4 前先跑早判命令；中招后向上游反馈（[nuxt/nuxt#36792](https://github.com/nuxt/nuxt/issues/36792) 的 F50 评论）——修复方向 = content 的预热/devStorage 对齐 nitro 实际 buildDir，或 nuxt 不让 buildDir 在模块 setup 与实例间分叉；本仓当时无用户侧规避（payloadExtraction 只解 F48 不解 F50）。**2026-11-11 更新**：eams-component-lib 已验证用户侧规避 `buildDir: ".nuxt"`（F50 探针 0→39，生产内容库恢复），见 [`nuxt4-upgrade.md`](nuxt4-upgrade.md) §2。验收纪律：升级后 Content query 必须**响应体内容断言**（HTTP 200 不足为证）。
