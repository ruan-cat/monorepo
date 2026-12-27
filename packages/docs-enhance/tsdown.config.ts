import { defineConfig } from "tsdown";

export default defineConfig({
	entry: ["src/*.ts"],
	target: "es2022",
	minify: false,
	dts: true,
	fixedExtension: false,
	deps: { alwaysBundle: ["diagview"], onlyBundle: ["diagview"] },
});
