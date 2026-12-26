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

			const { baseUrl = path.dirname(loaded.path), paths } = loaded.data.compilerOptions ?? {};

			if (!paths) {
				consola.error("vite-plugin-ts-alias: paths not found");
				return;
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
