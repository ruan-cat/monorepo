// 独立构建试点：按实际内联/源码映射提供可复核许可，保留既有四组入口。
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, Rolldown, type TsdownPlugin, type UserConfig } from "tsdown";

// Actual bundle and embedded sourcemap source attribution, limited to audited pins.
// Any new dependency, changed license, or unresolved included source requires review.
const pinnedLicenses: Record<string, { version: string; files: Record<string, string> }> = {
	consola: { version: "3.4.2", files: { LICENSE: "df0e3cef4a42bae7db60ee33c3409a63df5f4dc40291d3627fbf52dfbd44e8a7" } },
	fdir: { version: "6.5.0", files: { LICENSE: "9a39f2aadab11a3697edd668ff2d8ad885b649737b7ab4d3bf12b34e5ada0c86" } },
	"js-yaml": {
		version: "4.3.3",
		files: { LICENSE: "a07bc24468b9654ce76a547d47a2db282d07733b715db4c73a98bd63961f9550" },
	},
	picomatch: {
		version: "4.0.7",
		files: { LICENSE: "d0cd141b0c322fded5dfad1d4645bb2fedfc05b7321fe1009469638190d59ef9" },
	},
	"pnpm-workspace-yaml": {
		version: "1.9.1",
		files: { "LICENSE.md": "a3f3eec7b924f25f7ed56351979a3b0567047c41499010eb695d90e49a6fcb0f" },
	},
	tinyglobby: {
		version: "0.2.17",
		files: { LICENSE: "22c68811e174cbbfb3813d4135918df4f540959c14d872e601d9abe83d3cde8f" },
	},
	rolldown: {
		version: "1.6.0",
		files: {
			LICENSE: "23ecfff35a5a2e80d92142f75228912c3b1abc4b5a8337a821ff4397e2f9f734",
			"THIRD-PARTY-LICENSE": "06ca95d152cebd84d9b67ca6db331a35918fc6a4958f7fb4c6f235a86f74f8e0",
		},
	},
};
const digest = (bytes: Buffer | string) => createHash("sha256").update(bytes).digest("hex");
// Preserve the historical workspace-relative source-map naming without publishing a
// transient build directory. Keep exact original paths in this config invocation only.
const mappedSources = new Map<string, string>();
const projectRoot = realpathSync(dirname(fileURLToPath(import.meta.url)));
// The declaration bundler internally maps generated local declaration IDs even
// when no .d.ts.map is shipped. Preserve only a proven local TS counterpart.
function isLocalGeneratedDeclaration(id: string): boolean {
	if (
		!id.startsWith(join(projectRoot, "src") + sep) ||
		id.includes(`${sep}node_modules${sep}`) ||
		!/\.d\.[cm]?ts$/.test(id) ||
		existsSync(id)
	)
		return false;
	const source = id.replace(/\.d\.([cm]?ts)$/, ".$1");
	return (
		existsSync(source) && lstatSync(source).isFile() && realpathSync(source).startsWith(join(projectRoot, "src") + sep)
	);
}
function normalizeSourcePath(source: string, sourcemapPath: string): string {
	const mapPath = resolve(projectRoot, sourcemapPath);
	const mapDir = dirname(mapPath);
	const resolved = resolve(mapDir, source);
	if (/\.d\.[cm]?ts\.map$/.test(mapPath) && isLocalGeneratedDeclaration(resolved)) return source;
	const file = realpathSync(resolved);
	const storeMarker = `${sep}node_modules${sep}.pnpm${sep}`;
	const markerIndex = file.lastIndexOf(storeMarker);
	if (markerIndex < 0) {
		if (!file.startsWith(projectRoot + sep)) throw new Error("Unreviewed sourcemap source path");
		return source;
	}
	const nodeModulesMarker = `${sep}node_modules${sep}`;
	const dependencyIndex = file.lastIndexOf(nodeModulesMarker);
	const suffix = file.slice(dependencyIndex + nodeModulesMarker.length).split(sep);
	const count = suffix[0].startsWith("@") ? 2 : 1;
	const name = suffix.slice(0, count).join("/");
	const dir = file.slice(0, dependencyIndex + nodeModulesMarker.length) + suffix.slice(0, count).join(sep);
	const expected = pinnedLicenses[name];
	const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
	if (!expected || manifest.name !== name || manifest.version !== expected.version || manifest.license !== "MIT") {
		throw new Error("Unreviewed sourcemap package source: " + name);
	}
	const suffixFromWorkspace = file.slice(markerIndex + 1);
	// The old tsup maps point back to the monorepo's root virtual store.
	const canonical = resolve(projectRoot, "../..", suffixFromWorkspace);
	const prior = mappedSources.get(canonical);
	if (prior && prior !== file) throw new Error("Ambiguous normalized sourcemap source: " + name);
	mappedSources.set(canonical, file);
	return relative(mapDir, canonical).split(sep).join("/");
}
function artifactNotices(group: string): TsdownPlugin {
	return {
		name: "utils:artifact-notices-" + group,
		generateBundle(options, bundle) {
			const project = realpathSync(dirname(fileURLToPath(import.meta.url)));
			if (!options.dir) throw new Error("Expected explicit utils output directory");
			const outDir = resolve(project, options.dir);
			const sources = new Map<
				string,
				{ dir: string; embedded: Set<string>; mapped: Map<string, string>; runtime: Set<string> }
			>();
			const owner = (dir: string, name: string) => {
				const expected = pinnedLicenses[name];
				if (!expected) throw new Error("Unreviewed bundled or mapped dependency: " + name);
				const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
				if (manifest.name !== name || manifest.version !== expected.version || manifest.license !== "MIT") {
					throw new Error("Unreviewed bundled dependency metadata: " + name);
				}
				let record = sources.get(name);
				if (record && record.dir !== dir) throw new Error("Ambiguous actual package source: " + name);
				if (!record) {
					record = { dir, embedded: new Set(), mapped: new Map(), runtime: new Set() };
					sources.set(name, record);
				}
				return record;
			};
			const register = (id: string, chunk: string, content?: string) => {
				const file = realpathSync(id);
				const marker = `${sep}node_modules${sep}`;
				const index = file.lastIndexOf(marker);
				if (index < 0) {
					if (!file.startsWith(project + sep)) throw new Error("Unresolved source ownership: " + chunk);
					return;
				}
				const suffix = file.slice(index + marker.length).split(sep);
				const count = suffix[0].startsWith("@") ? 2 : 1;
				const name = suffix.slice(0, count).join("/");
				const dir = file.slice(0, index + marker.length) + suffix.slice(0, count).join(sep);
				const rel = relative(dir, file).split(sep).join("/");
				const r = owner(dir, name);
				if (content === undefined) r.embedded.add(`${chunk}: ${rel}`);
				else {
					const bytes = readFileSync(file);
					if (!bytes.equals(Buffer.from(content)))
						throw new Error("Embedded sourcemap source differs from pinned bytes: " + name + "/" + rel);
					r.mapped.set(`${chunk}: ${rel}`, digest(bytes));
				}
			};
			for (const chunk of Object.values(bundle)) {
				if (chunk.type !== "chunk") continue;
				const declaration = /\.d\.[cm]?ts$/.test(chunk.fileName);
				for (const [id, info] of Object.entries(chunk.modules)) {
					// Generated local declaration IDs need not exist as files. They are
					// separately checked by the strict public-type contract, not JS attribution.
					if (declaration && isLocalGeneratedDeclaration(id)) continue;
					if (info.renderedLength <= 0) continue;
					if (id === Rolldown.RUNTIME_MODULE_ID) {
						const from = createRequire(createRequire(import.meta.url).resolve("tsdown/package.json"));
						const dir = dirname(realpathSync(from.resolve("rolldown/package.json")));
						if (Rolldown.VERSION !== pinnedLicenses.rolldown.version)
							throw new Error("Unreviewed Rolldown runtime version");
						owner(dir, "rolldown").runtime.add(`${chunk.fileName}: ${info.renderedLength} rendered bytes`);
					} else register(id, chunk.fileName);
				}
				// Source maps are part of the published artifacts and may preserve original third-party source.
				const map = chunk.map;
				if (declaration && !map) continue;
				if (
					!map ||
					!Array.isArray(map.sources) ||
					!Array.isArray(map.sourcesContent) ||
					map.sources.length !== map.sourcesContent.length
				) {
					throw new Error("Cannot account for utils sourcemap: " + chunk.fileName);
				}
				const mapDir = resolve(outDir, dirname(chunk.sourcemapFileName ?? chunk.fileName));
				for (let i = 0; i < map.sources.length; i++) {
					const content = map.sourcesContent[i];
					if (typeof content !== "string") continue;
					const mapSource = resolve(mapDir, map.sourceRoot ?? "", map.sources[i]);
					if (declaration && isLocalGeneratedDeclaration(mapSource)) continue;
					register(
						mappedSources.get(mapSource) ?? mapSource,
						chunk.sourcemapFileName ?? chunk.fileName + ".map",
						content,
					);
				}
			}
			if (!sources.size) return;
			const parts: Buffer[] = [
				Buffer.from(
					`utils ${group} actual bundled runtime and embedded sourcemap source attribution.\nOnly actual observed sources are listed.\nRolldown supplemental third-party notices do not imply every listed project is embedded.\n`,
				),
			];
			for (const [name, record] of [...sources.entries()].sort(([a], [b]) => a.localeCompare(b, "en"))) {
				const expected = pinnedLicenses[name];
				const refs = [...record.embedded].sort().map((v) => `rendered: ${v}`);
				const maps = [...record.mapped.entries()]
					.sort(([a], [b]) => a.localeCompare(b, "en"))
					.map(([key, hash]) => `mapped: ${key} SHA256 ${hash}`);
				const runtime = [...record.runtime].sort().map((v) => `generated runtime: ${v}`);
				parts.push(
					Buffer.from(`\n===== ${name}@${expected.version} =====\n${[...refs, ...maps, ...runtime].join("\n")}\n`),
				);
				for (const [filename, hash] of Object.entries(expected.files).sort(([a], [b]) => a.localeCompare(b, "en"))) {
					const path = join(record.dir, filename);
					if (!lstatSync(path).isFile() || dirname(realpathSync(path)) !== record.dir)
						throw new Error("Unsafe license path: " + name + "/" + filename);
					const bytes = readFileSync(path);
					if (digest(bytes) !== hash) throw new Error("Unreviewed license bytes: " + name + "/" + filename);
					parts.push(Buffer.from(`\n--- ${filename} SHA256 ${hash} ---\n`), bytes, Buffer.from("\n"));
				}
			}
			this.emitFile({
				type: "asset",
				fileName: `THIRD-PARTY-BUILD-NOTICES-${group}.txt`,
				source: Buffer.concat(parts),
			});
		},
	};
}

