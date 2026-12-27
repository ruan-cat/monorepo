import { findPackageJSON } from "node:module";
import { dirname, join } from "node:path";
import { defineConfig } from "tsdown";

// 共享 chunk 含 Rolldown 运行时代码，随包复制构建器实际使用的许可。
const rolldown = dirname(findPackageJSON("rolldown", import.meta.resolve("tsdown"))!);

export default defineConfig({
	entry: ["src/*.ts"],
	target: "es2022",
	minify: false,
	dts: true,
	fixedExtension: false,
	deps: { alwaysBundle: ["diagview"], onlyBundle: ["diagview"] },
	copy: {
		from: [join(rolldown, "LICENSE"), join(rolldown, "THIRD-PARTY-LICENSE")],
		// 直接叫 LICENSE 会使 pnpm 打包时漏掉工作区的 LICENSE.md。
		rename: (name) => `ROLLDOWN-${name}.txt`,
	},
});
