/**
 * 域名对象
 * @description
 * 设计成简单的常量即可 无需额外的类型约束
 *
 * 这些域名主要是用于 vercel 的基于文件结构的部署。目前没有其他的用途。
 *
 * 其他域名仅用于声明，类似于文档说明。
 *
 * 这是旧版本的配置 未来会废弃掉
 */
export const domains = <const>{
	/** 大项目 09OA项目 */
	"09oa": ["01s-09oa.ruancat6312.top"],

	/** 大项目 10WMS项目 */
	"10wms": ["01s-10wms.ruancat6312.top"],

	/** 大项目 10WMS项目 前端文档 */
	"10wms-doc": ["01s-10wms-doc.ruancat6312.top", "01s-10wms-frontend-docs.ruancat6312.top"],

	/** 大项目 11智慧社区项目 */
	"11comm": [
		"01s-11comm.ruancat6312.top",
		"01s-11.ruancat6312.top",
		// 以下域名主要用于 cloudflare worker 部署 上下两款域名的内容并不完全等价
		// "01s-11comm.ruan-cat.com",
		// "01s-11.ruan-cat.com",
	],

	/** 大项目 11智慧社区项目 前端文档 */
	"11comm-doc": ["01s-11comm-doc.ruancat6312.top"],

	/** 01星球文档 */
	"01s-doc": ["docs-01-star.ruancat6312.top"],

	/** 工具包项目 */
	utils: ["utils.ruancat6312.top", "utils.ruan-cat.com"],

	/** vitepress配置预设 */
	"vitepress-preset": ["vip.ruancat6312.top", "vitepress.ruancat6312.top", "vitepress-preset.ruancat6312.top"],

	/** 域名列表 */
	domain: ["dm.ruancat6312.top", "dm.ruan-cat.com"],

	/** vercel部署工具 */
	"vercel-deploy-tool": [
		"vercel-deploy-tool.ruancat6312.top",
		"vercel.ruancat6312.top",
		"vc.ruancat6312.top",
		"vc.ruan-cat.com",
	],

	/** 个人笔记正式入口，由 Cloudflare Workers 部署。 */
	notesWorkers: ["notes.ruan-cat.com"],

	/** 保留的 Cloudflare Pages 旧入口。 */
	notesCloudflare: ["ruan-cat-notes.ruan-cat.com"],

	/** 原 GitHub Workflow 部署地址，仅供历史查询。 */
	notesGithubWorkflow: ["ruan-cat-notes.ruancat6312.top"],

	/** 已暂停的 Vercel 项目默认地址，正式域名已迁至 Workers。 */
	notesVercel: ["notes-sand-three.vercel.app"],

	/** rmmv笔记项目 */
	"rmmv-notes": [
		//
		"rpgmv-dev-notes.ruancat6312.top",
		"rpgmv-dev-notes.ruan-cat.com",
		"mv.ruan-cat.com",
	],

	/** 钻头文档 */
	"drill-doc": [
		"small-alice-web.ruancat6312.top",
		"small-alice-web.ruan-cat.com",
		"drill.ruancat6312.top",
		"drill.ruan-cat.com",
	],

	/** rmmv api文档 */
	"rmmv-api-doc": [
		"rmmv-api-doc.ruancat6312.top",
		// 该域名在vercel内配置cname 在此处仅声明 不实际暴露出去使用
		// "rmmv-api-doc.ruan-cat.com",
	],
};
