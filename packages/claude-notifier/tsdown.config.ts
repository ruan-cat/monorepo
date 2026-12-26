// 独立 CJS 构建试点：保留旧入口及素材路径，实际内联运行时代码携带许可。
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, resolve, sep } from "node:path";
import { defineConfig, Rolldown, type CopyEntry, type CopyOptionsFn, type TsdownPlugin, type UserConfig } from "tsdown";

const external = [/^commander(?:\/|$)/, /^consola(?:\/|$)/, /^dayjs(?:\/|$)/, /^node-notifier(?:\/|$)/];

// Match tsup publicDir's contents, not the containing assets/ directory.
// Every current source file is also an explicit tsdown watch dependency.
const copyAssets: CopyOptionsFn = ({ cwd, outDir }) => {
	const source = resolve(cwd, "src/assets");
	const entries: CopyEntry[] = [];
	function visit(directory: string): void {
		for (const child of readdirSync(directory, { withFileTypes: true })) {
			const file = join(directory, child.name);
			if (child.isDirectory()) {
				visit(file);
			} else if (child.isFile()) {
				entries.push({
					from: relative(cwd, file).split(sep).join("/"),
					to: resolve(outDir, relative(source, dirname(file))),
				});
			} else {
				throw new Error("Unexpected non-regular notification asset: " + child.name);
			}
		}
	}
	visit(source);
	return entries;
};

// Only this package's actual emitted Rolldown runtime gets a build-time notice.
// Do not claim the prior tsup (or runtime-free builds) include this helper.
function runtimeNotice(entry: string): TsdownPlugin {
	return {
		name: "claude-notifier:rolldown-runtime-notice-" + entry,
		generateBundle(_options, bundle) {
			const chunks = Object.values(bundle).filter(
				(chunk) => chunk.type === "chunk" && (chunk.modules[Rolldown.RUNTIME_MODULE_ID]?.renderedLength ?? 0) > 0,
			);
			if (!chunks.length) return;
			const fromConfig = createRequire(import.meta.url);
			const fromTsdown = createRequire(fromConfig.resolve("tsdown/package.json"));
			const manifest = realpathSync(fromTsdown.resolve("rolldown/package.json"));
			const pkg = JSON.parse(readFileSync(manifest, "utf8"));
			if (pkg.name !== "rolldown" || pkg.version !== Rolldown.VERSION || pkg.license !== "MIT") {
				throw new Error("Cannot identify the actual Rolldown runtime license source");
			}
			const dir = dirname(manifest);
			const readNotice = (name: string) => {
				const file = join(dir, name);
				if (!lstatSync(file).isFile() || dirname(realpathSync(file)) !== dir)
					throw new Error(`Missing or unsafe Rolldown ${name}`);
				const content = readFileSync(file);
				if (!content.length || !content.toString("utf8").trim()) throw new Error(`Empty Rolldown ${name}`);
				return content;
			};
			const license = readNotice("LICENSE");
			const thirdParty = readNotice("THIRD-PARTY-LICENSE");
			const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
			const licenseSHA = digest(license);
			const thirdPartySHA = digest(thirdParty);
			// Re-review the exact upstream runtime attribution when upgrading the pinned tool.
			if (
				pkg.version !== "1.6.0" ||
				licenseSHA !== "23ecfff35a5a2e80d92142f75228912c3b1abc4b5a8337a821ff4397e2f9f734" ||
				thirdPartySHA !== "06ca95d152cebd84d9b67ca6db331a35918fc6a4958f7fb4c6f235a86f74f8e0"
			) {
				throw new Error("Unreviewed Rolldown runtime license bytes; verify the pinned runtime before building");
			}
			const header = [
				`Rolldown generated runtime helper (rolldown ${pkg.version})`,
				`Source: ${JSON.stringify(Rolldown.RUNTIME_MODULE_ID)}`,
				`Emitted in: ${chunks
					.map((chunk) => chunk.fileName)
					.sort()
					.join(", ")}`,
				"The upstream package's LICENSE and THIRD-PARTY-LICENSE follow verbatim.",
				"The latter is supplemental upstream attribution; this does not assert that each listed project is embedded here.",
				`LICENSE SHA256: ${licenseSHA}`,
				`THIRD-PARTY-LICENSE SHA256: ${thirdPartySHA}`,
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
// copyAssets registers existing files with tsdown; monitor directories as well
// so watch can see a newly created asset before it appears in the copy list.
function watchAssetDirectories(): TsdownPlugin {
	return {
		name: "claude-notifier:watch-asset-directories",
		buildStart() {
			if (!this.meta.watchMode) return;
			const register = (directory: string) => {
				this.addWatchFile(directory);
				for (const child of readdirSync(directory, { withFileTypes: true })) {
					if (child.isDirectory()) register(join(directory, child.name));
				}
			};
			register(fileURLToPath(new URL("./src/assets/", import.meta.url)));
		},
	};
}

// Separate single-entry outputs: no new shared chunks; tsdown cleans once per invocation.
// Only the index config owns the asset copy, including when watch recompiles that config.
export default defineConfig(
	["index", "cli"].map((name): UserConfig => ({
		entry: { [name]: `./src/${name}.ts` },
		outDir: "dist",
		format: ["cjs"],
		platform: "node",
		target: "node18",
		clean: true,
		dts: { generator: "tsc", cjsDefault: false },
		shims: true,
		sourcemap: false,
		minify: false,
		outExtensions: () => ({ js: ".cjs", dts: ".d.cts" }),
		exports: false,
		devtools: false,
		plugins: [runtimeNotice(name), ...(name === "index" ? [watchAssetDirectories()] : [])],
		hooks: {
			"build:before": ({ options }) => {
				// tsdown 0.23.12 invokes this after its shared initial cleanup.
				// Watch START must not delete cached declarations that aren't rebuilt
				// (e.g. the empty CLI declaration when only timer code changes).
				if (options.watch) options.clean = [];
			},
		},
		deps: {
			neverBundle: external,
			onlyBundle: [],
			onlyImport: ["commander", "consola", "dayjs", "node-notifier"],
			dts: { neverBundle: external },
		},
		...(name === "index" ? { copy: copyAssets } : {}),
		outputOptions: (options, _format, { cjsDts }) => ({
			...options,
			codeSplitting: false,
			...(cjsDts ? {} : { exports: "named" }),
		}),
	})),
);
