import { defineConfig } from "tsdown";

export default defineConfig({
	entry: ["./src/cli.ts"],
	target: "node16",
	dts: { generator: "tsc" },
	shims: true,
	fixedExtension: false,
});
