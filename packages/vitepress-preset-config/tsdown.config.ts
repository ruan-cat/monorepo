// Isolated comparison proposal only. First measure the old actual dist.
import { defineConfig } from "tsdown";

const external = [
	/^@leelaa\/vitepress-plugin-extended(?:\/|$)/,
	/^@nolebase\/vitepress-plugin-git-changelog(?:\/|$)/,
	/^@ruan-cat\/docs-enhance(?:\/|$)/,
	/^@ruan-cat\/utils(?:\/|$)/,
	/^@shikijs\/vitepress-twoslash(?:\/|$)/,
	/^beautiful-mermaid(?:\/|$)/,
	/^consola(?:\/|$)/,
	/^gray-matter(?:\/|$)/,
	/^lodash-es(?:\/|$)/,
	/^markdown-it-async(?:\/|$)/,
	/^markdown-it-mathjax3(?:\/|$)/,
	/^vitepress(?:\/|$)/,
	/^vitepress-demo-plugin(?:\/|$)/,
	/^vitepress-plugin-llms(?:\/|$)/,
	/^vitepress-sidebar(?:\/|$)/,
	/^vitepress-theme-teek(?:\/|$)/,
	/^vue(?:\/|$)/,
];

export default defineConfig({
	// Separate config and theme, never barrel-merge CSS/SFC into config.
	entry: {
		config: "./src/config.mts",
		theme: "./src/theme.ts",
	},
	outDir: "dist",
	format: "esm",
	platform: "node",
	target: "node16",
	shims: false,
	nodeProtocol: "strip",
	clean: true,
	sourcemap: false,
	minify: false,
	fixedExtension: false,
	outExtensions: () => ({ js: ".mjs", dts: ".d.mts" }),
	dts: { generator: "tsc" },
	tsconfig: "./tsconfig.build.json",
	exports: false,
	devtools: false,
	// Preserve real tsup ESM default splitting. Do not turn into two separate
	// config invocations; actual emitted graph/host will decide compatibility.
	outputOptions: { codeSplitting: true },
	deps: {
		// Includes all runtime CSS + .vue subpaths; the VitePress host compiles
		// those real imports. Leave tsdown's default CSS guard active.
		neverBundle: external,
		dts: { neverBundle: external },
	},
});
