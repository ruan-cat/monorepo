# 框架接入

先按 [包首页](../README.md#最小接入) 安装本包，再选一种客户端接法。下面的示例都假定 [构建插件](./markdown.md) 已经给正文添加标记。动态单元格请标记 `data-rdi-live`。已有全局样式入口时，保留一处 CSS 导入即可。选项、样式和降级行为见 [运行时 API](./runtime.md)。

## 选择客户端入口

正文由谁更新，应该让哪个入口管理它的生命周期？

```mermaid
flowchart LR
  host{"谁管理正文？"}
  host -->|"VitePress"| theme["/vitepress 的 mountDocs"]
  host -->|"Docus 或 Vue"| vueHook["/vue 的 useDocsEnhance"]
  host -->|"React 客户端"| reactHook["/react 的 useDocsEnhance"]
  host -->|"静态 HTML"| root["根入口 enhanceDocs"]
```

同一个 Fumadocs 项目也可能有两种接法。若构建时已输出完整 HTML，客户端没有 React 挂载过程，选根入口。若文章组件由 React 挂载和卸载，选 React Hook。两者都能用同一套 [remark 插件](./markdown.md#remark)。

## Vue

`@ruan-cat/docs-enhance/vue` 导出 `useDocsEnhance(root: Ref<HTMLElement | null>, options?: Options): () => void`。它在 `onMounted` 增强，卸载前释放。返回的 `refresh` 会先释放旧实例，再增强当前 root。组件复用、路由切换或正文异步替换时，在新 DOM 更新后调用它。SSR 阶段不会访问 DOM。

```vue
<script setup lang="ts">
import { ref, nextTick, watch } from "vue";
import { useDocsEnhance } from "@ruan-cat/docs-enhance/vue";
import "@ruan-cat/docs-enhance/style.css";

// 父组件在正文实际替换后更新此键，不要把 hash 变化作为新正文。
const props = defineProps<{ contentKey: string }>();
const article = ref<HTMLElement | null>(null);
const refresh = useDocsEnhance(article);
watch(() => props.contentKey, async () => {
	await nextTick();
	refresh();
}, { flush: "post" });
</script>
<template><article ref="article"><slot /></article></template>
```

例如保存为 `EnhancedArticle.vue`，在父组件中使用 `<EnhancedArticle :content-key="page.path"><ContentRenderer :value="page" /></EnhancedArticle>`。如果正文异步加载，父组件应在实际内容更新后改变 `contentKey`。

### Docus 与 Nuxt Content

先在 [Nuxt 配置](./markdown.md#docus) 注册 remark 插件和全局样式。Docus 可将上面的挂载调用改为 `useDocsEnhance(article, { theme: "docus" })`。若还要在水合前应用正文配色，直接在服务端输出 `<article data-rdi-root data-rdi-theme="docus">`。

如果自定义的表格组件把属性放在滚动容器上，复制和放大可能失效。以下映射传给 `<ContentRenderer :value="page" :components="components" />`，保证属性落在真正的表格和图片上。保留站点自定义组件时，把相同的透传逻辑并入原组件。

```ts
import { defineComponent, h } from "vue";

const components = {
	table: defineComponent({
		inheritAttrs: false,
		setup(_, { attrs, slots }) {
			return () => h("div", { class: "overflow-x-auto" }, [
				h("table", { ...attrs }, slots.default?.()),
			]);
		},
	}),
	img: defineComponent({
		setup() {
			return () => h("img");
		},
	}),
};
```

## React

`@ruan-cat/docs-enhance/react` 导出 `useDocsEnhance(root: RefObject<HTMLElement | null>, page: string, options?: Options): void`。它通过 `useEffect` 在客户端增强，依赖变化或卸载时释放旧实例。`page` 应随正文页面变化。保持 `options` 引用稳定，避免每次渲染重新初始化。正文异步更新时，也应让页面键随内容版本变化。

```tsx
"use client";
import { useRef, type ReactNode } from "react";
import { useDocsEnhance } from "@ruan-cat/docs-enhance/react";
import type { Options } from "@ruan-cat/docs-enhance";
import "@ruan-cat/docs-enhance/style.css";
const options: Options = { theme: "fumadocs" };
export function Article({ page, children }: { page: string; children: ReactNode }) {
	const root = useRef<HTMLElement | null>(null);
	useDocsEnhance(root, page, options);
	return <article ref={root}>{children}</article>;
}
```

例如用 `<Article page={pathname}><Body /></Article>` 包住已编译正文，`pathname` 为当前文章路径，`Body` 由 MDX 编译器生成。若组件接收新内容但路径没变，使用包含正文版本的字符串作为 `page`。

[Fumadocs 静态示例](./markdown.md#fumadocs) 使用 `renderToStaticMarkup`，没有 React 客户端生命周期，因而使用根入口 `enhanceDocs(article, { theme: "fumadocs" })`。在页面离开或内容替换前调用其返回的清理函数。

## VitePress

`@ruan-cat/docs-enhance/vitepress` 导出：

- `docsEnhance(md: MarkdownIt): void`：Markdown-it 插件，在现有 `markdown.config` 中用 `md.use` 注册。
- `mountDocs(root: HTMLElement): () => void`：以 `vitepress` 主题增强正文，返回清理函数。

在已有配置中追加 `md.use`，主题侧再调用 `mountDocs`。若站点已有 Mermaid 渲染器，同时省略下面的 `mermaid` 导入和注册，只增强表格。若要配置文案和复制函数，将 `mountDocs(article)` 换成 [根入口](./runtime.md#enhancedocs) 的 `enhanceDocs(article, { theme: "vitepress", labels: { openTable: "全屏" } })`。

### 注册构建插件

```js
// .vitepress/config.mjs
import { defineConfig } from "vitepress";
import { docsEnhance } from "@ruan-cat/docs-enhance/vitepress";
import mermaid from "@ruan-cat/docs-enhance/markdown-it-mermaid";
export default defineConfig({
	markdown: {
		config(md) {
			md.use(docsEnhance);
			md.use(mermaid);
		},
	},
});
```

VitePress 1.6.4 内置的 Markdown-it 类型与 `@types/markdown-it@14.2.0` 的 `utils` 声明有差异。在严格检查的 `.ts` 配置中，`md.use` 可能报 `TS2769`。上例使用 ESM JavaScript 配置，主题仍可用 TypeScript。在已有 TypeScript 项目中也可把插件注册单独放进 JavaScript 模块，不必重写整套配置。

### 在主题中挂载

以下示例适用于默认主题。自定义主题请把 `.vp-doc` 换成正文选择器，并保留已有的 `setup` 和路由钩子。与 [演示站主题](https://github.com/ruan-cat/monorepo/blob/dev/demos/docs-enhance-vitepress/.vitepress/theme/index.ts) 一样，关闭查看器引起的同页历史回退要保留原有焦点。

```ts
// .vitepress/theme/index.ts
import DefaultTheme from "vitepress/theme";
import { onContentUpdated, useRouter } from "vitepress";
import { onBeforeUnmount } from "vue";
import { mountDocs } from "@ruan-cat/docs-enhance/vitepress";
import "@ruan-cat/docs-enhance/style.css";

export default {
	extends: DefaultTheme,
	setup() {
		const router = useRouter();
		const previousBeforePageLoad = router.onBeforePageLoad;
		let mountedPage: string | undefined;
		const pageKey = (url: URL) =>
			url.origin + url.pathname.replace(/(^|\/)index(\.html)?$/, "$1").replace(/\.html$/, "") + url.search;
		let mountedContent: Element | null = null;
		const guardSameDocument = (href: string) => {
			// 关闭 DiagView 会回退一条历史记录，同页时保留原来的触发节点。
			if (
				mountedContent?.isConnected &&
				mountedPage === pageKey(new URL(href, location.href)) &&
				document.activeElement?.closest(".rdi-diagram, #diagview-modal")
			) {
				// 只在焦点被浏览器转移到锚点标题时恢复，避免抢走用户主动移动的焦点。
				const trigger = document.activeElement;
				const url = location.href;
				if (location.hash && trigger instanceof HTMLElement && trigger.closest(".rdi-diagram")) {
					requestAnimationFrame(() => {
						if (trigger.isConnected && location.href === url && document.activeElement?.matches(":target")) {
							trigger.focus({ preventScroll: true });
						}
					});
				}
				return false;
			}
			return previousBeforePageLoad?.(href);
		};
		router.onBeforePageLoad = guardSameDocument;
		let dispose: (() => void) | undefined;
		onContentUpdated(() => {
			const article = document.querySelector<HTMLElement>(".vp-doc");
			// 仅在正文节点实际变化后重新挂载。
			const content = article?.querySelector("[data-rdi-source]") ?? null;
			if (content && content === mountedContent) return;
			dispose?.();
			mountedPage = article ? pageKey(new URL(location.href)) : undefined;
			mountedContent = content;
			if (article) dispose = mountDocs(article);
		});
		onBeforeUnmount(() => {
			dispose?.();
			if (router.onBeforePageLoad === guardSameDocument) router.onBeforePageLoad = previousBeforePageLoad;
		});
	},
};
```

`onContentUpdated` 在客户端内容更新后执行。同一正文节点保持原实例，正文替换时先清理再挂载。卸载时恢复原守卫。

首次直达 `/cases` 后关闭查看器，VitePress 可能把历史记录中的地址规范为 `/cases.html`。`pageKey` 只在比较时统一 `.html` 后缀和目录首页，避免重新挂载正文导致触发按钮失焦。它保留来源和查询参数，不改写浏览器地址或锚点。不同文章和查询参数变化仍交给原路由处理。
