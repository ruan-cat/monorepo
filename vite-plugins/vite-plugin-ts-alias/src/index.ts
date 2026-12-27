import { readFileSync } from "node:fs";
import { parse } from "jsonc-parser";
import path from "upath";
import { loadTsConfig } from "load-tsconfig";
import consola from "consola";

import type { Plugin } from "vite";

export interface TsAliasConfig {
	/**
	 * tsconfig name
	 * @default 'tsconfig.json'
	 */
	tsConfigName?: string;
}

export function tsAlias({ tsConfigName = "tsconfig.json" }: TsAliasConfig = {}): Plugin {
	return {
		name: "vite-plugin-ts-alias",
		enforce: "pre",
		config(viteConfig) {
			const root = path.normalize(viteConfig.root ? path.resolve(viteConfig.root) : process.cwd());

			const loaded = loadTsConfig(root, tsConfigName);

			if (!loaded) {
				consola.error("vite-plugin-ts-alias: tsconfig.json not found");
				return;
			}

			let { baseUrl, paths } = loaded.data.compilerOptions ?? {};

			if (!paths) {
				consola.error("vite-plugin-ts-alias: paths not found");
				return;
			}

			if (baseUrl === undefined) {
				// load-tsconfig 按父到子合并，最后声明 paths 的配置决定相对路径的基准目录。
				const { files } = loaded;
				let i = files.length - 1;
				while (i > 0) {
					const config = parse(readFileSync(files[i], "utf8"), [], { allowTrailingComma: true });
					if (config?.compilerOptions?.paths) break;
					i--;
				}
				baseUrl = path.dirname(files[i]);
			}

			const alias = Object.entries(paths).reduce<Record<string, string>>((res, [key, value]) => {
				if (value[0]) {
					const find = key.replace("/*", "");
					const replacement = path.resolve(baseUrl, value[0].replace("/*", "").replace("*", ""));

					res[find] = replacement;
				}

				return res;
			}, {});

			return {
				resolve: {
					alias,
				},
			};
		},
	};
}

export default tsAlias;
