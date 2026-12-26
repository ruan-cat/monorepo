import { defineConfig } from "tsdown";

export default defineConfig({
	entry: ["src/index.ts"],
	target: "node16",
	minify: false,
	dts: true,
	fixedExtension: false,
	outputOptions: { codeSplitting: false },
});
