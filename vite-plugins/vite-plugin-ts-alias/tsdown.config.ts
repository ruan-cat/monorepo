import { defineConfig } from "tsdown";

export default defineConfig({
	entry: ["src/index.ts"],
	target: "node16",
	minify: false,
	dts: { generator: "tsc" },
	fixedExtension: false,
	outputOptions: { codeSplitting: false },
});
