import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, resolve, sep } from "node:path";
import { defineConfig, Rolldown, type CopyOptionsFn, type TsdownPlugin, type UserConfig } from "tsdown";

// 只复制普通文件，且保留 assets 下的相对目录结构。
function assets(source: string) {
	if (!lstatSync(source).isDirectory()) throw new Error("Expected regular notification asset directory");
	const entries = readdirSync(source, { recursive: true, withFileTypes: true });
	if (entries.some((item) => !item.isDirectory() && !item.isFile())) {
		throw new Error("Unexpected non-regular notification asset");
	}
	return entries;
}

const copyAssets: CopyOptionsFn = ({ cwd, outDir }) => {
	const source = resolve(cwd, "src/assets");
	return assets(source)
		.filter((item) => item.isFile())
		.map((item) => ({
			from: relative(cwd, join(item.parentPath, item.name)).split(sep).join("/"),
			to: resolve(outDir, relative(source, item.parentPath)),
		}));
};

// watch 还需要监听目录，才能识别新建的素材。
const watchAssetDirectories: TsdownPlugin = {
	name: "claude-notifier:watch-asset-directories",
	buildStart() {
		if (!this.meta.watchMode) return;
		const source = fileURLToPath(new URL("./src/assets/", import.meta.url));
		this.addWatchFile(source);
		for (const item of assets(source)) {
			if (item.isDirectory()) this.addWatchFile(join(item.parentPath, item.name));
		}
	},
};

// 仅对实际内联的 Rolldown runtime 记录真实构建工具的完整许可。
function runtimeNotice(entry: string): TsdownPlugin {
	return {
		name: "claude-notifier:rolldown-runtime-notice-" + entry,
		generateBundle(_options, bundle) {
			const files = Object.values(bundle)
				.filter(
					(chunk) => chunk.type === "chunk" && (chunk.modules[Rolldown.RUNTIME_MODULE_ID]?.renderedLength ?? 0) > 0,
				)
				.map((chunk) => chunk.fileName)
				.sort();
			if (!files.length) return;

			const fromTsdown = createRequire(createRequire(import.meta.url).resolve("tsdown/package.json"));
			const manifest = realpathSync(fromTsdown.resolve("rolldown/package.json"));
			const pkg = JSON.parse(readFileSync(manifest, "utf8"));
			if (pkg.name !== "rolldown" || pkg.version !== Rolldown.VERSION || pkg.license !== "MIT") {
				throw new Error("Cannot identify the actual Rolldown runtime license source");
			}
			const dir = dirname(manifest);
			const readNotice = (name: string) => {
				const file = join(dir, name);
				if (!lstatSync(file).isFile() || dirname(realpathSync(file)) !== dir) {
					throw new Error(`Missing or unsafe Rolldown ${name}`);
				}
				const bytes = readFileSync(file);
				if (!bytes.toString("utf8").trim()) throw new Error(`Empty Rolldown ${name}`);
				return bytes;
			};
			const license = readNotice("LICENSE");
			const thirdParty = readNotice("THIRD-PARTY-LICENSE");
			const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
			const header = [
				`Rolldown generated runtime helper (rolldown ${pkg.version})`,
				`Source: ${JSON.stringify(Rolldown.RUNTIME_MODULE_ID)}`,
				`Emitted in: ${files.join(", ")}`,
				"The upstream package's LICENSE and THIRD-PARTY-LICENSE follow verbatim.",
				"The latter is supplemental upstream attribution; this does not assert that each listed project is embedded here.",
				`LICENSE SHA256: ${digest(license)}`,
				`THIRD-PARTY-LICENSE SHA256: ${digest(thirdParty)}`,
				"\n===== LICENSE =====\n",
			].join("\n");
			this.emitFile({
				type: "asset",
				fileName: "THIRD-PARTY-BUILD-NOTICES-" + entry + ".txt",
				source: Buffer.concat([
					Buffer.from(header),
					license,
					Buffer.from("\n\n===== THIRD-PARTY-LICENSE =====\n"),
					thirdParty,
				]),
			});
		},
	};
}

// 两个独立 CJS 入口；只有 index 负责复制素材。
export default defineConfig(
	["index", "cli"].map((name): UserConfig => ({
		entry: { [name]: `./src/${name}.ts` },
		format: "cjs",
		target: "node18",
		shims: true,
		minify: false,
		dts: { generator: "tsc", cjsDefault: false },
		plugins: [runtimeNotice(name), ...(name === "index" ? [watchAssetDirectories] : [])],
		hooks: {
			"build:before": ({ options }) => {
				// 初次共享清理后，watch 重建不能删除没有重新生成的声明文件。
				if (options.watch) options.clean = [];
			},
		},
		deps: {
			onlyBundle: [],
			onlyImport: ["commander", "consola", "dayjs", "node-notifier"],
		},
		...(name === "index" ? { copy: copyAssets } : {}),
		outputOptions: (options, _format, { cjsDts }) => ({
			...options,
			codeSplitting: false,
			...(cjsDts ? {} : { exports: "named" }),
		}),
	})),
);
