import { defineConfig } from "tsup";
export default defineConfig({
	entry: ["src/*.ts"],
	format: ["esm"],
	dts: true,
	splitting: true,
	noExternal: ["diagview"],
	clean: true,
	target: "es2022",
});
