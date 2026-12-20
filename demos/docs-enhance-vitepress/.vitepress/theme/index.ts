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
		let mountedHref: string | undefined;
		let mountedContent: Element | null = null;
		const guardSameDocument = (href: string) => {
			// DiagView pops a synthetic history entry without changing the article URL.
			// Stop VitePress from replacing the live keyboard focus target on that reload.
			if (mountedContent?.isConnected && mountedHref === new URL(href, window.location.href).href) return false;
			return previousBeforePageLoad?.(href);
		};
		router.onBeforePageLoad = guardSameDocument;
		let dispose: (() => void) | undefined;
		onContentUpdated(() => {
			const article = document.querySelector<HTMLElement>(".vp-doc");
			// DiagView closes via history.back(). A same-article update must keep its focus target.
			const content = article?.querySelector("[data-rdi-source]") ?? null;
			if (content && content === mountedContent) return;
			dispose?.();
			mountedHref = article ? window.location.href : undefined;
			mountedContent = content;
			if (article) dispose = mountDocs(article);
		});
		onBeforeUnmount(() => {
			dispose?.();
			if (router.onBeforePageLoad === guardSameDocument) router.onBeforePageLoad = previousBeforePageLoad;
		});
	},
};
