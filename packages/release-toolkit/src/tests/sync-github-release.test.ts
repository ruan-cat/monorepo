import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { expect, test } from "vitest";

const cwd = new URL("../../", import.meta.url);
const vpx = "./node_modules/vite-plus/bin/vpx";
const script = "src/scripts/sync-github-release.ts";

function run(args: string[], token = "") {
	const { error, status, stdout, stderr } = spawnSync(process.execPath, args, {
		cwd,
		encoding: "utf8",
		// 不继承真实凭据、发布包列表或会抑制 consola.info 的 NODE_ENV=test。
		env: { PATH: process.env.PATH, TEMP: process.env.TEMP, GITHUB_TOKEN: token, PUBLISHED_PACKAGES: "" },
	});
	expect(error).toBeUndefined();
	return { status, output: stdout + stderr };
}

test.each([`./${script}`, `../../node_modules/@ruan-cat/release-toolkit/${script}`])(
	"直接执行 %s 会检查同步凭据",
	(path) => {
		const { status, output } = run([vpx, path]);
		expect(status).toBe(1);
		expect(output).toContain("GITHUB_TOKEN environment variable is required");
	},
);

test("仓库包装脚本只调用一次同步", () => {
	const { status, output } = run([vpx, "../../scripts/sync-github-release.ts"], "offline-test");
	expect(status).toBe(0);
	expect(output.match(/PUBLISHED_PACKAGES is empty/g)).toHaveLength(1);
});

// 源码测试可在构建前运行。构建后同时检查内联了同步脚本的两个库入口。
test.runIf(existsSync(new URL("dist/", cwd))).each(["./dist/index.js", "./dist/index.cjs"])(
	"直接执行库入口 %s 不会启动同步",
	(path) => {
		const { status, output } = run([path]);
		expect(status).toBe(0);
		expect(output).not.toContain("GitHub Release sync");
	},
);
