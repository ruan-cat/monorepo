import DefaultTheme from "vitepress/theme";
import { onContentUpdated } from "vitepress";
import { onBeforeUnmount } from "vue";
import { mountDocs } from "@ruan-cat/docs-enhance/vitepress";
import "@ruan-cat/docs-enhance/style.css";

export default {
	extends: DefaultTheme,
	setup() {
		let mountedContent: Element | null = null;
		let dispose: (() => void) | undefined;
		onContentUpdated(() => {
			const article = document.querySelector<HTMLElement>(".vp-doc");
			// DiagView closes via history.back(). A same-article update must keep its focus target.
			const content = article?.querySelector("[data-rdi-source]") ?? null;
			if (content && content === mountedContent) return;
			dispose?.();
			mountedContent = content;
			if (article) dispose = mountDocs(article);
		});
		onBeforeUnmount(() => dispose?.());
	},
};
