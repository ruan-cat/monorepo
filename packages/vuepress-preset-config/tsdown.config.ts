import { defineConfig } from "tsdown";

export default defineConfig({
	entry: ["./src/index.ts"],
	target: "esnext",
	fixedExtension: false,
	minify: false,
	sourcemap: true,
	dts: false, // 公开类型仍由 src/index.ts 提供。
});
