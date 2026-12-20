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

可选 /markdown-it-mermaid 或 /remark-mermaid 需要 beautiful-mermaid，仅在构建期安装。失败保留代码块。图片需要允许 data: 的环境，严格 CSP 站点保留自己的渲染链路。工具栏与弹窗支持 --rdi-bg、--rdi-fg、--rdi-primary、--rdi-border 覆盖。首屏图片预设亮暗色。挂载后按需加载 DiagView 和 Panzoom，严格清洗内联 SVG，保留可折叠的 Mermaid 源码及复制入口。加载失败时保留图片和基础工具栏。

## 原站交互验证

### 当前提交的视觉回归

在仓库根目录执行以下命令。[视觉工作流](../../.github/workflows/docs-enhance-visual.yml) 使用同一套测试，独立于根 Vitest 项目。首次安装 Chromium 时，Linux 可追加 `--with-deps`。

```sh
pnpm --filter @ruan-cat/docs-enhance exec playwright install --only-shell chromium
pnpm --filter @ruan-cat/docs-enhance run build
pnpm --filter "./demos/docs-enhance-*" --workspace-concurrency=2 run build
node packages/docs-enhance/tests/playgrounds.mjs
pnpm --filter @ruan-cat/docs-enhance run test:visual
```

[Vitest 用例](tests/visual/playgrounds.test.ts) 只启动本次构建的三个静态站点。每站覆盖 1440px 和 390px、亮暗主题。分别点击放大后按 Esc、按 Enter 放大后点击关闭。比较焦点按钮实拍与临时透明描边对照，四条直边各自超过 90% 的采样位置必须出现可辨像素变化。另检查图标、间距、位置、Mermaid 悬停工具栏与中文查看器，并在桌面执行完整交互脚本。

截图默认保存在包内 `node_modules/.cache/docs-enhance-visual`，可用 `RDI_SHOTS` 指定独立目录。Actions 保留当前提交的截图与交互报告 7 天。检查失败时先按站点、宽度、主题比较 `before`、`escape`、`close` 和 `failure`。直边检测不覆盖圆角形状、所有配色和整页排版，仍需抽查原图。

### 独立复验指定站点

两站共用的中文补丁位于 [patches](patches/diagview@1.2.0.patch)，由 pnpm 在安装时应用到锁定版本的 DiagView。tsup 将修订后的 ESM 打入异步分块，消费方无需安装补丁。升级时核对 [第三方许可](THIRD-PARTY-NOTICES.md)、补丁和浏览器行为。不要在同一正文重复初始化宿主和包内查看器。

在包含 Playwright Chromium 的环境中设置 `RDI_SHOTS` 为独立截图目录的绝对路径，执行 `node packages/docs-enhance/tests/browser-parity.mjs`。默认检查三个生产站；验证候选提交必须依次传入 Docus（含 /docs）、Fumadocs、VitePress 的基础页 URL。脚本检查实际图标尺寸、按钮间距、复制反馈、图面入口、搜索、菜单、旋转、演示和换页。另需人工核对亮暗截图、移动端和导出文件。

/vue 提供 useDocsEnhance(ref, options)，返回换页后调用的 refresh。/react 提供 useDocsEnhance(ref, pageKey, options)，保持 options 引用稳定。纯静态正文直接使用根入口。当前范围与待办见 [OpenSpec](../../openspec/changes/26-1219-docs-enhance/tasks.md)。
