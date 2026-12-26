import { defineConfig } from "tsdown";

export default defineConfig({
	entry: ["./src/cli.ts"],
	outDir: "dist",
	format: ["esm"],
	platform: "node",
	target: "node16",
	clean: true,
	sourcemap: false,
	dts: { generator: "tsc" },
	shims: true,
	outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
	exports: false,
	deps: {
		neverBundle: [/^@ruan-cat\/utils(?:\/|$)/, /^commander(?:\/|$)/, /^consola(?:\/|$)/, /^taze(?:\/|$)/],
	},
});
