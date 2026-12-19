# @ruan-cat/docs-enhance

实验中的 Markdown 表格和 Mermaid 增强包，尚未发布。先构建本包，再启动三个私有样例。

```sh
pnpm --filter @ruan-cat/docs-enhance run build
pnpm --filter @ruan-cat/docs-enhance run test
pnpm --filter docs-enhance-vitepress run dev
pnpm --filter docs-enhance-docus run dev
pnpm --filter docs-enhance-fumadocs run dev
```

每次只启动需要的站点。共用文章正式源在 [docs-enhance-content](../../demos/docs-enhance-content/)，dev/build 自动复制三篇到各自内容目录，修改源后重启。VitePress 和 Fumadocs 从 / 进入，Docus 从 /docs 进入。

将上面三个站点的 dev 改成 build 后，在仓库根运行 `node packages/docs-enhance/tests/playgrounds.mjs`。只检查一个站点时追加 `vitepress`、`docus` 或 `fumadocs`。检查器读取生成的 HTML，比对原文并在模拟 DOM 内执行挂载和清理。焦点、剪贴板、主题和下载仍需真实浏览器验证。

## 最小接入

```ts
import { enhanceDocs } from "@ruan-cat/docs-enhance";
import "@ruan-cat/docs-enhance/style.css";

// 水合后挂载，切换文章前调用 dispose，正文更新后重新挂载。
const dispose = enhanceDocs(article, { theme: "docus" });
```

在已有 Markdown-it 的 config(md) 内执行 md.use(docsEnhance)，具名导出来自 /vitepress。主题用 mountDocs(article)，见 [配置](../../demos/docs-enhance-vitepress/.vitepress/config.ts) 和 [主题](../../demos/docs-enhance-vitepress/.vitepress/theme/index.ts)。保留原站 Mermaid 时只装表格插件。remark 使用 /remark 默认导出，要求 GFM 表格和源位置。仅对可信静态文章启用，动态单元格显式标记 data-rdi-live。

可选 /markdown-it-mermaid 或 /remark-mermaid 需要 beautiful-mermaid，仅在构建期安装。失败保留代码块。图片需要允许 data: 的环境，严格 CSP 站点保留自己的渲染链路。工具栏与弹窗支持 --rdi-bg、--rdi-fg、--rdi-primary、--rdi-border 覆盖。SVG 本体仅预设亮暗色。

/vue 提供 useDocsEnhance(ref, options)，返回换页后调用的 refresh。/react 提供 useDocsEnhance(ref, pageKey, options)，保持 options 引用稳定。纯静态正文直接使用根入口。当前范围与待办见 [OpenSpec](../../openspec/changes/26-1219-docs-enhance/tasks.md)。
