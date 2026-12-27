import { defineConfig } from "tsdown";

export default defineConfig(
	["index", "cli"].map((name) => ({
		entry: [`src/${name}.ts`],
		format: "cjs" as const,
		target: "node16",
		shims: true,
		dts: true,
		outputOptions: { codeSplitting: false },
	})),
);
