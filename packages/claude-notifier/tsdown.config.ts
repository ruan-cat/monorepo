import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { defineConfig, Rolldown, type TsdownPlugin, type UserConfig } from "tsdown";

const assets = join(import.meta.dirname, "src/assets");
const runtime = dirname(createRequire(import.meta.resolve("tsdown")).resolve("rolldown/package.json"));

// 通知资源相对 dist 根目录查找，保留隐藏文件和子目录。
const resources: TsdownPlugin = {
	name: "notifier-resources",
	buildStart() {
		if (!lstatSync(assets).isDirectory()) throw new Error("通知素材目录无效");
		this.addWatchFile(assets);
		for (const item of readdirSync(assets, { recursive: true, withFileTypes: true })) {
			const file = join(item.parentPath, item.name);
			if (!item.isDirectory() && !item.isFile()) throw new Error("通知素材不支持链接：" + file);
			this.addWatchFile(file);
			if (item.isFile()) {
				this.emitFile({
					type: "asset",
					fileName: relative(assets, file).replaceAll("\\", "/"),
					source: readFileSync(file),
				});
			}
		}
	},
};

function runtimeNotice(entry: string): TsdownPlugin {
	return {
		name: "rolldown-notice",
		generateBundle(_, bundle) {
			if (
				!Object.values(bundle).some(
					(item) => item.type === "chunk" && item.modules[Rolldown.RUNTIME_MODULE_ID]?.renderedLength,
				)
			)
				return;
			const notices = ["LICENSE", "THIRD-PARTY-LICENSE"].map((name) => {
				const file = join(runtime, name);
				if (!lstatSync(file).isFile()) throw new Error("无效许可：" + name);
				const text = readFileSync(file, "utf8");
				if (!text.trim()) throw new Error("空许可：" + name);
				return text;
			});
			this.emitFile({
				type: "asset",
				fileName: `THIRD-PARTY-BUILD-NOTICES-${entry}.txt`,
				source: [`Rolldown ${Rolldown.VERSION}`, ...notices].join("\n\n"),
			});
		},
	};
}

export default defineConfig(
	["index", "cli"].map((name): UserConfig => ({
		entry: { [name]: `./src/${name}.ts` },
		format: "cjs",
		target: "node18",
		shims: true,
		minify: false,
		dts: { cjsDefault: false },
		plugins: name === "index" ? [resources, runtimeNotice(name)] : [runtimeNotice(name)],
		hooks: {
			"build:before": ({ options }) => {
				// 增量构建保留本轮未改写的声明。
				if (options.watch) options.clean = [];
			},
		},
		deps: { onlyBundle: [], onlyImport: ["commander", "consola", "dayjs", "node-notifier"] },
		outputOptions: (options, _format, { cjsDts }) => ({
			...options,
			codeSplitting: false,
			...(cjsDts ? {} : { exports: "named" }),
		}),
	})),
);
