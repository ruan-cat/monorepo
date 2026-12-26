import { defineConfig } from "tsdown";

export default defineConfig({
	entry: ["src/index.ts"],
	outDir: "dist",
	format: ["esm"],
	platform: "node",
	target: "node16",
	clean: true,
	sourcemap: false,
	minify: false,
	dts: { generator: "tsc" },
	outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
	exports: false,
	outputOptions: { codeSplitting: false },
	deps: {
		neverBundle: [/^vite(?:\/|$)/, /^consola(?:\/|$)/, /^load-tsconfig(?:\/|$)/, /^upath(?:\/|$)/],
	},
});
