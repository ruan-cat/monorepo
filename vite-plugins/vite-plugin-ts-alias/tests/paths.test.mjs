import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { tsAlias } from "@ruan-cat/vite-plugin-ts-alias";

const paths = { "@/*": ["./src/*"] };

test("绝对配置路径仍按配置所在目录解析旧项目的路径别名", (t) => {
	const dir = mkdtempSync(join(tmpdir(), "vite-plugin-ts-alias-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const tsConfigName = join(dir, "tsconfig.alias.json");
	writeFileSync(tsConfigName, JSON.stringify({ compilerOptions: { paths: { "@/*": ["src/*"] } } }));

	const { resolve } = tsAlias({ tsConfigName }).config({ root: process.cwd() });
	assert.deepEqual(resolve.alias, { "@": join(dir, "src").replaceAll("\\", "/") });
});

for (const [name, compilerOptions, expected, secondParentOptions = {}] of [
	["未设置 baseUrl 时相对于声明 paths 的父配置解析", {}, "shared/src"],
	["多个父配置都声明 paths 时以最后一个为准", {}, "src", { paths }],
	["子配置重复声明相同的 paths 时改用子目录", { paths }, "app/src"],
	["子配置设置的 baseUrl 优先于继承的 paths 所在目录", { baseUrl: "./client" }, "app/client/src"],
	["子配置覆盖 paths 时仍沿用父配置的 baseUrl", { paths }, "base/src", { baseUrl: "./base" }],
]) {
	test(name, (t) => {
		const dir = mkdtempSync(join(tmpdir(), "vite-plugin-ts-alias-"));
		t.after(() => rmSync(dir, { recursive: true, force: true }));
		const app = join(dir, "app");
		mkdirSync(app);
		mkdirSync(join(dir, "shared"));
		writeFileSync(join(dir, "shared/base.json"), JSON.stringify({ compilerOptions: { paths } }));
		writeFileSync(join(dir, "parent.json"), '{"extends": "./shared/base.json"}');
		writeFileSync(
			join(dir, "second.json"),
			`{ /* "paths": {} */ "compilerOptions": ${JSON.stringify(secondParentOptions)}, }`,
		);
		writeFileSync(
			join(app, "tsconfig.json"),
			JSON.stringify({ extends: ["../parent.json", "../second.json"], compilerOptions }),
		);

		const { resolve } = tsAlias().config({ root: app });
		assert.deepEqual(resolve.alias, { "@": join(dir, expected).replaceAll("\\", "/") });
	});
}
