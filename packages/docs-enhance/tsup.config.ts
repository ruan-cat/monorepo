import { defineConfig } from "tsup";
export default defineConfig({
	entry: ["src/*.ts"],
	format: ["esm"],
	dts: true,
	splitting: true,
	clean: true,
	target: "es2022",
});
