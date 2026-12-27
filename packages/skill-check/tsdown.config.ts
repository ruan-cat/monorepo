import { defineConfig, type UserConfig } from "tsdown";
import { standalone } from "./scripts/creator-bundle.mjs";

// 单入口独立构建，避免生成共享 runtime chunk。一次调用内由 tsdown 统一清理 dist。
export default defineConfig(
	["index", "cli"].map((name): UserConfig => ({
		entry: [`src/${name}.ts`],
		target: "node22",
		fixedExtension: false,
		dts: true,
		minify: false,
		deps: { alwaysBundle: /.*/ },
		outputOptions: { codeSplitting: false },
		plugins: [standalone],
	})),
);
