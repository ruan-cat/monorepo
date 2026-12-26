import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve, sep } from "node:path";
import { defineConfig, Rolldown, type TsdownPlugin, type UserConfig } from "tsdown";

const root = realpathSync(import.meta.dirname);
const workspace = realpathSync(resolve(root, "../.."));
const esmBundle = ["consola", "tinyglobby", "pnpm-workspace-yaml", "js-yaml", "fdir", "picomatch"];
const cjsBundle = ["js-yaml"];
const types = ["pnpm-workspace-yaml", "pkg-types"];
const patterns = (names: string[]) => names.map((name) => new RegExp("^" + name + "(?:/|$)"));
const local = (file: string) => file.startsWith(root + sep);

function notices(group: string): TsdownPlugin {
	return {
		name: "utils:third-party-notices",
		generateBundle(options, bundle) {
			const packages = new Map<string, { dir: string; version: string }>();
			const record = (dir: string, name: string, runtime = false) => {
				const meta = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
				if (
					meta.name !== name ||
					typeof meta.version !== "string" ||
					meta.license !== "MIT" ||
					!(runtime ? name === "rolldown" && meta.version === Rolldown.VERSION : esmBundle.includes(name))
				)
					throw new Error("未审查的内联或映射依赖: " + name);
				const prior = packages.get(name);
				if (prior && prior.dir !== dir) throw new Error("依赖来源不唯一: " + name);
				packages.set(name, { dir, version: meta.version });
			};
			const source = (id: string, declaration: boolean, content?: string) => {
				// 本地声明由 tsc 生成，实际 .d.ts ID 可能不存在；只接受对应的真实源码。
				const tsSource = id.replace(/\.d\.([cm]?ts)$/, ".$1");
				if (
					declaration &&
					id.startsWith(join(root, "src") + sep) &&
					!existsSync(id) &&
					tsSource !== id &&
					!id.includes(sep + "node_modules" + sep) &&
					existsSync(tsSource) &&
					lstatSync(tsSource).isFile() &&
					realpathSync(tsSource).startsWith(join(root, "src") + sep)
				)
					return;
				const file = realpathSync(id);
				if (!file.startsWith(workspace + sep)) throw new Error("未知源码归属: " + id);
				if (content !== undefined && !readFileSync(file).equals(Buffer.from(content)))
					throw new Error("sourcemap 源码与原件不一致: " + id);
				const marker = sep + "node_modules" + sep;
				const i = file.lastIndexOf(marker);
				if (i < 0) {
					if (!local(file)) throw new Error("未知源码归属: " + id);
					return;
				}
				const parts = file.slice(i + marker.length).split(sep);
				const name = parts.slice(0, parts[0].startsWith("@") ? 2 : 1).join("/");
				const dir = join(file.slice(0, i), "node_modules", name);
				record(dir, name);
			};
			for (const chunk of Object.values(bundle)) {
				if (chunk.type !== "chunk") continue;
				const declaration = /\.d\.[cm]?ts$/.test(chunk.fileName);
				for (const [id, info] of Object.entries(chunk.modules)) {
					if (info.renderedLength <= 0) continue;
					if (id === Rolldown.RUNTIME_MODULE_ID) {
						// 生成的运行时代码来自构建器自身，而非业务依赖。
						const from = createRequire(createRequire(import.meta.url).resolve("tsdown/package.json"));
						record(dirname(realpathSync(from.resolve("rolldown/package.json"))), "rolldown", true);
					} else source(id, declaration);
				}
				const map = chunk.map;
				if (!map && declaration) continue;
				if (!map?.sourcesContent || map.sources.length !== map.sourcesContent.length)
					throw new Error("无法核对 sourcemap: " + chunk.fileName);
				if (!options.dir) throw new Error("缺少输出目录");
				const mapDir = resolve(root, options.dir, dirname(chunk.sourcemapFileName ?? chunk.fileName));
				map.sources.forEach((id, i) => {
					const content = map.sourcesContent![i];
					if (typeof content === "string") source(resolve(mapDir, map.sourceRoot ?? "", id), declaration, content);
				});
			}
			if (!packages.size) return;
			const blocks: Buffer[] = [
				Buffer.from("实际内联模块与嵌入源码的许可。Rolldown 附带第三方许可清单不表示全部列出的模块均已内联。\n"),
			];
			for (const [name, { dir, version }] of [...packages].sort(([a], [b]) => a.localeCompare(b))) {
				const files = readdirSync(dir, { withFileTypes: true })
					.filter((f) => f.isFile() && /^(licen[cs]e|notice|copying|third-party-licenses?)(\.(md|txt))?$/i.test(f.name))
					.map((f) => f.name)
					.sort();
				if (
					!files.some((f) => /^licen[cs]e/i.test(f)) ||
					(name === "rolldown" && !files.some((f) => /^third-party-license/i.test(f)))
				)
					throw new Error("缺少完整许可: " + name);
				blocks.push(Buffer.from("\n===== " + name + "@" + version + " =====\n"));
				for (const file of files) {
					const text = readFileSync(join(dir, file));
					if (!text.length) throw new Error("空许可证: " + name + "/" + file);
					blocks.push(Buffer.from("\n--- " + file + " ---\n"), text, Buffer.from("\n"));
				}
			}
			this.emitFile({
				type: "asset",
				fileName: "THIRD-PARTY-BUILD-NOTICES-" + group + ".txt",
				source: Buffer.concat(blocks),
			});
		},
	};
}

// 旧入口公开声明仍引用这两个包；JS 内联规则与声明规则独立。
function dependencies(bundled: string[], external: string[]): UserConfig["deps"] {
	return {
		alwaysBundle: patterns(bundled),
		onlyBundle: bundled,
		neverBundle: patterns(external),
		onlyImport: [...new Set([...external, ...types])],
		dts: { alwaysBundle: [], neverBundle: patterns(types) },
	};
}

const common: UserConfig = {
	target: "esnext",
	sourcemap: true,
	clean: false,
	minify: false, // 默认 dce-only 会改变旧产物
	tsconfig: "./tsconfig.types.json",
	format: ["esm"],
	dts: { generator: "tsc" },
	outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
};
const esm = dependencies(esmBundle, ["yaml", "lodash-es"]);
const cjs = dependencies(cjsBundle, ["yaml", "lodash-es", "consola", "tinyglobby", "pnpm-workspace-yaml"]);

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
		outExtensions: () => ({ js: ".cjs", dts: ".d.cts" }),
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