const common: UserConfig = {
	platform: "node",
	target: "esnext", // actual four-group tsup8.5.1 build log and inherited config
	sourcemap: true,
	clean: false, // package build preserves one pre-clean: pnpm clean:type && tsdown
	minify: false,
	exports: false,
	tsconfig: "./tsconfig.types.json",
};
const dts: UserConfig["dts"] = { generator: "tsc" };
const esmExtensions = () => ({ js: ".js", dts: ".d.ts" });
const cjsExtensions = () => ({ js: ".cjs", dts: ".d.cts" });
const preserveTypeImports = {
	alwaysBundle: [], // separate from JS inlining: old dts imports pnpm-workspace-yaml/pkg-types
	neverBundle: [/^pnpm-workspace-yaml(?:\/|$)/, /^pkg-types(?:\/|$)/],
};
const compatEsm: UserConfig["deps"] = {
	alwaysBundle: [
		/^consola(?:\/|$)/,
		/^tinyglobby(?:\/|$)/,
		/^pnpm-workspace-yaml(?:\/|$)/,
		/^js-yaml(?:\/|$)/,
		/^fdir(?:\/|$)/,
		/^picomatch(?:\/|$)/,
	],
	neverBundle: [/^yaml(?:\/|$)/, /^lodash-es(?:\/|$)/],
	onlyBundle: ["consola", "tinyglobby", "pnpm-workspace-yaml", "js-yaml", "fdir", "picomatch"],
	onlyImport: ["yaml", "lodash-es", "pnpm-workspace-yaml", "pkg-types"], // type refs allowed; JS graph gate separate
	dts: preserveTypeImports,
};
const cjsAndCli: UserConfig["deps"] = {
	alwaysBundle: [/^js-yaml(?:\/|$)/],
	neverBundle: [
		/^yaml(?:\/|$)/,
		/^lodash-es(?:\/|$)/,
		/^consola(?:\/|$)/,
		/^tinyglobby(?:\/|$)/,
		/^pnpm-workspace-yaml(?:\/|$)/,
	],
	onlyBundle: ["js-yaml"],
	onlyImport: ["yaml", "lodash-es", "consola", "tinyglobby", "pnpm-workspace-yaml", "pkg-types"],
	dts: preserveTypeImports,
};
export default defineConfig([
	{
		...common,
		entry: { index: "./src/index.ts", conditions: "./src/conditions.ts", "monorepo/index": "./src/monorepo/index.ts" },
		outDir: "dist",
		plugins: [artifactNotices("root")],
		format: ["esm"],
		dts,
		outExtensions: esmExtensions,
		outputOptions: { codeSplitting: true, sourcemapPathTransform: normalizeSourcePath },
		deps: compatEsm,
	},
	{
		...common,
		entry: { index: "./src/node-cjs/index.ts" },
		outDir: "dist/node-cjs",
		plugins: [artifactNotices("node-cjs")],
		format: ["cjs"],
		dts,
		shims: true,
		outExtensions: cjsExtensions,
		outputOptions: { codeSplitting: false, sourcemapPathTransform: normalizeSourcePath },
		deps: cjsAndCli,
	},
	{
		...common,
		entry: { index: "./src/node-esm/index.ts" },
		outDir: "dist/node-esm",
		plugins: [artifactNotices("node-esm")],
		format: ["esm"],
		dts,
		shims: true,
		outExtensions: esmExtensions,
		outputOptions: { codeSplitting: true, sourcemapPathTransform: normalizeSourcePath },
		deps: compatEsm,
	},
	{
		...common,
		entry: {
			index: "./src/cli/index.ts",
			"move-vercel-output-to-root": "./src/cli/move-vercel-output-to-root.ts",
			"relizy-runner": "./src/cli/relizy-runner.ts",
		},
		outDir: "dist/cli",
		plugins: [artifactNotices("cli")],
		format: ["esm"],
		dts: false,
		shims: true,
		outExtensions: esmExtensions,
		outputOptions: { codeSplitting: true, sourcemapPathTransform: normalizeSourcePath },
		banner: { js: "#!/usr/bin/env node" },
		deps: cjsAndCli,
	},
]);
