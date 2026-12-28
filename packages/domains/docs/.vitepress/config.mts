import {
	setUserConfig,
	setGenerateSidebar,
	addChangelog2doc,
	copyReadmeMd,
} from "@ruan-cat/vitepress-preset-config/config";

import { printFormat } from "@ruan-cat/utils";
import consola from "consola";
import { getProjectSidebarItems } from "./project-navigation.ts";

copyReadmeMd("./docs");

addChangelog2doc({
	target: "./docs",
});

const userConfig = setUserConfig(
	{
		head: [["link", { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }]],
		title: "阮喵喵域名文档",
		themeConfig: {
			editLink: {
				pattern: "https://github.com/ruan-cat/monorepo/blob/dev/packages/domains/docs/:path",
			},
			socialLinks: [
				{
					icon: "github",
					link: "https://github.com/ruan-cat/monorepo/tree/main/packages/domains",
				},
			],
		},
	},

	{
		plugins: {
			llmstxt: {
				ignoreFiles: ["domain/**"],
				// 动态域名页没有独立的 Markdown 文件，llms.txt 复用静态文档侧栏。
				sidebar: () => sidebarAuto,
			},
		},

		/**
		 * 不应该使用该配置
		 * 自动化侧边栏的效果很难看
		 */
		// teekConfig: {
		// 	vitePlugins: {
		// 		sidebarOption: {
		// 			/**
		// 			 * 修改侧边栏生成类型
		// 			 * 使得侧边栏可以识别出来
		// 			 */
		// 			type: "array",
		// 		},
		// 	},
		// },
	},
);

/** 动态域名的侧边栏 手写手动实现 */
const sidebarDomain = [
	{
		text: "域名集",
		collapsed: true,
		items: getProjectSidebarItems(),
	},
];

/** 自动生成的侧边栏 */
const sidebarAuto = setGenerateSidebar({
	documentRootPath: "./docs",
	excludeFilesByFrontmatterFieldName: "exclude",
	excludeByGlobPattern: ["domain/**"],
});

// @ts-ignore 合并侧边栏 先展示域名列表 再展示自动生成的侧边栏
userConfig.themeConfig.sidebar = sidebarDomain.concat(sidebarAuto);

consola.log(printFormat(userConfig?.themeConfig?.sidebar));

export default userConfig;
