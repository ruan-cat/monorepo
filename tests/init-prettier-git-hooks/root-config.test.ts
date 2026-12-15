import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "vitest";

test("提交技能模板时只使用仓库根的 lint-staged 配置", async () => {
	const root = resolve(import.meta.dirname, "../..");
	const hooks = (await import("../../simple-git-hooks.mjs")).default;
	const cwd = mkdtempSync(join(tmpdir(), "lint-staged-root-"));
	const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" });
	try {
		git("init", "--quiet");
		writeFileSync(join(cwd, "package.json"), '{"type":"module"}');
		for (const file of ["lint-staged.config.js", ".rumdl.toml", ".oxfmtrc.json"]) {
			copyFileSync(join(root, file), join(cwd, file));
		}
		const nested = join(cwd, "skills/templates");
		mkdirSync(nested, { recursive: true });
		writeFileSync(join(nested, "lint-staged.config.mjs"), 'export default { "*": "node fail.cjs" };\n');
		writeFileSync(join(nested, "fail.cjs"), 'throw Error("不应执行分发模板");');
		writeFileSync(join(nested, "demo.md"), "##     中文ABC示例\n");
		git("add", "--", "skills/templates/demo.md", "skills/templates/lint-staged.config.mjs");

		const command = hooks["pre-commit"].split(" ");
		expect(command).toContain("lint-staged");
		const args = command.slice(command.indexOf("lint-staged") + 1);
		const cli = createRequire(import.meta.url).resolve("lint-staged/bin");
		execFileSync(process.execPath, [cli, ...args], { cwd, stdio: "pipe" });
		expect(git("show", ":skills/templates/demo.md")).toBe("## 中文 ABC 示例\n");
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
}, 15_000);
