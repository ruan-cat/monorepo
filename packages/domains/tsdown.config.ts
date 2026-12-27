import { defineConfig } from "tsdown";

export default defineConfig({
	entry: "src/index.ts",
	target: "node16",
	sourcemap: true,
	// 内联依赖保留包内路径和源码，不把 pnpm 存储的本机路径写入发布包。
	outputOptions: { sourcemapPathTransform: (source) => source.replace(/^.*[/\\]node_modules[/\\]/, "npm:///") },
	fixedExtension: false,
	dts: true,
	format: {
		esm: {},
		cjs: { outputOptions: { esModule: true, generatedCode: { symbols: false } } },
		iife: {
			platform: "browser",
			dts: false,
			// 浏览器脚本可单独加载，不依赖宿主提供全局变量。
			deps: { alwaysBundle: /.*/ },
			outputOptions: { entryFileNames: "[name].global.js" },
		},
	},
});
