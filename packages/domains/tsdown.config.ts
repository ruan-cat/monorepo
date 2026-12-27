import { defineConfig } from "tsdown";

export default defineConfig({
	entry: "src/index.ts",
	target: "node16",
	sourcemap: true,
	fixedExtension: false,
	dts: true,
	// 仅浏览器脚本内联 consola，许可和脚本一起分发。
	copy: { from: "node_modules/consola/LICENSE", rename: "consola.LICENSE.txt" },
	format: {
		esm: {},
		cjs: { outputOptions: { esModule: true, generatedCode: { symbols: false } } },
		iife: {
			platform: "browser",
			dts: false,
			deps: { alwaysBundle: ["consola"], onlyBundle: ["consola"], onlyImport: [] },
			outputOptions: { entryFileNames: "[name].global.js" },
		},
	},
});
