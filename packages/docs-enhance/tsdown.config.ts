// 独立构建试点：保留原公开入口，按实际内联运行时代码生成许可声明。
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { defineConfig, Rolldown, type TsdownPlugin } from "tsdown";

// 只为实际生成的 Rolldown runtime 附带许可证，未生成则不声明。
function runtimeNotice(): TsdownPlugin {
	return {
		name: "docs-enhance:rolldown-runtime-notice",
		generateBundle(_options, bundle) {
			if (
				!Object.values(bundle).some(
					(chunk) => chunk.type === "chunk" && (chunk.modules[Rolldown.RUNTIME_MODULE_ID]?.renderedLength ?? 0) > 0,
				)
			)
				return;
			const fromTsdown = createRequire(createRequire(import.meta.url).resolve("tsdown/package.json"));
			const manifest = realpathSync(fromTsdown.resolve("rolldown/package.json"));
			const pkg = JSON.parse(readFileSync(manifest, "utf8"));
			if (pkg.name !== "rolldown" || pkg.version !== Rolldown.VERSION || pkg.license !== "MIT")
				throw new Error("Cannot identify the actual Rolldown runtime license source");
			const dir = dirname(manifest);
			const parts = [
				Buffer.from(
					`Rolldown generated runtime helper (rolldown ${pkg.version})\nThe following supplemental third-party attribution does not imply every listed project is embedded.\n`,
				),
			];
			for (const name of ["LICENSE", "THIRD-PARTY-LICENSE"]) {
				const file = join(dir, name);
				if (!lstatSync(file).isFile() || dirname(realpathSync(file)) !== dir)
					throw new Error(`Missing or unsafe Rolldown ${name}`);
				const content = readFileSync(file);
				if (!content.length || !content.toString("utf8").trim()) throw new Error(`Empty Rolldown ${name}`);
				parts.push(Buffer.from(`\n===== ${name} =====\n`), content, Buffer.from("\n"));
			}
			this.emitFile({ type: "asset", fileName: "THIRD-PARTY-BUILD-NOTICES.txt", source: Buffer.concat(parts) });
		},
	};
}
export default defineConfig({
	entry: ["src/*.ts"],
	target: "es2022",
	minify: false,
	dts: { generator: "tsc" },
	outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
	plugins: [runtimeNotice()],
	deps: {
		alwaysBundle: [/^diagview(?:\/|$)/],
		onlyBundle: ["diagview"],
		onlyImport: ["@panzoom/panzoom", "lucide", "beautiful-mermaid", "markdown-it", "react", "vue"],
	},
});
