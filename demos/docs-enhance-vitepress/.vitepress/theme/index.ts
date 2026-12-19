import DefaultTheme from "vitepress/theme";
import { onContentUpdated } from "vitepress";
import { onBeforeUnmount } from "vue";
import { mountDocs } from "@ruan-cat/docs-enhance/vitepress";
import "@ruan-cat/docs-enhance/style.css";

export default {
	extends: DefaultTheme,
	setup() {
		let dispose: (() => void) | undefined;
		onContentUpdated(() => {
			dispose?.();
			const article = document.querySelector<HTMLElement>(".vp-doc");
			if (article) dispose = mountDocs(article);
		});
		onBeforeUnmount(() => dispose?.());
	},
};
