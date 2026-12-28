import { defineConfig } from "tsdown";

export default defineConfig({
	// 配置和主题分开输出；主题的 CSS / Vue 子路径由宿主处理。
	entry: {
		config: "./src/config.mts",
		theme: "./src/theme.ts",
	},
	// 延续旧 tsup 的 Node16 编译目标和不带 node: 前缀的内置模块引用。
	target: "node16",
	nodeProtocol: "strip",
	minify: false, // 保持旧版未压缩产物。
	// 声明沿用 tsc 生成，不改变公开源码类型入口。
	dts: true,
	// 保持主题声明对宿主 Vite 类型的引用，避免内联整条构建依赖链。
	deps: { dts: { neverBundle: ["vite"] } },
	tsconfig: "./tsconfig.build.json",
});
