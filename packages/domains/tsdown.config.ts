import { readFileSync } from "node:fs";
import { defineConfig } from "tsdown";

const consolaLicense = readFileSync(new URL("../LICENSE", import.meta.resolve("consola")), "utf8");

export default defineConfig({
	entry: ["./src/index.ts"],
	target: "node16",
	sourcemap: true,
	fixedExtension: false,
	dts: { generator: "tsc" },
	format: {
		esm: {},
		cjs: { outputOptions: { esModule: true, generatedCode: { symbols: false } } },
		// 保留原有匿名 IIFE，使用 consola 的浏览器入口，避免依赖 Node 全局变量。
		iife: {
			platform: "browser",
			dts: false,
			deps: { alwaysBundle: ["consola"], onlyBundle: ["consola"], onlyImport: [] },
			outputOptions: { entryFileNames: "[name].global.js" },
			banner: { js: `/*! consola\n${consolaLicense}\n*/` },
		},
	},
});
