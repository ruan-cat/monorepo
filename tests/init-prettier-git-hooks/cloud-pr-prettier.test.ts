import { execFileSync, spawnSync } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	lstatSync,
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
const script = resolve(root, ".github/workflows/cloud-pr-prettier.mjs");
const workflow = resolve(root, ".github/workflows/cloud-pr-prettier.yml");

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

function runScript(cwd: string, env: NodeJS.ProcessEnv, baseSha: string, runnerTemp: string) {
	return spawnSync(process.execPath, [script], {
		cwd,
		env: { ...env, BASE_SHA: baseSha, RUNNER_TEMP: runnerTemp },
		encoding: "utf8",
	});
}

test("PR 助手脚本去掉扩展名白名单，保留普通文件候选和安全边界", () => {
	const source = readFileSync(script, "utf8");
	const yml = readFileSync(workflow, "utf8");
	expect(source).not.toContain("supportedExtensions");
	expect(source).toContain("--diff-filter=ACMRT");
	expect(source).toContain("lstatSync");
	expect(source).toContain("比较基线无效");
	expect(source).toContain("snippets");
	expect(source).toContain("oxfmt");
	expect(source).toContain("--no-error-on-unmatched-pattern");
	expect(source).toContain("rumdl");
	expect(source).toContain('lower.endsWith(".md")');
	expect(source).toContain("`./${file}`");
	expect(source).toContain('"--"');
	expect(yml).toContain("git --literal-pathspecs add --all");
	expect(yml).toContain("--pathspec-file-nul");
	expect(yml).toContain("github.event.pull_request.head.repo.full_name == github.repository");
	expect(yml).toContain("git diff --cached --check");
});

