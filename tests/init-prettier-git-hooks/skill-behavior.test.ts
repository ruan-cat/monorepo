import { readSkillSources } from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/read-skill-sources.mjs";
import { execFileSync, spawnSync } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";

import { describe, expect, test } from "vitest";

const MarkdownIt = createRequire(import.meta.url)("markdown-it");

const root = resolve(import.meta.dirname, "../..");
const skillRoot = resolve(root, "ai-plugins/common-tools/skills/init-prettier-git-hooks");
const skill = readFileSync(resolve(skillRoot, "SKILL.md"), "utf8");
const templateRoot = resolve(skillRoot, "templates");
const referencesRoot = resolve(skillRoot, "references");
const prettierTemplate = readFileSync(resolve(templateRoot, "prettier.config.mjs"), "utf8");
const lintStagedTemplate = readFileSync(resolve(templateRoot, "lint-staged.config.mjs"), "utf8");
const simpleGitHooksTemplate = readFileSync(resolve(templateRoot, "simple-git-hooks.mjs"), "utf8");

const templateSources = () =>
	readdirSync(templateRoot).map((name) => readFileSync(resolve(templateRoot, name), "utf8"));
const referenceSources = () =>
	readdirSync(referencesRoot).map((name) => readFileSync(resolve(referencesRoot, name), "utf8"));

const scriptSources = () =>
	readdirSync(resolve(skillRoot, "scripts")).map((name) => readFileSync(resolve(skillRoot, "scripts", name), "utf8"));
const distributedSources = () => [skill, ...templateSources(), ...referenceSources(), ...scriptSources()];

const lycheeProbe = spawnSync("lychee", ["--version"], { encoding: "utf8" });
const lycheeMissing = !!lycheeProbe.error && "code" in lycheeProbe.error && lycheeProbe.error.code === "ENOENT";

function linkFixture(run: (fixture: ReturnType<typeof createLinkFixture>) => void) {
	const fixture = createLinkFixture();
	try {
		run(fixture);
	} finally {
		rmSync(fixture.cwd, { recursive: true, force: true });
	}
}

function createLinkFixture() {
	const cwd = mkdtempSync(resolve(tmpdir(), "lychee-scope-"));
	const env = { ...process.env };
	for (const key of Object.keys(env)) {
		if (/^GIT_/i.test(key)) delete env[key];
	}
	Object.assign(env, {
		GIT_CONFIG_NOSYSTEM: "1",
		GIT_CONFIG_GLOBAL: resolve(cwd, "no-global-config"),
		NO_COLOR: "1",
	});
	const write = (path: string, content: string) => {
		const file = resolve(cwd, path);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, content);
	};
	const git = (...args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8" });
	const node = (args: string[] = [], overrides: NodeJS.ProcessEnv = {}, preload?: string) => {
		return spawnSync(
			process.execPath,
			[...(preload ? ["--require", resolve(cwd, preload)] : []), resolve(cwd, "scripts/check-links.mjs"), ...args],
			{
				cwd,
				env: { ...env, ...overrides },
				encoding: "utf8",
				timeout: 20_000,
			},
		);
	};
	write("scripts/check-links.mjs", readFileSync(resolve(templateRoot, "check-links.mjs"), "utf8"));
	const config = readFileSync(resolve(templateRoot, "lychee.toml"), "utf8").replace(
		"exclude_path = [",
		"exclude_path = [\n\t'(^|[\\\\/])vendor[\\\\/]',",
	);
	write("lychee.toml", config);
	git("init", "--quiet", "--template=");
	return { cwd, env, write, git, node, config };
}

