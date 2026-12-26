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
			// DiagView pops a synthetic history entry without changing the article URL.
			// Stop VitePress from replacing the live keyboard focus target on that reload.
			if (
				mountedContent?.isConnected &&
				mountedPage === pageKey(new URL(href, location.href)) &&
				document.activeElement?.closest(".rdi-diagram, #diagview-modal")
			) {
				// After popstate Chromium may focus the fragment heading. Restore only that
				// transition, never steal focus from a control the user moved to.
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
			// DiagView closes via history.back(). A same-article update must keep its focus target.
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
