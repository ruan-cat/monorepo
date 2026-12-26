import { defineConfig, type UserConfig } from "tsdown";

function bundle(name: string, format: UserConfig["format"] = ["esm", "cjs"]): UserConfig {
	return {
		entry: { [name]: `./src/${name}.ts` },
		format,
		target: "node16",
		fixedExtension: false,
		sourcemap: true,
		treeshake: false,
		dts: { generator: "tsc", cjsDefault: false },
		outputOptions: { codeSplitting: false },
		// 保留 tsup 的行为，直接执行 CJS 主入口时也不触发 GitHub Release 同步。
		define: name === "index" && format === "cjs" ? { "import.meta.url": "undefined" } : undefined,
		clean: true,
		hooks: {
			"build:before": ({ options }) => {
				// 首次清理后保留增量构建中没有重写的声明。
				if (options.watch) options.clean = [];
			},
		},
	};
}

export default defineConfig([
	bundle("index", "esm"),
	bundle("index", "cjs"),
	bundle("plugins/changelog-with-changelogen"),
	bundle("tests/emoji-commit-parsing.test"),
	bundle("tests/run-tests"),
]);
