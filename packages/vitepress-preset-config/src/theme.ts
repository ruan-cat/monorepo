// https://vitepress.dev/guide/custom-theme
import type { Theme, EnhanceAppContext } from "vitepress";
import { onContentUpdated, useRouter } from "vitepress";
import { onBeforeUnmount } from "vue";
import { mountDocs } from "@ruan-cat/docs-enhance/vitepress";

/**
 * 警告 将全部的样式集中在专门的文件内 在tsup内被打包出去
 * 不再对外提供专门的样式
 */
// import "./index.css";

import { NolebaseGitChangelogPlugin } from "@nolebase/vitepress-plugin-git-changelog/client";
import "@nolebase/vitepress-plugin-git-changelog/client/style.css";

import TwoslashFloatingVue from "@shikijs/vitepress-twoslash/client";
import "@shikijs/vitepress-twoslash/style.css";

/** @see https://github.com/okineadev/vitepress-plugin-llms/blob/main/README.md */
// @ts-ignore FIXME: 该组件直接使用时没有故障的 但是tsup打包有故障 故忽略类型报错
import CopyOrDownloadAsMarkdownButtons from "vitepress-plugin-llms/vitepress-components/CopyOrDownloadAsMarkdownButtons.vue";

// https://vp.teek.top/guide/quickstart.html#teek-引入
import Teek from "vitepress-theme-teek";
import "vitepress-theme-teek/index.css";
import "@ruan-cat/docs-enhance/style.css";

// https://vp.teek.top/guide/styles-plus.html#样式增强
// 文章一级标题渐变色
import "vitepress-theme-teek/theme-chalk/tk-doc-h1-gradient.css";
// 导航栏毛玻璃样式
import "vitepress-theme-teek/theme-chalk/tk-nav-blur.css";
// 滚动条样式
import "vitepress-theme-teek/theme-chalk/tk-scrollbar.css";
// 侧边栏样式 这个侧边栏标题不好看 打算关闭掉
// import "vitepress-theme-teek/theme-chalk/tk-sidebar.css";
// 右侧目栏录文字悬停和激活样式
import "vitepress-theme-teek/theme-chalk/tk-aside.css";
// 首次进入页面添加渐显动画
import "vitepress-theme-teek/theme-chalk/tk-fade-up-animation.css";

/** @see https://vitepress-ext.leelaa.cn/Mermaid.html#全局引入 */
// @ts-ignore FIXME: 忽略类型导出的bug 避免tsup打包失败
import { Mermaid } from "@leelaa/vitepress-plugin-extended";

/**
 * 一个回调函数 用来暴露变量 实现注册
 */
export interface EnhanceAppCallBack {
	({ app, router, siteData }: EnhanceAppContext): void;
}

/**
 */
export interface DefineRuancatPresetThemeParams {
	enhanceAppCallBack?: EnhanceAppCallBack;
}

/**
 * 默认 enhanceApp 预设
 * @description
 * 这个函数预期应该作为一个内部函数 不应该对外暴露使用
 * @private
 */
function defaultEnhanceAppPreset({ app, router, siteData }: EnhanceAppContext) {
	app.use(NolebaseGitChangelogPlugin);
	app.use(TwoslashFloatingVue);
	app.component("Mermaid", Mermaid);
	app.component("CopyOrDownloadAsMarkdownButtons", CopyOrDownloadAsMarkdownButtons);
	/**
	 * 放弃全局注册demo展示组件
	 * 在生产环境内使用peer对等依赖
	 */
	// app.component("VitepressDemoBox", VitepressDemoBox);
	// app.component("VitepressDemoPlaceholder", VitepressDemoPlaceholder);
}

/** 仅在正文更换时重新挂载。DiagView 退出时会回退一条同页历史记录。 */
function setupDocsEnhance() {
	if (typeof window === "undefined") return;
	const router = useRouter();
	const previous = router.onBeforePageLoad;
	// VitePress 的 popstate 会按 cleanUrls 增删 .html，并把目录首页规范化。
	const pageKey = (url: URL) =>
		url.origin + url.pathname.replace(/(^|\/)index(\.html)?$/, "$1").replace(/\.html$/, "") + url.search;
	let currentPage: string | undefined;
	let content: Element | null = null;
	let dispose: (() => void) | undefined;

	const beforeLoad = async (href: string) => {
		if ((await previous?.call(router, href)) === false) return false;
		const trigger = document.activeElement;
		if (
			content?.isConnected &&
			currentPage === pageKey(new URL(href, location.href)) &&
			trigger?.closest(".rdi-diagram, #diagview-modal")
		) {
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
	};
	router.onBeforePageLoad = beforeLoad;
	onContentUpdated(() => {
		const article = document.querySelector<HTMLElement>(".vp-doc");
		const next = article?.querySelector("[data-rdi-source]") ?? null;
		if (next && next === content) return;
		dispose?.();
		content = next;
		currentPage = pageKey(new URL(location.href));
		dispose = article && next ? mountDocs(article) : undefined;
	});
	onBeforeUnmount(() => {
		dispose?.();
		if (router.onBeforePageLoad === beforeLoad) router.onBeforePageLoad = previous;
	});
}

/** 默认主题配置 */
export const defaultTheme = {
	extends: Teek,
	setup() {
		(Teek as Theme).setup?.();
		setupDocsEnhance();
	},
	// 有疑惑 根据和 teek 作者的沟通 这个配置可以不写
	// Layout: Teek.Layout,
	enhanceApp({ app, router, siteData }: EnhanceAppContext) {
		defaultEnhanceAppPreset({ app, router, siteData });
	},
} satisfies Theme;

/**
 * 定义默认主题预设
 */
export function defineRuancatPresetTheme(params?: DefineRuancatPresetThemeParams) {
	return {
		...defaultTheme,
		enhanceApp({ app, router, siteData }: EnhanceAppContext) {
			// 回调默认主题内的函数
			defaultTheme.enhanceApp({ app, router, siteData });
			// 执行用户传入的回调函数
			params?.enhanceAppCallBack?.({ app, router, siteData });
		},
	} satisfies Theme;
}
