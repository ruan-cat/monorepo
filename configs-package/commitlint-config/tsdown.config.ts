import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { defineConfig } from "tsdown";

// CJS 互操作会内联 Rolldown runtime，随包附带实际构建版本的许可。
const rolldown = dirname(createRequire(import.meta.resolve("tsdown")).resolve("rolldown/package.json"));
const notices = ["LICENSE", "THIRD-PARTY-LICENSE"].map((file) => readFileSync(join(rolldown, file), "utf8"));

export default defineConfig(
	["index", "cli"].map((name) => ({
		entry: [`src/${name}.ts`],
		format: "cjs" as const,
		target: "node16",
		shims: true,
		dts: { generator: "tsc" as const },
		outputOptions: { codeSplitting: false },
		footer: { js: notices.map((text) => "/*! " + text.replaceAll("*/", "* /") + " */").join("\n") },
	})),
);