test("真实 Git 夹具覆盖漏项、符号链接、坏基线、字面文件名和超出范围不改", () => {
	const cwd = mkdtempSync(join(tmpdir(), "cloud-pr-prettier-"));
	const env = isolatedEnv(cwd);
	const runnerTemp = mkdtempSync(join(tmpdir(), "cloud-pr-temp-"));
	try {
		git(cwd, env, "init", "--quiet", "--template=");
		git(cwd, env, "config", "user.name", "Fixture");
		git(cwd, env, "config", "user.email", "fixture@example.invalid");
		copyFileSync(join(root, ".oxfmtrc.json"), join(cwd, ".oxfmtrc.json"));
		copyFileSync(join(root, ".rumdl.toml"), join(cwd, ".rumdl.toml"));
		writeFileSync(join(cwd, "README.md"), "# base\n");
		writeFileSync(join(cwd, "docs-keep-base.md"), "keep base\n");
		mkdirSync(join(cwd, "docs"));
		writeFileSync(join(cwd, "docs/keep1.md"), "sibling\n");
		writeFileSync(join(cwd, "outside.md"), "outside 中文ABC\n");
		git(
			cwd,
			env,
			"add",
			"--",
			".oxfmtrc.json",
			".rumdl.toml",
			"README.md",
			"docs-keep-base.md",
			"docs/keep1.md",
			"outside.md",
		);
		git(cwd, env, "commit", "-qm", "base");
		const base = git(cwd, env, "rev-parse", "HEAD").trim();

		const dangerous = "docs/中文 草稿 (1).md";
		const globName = "docs/keep[1].md";
		const dashName = "-dash.md";
		const upperName = "docs/UPPER.MD";
		writeFileSync(join(cwd, dangerous), "##     标题\n\n中文ABC\n");
		writeFileSync(join(cwd, globName), "##     标题\n");
		writeFileSync(join(cwd, dashName), "中文ABC\n");
		writeFileSync(join(cwd, upperName), "中文ABC\n");
		writeFileSync(join(cwd, "docs/hand.ts"), "const a=1\n");
		writeFileSync(join(cwd, "docs/skip.mdx"), "中文ABC\n");
		writeFileSync(join(cwd, "docs/plain.txt"), "plain text\n");
		mkdirSync(join(cwd, "snippets"));
		writeFileSync(join(cwd, "snippets/demo.md"), "中文ABC\n");
		let linked = false;
		try {
			symlinkSync(join(cwd, "README.md"), join(cwd, "docs/link.md"));
			linked = lstatSync(join(cwd, "docs/link.md")).isSymbolicLink();
		} catch {
			linked = false;
		}

		const added = [
			dangerous,
			globName,
			dashName,
			upperName,
			"docs/hand.ts",
			"docs/skip.mdx",
			"docs/plain.txt",
			"snippets/demo.md",
		];
		const posixName = "docs/back\\slash.txt";
		if (process.platform !== "win32") {
			writeFileSync(join(cwd, posixName), "literal");
			added.push(posixName);
		}
		if (linked) added.push("docs/link.md");
		git(cwd, env, "--literal-pathspecs", "add", "--", ...added);
		git(cwd, env, "commit", "-qm", "feat: 危险路径");

		writeFileSync(join(cwd, "outside.md"), "outside dirty 中文ABC\n");
		writeFileSync(join(cwd, "docs/keep1.md"), "sibling dirty\n");
		const beforeReadme = readFileSync(join(cwd, "README.md"), "utf8");
		const beforeOutside = readFileSync(join(cwd, "outside.md"), "utf8");
		const beforeSibling = readFileSync(join(cwd, "docs/keep1.md"), "utf8");
		const beforeSnippet = readFileSync(join(cwd, "snippets/demo.md"), "utf8");
		const beforeMdx = readFileSync(join(cwd, "docs/skip.mdx"), "utf8");
		const beforeTxt = readFileSync(join(cwd, "docs/plain.txt"), "utf8");

		const bad = runScript(cwd, env, "deadbeef", runnerTemp);
		expect(bad.status, bad.stderr + bad.stdout).toBeGreaterThan(0);
		expect(bad.stderr + bad.stdout).toMatch(/比较基线无效/);
		expect(readFileSync(join(cwd, dangerous), "utf8")).toBe("##     标题\n\n中文ABC\n");
		expect(existsSync(join(runnerTemp, "cloud-pr-prettier-files.zlist"))).toBe(false);

		const formatted = runScript(cwd, env, base, runnerTemp);
		expect(formatted.status, formatted.stderr + formatted.stdout).toBe(0);
		expect(readFileSync(join(cwd, dangerous), "utf8")).toContain("中文 ABC");
		expect(readFileSync(join(cwd, globName), "utf8")).toBe("## 标题\n");
		expect(readFileSync(join(cwd, dashName), "utf8")).toBe("中文 ABC\n");
		expect(readFileSync(join(cwd, upperName), "utf8")).toBe("中文 ABC\n");
		expect(readFileSync(join(cwd, "docs/hand.ts"), "utf8")).toBe("const a = 1;\n");
		expect(readFileSync(join(cwd, "docs/skip.mdx"), "utf8")).toBe(beforeMdx);
		expect(readFileSync(join(cwd, "docs/plain.txt"), "utf8")).toBe(beforeTxt);
		expect(readFileSync(join(cwd, "snippets/demo.md"), "utf8")).toBe(beforeSnippet);
		expect(readFileSync(join(cwd, "outside.md"), "utf8")).toBe(beforeOutside);
		expect(readFileSync(join(cwd, "docs/keep1.md"), "utf8")).toBe(beforeSibling);
		expect(readFileSync(join(cwd, "README.md"), "utf8")).toBe(beforeReadme);

		const zlist = readFileSync(join(runnerTemp, "cloud-pr-prettier-files.zlist"));
		expect(zlist.includes(0)).toBe(true);
		const listed = zlist.toString("utf8").split("\0").filter(Boolean);
		expect(listed).toEqual(
			expect.arrayContaining([dangerous, globName, dashName, upperName, "docs/hand.ts", "docs/plain.txt"]),
		);
		expect(listed).not.toContain("snippets/demo.md");
		if (process.platform !== "win32") expect(listed).toContain(posixName);
		expect(listed).not.toContain("outside.md");
		expect(listed).not.toContain("docs/keep1.md");
		if (linked) {
			expect(formatted.stdout + formatted.stderr).toMatch(/跳过非普通文件/);
			expect(listed).not.toContain("docs/link.md");
			expect(readFileSync(join(cwd, "README.md"), "utf8")).toBe(beforeReadme);
		}

		git(
			cwd,
			env,
			"--literal-pathspecs",
			"add",
			"--pathspec-from-file=" + join(runnerTemp, "cloud-pr-prettier-files.zlist"),
			"--pathspec-file-nul",
		);
		const staged = git(cwd, env, "diff", "--cached", "--name-only", "-z").split("\0").filter(Boolean);
		expect(staged).toContain(globName);
		expect(staged).not.toContain("docs/keep1.md");
		expect(staged).not.toContain("outside.md");
	} finally {
		rmSync(cwd, { recursive: true, force: true });
		rmSync(runnerTemp, { recursive: true, force: true });
	}
}, 30_000);
