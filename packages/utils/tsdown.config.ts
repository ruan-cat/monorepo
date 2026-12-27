import { findPackageJSON } from "node:module";
import { dirname, join } from "node:path";
import { defineConfig, type UserConfig } from "tsdown";

const common = {
	target: "esnext",
	sourcemap: true,
	// 内联依赖保留包内路径和源码，不把 pnpm 存储的本机路径写入发布包。
	outputOptions: { sourcemapPathTransform: (source) => source.replace(/^.*[/\\]node_modules[/\\]/, "npm:///") },
	clean: false,
	minify: false,
	tsconfig: "./tsconfig.types.json",
	dts: true,
	fixedExtension: false,
} satisfies UserConfig;

// 工作区的 ESM 入口需要内联这些依赖，避免 pnpm 软链接解析失败。
const bundled = ["consola", "tinyglobby", "pnpm-workspace-yaml", "js-yaml", "fdir", "picomatch"];
const esm = { alwaysBundle: bundled, onlyBundle: bundled, dts: { neverBundle: ["pnpm-workspace-yaml"] } };
// TS 5.0 的 CJS 声明不能直接引用 ESM 版 pnpm-workspace-yaml。
const cjs = {
	alwaysBundle: ["js-yaml"],
	onlyBundle: ["js-yaml", "pnpm-workspace-yaml"],
	dts: { alwaysBundle: ["pnpm-workspace-yaml"] },
};

// 四组入口共用一份许可。传递依赖从引入它们的包解析。
const licenses = [...bundled, "rolldown"].map((name) => {
	const parent = { fdir: "tinyglobby", picomatch: "tinyglobby", rolldown: "tsdown" }[name];
	const manifest = findPackageJSON(name, parent ? import.meta.resolve(parent) : import.meta.url);
	if (!manifest) throw new Error("找不到依赖：" + name);
	const files = [name === "pnpm-workspace-yaml" ? "LICENSE.md" : "LICENSE"];
	if (name === "rolldown") files.push("THIRD-PARTY-LICENSE");
	// 文件名加包名前缀，避免 pnpm 把第三方许可当成包自身的 LICENSE。
	return {
		from: files.map((file) => join(dirname(manifest), file)),
		to: "dist/licenses",
		rename: (file: string) => `${name}-${file}.txt`,
	};
});

export default defineConfig([
	{
		...common,
		entry: ["src/index.ts", "src/conditions.ts", "src/monorepo/index.ts"],
		deps: esm,
		copy: licenses,
	},
	{
		...common,
		entry: "src/node-cjs/index.ts",
		outDir: "dist/node-cjs",
		format: "cjs",
		shims: true,
		outputOptions: { ...common.outputOptions, codeSplitting: false },
		deps: cjs,
	},
	{
		...common,
		entry: "src/node-esm/index.ts",
		outDir: "dist/node-esm",
		shims: true,
		deps: esm,
	},
	{
		...common,
		entry: ["src/cli/index.ts", "src/cli/move-vercel-output-to-root.ts", "src/cli/relizy-runner.ts"],
		outDir: "dist/cli",
		dts: false,
		shims: true,
		banner: { js: "#!/usr/bin/env node" },
		deps: cjs,
	},
]);
