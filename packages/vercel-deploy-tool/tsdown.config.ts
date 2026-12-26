import { defineConfig, type UserConfig } from "tsdown";

const shared = {
	outDir: "dist",
	format: ["esm"],
	platform: "node",
	target: "node18",
	clean: true,
	sourcemap: false,
	minify: false,
	dts: { generator: "tsc", sourcemap: false },
	shims: true,
	fixedExtension: false,
	outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
	exports: false,
	devtools: false,
	outputOptions: { codeSplitting: false },
	deps: {
		neverBundle: [
			/^vercel(?:\/|$)/,
			/^@dotenvx\/dotenvx(?:\/|$)/,
			/^@ruan-cat\/utils(?:\/|$)/,
			/^c12(?:\/|$)/,
			/^commander(?:\/|$)/,
			/^consola(?:\/|$)/,
			/^gradient-string(?:\/|$)/,
			/^lodash-es(?:\/|$)/,
			/^pathe(?:\/|$)/,
			/^picomatch(?:\/|$)/,
			/^rimraf(?:\/|$)/,
			/^tasuku(?:\/|$)/,
		],
	},
} satisfies UserConfig;

// Old tsup splitting:false; isolated entry configs avoid a shared runtime.
export default defineConfig([
	{ ...shared, entry: ["./src/index.ts"] },
	{ ...shared, entry: ["./src/cli.ts"] },
]);
