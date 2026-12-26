import { defineConfig, type UserConfig } from "tsdown";

const shared = {
	target: "node18",
	minify: false,
	dts: { generator: "tsc", sourcemap: false },
	shims: true,
	fixedExtension: false,
	outputOptions: { codeSplitting: false },
} satisfies UserConfig;

// 保持旧 tsup splitting:false 行为：独立入口避免共享运行时。
export default defineConfig([
	{ ...shared, entry: ["./src/index.ts"] },
	{ ...shared, entry: ["./src/cli.ts"] },
]);
