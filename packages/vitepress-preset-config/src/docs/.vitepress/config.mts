import { registerTS } from "vue/compiler-sfc";
import ts from "typescript-sfc";

// 避免直接使用自己的包
// import { setUserConfig, setGenerateSidebar, addChangelog2doc } from "@ruan-cat/vitepress-preset-config/config";
// @ts-ignore
import { setUserConfig, setGenerateSidebar, addChangelog2doc } from "../../config.mts";
import { description } from "../../../package.json";

// Vue 3.5 编译外部 props 依赖旧版 TypeScript 模块解析 API。
registerTS(() => ts);

addChangelog2doc({
	target: "./src/docs",
});

/**
 * 本文档的渲染配置
 */
const thisDocUserConfig = setUserConfig({
	head: [["link", { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }]],
	title: "vitepress预设配置",
	description,
	themeConfig: {
		socialLinks: [
			{
				icon: "github",
				link: "https://github.com/ruan-cat/monorepo/tree/dev/packages/vitepress-preset-config",
			},
		],
		editLink: {
			pattern: "https://github.com/ruan-cat/monorepo/blob/dev/packages/vitepress-preset-config/src/docs/:path",
		},
	},
});

// @ts-ignore
thisDocUserConfig.themeConfig.sidebar = setGenerateSidebar({
	documentRootPath: "./src/docs",
	excludeByGlobPattern: [
		"**/lesson/**",
		"**/bug-to-fix/**",
		"**/roadmap/**",
		"**/prompts/**",
		"**/feat/**",
		"**/please-reset-themeConfig-editLink.md",
	],
});

export default thisDocUserConfig;
