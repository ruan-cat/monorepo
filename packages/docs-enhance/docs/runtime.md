# 在浏览器中增强正文

[包首页](../README.md) · [构建期插件](./markdown.md) · [框架接入](./frameworks.md) · [验证](./testing.md)

## enhanceDocs

根入口提供具名函数 `enhanceDocs(root: HTMLElement, options?: Options): () => void` 和类型 `Options`。适用于静态站、Fumadocs 的静态 HTML 输出，以及已有客户端生命周期的应用。将正文元素传给它，避免选中包含导航、搜索结果和多个独立文章的整个页面。

下面的例子适用于只保留一个正文容器的客户端路由。假定页面已有 [带标记的表格](../README.md#最小接入)，宿主负责生成下一篇文章的 DOM。

```ts
import { enhanceDocs, type Options } from "@ruan-cat/docs-enhance";
import "@ruan-cat/docs-enhance/style.css";

const options: Options = {
	theme: "fumadocs",
	labels: { copyTable: "复制 Markdown", copied: "已复制原文" },
};

export function mountArticle(article: HTMLElement) {
	let dispose = enhanceDocs(article, options);
	return {
		replace(next: DocumentFragment) {
			dispose();
			article.replaceChildren(next);
			dispose = enhanceDocs(article, options);
		},
		destroy() {
			dispose();
		},
	};
}
```

在正文就绪后调用 `const view = mountArticle(article)`。宿主换文时调用 `view.replace(fragment)`，离开页面前调用 `view.destroy()`。这个例子只用于宿主管理的静态内容。Vue 和 React 应让框架更新节点，使用 [对应适配器](./frameworks.md)。

- **服务端**可以导入模块。实际挂载需要浏览器的元素，放在水合之后。无自定义元素支持时返回空清理函数，正文仍可读。
- **同一个根节点**重复调用会返回已有的清理函数，不会重新扫描或应用新选项。异步补入内容或变更配置后，先清理再挂载。不要同时给一个根使用 Hook 和手动挂载。
- **清理**移除本实例创建的工具栏、弹窗、监听器和临时状态，恢复原有的根属性。清理函数可以重复调用。它不负责销毁宿主组件。

### 换文与清理

手动挂载后，哪些操作需要重新扫描正文？

```mermaid
flowchart TD
  mount["调用 enhanceDocs"] --> active{"正文挂载后发生什么？"}
  active -->|"同一根重复调用"| reuse["返回已有清理函数"]
  active -->|"只跳转锚点"| keep["保留实例与焦点目标"]
  active -->|"换文"| clear["调用 dispose"]
  clear --> replace["替换正文 DOM"]
  replace --> mount
  active -->|"离开页面"| leave["调用 dispose 并结束"]
```

上图对应手动管理的静态正文。若只是修改配置，也需要先清理，再用新选项调用 `enhanceDocs`。使用框架适配器时，按 [框架指南](./frameworks.md) 处理内容键和刷新时机。

### Options

| 字段     | 约定                                                                             | 省略时                                                  |
| -------- | -------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `theme`  | `"docus" \| "fumadocs" \| "vitepress"`，选择变量映射                             | 保留根元素已有的 `data-rdi-theme`，未设置时使用包内配色 |
| `labels` | 按键覆盖文案，例如 `copyTable`、`openTable`、`close`、`viewSource`、`copyFailed` | 其余文案保持中文默认值                                  |
| `copy`   | `(source: string, doc: Document) => Promise<void>`，负责工具栏的文本复制         | 优先使用 Clipboard API，失败时尝试传统复制路径          |

可通过 `keyof NonNullable<Options["labels"]>` 查阅全部可覆盖的键。中文 DiagView 自身的菜单由内置补丁提供，`labels` 不控制查看器的全部文案。

例如，若站点仅允许使用异步剪贴板接口，可以提供下面的选项。将它作为 `enhanceDocs` 第二个参数传入。复制失败应抛错或返回 rejected Promise，否则按钮会报告成功。

```ts
import type { Options } from "@ruan-cat/docs-enhance";

export const clipboardOptions: Options = {
	async copy(source, doc) {
		const clipboard = doc.defaultView?.navigator.clipboard;
		if (!clipboard?.writeText) throw new Error("此环境不支持剪贴板写入");
		await clipboard.writeText(source);
	},
};
```

### 哪些内容会出现按钮

| 实际正文                           | 预期行为                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------- |
| 普通 `<table>`                     | 不会从可见文字猜测 Markdown 原文                                          |
| `<table data-rdi-source="…">`      | 有非空原文才提供复制                                                      |
| 上述表格再加 `data-rdi-static`     | 浏览器支持原生对话框且检查确认静态时，可全屏预览                          |
| 表格或其内部元素带 `data-rdi-live` | 禁用静态放大，保留原位交互。已有原文仍可复制                              |
| 插件生成的 Mermaid 图片            | 先呈现静态图，加载 DiagView 与 Panzoom 后提供交互。加载失败时保留基础预览 |

预览会克隆静态表格，不搬动原来的组件节点。含输入框、按钮、可编辑内容、自定义元素或显式 `tabindex` 的后代会阻止静态预览。自定义组件若最终只渲染普通元素，运行时无法知道它是否有内部状态，应显式标记，例如 `<td data-rdi-live>…</td>`。

## 样式与主题

在能处理 CSS 导入的**全局入口**引入一次样式。Nuxt 已在 `css` 数组注册时可以省略第二次导入。自定义样式放在包样式之后。

```ts
import "@ruan-cat/docs-enhance/style.css";
```

`theme` 选择宿主的 CSS 变量名称。挂载时将其写到正文根元素的 `data-rdi-theme`。切换亮暗仍由站点控制，在文档祖先上切换 `.dark` 或 `data-theme="dark"`，并更新宿主主题变量。已有宿主变量时不必抄一份颜色到 JavaScript。

| 可覆盖的变量    | VitePress        | Docus / Nuxt UI | Fumadocs                |
| --------------- | ---------------- | --------------- | ----------------------- |
| `--rdi-bg`      | `--vp-c-bg`      | `--ui-bg`       | `--color-fd-background` |
| `--rdi-fg`      | `--vp-c-text-1`  | `--ui-text`     | `--color-fd-foreground` |
| `--rdi-primary` | `--vp-c-brand-1` | `--ui-primary`  | `--color-fd-primary`    |
| `--rdi-border`  | `--vp-c-border`  | `--ui-border`   | `--color-fd-border`     |

例如，自建站只需要覆盖文章内的主色和边框。未覆盖的颜色继续取宿主或包内默认值。Docus 的默认链接与焦点颜色有额外的对比度处理，手动指定主色后要复查亮暗两套效果。

```css
#guide {
	--rdi-primary: #3451b2;
	--rdi-border: #b9c3df;
}

:is(.dark, [data-theme="dark"]) #guide {
	--rdi-primary: #a7adff;
	--rdi-border: #596480;
}
```

## 排查

| 看到的现象               | 先检查                                                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| 正文有表格但没有工具栏   | 检查最终 HTML 的 `data-rdi-source`，确认拿到实际正文并在水合后挂载。自定义表格组件要转发属性                      |
| 有复制却没有放大         | 检查 `data-rdi-static`、动态后代和 `dialog.showModal` 支持。不要为了显示按钮给有状态内容强加静态标记              |
| 切页后仍复制旧内容       | 检查文章键、清理时机及正文真正更新的时间。仅改变 URL 的锚点时保留原实例                                           |
| 图表显示为代码块         | 确认加载了对应 Mermaid 插件和 `beautiful-mermaid`，再检查围栏语言和语法。渲染失败会回退到代码                     |
| 图片缺失或未升级为查看器 | 核对图片的 `data-rdi-*` 属性、CSP 对 `data:` 图片的限制及浏览器对异步分块的请求                                   |
| 关闭后焦点框看不全       | 对照按钮与祖先滚动区域的边界，检查主题覆盖的 `outline-offset`。按 [视觉回归步骤](./testing.md) 检查四边和邻近内容 |
