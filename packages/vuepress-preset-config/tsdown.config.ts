import { createRequire } from "node:module";
import { defineConfig } from "tsdown";

const lodashLicense = createRequire(import.meta.url).resolve("lodash-es/LICENSE");

export default defineConfig({
	entry: ["./src/index.ts"],
	target: "esnext",
	fixedExtension: false,
	minify: false,
	sourcemap: true,
	// 内联依赖保留包内路径和源码，不把 pnpm 存储的本机路径写入发布包。
	outputOptions: { sourcemapPathTransform: (source) => source.replace(/^.*[/\\]node_modules[/\\]/, "npm:///") },
	dts: false, // 公开类型仍由 src/index.ts 提供。
	deps: { alwaysBundle: ["lodash-es"], onlyBundle: ["lodash-es"] },
	copy: { from: lodashLicense, rename: "THIRD_PARTY_NOTICES.txt" },
});
