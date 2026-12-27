import { fileURLToPath } from "node:url";
import { defineConfig, type UserConfig } from "tsdown";

const common = {
	root: "src",
	format: {
		esm: {},
		// TS 5.0 无法用 require 解析 ESM，只在 CJS 声明中内联 changelogen 类型。
		cjs: { deps: { dts: { alwaysBundle: ["changelogen"] } } },
	},
	target: "node16",
	fixedExtension: false,
	sourcemap: true,
	treeshake: false,
	dts: true,
	outputOptions: { codeSplitting: false },
} satisfies UserConfig;

// Rolldown 禁用拆包时每次只接受一个入口。
export default defineConfig([
	{
		...common,
		entry: "src/index.ts",
		// 同步脚本被内联到库入口，直接执行库产物也不能触发同步。
		define: { "import.meta.main": "false" },
		copy: {
			from: fileURLToPath(new URL("../LICENSE", import.meta.resolve("changelogen"))),
			rename: "THIRD-PARTY-CHANGELOGEN.txt",
		},
	},
	{ ...common, entry: "src/plugins/changelog-with-changelogen.ts" },
	{ ...common, entry: "src/tests/emoji-commit-parsing.test.ts" },
	// 主入口已清理 dist，watch 重建时保留不会重复生成的空声明。
	{ ...common, entry: "src/tests/run-tests.ts", clean: false },
]);
