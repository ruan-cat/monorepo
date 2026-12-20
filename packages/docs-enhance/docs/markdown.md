# Markdown 构建期插件

四个子路径均只有默认导出，不提供配置选项或公开类型。它们在构建期处理 Markdown。交互还需加载样式并挂载客户端运行时，见 [运行时](./runtime.md)、[框架接入](./frameworks.md) 和 [README](../README.md)。

| 入口                                         | 默认导出签名                 | 作用                            |
| -------------------------------------------- | ---------------------------- | ------------------------------- |
| `@ruan-cat/docs-enhance/markdown-it`         | `(md: MarkdownIt) => void`   | 标记顶层表格并添加滚动容器      |
| `@ruan-cat/docs-enhance/markdown-it-mermaid` | `(md: MarkdownIt) => void`   | 将 Mermaid 围栏转为图片         |
| `@ruan-cat/docs-enhance/remark`              | `() => (tree, file) => void` | 标记顶层 GFM 表格               |
| `@ruan-cat/docs-enhance/remark-mermaid`      | `() => (tree) => void`       | 将顶层 Mermaid 代码节点转为图片 |

按 [包首页](../README.md#最小接入) 接入本包后，按需补齐构建依赖。下面两套示例各选一条管线。只增强表格时跳过第三条命令，同时删除示例里的 Mermaid 导入和注册。

```sh
pnpm add -D "markdown-it@^14.0.0"
pnpm add -D unified remark-parse remark-gfm
pnpm add -D "beautiful-mermaid@^1.1.3"
```

下列两个独立示例可分别保存为 `.mjs` 文件，用 Node.js 执行。使用框架预设时先检查宿主是否已经提供解析器和 GFM 支持。

## markdown-it

以下脚本加载两个插件并直接渲染 Markdown：

````js
import MarkdownIt from "markdown-it";
import docsEnhance from "@ruan-cat/docs-enhance/markdown-it";
import mermaid from "@ruan-cat/docs-enhance/markdown-it-mermaid";

const source = "| 名称 | 值 |\n| --- | --- |\n| 示例 | 1 |\n\n```mermaid\nflowchart LR\n  A --> B\n```";
const md = new MarkdownIt().use(docsEnhance).use(mermaid);
const html = md.render(source);
console.log(html.includes("data-rdi-source"), html.includes("data-rdi-diagram")); // true true
````

VitePress 配置见 [VitePress 接入](./frameworks.md#vitepress)。

已有 Mermaid 渲染器时可省略 Mermaid 插件，避免重复处理。表格插件在同一实例重复安装会跳过。它只处理顶层表格，保存原始 Markdown 到 `data-rdi-source`，在表格外添加 `.rdi-table-scroll`。不含 HTML 标签或 `{{` 的源码额外标记 `data-rdi-static`。Mermaid 插件匹配信息字符串去空白后恰为 `mermaid` 的围栏，成功时输出带源码属性的 `figure`，包含亮色和暗色图片。其他围栏交给原渲染器。

## remark

以下示例启用 GFM，解析并运行两个转换器。`file.value` 保留原始字符串，供表格插件按位置截取：

````js
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import docsEnhance from "@ruan-cat/docs-enhance/remark";
import mermaid from "@ruan-cat/docs-enhance/remark-mermaid";

const source = "| 名称 | 值 |\n| --- | --- |\n| 示例 | 1 |\n\n```mermaid\nflowchart LR\n  A --> B\n```";
const processor = unified().use(remarkParse).use(remarkGfm).use(docsEnhance).use(mermaid);
const tree = processor.parse(source);
const result = await processor.run(tree, { value: source });
console.log(result.children[0].data.hProperties["data-rdi-source"]);
console.log(result.children[1].children[0].data.hProperties["data-rdi-dark"].startsWith("data:")); // true
````

## Docus

在 `nuxt.config.ts` 中注册，以下配置与仓库示例一致：

```ts
import remark from "@ruan-cat/docs-enhance/remark";
import mermaid from "@ruan-cat/docs-enhance/remark-mermaid";

export default defineNuxtConfig({
	extends: ["docus"],
	css: ["@ruan-cat/docs-enhance/style.css"],
	content: {
		build: {
			markdown: {
				remarkPlugins: {
					"@ruan-cat/docs-enhance/remark": { instance: remark },
					"@ruan-cat/docs-enhance/remark-mermaid": { instance: mermaid },
				},
			},
		},
	},
});
```

客户端使用 [Vue 组合式函数](./frameworks.md#vue)。[Docus 页面示例](https://github.com/ruan-cat/monorepo/blob/dev/demos/docs-enhance-docus/app/pages/docs/%5B...slug%5D.vue) 在换页时按路径重建组件，并把表格属性传给原生元素。

## Fumadocs

以下示例在已有 `fumadocs-mdx`、`fumadocs-ui`、`@mdx-js/mdx`、React 和 React DOM 的项目中执行。使用 Fumadocs MDX preset，保留表格组件并将图片映射为原生 `img`，使数据属性可供运行时读取。

```js
import { evaluate } from "@mdx-js/mdx";
import { applyMdxPreset } from "fumadocs-mdx/config";
import mdx from "fumadocs-ui/mdx";
import { createElement } from "react";
import * as runtime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import remark from "@ruan-cat/docs-enhance/remark";
import mermaid from "@ruan-cat/docs-enhance/remark-mermaid";

const options = await applyMdxPreset({
	remarkPlugins: [remark, mermaid],
	remarkImageOptions: false,
	rehypeCodeOptions: false,
})();
const components = { ...mdx, a: "a", img: "img", pre: "pre" };
const source = "| 名称 | 值 |\n| --- | --- |\n| 示例 | 1 |";
const { default: Body } = await evaluate(
	{ path: "guide.md", value: source },
	{ ...options, ...runtime, format: "md" },
);
const article = createElement("article", { id: "guide" }, createElement(Body, { components }));
const html = renderToStaticMarkup(article);
console.log(html.includes("data-rdi-source")); // true
```

把 `html` 写入页面后，在浏览器对 `#guide` 调用 [enhanceDocs](./runtime.md#enhancedocs)，指定 `theme: "fumadocs"`。这种静态输出没有 React 水合。使用 React 客户端组件时改用 [React Hook](./frameworks.md#react)。自定义组件和后续转换必须保留 `data-rdi-*` 属性。若原文包含 CRLF 且要求逐字符复制，参考 [静态构建示例](https://github.com/ruan-cat/monorepo/blob/dev/demos/docs-enhance-fumadocs/build.mjs) 在写出 HTML 时把源码属性中的回车编码为 `&#13;`。

## 输入、输出与限制

文章示例：

````md
| 名称 | 值 |
| --- | --- |
| 示例 | 1 |

```mermaid
flowchart LR
	A --> B
```
````

remark 表格插件从字符串形式的 `file.value` 和节点有效的 `position.start.offset`、`position.end.offset` 截取原文，写入 `data.hProperties` 的 `data-rdi-source` 和 `data-rdi-static`。仅访问根节点的直接子节点。缺少源字符串、位置无效、嵌套表格或含 MDX 表达式/JSX 的表格会跳过。需先解析出 GFM 表格节点。

remark Mermaid 插件仅访问根节点的直接子节点，匹配非空且语言为 `mermaid` 的代码节点。成功时将其替换为包含图片节点的段落，亮色图片为 URL，暗色图片和源码分别放在 `data-rdi-dark`、`data-rdi-source`。渲染失败或语法不受支持时保留原代码块。markdown-it 入口同样回退到原围栏渲染器。

两个 Mermaid 插件使用 `beautiful-mermaid` 生成 SVG 的 `data:` 图片，只适用于可信的构建输入。站点内容安全策略需允许图片使用 `data:`。支持范围由渲染器决定。构建期标记不会自动创建交互控件，后续 HTML/MDX 转换不能丢弃数据属性。
