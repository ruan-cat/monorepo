import { createRequire } from "node:module";
import { defineConfig } from "tsdown";

const lodashLicense = createRequire(import.meta.url).resolve("lodash-es/LICENSE");

export default defineConfig({
	entry: ["./src/index.ts"],
	target: "esnext",
	fixedExtension: false,
	minify: false,
	sourcemap: true,
	dts: false, // 公开类型仍由 src/index.ts 提供。
	deps: { alwaysBundle: ["lodash-es"], onlyBundle: ["lodash-es"] },
	copy: { from: lodashLicense, rename: "THIRD_PARTY_NOTICES.txt" },
});
