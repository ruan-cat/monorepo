import { lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { createRequire, findPackageJSON } from "node:module";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { defineConfig, Rolldown, type TsdownPlugin, type UserConfig } from "tsdown";

const root = realpathSync(import.meta.dirname);
const workspace = resolve(root, "../..");
const runtime = dirname(createRequire(import.meta.resolve("tsdown")).resolve("rolldown/package.json"));
const esmBundle = ["consola", "tinyglobby", "pnpm-workspace-yaml", "js-yaml", "fdir", "picomatch"];

const common: UserConfig = {
	target: "esnext",
	sourcemap: true,
	clean: false,
	minify: false, // 默认 dce-only 会改变旧产物
	tsconfig: "./tsconfig.types.json",
	dts: true,
	fixedExtension: false,
};
const esm = dependencies(esmBundle);
// TS 5.0 的 CommonJS 声明不能直接引用仅发布 ESM 的 pnpm-workspace-yaml。
const cjs = dependencies(["js-yaml"], ["pnpm-workspace-yaml"]);

export default defineConfig([
	{
		...common,
		entry: { index: "./src/index.ts", conditions: "./src/conditions.ts", "monorepo/index": "./src/monorepo/index.ts" },
		outDir: "dist",
		plugins: [notices("root")],
		deps: esm,
	},
	{
		...common,
		entry: { index: "./src/node-cjs/index.ts" },
		outDir: "dist/node-cjs",
		plugins: [notices("node-cjs")],
		format: ["cjs"],
		shims: true,
		outputOptions: { codeSplitting: false },
		deps: cjs,
	},
	{
		...common,
		entry: { index: "./src/node-esm/index.ts" },
		outDir: "dist/node-esm",
		plugins: [notices("node-esm")],
		shims: true,
		deps: esm,
	},
	{
		...common,
		entry: {
			index: "./src/cli/index.ts",
			"move-vercel-output-to-root": "./src/cli/move-vercel-output-to-root.ts",
			"relizy-runner": "./src/cli/relizy-runner.ts",
		},
		outDir: "dist/cli",
		plugins: [notices("cli")],
		dts: false,
		shims: true,
		banner: { js: "#!/usr/bin/env node" },
		deps: cjs,
	},
]);

function dependencies(bundled: string[], inlineTypes: string[] = []): UserConfig["deps"] {
	return {
		alwaysBundle: bundled,
		onlyBundle: [...bundled, ...inlineTypes],
		neverBundle: ["yaml"],
		dts: {
			alwaysBundle: inlineTypes,
			neverBundle: inlineTypes.length ? ["pkg-types", "yaml"] : ["pnpm-workspace-yaml", "pkg-types"],
		},
	};
}

// 按产物实际内联的模块和源码映射收集许可，避免手工维护依赖版本或摘要。
function notices(group: string): TsdownPlugin {
	return {
		name: "utils-notices",
		generateBundle(options, bundle) {
			const owners = new Map<string, string>();
			function include(dir: string) {
				const { name, version, license } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
				const known = dir === runtime ? name === "rolldown" && version === Rolldown.VERSION : esmBundle.includes(name);
				if (!known || !version || license !== "MIT") throw new Error("未审查的内联依赖：" + name);
				const key = name + "@" + version;
				if (owners.has(key) && owners.get(key) !== dir) throw new Error("依赖来源不唯一：" + name);
				owners.set(key, dir);
			}

			function source(file: string) {
				const path = realpathSync(file);
				if (path.startsWith(join(root, "src") + sep) && !path.includes(sep + "node_modules" + sep)) return;
				const manifest = findPackageJSON(pathToFileURL(path).href);
				if (!manifest || !path.startsWith(workspace + sep)) throw new Error("未知源码归属：" + file);
				include(dirname(manifest));
			}

			if (group === "node-cjs") source(fileURLToPath(import.meta.resolve("pnpm-workspace-yaml")));
			for (const chunk of Object.values(bundle)) {
				if (chunk.type !== "chunk" || /\.d\.[cm]?ts$/.test(chunk.fileName)) continue;
				for (const [id, mod] of Object.entries(chunk.modules)) {
					if (!mod.renderedLength) continue;
					if (id === Rolldown.RUNTIME_MODULE_ID) include(runtime);
					else source(id);
				}
				const map = chunk.map;
				if (!options.dir || !map?.sourcesContent || map.sources.length !== map.sourcesContent.length)
					throw new Error("缺少源码映射：" + chunk.fileName);
				const dir = resolve(
					options.dir,
					dirname(chunk.sourcemapFileName ?? chunk.fileName),
					"sourceRoot" in map && typeof map.sourceRoot === "string" ? map.sourceRoot : "",
				);
				map.sources.forEach((id, i) => {
					if (map.sourcesContent![i] == null) return;
					if (id == null) throw new Error("内嵌源码缺少路径：" + chunk.fileName);
					source(resolve(dir, id));
				});
			}

			const blocks = ["实际内联模块与嵌入源码的许可。Rolldown 附带第三方许可清单不表示全部列出的模块均已内联。\n"];
			for (const [name, dir] of [...owners].sort(([a], [b]) => a.localeCompare(b))) {
				const files = readdirSync(dir)
					.filter((f) => /^(licen[cs]e|notice|copying|third-party-licenses?)(\.(md|txt))?$/i.test(f))
					.sort();
				if (!files.some((f) => /^licen[cs]e/i.test(f)) || (dir === runtime && !files.includes("THIRD-PARTY-LICENSE")))
					throw new Error("缺少许可：" + name);
				blocks.push("\n===== " + name + " =====\n");
				for (const file of files) {
					const path = join(dir, file);
					if (!lstatSync(path).isFile()) throw new Error("无效许可：" + path);
					const text = readFileSync(path, "utf8");
					if (!text.trim()) throw new Error("空许可：" + path);
					blocks.push("\n--- " + file + " ---\n", text, "\n");
				}
			}
			this.emitFile({
				type: "asset",
				fileName: "THIRD-PARTY-BUILD-NOTICES-" + group + ".txt",
				source: blocks.join(""),
			});
		},
	};
}
