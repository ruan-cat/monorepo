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

// 兼容 Node 24 的 pnpm 软链接解析。tinyglobby 还需要 fdir 的可选 peer picomatch。
const esm = {
	alwaysBundle: ["consola", "tinyglobby", "pnpm-workspace-yaml", "picomatch"],
	dts: { neverBundle: ["pnpm-workspace-yaml"] },
};

export default defineConfig([
	{
		...common,
		entry: ["src/index.ts", "src/conditions.ts", "src/monorepo/index.ts"],
		deps: esm,
	},
	{
		...common,
		entry: "src/node-cjs/index.ts",
		outDir: "dist/node-cjs",
		format: "cjs",
		shims: true,
		outputOptions: { ...common.outputOptions, codeSplitting: false },
		// TS 5.0 的 CJS 声明不能直接引用 ESM 版 pnpm-workspace-yaml。
		deps: { dts: { alwaysBundle: ["pnpm-workspace-yaml"] } },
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
	},
]);
