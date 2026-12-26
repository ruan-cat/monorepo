// load-tsconfig 0.2.5 的发布包没有包含清单中指定的 dist/index.d.ts。
declare module "load-tsconfig" {
	export function loadTsConfig(
		dir?: string,
		name?: string,
	): {
		path: string;
		files: string[];
		data: {
			compilerOptions?: {
				baseUrl?: string;
				paths?: Record<string, string[]>;
			};
		};
	} | null;
}
