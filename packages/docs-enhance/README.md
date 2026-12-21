# @ruan-cat/docs-enhance

为静态 Markdown 正文添加表格原文复制、全屏预览和中文 Mermaid 查看器。服务端先输出可阅读的表格、图像或代码块，浏览器在水合后添加交互。可以只接表格，保留站点已有的 Mermaid 渲染器。

[体验 Docus](https://docs-enhance-docus.ruan-cat.com/docs) · [体验 Fumadocs](https://docs-enhance-fumadocs.ruan-cat.com/) · [体验 VitePress](https://docs-enhance-vitepress.ruan-cat.com/)

## 架构总览

为什么同一份 Markdown 能在不同框架中保留原文，并在浏览器中提供相同的交互？

```mermaid
flowchart TD
  subgraph buildTime ["构建与服务端渲染"]
    source["可信静态 Markdown"] --> tablePlugin["表格插件保留原文"]
    source -->|"按需"| mermaidPlugin["Mermaid 插件生成图片"]
    tablePlugin --> html["可直接阅读的 HTML"]
    mermaidPlugin --> html
  end
  subgraph browser ["浏览器"]
    mount["框架适配器或手动挂载"] --> enhance["enhanceDocs 增强正文"]
    theme["style.css 映射主题变量"] --> enhance
    enhance --> tableUi["表格复制与全屏"]
    enhance --> viewer["中文 DiagView 查看器"]
  end
  html -->|"正文就绪后"| mount
```

构建时用 markdown-it 或 remark 保留源码，避免从 HTML 反推表格的对齐符号和转义。没有 JavaScript 时仍能阅读正文。客户端只增强带标记的内容，有状态的表单和组件留给宿主处理。

## 按你的站点选择接法

| 当前站点             | 构建 Markdown 时                                                                            | 正文渲染后                                           |
| -------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| VitePress            | 在已有的 `markdown.config` 注册表格插件，按需增加图表插件                                   | [主题挂载与换页清理](./docs/frameworks.md#vitepress) |
| Docus / Nuxt Content | [配置 remarkPlugins](./docs/markdown.md#docus)                                              | [Vue 组合式函数与属性透传](./docs/frameworks.md#vue) |
| Fumadocs 静态导出    | [配置 MDX 编译](./docs/markdown.md#fumadocs)                                                | [根入口操作静态正文](./docs/runtime.md#enhancedocs)  |
| React 客户端组件     | [remark + GFM](./docs/markdown.md#remark)                                                   | [用文章键驱动 Hook](./docs/frameworks.md#react)      |
| 自建静态站           | [markdown-it](./docs/markdown.md#markdown-it) 或 [remark](./docs/markdown.md#remark) 二选一 | [显式挂载和释放](./docs/runtime.md#enhancedocs)      |

## 最小接入

使用 npm 安装公开包，或用 pnpm 安装。仅使用表格时无需安装 Mermaid 渲染器。

```sh
npm install @ruan-cat/docs-enhance
# 或
pnpm add @ruan-cat/docs-enhance
```

在本仓库开发时，在同一 pnpm 工作区的消费包中声明依赖，然后从仓库根目录执行 `pnpm install` 和 `pnpm --filter @ruan-cat/docs-enhance run build`。公开入口指向构建产物。其他仓库可在本包目录执行 `pnpm pack`，将生成的本地压缩包交给消费项目用 `pnpm add <压缩包路径>` 安装。

```json
{
	"dependencies": {
		"@ruan-cat/docs-enhance": "workspace:^"
	}
}
```

下面用一个带标记的 HTML 表格单独验证客户端，不要求 Vue、React 或 Markdown 解析器。把它放到支持 ESM 和 CSS 导入的应用页面中。实际文章由 [Markdown 插件](./docs/markdown.md) 自动生成这些属性。

```html
<article id="guide">
	<table data-rdi-static data-rdi-source="| 阶段 | 状态 |&#10;| --- | --- |&#10;| 构建 | 通过 |">
		<thead><tr><th>阶段</th><th>状态</th></tr></thead>
		<tbody><tr><td>构建</td><td>通过</td></tr></tbody>
	</table>
</article>
```

在浏览器入口中，等正文就绪后执行以下代码。SSR 应用请放到客户端生命周期中。

```ts
import { enhanceDocs } from "@ruan-cat/docs-enhance";
import "@ruan-cat/docs-enhance/style.css";

const article = document.querySelector<HTMLElement>("#guide");
if (!article) throw new Error("未找到 guide 正文");
const dispose = enhanceDocs(article);

// 在移除或替换这篇文章前调用 dispose()。
```

表格上方应出现带图标的「复制表格」和「放大表格」。复制结果应保留 Markdown 分隔行。点击放大再按 Esc，焦点应回到原按钮。若只看到表格，先核对 [标记、生命周期与排查方法](./docs/runtime.md#排查)。

## 公开入口速查

| 导入路径                                                                       | 导出或用法                          | 何时使用                             |
| ------------------------------------------------------------------------------ | ----------------------------------- | ------------------------------------ |
| [`@ruan-cat/docs-enhance`](./docs/runtime.md#enhancedocs)                      | 具名 `enhanceDocs`、类型 `Options`  | 已有正文 DOM，在客户端按需增强       |
| [`@ruan-cat/docs-enhance/style.css`](./docs/runtime.md#样式与主题)             | 全局导入一次                        | 工具栏、弹窗、焦点和主题变量         |
| [`@ruan-cat/docs-enhance/vue`](./docs/frameworks.md#vue)                       | 具名 `useDocsEnhance`，返回刷新函数 | Vue 3 组件挂载与卸载                 |
| [`@ruan-cat/docs-enhance/react`](./docs/frameworks.md#react)                   | 具名 `useDocsEnhance`，返回 `void`  | React 18 / 19 的客户端组件           |
| [`@ruan-cat/docs-enhance/vitepress`](./docs/frameworks.md#vitepress)           | 具名 `docsEnhance`、`mountDocs`     | 分别接入 Markdown 配置、主题生命周期 |
| [`@ruan-cat/docs-enhance/markdown-it`](./docs/markdown.md#markdown-it)         | 默认导出，传给 `md.use`             | 标记顶层表格并保留原文               |
| [`@ruan-cat/docs-enhance/markdown-it-mermaid`](./docs/markdown.md#markdown-it) | 默认导出，传给 `md.use`             | 将 Mermaid 围栏转为亮暗图片          |
| [`@ruan-cat/docs-enhance/remark`](./docs/markdown.md#remark)                   | 默认导出，传给 `processor.use`      | 从 GFM 表格的源码位置读取原文        |
| [`@ruan-cat/docs-enhance/remark-mermaid`](./docs/markdown.md#remark)           | 默认导出，传给 `processor.use`      | 将顶层 Mermaid 节点转为图片段落      |

各入口按需选用。使用 Vue 或 React 时由宿主提供相应框架。TypeScript 项目按需提供 `@types/react`、`@types/markdown-it`。两个 Mermaid 构建插件需要 `beautiful-mermaid`。使用本包的中文 DiagView 无需自行应用补丁。

## 开发与验证

- [运行三个示例、Vitest 视觉测试与独立浏览器复验](./docs/testing.md)
- [第三方组件和许可](./THIRD-PARTY-NOTICES.md)
