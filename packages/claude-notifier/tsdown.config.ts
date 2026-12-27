import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { defineConfig, type UserConfig } from "tsdown";

const common = {
	format: "cjs",
	target: "node18",
	minify: false,
	dts: true,
	deps: { onlyBundle: [], onlyImport: ["commander", "consola", "dayjs", "node-notifier"] },
	outputOptions: { codeSplitting: false, exports: "named" },
} satisfies UserConfig;

const runtime = dirname(createRequire(import.meta.resolve("tsdown")).resolve("rolldown/package.json"));
const licenses = ["LICENSE", "THIRD-PARTY-LICENSE"].map((name) => {
	const from = join(runtime, name);
	if (!lstatSync(from).isFile() || !readFileSync(from, "utf8").trim()) throw new Error("无效许可：" + name);
	return { from, rename: `ROLLDOWN-${name}.txt` };
});

// Rolldown 禁用拆包时每次只接受一个入口。两个入口共用素材和运行时许可。
export default defineConfig([
	{
		...common,
		entry: "src/index.ts",
		copy() {
			const assets = join(import.meta.dirname, "src/assets");
			if (!lstatSync(assets).isDirectory()) throw new Error("通知素材目录无效");
			for (const item of readdirSync(assets, { recursive: true, withFileTypes: true })) {
				if (!item.isFile() && !item.isDirectory())
					throw new Error("通知素材不支持链接：" + join(item.parentPath, item.name));
			}
			return [{ from: assets, rename: "." }, ...licenses];
		},
	},
	// 主入口已清理 dist，watch 重建时保留不会重复生成的空声明。
	{ ...common, entry: "src/cli.ts", clean: false },
]);
