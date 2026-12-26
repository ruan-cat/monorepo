// 独立构建试点：保留原公开入口，按实际内联运行时代码生成许可声明。
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { defineConfig, Rolldown, type TsdownPlugin } from "tsdown";

// Only this package's actual emitted Rolldown runtime gets a build-time notice.
// Do not claim the prior tsup (or runtime-free builds) include this helper.
function runtimeNotice(): TsdownPlugin {
	return {
		name: "docs-enhance:rolldown-runtime-notice",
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
				fileName: "THIRD-PARTY-BUILD-NOTICES.txt",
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
export default defineConfig({
	entry: ["src/*.ts"],
	outDir: "dist",
	format: ["esm"],
	platform: "node", // tsup 8.5.1 default preserved, not a change of host resolution
	target: "es2022",
	clean: true,
	sourcemap: false,
	minify: false,
	dts: { generator: "tsc" },
	outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
	exports: false, // do not auto-edit public export map
	outputOptions: { codeSplitting: true },
	plugins: [runtimeNotice()],
	deps: {
		alwaysBundle: [/^diagview(?:\/|$)/],
		neverBundle: [
			/^@panzoom\/panzoom(?:\/|$)/,
			/^lucide(?:\/|$)/,
			/^beautiful-mermaid(?:\/|$)/,
			/^markdown-it(?:\/|$)/,
			/^react(?:\/|$)/,
			/^vue(?:\/|$)/,
		],
		onlyBundle: ["diagview"], // if tool runtime helper trips gate, audit actual graph/license first
		onlyImport: ["@panzoom/panzoom", "lucide", "beautiful-mermaid", "markdown-it", "react", "vue"],
	},
});
