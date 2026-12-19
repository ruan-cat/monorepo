import { defineConfig } from "vitepress";
import { docsEnhance } from "@ruan-cat/docs-enhance/vitepress";
import mermaid from "@ruan-cat/docs-enhance/markdown-it-mermaid";

export default defineConfig({
	title: "文档增强验证",
	markdown: {
		config(md) {
			md.use(docsEnhance);
			md.use(mermaid);
		},
	},
	themeConfig: {
		nav: [
			{ text: "基础", link: "/" },
			{ text: "压力样例", link: "/cases" },
			{ text: "换页", link: "/navigation" },
		],
	},
});
