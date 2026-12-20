import { execFileSync, spawnSync } from "node:child_process";
import {
	chmodSync,
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { expect, test } from "vitest";

const root = resolve(import.meta.dirname, "../..");
const skillRoot = resolve(root, "ai-plugins/common-tools/skills/init-prettier-git-hooks");
const templateRoot = resolve(skillRoot, "templates");
const rumdlBin = resolve(root, "node_modules/rumdl/bin/rumdl");
const oxfmtBin = resolve(root, "node_modules/oxfmt/bin/oxfmt");
const extraGlob =
	"**/*.{[mM][dD][xX],[mM][dD][oO][wW][nN],[mM][kK][dD],[mM][kK][dD][nN],[mM][dD][wW][nN],[rR][mM][dD],[qQ][mM][dD]}";

function isolatedEnv(cwd: string): NodeJS.ProcessEnv {
	const env = { ...process.env };
	for (const key of Object.keys(env)) {
		if (/^(GIT_|PATH$)/i.test(key)) delete env[key];
	}
	return {
		...env,
		PATH: [join(root, "node_modules/.bin"), process.env.PATH].join(delimiter),
		GIT_CONFIG_NOSYSTEM: "1",
		GIT_CONFIG_GLOBAL: join(cwd, ".git", "isolated-config"),
	};
}

function git(cwd: string, env: NodeJS.ProcessEnv, ...args: string[]) {
	return execFileSync("git", args, { cwd, env, encoding: "utf8" });
}

test("rumdl 模板删除正向 include，共享 glob 排除额外后缀并尊重 Git 忽略", () => {
	const rumdl = readFileSync(resolve(templateRoot, "rumdl.toml.example"), "utf8");
	expect(rumdl).toContain('enable = ["MD089"]');
	expect(rumdl).toContain("force-exclude = true");
	expect(rumdl).toContain(extraGlob);
	expect(rumdl).not.toMatch(/^\s*include\s*=/m);

	const cwd = mkdtempSync(join(tmpdir(), "rumdl-scan-"));
	const env = isolatedEnv(cwd);
	try {
		git(cwd, env, "init", "--quiet", "--template=");
		copyFileSync(resolve(templateRoot, "rumdl.toml.example"), join(cwd, ".rumdl.toml"));
		writeFileSync(join(cwd, ".gitignore"), "ignored.md\n");
		const sample = "中文ABC\n";
		const files = [
			"hand.md",
			"upper.MD",
			"notes.markdown",
			"other-notes.MARKDOWN",
			"extra.mdx",
			"other-upper.MDX",
			"extra.mdown",
			"extra.mkd",
			"extra.mkdn",
			"extra.mdwn",
			"extra.rmd",
			"extra.qmd",
			"other-upper.QMD",
			"ignored.md",
		];
		for (const name of files) writeFileSync(join(cwd, name), sample);
		git(cwd, env, "add", "--", ".rumdl.toml", ".gitignore", ...files.filter((name) => name !== "ignored.md"));

		const formatted = spawnSync(process.execPath, [rumdlBin, "fmt", "--no-cache", "."], {
			cwd,
			env,
			encoding: "utf8",
		});
		expect(formatted.status, formatted.stderr + formatted.stdout).toBe(0);
		for (const name of ["hand.md", "upper.MD", "notes.markdown", "other-notes.MARKDOWN"]) {
			expect(readFileSync(join(cwd, name), "utf8"), name).toBe("中文 ABC\n");
		}
		for (const name of files.filter(
			(name) => !["hand.md", "upper.MD", "notes.markdown", "other-notes.MARKDOWN"].includes(name),
		)) {
			expect(readFileSync(join(cwd, name), "utf8"), name).toBe(sample);
		}

		writeFileSync(join(cwd, "extra.mdx"), sample);
		const explicit = spawnSync(
			process.execPath,
			[rumdlBin, "fmt", "--no-cache", "--", "extra.mdx", "other-upper.MDX"],
			{
				cwd,
				env,
				encoding: "utf8",
			},
		);
		expect(explicit.status, explicit.stderr + explicit.stdout).toBe(0);
		expect(readFileSync(join(cwd, "extra.mdx"), "utf8")).toBe(sample);
		expect(readFileSync(join(cwd, "other-upper.MDX"), "utf8")).toBe(sample);
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
});

test("Oxfmt 模板不再默认忽略普通手写 tsconfig，锁文件仍排除", () => {
	const config = JSON.parse(readFileSync(resolve(templateRoot, "oxfmtrc.json"), "utf8")) as {
		ignorePatterns: string[];
	};
	expect(config.ignorePatterns).not.toContain("**/tsconfig*.json");
	expect(config.ignorePatterns).toEqual(expect.arrayContaining(["pnpm-lock.yaml", "**/dist/**", "**/node_modules/**"]));

	const cwd = mkdtempSync(join(tmpdir(), "oxfmt-tsconfig-"));
	try {
		copyFileSync(resolve(templateRoot, "oxfmtrc.json"), join(cwd, ".oxfmtrc.json"));
		writeFileSync(join(cwd, "tsconfig.json"), '{"compilerOptions":{"strict":true}}\n');
		writeFileSync(join(cwd, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n");
		const beforeLock = readFileSync(join(cwd, "pnpm-lock.yaml"), "utf8");
		const formatted = spawnSync(process.execPath, [oxfmtBin, "--write", "tsconfig.json", "pnpm-lock.yaml"], {
			cwd,
			encoding: "utf8",
		});
		expect(formatted.status, formatted.stderr + formatted.stdout).toBe(0);
		expect(readFileSync(join(cwd, "tsconfig.json"), "utf8")).not.toBe('{"compilerOptions":{"strict":true}}\n');
		expect(readFileSync(join(cwd, "pnpm-lock.yaml"), "utf8")).toBe(beforeLock);
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
});

test("lint-staged Oxfmt 模板按大小写把 Markdown 与其余文件互斥分流", async () => {
	const source = readFileSync(resolve(templateRoot, "lint-staged.oxfmt.mjs"), "utf8");
	expect(source).toContain("*.{[mM][dD],[mM][aA][rR][kK][dD][oO][wW][nN]}");
	expect(source).toContain("rumdl fmt --no-cache");
	expect(source).toContain("oxfmt --write --no-error-on-unmatched-pattern");

	const cwd = mkdtempSync(join(tmpdir(), "lint-staged-case-"));
	const env = isolatedEnv(cwd);
	try {
		git(cwd, env, "init", "--quiet", "--template=");
		writeFileSync(join(cwd, "package.json"), '{"type":"module"}');
		writeFileSync(
			join(cwd, "lint-staged.config.mjs"),
			`export default {
	"*.{[mM][dD],[mM][aA][rR][kK][dD][oO][wW][nN]}": "node hit-md.mjs",
	"!(*.{[mM][dD],[mM][aA][rR][kK][dD][oO][wW][nN]})": "node hit-other.mjs",
};
`,
		);
		writeFileSync(
			join(cwd, "hit-md.mjs"),
			`import { appendFileSync } from "node:fs";
appendFileSync("hits-md.txt", process.argv.slice(2).map((item) => item.split(/[\\\\/]/).pop()).join("\\n") + "\\n");
`,
		);
		writeFileSync(
			join(cwd, "hit-other.mjs"),
			`import { appendFileSync } from "node:fs";
appendFileSync("hits-other.txt", process.argv.slice(2).map((item) => item.split(/[\\\\/]/).pop()).join("\\n") + "\\n");
`,
		);
		const files = ["lower.md", "upper.MD", "mark.MARKDOWN", "keep.mdx", "code.ts"];
		for (const name of files) writeFileSync(join(cwd, name), "x\n");
		git(cwd, env, "add", "--", ...files);
		const cli = resolve(root, "node_modules/lint-staged/bin/lint-staged.js");
		if (!existsSync(cli)) {
			throw new Error("缺少 lint-staged CLI");
		}
		const result = spawnSync(process.execPath, [cli, "--config", "./lint-staged.config.mjs", "--concurrent", "false"], {
			cwd,
			env,
			encoding: "utf8",
		});
		expect(result.status, result.stderr + result.stdout).toBe(0);
		const mdHits = readFileSync(join(cwd, "hits-md.txt"), "utf8");
		const otherHits = readFileSync(join(cwd, "hits-other.txt"), "utf8");
		for (const name of ["lower.md", "upper.MD", "mark.MARKDOWN"]) {
			expect(mdHits).toContain(name);
			expect(otherHits).not.toContain(name);
		}
		for (const name of ["keep.mdx", "code.ts"]) {
			expect(otherHits).toContain(name);
			expect(mdHits).not.toContain(name);
		}
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
});

test("独立 Oxfmt PR 模板处理危险路径、跳过链接，坏基线早失败，旧 Prettier 分支仍可独立使用", () => {
	const oxfmtWorkflow = readFileSync(resolve(templateRoot, "cloud-pr-oxfmt.yml"), "utf8");
	const prettierWorkflow = readFileSync(resolve(templateRoot, "cloud-pr-prettier.yml"), "utf8");
	expect(oxfmtWorkflow).toContain("git diff --name-only -z --diff-filter=ACMRT");
	expect(oxfmtWorkflow).toContain('> "$tmp/diff"');
	expect(oxfmtWorkflow).not.toContain("< <(git diff");
	expect(oxfmtWorkflow).toContain("比较基线无效");
	expect(oxfmtWorkflow).toContain("跳过非普通文件");
	expect(oxfmtWorkflow).toContain("oxfmt --write --no-error-on-unmatched-pattern");
	expect(oxfmtWorkflow).toContain("rumdl fmt --no-cache");
	expect(oxfmtWorkflow).toContain('"$lower" == *.md');
	expect(oxfmtWorkflow).toContain("github.event.pull_request.head.repo.full_name == github.repository");
	expect(oxfmtWorkflow).toContain("style: 自动格式化 PR 改动");
	expect(oxfmtWorkflow).not.toMatch(/types:\s*\[[^\]]*synchronize/);
	expect(prettierWorkflow).toContain("prettier --experimental-cli --no-parallel --write");
	expect(prettierWorkflow).not.toContain("oxfmt --write");
	expect(readFileSync(resolve(skillRoot, "SKILL.md"), "utf8")).toContain("cloud-pr-oxfmt.yml");
	expect(readFileSync(resolve(skillRoot, "references/pr-workflow.md"), "utf8")).toContain("cloud-pr-oxfmt.yml");
	expect(readFileSync(resolve(skillRoot, "references/oxfmt.md"), "utf8")).toContain(
		"rumdl fmt --no-cache . && oxfmt --write .",
	);

	const cwd = mkdtempSync(join(tmpdir(), "oxfmt-pr-"));
	const env = isolatedEnv(cwd);
	const shim = join(cwd, "bin");
	let remote: string | undefined;
	try {
		mkdirSync(shim);
		writeFileSync(
			join(shim, "pnpm"),
			`#!/usr/bin/env bash
set -euo pipefail
if [[ "\${1:-}" == "exec" ]]; then
  shift
  cmd="$1"
  shift
  exec node "${root.replaceAll("\\", "/")}/node_modules/\${cmd}/bin/\${cmd}" "$@"
fi
echo "unexpected pnpm $*" >&2
exit 1
`,
		);
		chmodSync(join(shim, "pnpm"), 0o755);
		env.PATH = [shim, env.PATH].join(delimiter);

		git(cwd, env, "init", "--quiet", "--template=");
		git(cwd, env, "config", "user.name", "Fixture");
		git(cwd, env, "config", "user.email", "fixture@example.invalid");
		copyFileSync(resolve(templateRoot, "oxfmtrc.json"), join(cwd, ".oxfmtrc.json"));
		copyFileSync(resolve(templateRoot, "rumdl.toml.example"), join(cwd, ".rumdl.toml"));
		writeFileSync(join(cwd, "README.md"), "# base\n");
		git(cwd, env, "add", "--", ".oxfmtrc.json", ".rumdl.toml", "README.md");
		git(cwd, env, "commit", "-qm", "base");
		const base = git(cwd, env, "rev-parse", "HEAD").trim();

		mkdirSync(join(cwd, "docs"));
		const dangerous = "docs/中文 草稿 (1).md";
		const globName = "docs/keep[1].md";
		writeFileSync(join(cwd, dangerous), "##     标题\n\n中文ABC\n");
		writeFileSync(join(cwd, globName), "##     标题\n");
		writeFileSync(join(cwd, "docs/hand.ts"), "const a=1\n");
		writeFileSync(join(cwd, "docs/skip.mdx"), "中文ABC\n");
		let linked = false;
		try {
			symlinkSync(join(cwd, "README.md"), join(cwd, "docs/link.md"));
			linked = true;
		} catch {
			linked = false;
		}
		const added = [dangerous, globName, "docs/hand.ts", "docs/skip.mdx"];
		if (linked) added.push("docs/link.md");
		git(cwd, env, "--literal-pathspecs", "add", "--", ...added);
		git(cwd, env, "commit", "-qm", "feat: 危险路径");
		remote = mkdtempSync(join(tmpdir(), "oxfmt-pr-remote-"));
		git(remote, env, "init", "--quiet", "--bare", "--template=");
		git(cwd, env, "remote", "add", "origin", remote);
		git(cwd, env, "push", "-q", "origin", "HEAD:topic");

		writeFileSync(join(cwd, "docs/keep1.md"), "unrelated");
		const formatStep = oxfmtWorkflow.split("仅格式化 PR 修改文件")[1].split("run: |")[1];
		const script = formatStep
			.split("\n")
			.map((line) => line.replace(/^ {10}/, ""))
			.join("\n")
			.replaceAll("${{ steps.pr.outputs.base_sha }}", "$BASE_SHA")
			.replaceAll("${{ steps.pr.outputs.head_ref }}", "$HEAD_REF");

		const bad = spawnSync("bash", ["-c", script], {
			cwd,
			env: { ...env, BASE_SHA: "deadbeef", HEAD_REF: "topic" },
			encoding: "utf8",
		});
		expect(bad.status, bad.stderr + bad.stdout).toBeGreaterThan(0);
		expect(bad.stderr + bad.stdout).toMatch(/比较基线无效/);

		const beforeLink = linked ? readFileSync(join(cwd, "README.md"), "utf8") : "";
		const formatted = spawnSync("bash", ["-c", script], {
			cwd,
			env: { ...env, BASE_SHA: base, HEAD_REF: "topic" },
			encoding: "utf8",
		});
		expect(git(cwd, env, "ls-files", "docs/keep1.md")).toBe("");
		expect(formatted.status, formatted.stderr + formatted.stdout).toBe(0);
		expect(readFileSync(join(cwd, dangerous), "utf8")).toContain("中文 ABC");
		expect(readFileSync(join(cwd, globName), "utf8")).toBe("## 标题\n");
		expect(readFileSync(join(cwd, "docs/skip.mdx"), "utf8")).toBe("中文ABC\n");
		if (linked) {
			expect(formatted.stdout + formatted.stderr).toMatch(/跳过非普通文件/);
			expect(readFileSync(join(cwd, "README.md"), "utf8")).toBe(beforeLink);
		}
		expect(git(cwd, env, "diff", "--cached", "--name-only")).toBe("");
		expect(git(remote!, env, "log", "-1", "--format=%s", "topic").trim()).toBe("style: 自动格式化 PR 改动");
	} finally {
		rmSync(cwd, { recursive: true, force: true });
		if (remote) rmSync(remote, { recursive: true, force: true });
	}
}, 30_000);
