import { defineConfig } from "tsup";
export default defineConfig({
	entry: ["src/index.ts", "src/cli.ts"],
	format: ["esm"],
	target: "node22",
	dts: true,
	clean: true,
	splitting: false,
	noExternal: [/.*/],
	banner: {
		js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);",
	},
});