function pathsFromOutput(output: string, cwd: string) {
	return output
		.split(/\r?\n/)
		.filter(Boolean)
		.map((path) => {
			const normalized = path.replaceAll("\\", "/");
			const base = cwd.replaceAll("\\", "/") + "/";
			return normalized.startsWith(base) ? normalized.slice(base.length) : normalized.replace(/^\.\//, "");
		})
		.sort();
}

function coverageDifference(expected: string[], actual: string[]) {
	return {
		missing: expected.filter((path) => !actual.includes(path)).sort(),
		extra: actual.filter((path) => !expected.includes(path)).sort(),
	};
}

function seedLinkFixture({ write, git }: ReturnType<typeof createLinkFixture>) {
	write(".gitignore", "ignored/\n");
	write("README.md", "[目标](target.md#valid-heading)\n\n![图](/assets/picture.svg)\n");
	write("target.md", "# Valid heading\n");
	write("assets/picture.svg", '<svg xmlns="http://www.w3.org/2000/svg"></svg>\n');
	write("中文 空格/说明.md", "# 说明\n");
	write(".agents/skills/local/SKILL.md", "# 自维护\n");
	write("vendor/third-party.md", "# 已批准排除的第三方原文\n");
	write("#note.md", "# Note\n");
	write("ignored/copy.md", "# 忽略副本\n");
	write("other.txt", "not Markdown\n");
	git(
		"add",
		"--",
		".gitignore",
		"README.md",
		"target.md",
		"assets",
		"中文 空格",
		".agents",
		"vendor",
		"#note.md",
		"other.txt",
	);
	write("draft.md", "# 预先声明的未跟踪草稿\n");
}

describe("init-prettier-git-hooks v4 分发边界", () => {
	test("本地示例与两个 CI 步骤使用同一链接来源", () => {
		const workflow = readFileSync(resolve(templateRoot, "link-check.yml"), "utf8");
		const commands = [
			...workflow.matchAll(/run: node scripts\/check-links\.mjs --list > "\$RUNNER_TEMP\/lychee-inputs\.txt"/g),
		];
		expect(commands).toHaveLength(2);
		const args = [...workflow.matchAll(/--files-from "\$\{\{ runner\.temp \}\}\/lychee-inputs\.txt"/g)];
		expect(args).toHaveLength(2);
		expect(workflow).not.toContain('"**/*.md"');
		expect(workflow).toContain("--offline=false");
		expect(skill).toContain("node scripts/check-links.mjs");
		expect(skill).toContain("node scripts/check-links.mjs --dump-inputs");
		expect(skill).toContain("templates/check-links.mjs");
	});

	test("Git 清单保留隐藏文档、空格、井号与草稿，缺 Git 时失败", () => {
		linkFixture((fixture) => {
			seedLinkFixture(fixture);
			const { node, git } = fixture;
			const result = node(["--list"]);
			expect(result.status, result.stderr).toBe(0);
			const tracked = git("ls-files", "-z", "--cached", "--", "*.md").split("\0").filter(Boolean).sort();
			expect(tracked).toEqual(
				[
					"#note.md",
					".agents/skills/local/SKILL.md",
					"README.md",
					"target.md",
					"vendor/third-party.md",
					"中文 空格/说明.md",
				].sort(),
			);
			const actual = pathsFromOutput(result.stdout, fixture.cwd);
			expect(actual).toEqual([...tracked, "draft.md"].sort());
			for (const key of ["GIT_LITERAL_PATHSPECS", "GIT_NOGLOB_PATHSPECS"]) {
				const inherited = node(["--list"], { [key]: "1" });
				expect(inherited.status, inherited.stderr).toBe(0);
				expect(pathsFromOutput(inherited.stdout, fixture.cwd)).toEqual(actual);
			}
			expect(
				result.stdout
					.split("\n")
					.filter(Boolean)
					.every((path) => path.startsWith("./")),
			).toBe(true);
			expect(actual).not.toContain("ignored/copy.md");
			expect(actual).not.toContain("other.txt");
			const missingGit = node(["--list"], { PATH: resolve(fixture.cwd, "no-commands") });
			expect(missingGit.status).not.toBe(0);
			expect(missingGit.stderr).toMatch(/git|ENOENT/i);
		});
	});

	test("独立集合判据检出过宽排除和等量错选", () => {
		const tracked = ["README.md", ".agents/skills/local/SKILL.md", "vendor/third-party.md"];
		const approved = ["vendor/third-party.md"];
		const drafts = ["draft.md"];
		const expected = [...tracked.filter((path) => !approved.includes(path)), ...drafts];
		expect(coverageDifference(expected, expected)).toEqual({ missing: [], extra: [] });
		expect(coverageDifference(expected, ["README.md", "draft.md"])).toEqual({
			missing: [".agents/skills/local/SKILL.md"],
			extra: [],
		});
		const sameCount = ["README.md", "draft.md", "ignored/copy.md"];
		expect(sameCount).toHaveLength(expected.length);
		expect(coverageDifference(expected, sameCount)).toEqual({
			missing: [".agents/skills/local/SKILL.md"],
			extra: ["ignored/copy.md"],
		});
	});

	test.skipIf(lycheeMissing)(
		"Lychee 实跑核对输入、排除与本地断链恢复（未安装 lychee 时跳过）",
		() => {
			linkFixture((fixture) => {
				seedLinkFixture(fixture);
				const { node, write, cwd, git, config } = fixture;
				const tracked = git("ls-files", "-z", "--cached", "--", "*.md").split("\0").filter(Boolean);
				const approved = ["vendor/third-party.md"];
				const expected = [...tracked.filter((path) => !approved.includes(path)), "draft.md"];
				const dump = node(["--dump-inputs"]);
				expect(dump.status, dump.stderr).toBe(0);
				expect(coverageDifference(expected, pathsFromOutput(dump.stdout, cwd))).toEqual({ missing: [], extra: [] });

				write(
					"lychee.toml",
					config.replace("exclude_path = [", "exclude_path = [\n\t'(^|[\\\\/])\\.agents[\\\\/]skills[\\\\/]',"),
				);
				const broad = node(["--dump-inputs"]);
				expect(broad.status, broad.stderr).toBe(0);
				expect(coverageDifference(expected, pathsFromOutput(broad.stdout, cwd))).toEqual({
					missing: [".agents/skills/local/SKILL.md"],
					extra: [],
				});
				write("lychee.toml", config);
				const check = () => node();
				const success = check();
				expect(success.status, success.stdout + success.stderr).toBe(0);
				write("README.md", "[缺失](missing.md)\n");
				const missing = check();
				expect(missing.status).toBe(2);
				expect(missing.stdout + missing.stderr).toContain("README.md");
				expect(missing.stdout + missing.stderr).toContain("missing.md");
				write("README.md", "[目标](target.md#valid-heading)\n");
				write("target.md", "# Changed heading\n");
				const anchor = check();
				expect(anchor.status).toBe(2);
				expect(anchor.stdout + anchor.stderr).toContain("README.md");
				expect(anchor.stdout + anchor.stderr).toContain("valid-heading");
				write("target.md", "# Valid heading\n");
				write("README.md", "[目标](target.md#valid-heading)\n\n![图](/assets/picture.svg)\n");
				const restored = check();
				expect(restored.status, restored.stdout + restored.stderr).toBe(0);
			});
		},
		60_000,
	);

	test.skipIf(lycheeMissing)(
		"已跟踪但命中忽略规则的断链仍被检查（未安装 lychee 时跳过）",
		() => {
			linkFixture((fixture) => {
				const { write, git, node, cwd } = fixture;
				write(".gitignore", "ignored/\n");
				write("ignored/tracked.md", "[缺失](missing.md)\n");
				git("add", "-f", "--", "ignored/tracked.md");
				const rule = git("check-ignore", "-v", "--no-index", "--", "ignored/tracked.md");
				expect(rule).toContain("ignored/");
				const listed = node(["--list"]);
				expect(listed.status, listed.stderr).toBe(0);
				expect(pathsFromOutput(listed.stdout, cwd)).toEqual(["ignored/tracked.md"]);
				const checked = node();
				expect(checked.status).toBe(2);
				expect(checked.stdout + checked.stderr).toContain("ignored/tracked.md");
				expect(checked.stdout + checked.stderr).toContain("missing.md");
			});
		},
		60_000,
	);

	test.skipIf(lycheeMissing)("方括号文档按字面路径检查，不替换为通配符匹配结果", () => {
		linkFixture(({ write, node, cwd }) => {
			write("docs/[project].md", "[缺失](missing.txt)\n");
			write("docs/p.md", "# sibling\n");
			const dump = node(["--dump-inputs"]);
			expect(dump.status, dump.stderr).toBe(0);
			expect(pathsFromOutput(dump.stdout, cwd)).toEqual(["docs/[project].md", "docs/p.md"]);
			const check = node();
			expect(check.status, check.stderr).toBe(2);
			expect(check.stdout + check.stderr).toContain("missing.txt");
		});
	});

	test("无 Markdown 时清单为空且入口报告状态", () => {
		linkFixture(({ node }) => {
			const listed = node(["--list"]);
			expect(listed.status, listed.stderr).toBe(0);
			expect(listed.stdout).toBe("");
			const checked = node();
			expect(checked.status).not.toBeNull();
			expect(checked.stderr).toContain("No Markdown inputs");
		});
	});

	test("缺少 Lychee 时入口传播失败", () => {
		linkFixture(({ write, git, node }) => {
			write("README.md", "# Test\n");
			git("add", "--", "README.md");
			write(
				"missing-lychee.cjs",
				`
const child = require("node:child_process");
const spawn = child.spawnSync;
child.spawnSync = (command, ...args) => spawn(command === "lychee" ? require("node:path").join(__dirname, "absent-lychee") : command, ...args);
require("node:module").syncBuiltinESMExports();
`,
			);
			const result = node([], {}, "missing-lychee.cjs");
			expect(result.status).not.toBe(0);
			expect(result.stderr).toMatch(/lychee|ENOENT/i);
		});
	});

	test("分发操作说明、配置模板、历史引用和两支判别脚本", () => {
		for (const directory of [resolve(skillRoot, "src"), resolve(root, "tests/init-prettier-git-hooks/fixtures")]) {
			expect(existsSync(directory), directory).toBe(false);
		}
		expect(readdirSync(resolve(skillRoot, "scripts")).sort()).toEqual([
			"install-simple-git-hooks.mjs",
			"verify-post-commit-hook.mjs",
		]);
		expect(skill).not.toMatch(/\b(?:attestation|planDigest|runtime verifier|事务)\b/i);

		expect(readdirSync(templateRoot).sort()).toEqual([
			".editorconfig",
			".gitattributes",
			"check-links.mjs",
			"cloud-pr-oxfmt.yml",
			"cloud-pr-prettier.yml",
			"link-check.yml",
			"lint-staged.config.mjs",
			"lint-staged.oxfmt.mjs",
			"lychee.toml",
			"oxfmtrc.json",
			"prettier.config.mjs",
			"rumdl.toml.example",
			"simple-git-hooks.mjs",
		]);
		expect(readdirSync(referencesRoot).sort()).toEqual([
			"README.md",
			"crlf-and-hook-incidents.md",
			"decision-evolution.md",
			"oxfmt.md",
			"pnpm-resolution.md",
			"post-commit-repair.md",
			"pr-workflow.md",
			"runtime-loading-model.md",
			"verification-playbook.md",
			"version-matrix.md",
		]);
	});

	test("pnpm 安装示例显式固定两款根开发依赖，只提升 rumdl 的平台包", () => {
		const guide = readFileSync(resolve(referencesRoot, "oxfmt.md"), "utf8");
		expect(guide).toMatch(/pnpm add -Dw -E oxfmt@\d+\.\d+\.\d+ rumdl@\d+\.\d+\.\d+/);
		const hoist = guide.split("```yaml")[1].split("```")[0];
		expect(hoist).toMatch(/publicHoistPattern:\s+- "@rumdl\/cli-\*"/);
		expect(hoist).not.toMatch(/shamefullyHoist|@oxfmt\/binding/);
		expect(guide).toContain("pnpm install --frozen-lockfile");
	});

	test("Oxfmt 模板整理清单并保留脚本和条件导出顺序", () => {
		const cwd = mkdtempSync(resolve(tmpdir(), "oxfmt-package-"));
		try {
			copyFileSync(resolve(templateRoot, "oxfmtrc.json"), resolve(cwd, ".oxfmtrc.json"));
			const sample = {
				engines: { node: ">=24" },
				name: "demo",
				scripts: { z: "z", a: "a" },
				exports: { node: "./node.js", default: "./index.js" },
			};
			const file = resolve(cwd, "package.json");
			writeFileSync(file, JSON.stringify(sample));
			const format = () =>
				execFileSync(process.execPath, [resolve(root, "node_modules/oxfmt/bin/oxfmt"), "--write", file], { cwd });
			format();
			const first = readFileSync(file, "utf8");
			const result = JSON.parse(first);
			expect(result).toEqual(sample);
			expect(Object.keys(result)[0]).toBe("name");
			expect(Object.keys(result.scripts)).toEqual(["z", "a"]);
			expect(Object.keys(result.exports)).toEqual(["node", "default"]);
			format();
			expect(readFileSync(file, "utf8")).toBe(first);
		} finally {
			rmSync(cwd, { recursive: true, force: true });
		}
	});

	test("独立使用 Oxfmt 和 MD089 模板时只修改正文间距和排版，重复执行结果稳定", () => {
		const cwd = mkdtempSync(resolve(tmpdir(), "oxfmt-cjk-"));
		try {
			copyFileSync(resolve(templateRoot, "oxfmtrc.json"), resolve(cwd, ".oxfmtrc.json"));
			copyFileSync(resolve(templateRoot, "rumdl.toml.example"), resolve(cwd, ".rumdl.toml"));
			mkdirSync(resolve(cwd, "prompt"));
			const files = [resolve(cwd, "SKILL.md"), resolve(cwd, "prompt/05.prompt.md")];
			const sample = [
				"---",
				"name: sample",
				"description: 中文ABC原文",
				"---",
				"",
				"##     标题",
				"",
				"中文Vue3测试第20篇",
				"",
				"维护规则见[根目录 AGENTS.md](../AGENTS.md)",
				"",
				"```ts",
				'const a="中文ABC文本"',
				"```",
				"",
			].join("\n");
			for (const file of files) writeFileSync(file, sample);
			for (let pass = 0; pass < 2; pass++) {
				execFileSync(
					process.execPath,
					[
						resolve(root, "node_modules/rumdl/bin/rumdl"),
						"fmt",
						"--silent",
						"--no-cache",
						"--deny-config-warnings",
						...files,
					],
					{ cwd },
				);
				execFileSync(process.execPath, [resolve(root, "node_modules/oxfmt/bin/oxfmt"), "--write", ...files], { cwd });
				for (const file of files) {
					expect(readFileSync(file, "utf8")).toBe(
						sample
							.replace("##     标题", "## 标题")
							.replace("中文Vue3测试第20篇", "中文 Vue3 测试第 20 篇")
							.replace("维护规则见[根目录 AGENTS.md](../AGENTS.md)", "维护规则见 [根目录 AGENTS.md](../AGENTS.md)"),
					);
				}
			}
			const consumeLinkedText = (markdown: string) => {
				type Token = {
					type: string;
					content: string;
					children: Token[] | null;
					attrGet(name: string): string | null;
				};
				const tokens: Token[] = new MarkdownIt().parse(markdown, {});
				const inline = tokens.find(
					(token) =>
						token.type === "inline" && token.children && token.children.some((child) => child.type === "link_open"),
				);
				if (!inline?.children) throw new Error("未找到包含链接的行内 Markdown 片段");
				const children = inline.children;
				const linkIndex = children.findIndex((child) => child.type === "link_open");
				const before = children[linkIndex - 1];
				const linkOpen = children[linkIndex];
				const linkText = children[linkIndex + 1];
				return {
					textBefore: before && before.type === "text" ? before.content : "",
					href: linkOpen.attrGet("href"),
					linkText: linkText && linkText.type === "text" ? linkText.content : "",
				};
			};
			const before = consumeLinkedText(sample);
			expect(before.textBefore === "维护规则见").toBe(true);
			expect(
				before.textBefore.trim() === "维护规则见" &&
					before.href === "../AGENTS.md" &&
					before.linkText === "根目录 AGENTS.md",
			).toBe(true);
			expect(before.href).toBe("../AGENTS.md");
			expect(before.linkText).toBe("根目录 AGENTS.md");
			for (const file of files) {
				const formatted = readFileSync(file, "utf8");
				expect(formatted).toContain("维护规则见 [根目录 AGENTS.md](../AGENTS.md)");
				expect(formatted).not.toContain("维护规则见[根目录 AGENTS.md](../AGENTS.md)");
				const after = consumeLinkedText(formatted);
				expect(after.textBefore === "维护规则见").toBe(false);
				expect(
					after.textBefore.trim() === "维护规则见" &&
						after.href === "../AGENTS.md" &&
						after.linkText === "根目录 AGENTS.md",
				).toBe(true);
				expect(after.href).toBe("../AGENTS.md");
				expect(after.linkText).toBe("根目录 AGENTS.md");
			}
		} finally {
			rmSync(cwd, { recursive: true, force: true });
		}
	});

	test("锁定 1.0.1 并使用顶层字符串插件", () => {
		const entries = readSkillSources(root).skills.filter(({ id }) => id === "init-prettier-git-hooks");
		expect(entries).toHaveLength(1);
		expect(entries[0].entry).toBe("ai-plugins/common-tools/skills/init-prettier-git-hooks/SKILL.md");
		expect(entries[0].version).toMatch(/^\d+\.\d+\.\d+$/);
		expect(skill.split(/^---\s*$/m)[1]).toContain(`version: "${entries[0].version}"`);
		expect(skill).toContain("prettier-plugin-lint-md@1.0.1");
		expect(skill).toMatch(/package\.json[\s\S]*lockfile[\s\S]*运行时解析/);
		expect(skill).toContain('plugins: ["prettier-plugin-lint-md"]');
		expect(prettierTemplate).toContain('plugins: ["prettier-plugin-lint-md"]');

		for (const source of [skill, prettierTemplate]) {
			expect(source).not.toContain('import prettierPluginLintMd from "prettier-plugin-lint-md";');
			expect(source).not.toContain("plugins: [prettierPluginLintMd]");
		}
		expect(prettierTemplate).not.toMatch(/import\s+.*lint-md/);
		expect(skill).toMatch(/禁止[\s\S]*顶层对象[\s\S]*禁止[\s\S]*override/);
	});

	test("模板用紧邻 plugins 的完整 JSDoc 保留错误历史", () => {
		const jsdoc = prettierTemplate.match(
			/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*plugins: \["prettier-plugin-lint-md"\]/,
		)?.[1];

		expect(jsdoc).toBeDefined();
		expect(jsdoc).toMatch(/不要删除|禁止删除|不得删除/);
		expect(jsdoc).toMatch(/\^1\.0\.1[\s\S]*1\.0\.3[\s\S]*\.cjs/);
		expect(jsdoc).toMatch(/VSCode[\s\S]*require\.resolve[\s\S]*静默/);
		expect(jsdoc).toMatch(/对象[\s\S]*experimental CLI[\s\S]*字符串/);
		expect(jsdoc).toMatch(/override[\s\S]*resolveConfig\(\)\.plugins[\s\S]*顶层/);
		expect(jsdoc).toMatch(/精确锁定[\s\S]*1\.0\.1[\s\S]*顶层字符串/);
		expect(jsdoc).toMatch(/--plugin prettier-plugin-lint-md[\s\S]*不重复|不重复[\s\S]*--plugin/);
		expect(jsdoc).toMatch(/真实 Markdown 输出|实际 Markdown 输出/);
		expect(skill).toMatch(/完整 JSDoc[\s\S]*不得[\s\S]*(?:删除|压缩|简化)/);
	});

	test("保留完整错误演进并标明现行与废弃状态", () => {
		const references = referenceSources().join("\n");

		expect(references).toMatch(/现行/);
		expect(references).toMatch(/已废弃/);
		expect(references).toMatch(/pnpm[\s\S]*严格隔离/);
		expect(references).toMatch(/CRLF[\s\S]*LF/);
		expect(references).toContain("WorkTankWorkerError");
		expect(references).toMatch(/对象[\s\S]*experimental CLI/);
		expect(references).toMatch(/override[\s\S]*VSCode/);
		expect(references).toMatch(/1\.0\.3[\s\S]*CJS/);
		expect(references).toMatch(/单条链路|单一链路/);
	});

	test("区分三条加载链路并保留 Hook 与 LF 安全规则", () => {
		const commandSources = [
			skill,
			...readdirSync(templateRoot).map((name) => readFileSync(resolve(templateRoot, name), "utf8")),
		];
		const activeCommands = commandSources.flatMap((source) =>
			[...source.matchAll(/^\s*(?:"[^"]+"|[A-Za-z_$][\w$-]*)\s*:\s*"([^"]*--experimental-cli[^"]*)"/gm)].map(
				(match) => match[1],
			),
		);

		expect(skill).toMatch(/普通 CLI[\s\S]*experimental CLI[\s\S]*VSCode/);
		expect(activeCommands).toHaveLength(2);
		for (const command of activeCommands) {
			expect(command.match(/--experimental-cli/g), command).toHaveLength(1);
			expect(command.match(/--no-parallel/g), command).toHaveLength(1);
			expect(command).not.toContain("--plugin prettier-plugin-lint-md");
		}
		expect(skill).toMatch(/诊断|隔离验证[\s\S]*--plugin prettier-plugin-lint-md/);
		expect(skill).toMatch(/`pnpm exec lint-staged --debug` 不是只读检查[\s\S]*只有用户授权后/);
		expect(simpleGitHooksTemplate).toMatch(
			/经用户明确授权后，执行一次本技能的 `scripts\/install-simple-git-hooks\.mjs`/,
		);
		expect(simpleGitHooksTemplate).toMatch(
			/用户明确授权后，执行本技能的 `scripts\/install-simple-git-hooks\.mjs` 重新初始化钩子/,
		);
		expect(simpleGitHooksTemplate).not.toContain("npx simple-git-hooks");
		expect(simpleGitHooksTemplate).not.toContain("pnpm exec simple-git-hooks");
		expect(lintStagedTemplate).toContain("WorkTankWorkerError");
		expect(skill).toMatch(/\.gitattributes[\s\S]*\.editorconfig[\s\S]*endOfLine/);
	});

	test("两种格式化器共用默认仅启用 pre-commit 的模板，普通和增强命令只能选一条", async () => {
		const hooks = (
			await import("../../ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/simple-git-hooks.mjs")
		).default;
		expect(Object.keys(hooks)).toEqual(["pre-commit"]);
		expect(hooks["pre-commit"]).toContain(
			"GIT_NOGLOB_PATHSPECS=1 pnpm exec lint-staged --config ./lint-staged.config.mjs --concurrent false",
		);
		const examples = [...simpleGitHooksTemplate.matchAll(/^\s*\/\/\s*"commit-msg":\s*worktreeHook\('([^']+)'\),/gm)];
		expect(examples.map((match) => match[1])).toEqual([
			'pnpm exec commitlint --edit "${1}"',
			'pnpm exec commitlint --edit "${1}" --strict',
		]);
		expect(simpleGitHooksTemplate).toMatch(/二选一|仅选一条/);
		expect(simpleGitHooksTemplate).not.toMatch(/scope-enum|ai-plugins\/|skill-registry\.json/);
	});

	test("分发模板的 lint-staged 前缀阻止方括号文件名连带暂存脏兄弟", async () => {
		const hooks = (
			await import("../../ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/simple-git-hooks.mjs")
		).default;
		const command = hooks["pre-commit"].split("\n")[1].trim().split(" ");
		expect(command[0]).toBe("GIT_NOGLOB_PATHSPECS=1");
		expect(command).not.toContain("GIT_LITERAL_PATHSPECS=1");
		expect(command.slice(1)).toEqual([
			"pnpm",
			"exec",
			"lint-staged",
			"--config",
			"./lint-staged.config.mjs",
			"--concurrent",
			"false",
		]);
		expect(simpleGitHooksTemplate).toMatch(/\/\/ "commit-msg":/);
		expect(simpleGitHooksTemplate).toMatch(/\/\/ "post-commit":/);
		expect(skill).toMatch(/GIT_NOGLOB_PATHSPECS=1[\s\S]*不改全局[\s\S]*--literal-pathspecs/);

		const cwd = mkdtempSync(resolve(tmpdir(), "template-noglob-"));
		const env = { ...process.env };
		for (const key of Object.keys(env)) {
			if (/^(GIT_|.*SIMPLE_GIT_HOOKS|INIT_CWD$|PATH$)/i.test(key)) delete env[key];
		}
		Object.assign(env, {
			PATH: [join(root, "node_modules/.bin"), process.env.PATH].join(delimiter),
			GIT_CONFIG_NOSYSTEM: "1",
			GIT_CONFIG_GLOBAL: join(cwd, ".git", "isolated-config"),
			GIT_CONFIG_COUNT: "1",
			GIT_CONFIG_KEY_0: "core.fsmonitor",
			GIT_CONFIG_VALUE_0: "false",
		});
		const git = (...args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8" });
		try {
			git("init", "--quiet", "--template=");
			git("config", "user.name", "Hook Fixture");
			git("config", "user.email", "fixture@example.invalid");
			writeFileSync(resolve(cwd, "package.json"), '{"type":"module"}');
			writeFileSync(
				resolve(cwd, "lint-staged.config.mjs"),
				'export default { "*": "node -e \\"process.exit(0)\\"" };\n',
			);
			writeFileSync(resolve(cwd, "literal1.md"), "committed\n");
			git("add", "--", "package.json", "literal1.md");
			git("commit", "-qm", "base");
			writeFileSync(resolve(cwd, "literal1.md"), "dirty-tracked\n");
			writeFileSync(resolve(cwd, "untracked1.md"), "dirty-untracked\n");
			writeFileSync(resolve(cwd, "literal[1].md"), "bracket\n");
			writeFileSync(resolve(cwd, "untracked[1].md"), "bracket-untracked-sibling-target\n");
			git("--literal-pathspecs", "add", "--", "literal[1].md", "untracked[1].md");

			const args = command.slice(command.indexOf("lint-staged") + 1);
			const cli = createRequire(import.meta.url).resolve("lint-staged/bin");
			execFileSync(process.execPath, [cli, ...args], {
				cwd,
				env: { ...env, GIT_NOGLOB_PATHSPECS: command[0].split("=")[1] },
				stdio: "pipe",
			});

			expect(git("show", ":literal[1].md")).toBe("bracket\n");
			expect(git("show", ":untracked[1].md")).toBe("bracket-untracked-sibling-target\n");
			expect(git("show", ":literal1.md")).toBe("committed\n");
			expect(readFileSync(resolve(cwd, "literal1.md"), "utf8")).toBe("dirty-tracked\n");
			expect(git("ls-files", "--", "untracked1.md")).toBe("");
			expect(git("diff", "--cached", "--name-only").trim().split(/\r?\n/).sort()).toEqual([
				"literal[1].md",
				"untracked[1].md",
			]);
		} finally {
			rmSync(cwd, { recursive: true, force: true });
		}
	}, 15_000);

	test("按配置、已安装 CLI 和项目策略分流，迁移格式化器保留原有校验和管理权", () => {
		const hooks = skill.split("### lint-staged 与 Hooks")[1].split("### 修复其他仓库")[0];
		expect(hooks).toMatch(/有效.*commitlint.*配置[\s\S]*已安装.*CLI[\s\S]*项目策略/);
		expect(hooks).toMatch(/无有效配置.*不新增.*commit-msg/);
		expect(hooks).toMatch(/普通项目.*不.*--strict/);
		expect(hooks).toMatch(/增强.*GIT_INDEX_FILE/);
		expect(hooks).toMatch(/Husky.*lefthook.*core\.hooksPath.*停止/);
		expect(hooks).toMatch(/init-prettier:keep.*原样保留/);
		expect(hooks).toMatch(/密钥扫描.*lychee/);
		expect(hooks).toMatch(/已有.*commit-msg.*保留/);
		const oxfmt = readFileSync(resolve(referencesRoot, "oxfmt.md"), "utf8");
		expect(oxfmt).toContain("../SKILL.md#lint-staged-与-hooks");
		expect(oxfmt).toMatch(/Oxfmt.*rumdl.*不.*commit-msg/);
	});

	test("已定制的 PR 自动格式化保留暂存范围查询和机器人防重", () => {
		for (const source of [skill, readFileSync(resolve(referencesRoot, "pr-workflow.md"), "utf8")]) {
			expect(source).not.toMatch(/无条件复制/);
			expect(source).toMatch(/保留.*暂存.*范围.*防重/);
		}
	});

	test("云端格式化不在每次推送时写回", () => {
		const workflow = readFileSync(resolve(templateRoot, "cloud-pr-prettier.yml"), "utf8");

		expect(workflow).toMatch(/types:\s*\[ready_for_review\]/);
		expect(workflow).toContain("workflow_dispatch:");
		expect(workflow).toContain("pr_number:");
		expect(workflow).not.toMatch(/types:\s*\[[^\]]*synchronize/);
		expect(workflow).not.toMatch(/types:\s*\[[^\]]*\bopened\b/);
		expect(workflow).not.toMatch(/types:\s*\[[^\]]*\breopened\b/);
		expect(skill).toMatch(/禁止监听 `opened`、`synchronize`、`reopened`/);
	});

	test("禁止对外分发内容泄漏内部证据路径", () => {
		for (const source of distributedSources()) {
			expect(source).not.toMatch(
				/(?:^|[\s"'])(?:[A-Za-z]:[\\/]|\/Users\/|\/home\/)|docs\/reports|tests\/init-prettier-git-hooks|#(?:1495|2003|2011|4966|5017|5517|5526|5528|5529|5544|5545|5546)/m,
			);
		}
	});
});
