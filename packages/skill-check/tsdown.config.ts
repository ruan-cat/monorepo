import { isBuiltin } from "node:module";
import { defineConfig, type UserConfig } from "tsdown";
import { entryNotices } from "./scripts/creator-bundle.mjs";
import { staticFdirPicomatch } from "./scripts/fdir-static-picomatch.mjs";

// 单入口独立构建，避免生成共享 runtime chunk。一次调用内由 tsdown 统一清理 dist。
export default defineConfig(
	["index", "cli"].map((name): UserConfig => ({
		entry: { [name]: `./src/${name}.ts` },
		target: "node22",
		fixedExtension: false,
		dts: { generator: "tsc" },
		minify: false,
		plugins: [staticFdirPicomatch(), entryNotices(name)],
		deps: {
			alwaysBundle: (id) => !isBuiltin(id),
			onlyImport: [],
		},
		outputOptions: { codeSplitting: false },
		banner: {
			js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);",
		},
	})),
);
