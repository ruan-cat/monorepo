import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test, expect, vi } from "vitest";
import {
	changelogFunctions,
	formatCommitToChangelogLine,
	generateChangelogFromGitHistory,
} from "../plugins/changelog-with-changelogen.ts";
import type { GitCommit } from "changelogen";

interface HeaderExample {
	header: string;
	type: string;
	scope: string | null;
	subject: string;
	breaking: boolean;
	allowed: boolean;
}

const fixture = new URL("../../../../tests/fixtures/skill-commit-headers.json", import.meta.url);
const examples: HeaderExample[] = JSON.parse(readFileSync(fixture, "utf8")).filter((row: HeaderExample) => row.allowed);

function expectedLine({ type, scope, subject, breaking }: HeaderExample) {
	return `**${type}**${scope ? `(${scope})` : ""}: ${breaking ? "**BREAKING**: " : ""}${subject}`;
}

describe("原始提交标题到发布日志", () => {
	test.each(examples)("Changesets 摘要 $header", async (example) => {
		const line = await changelogFunctions.getReleaseLine(
			{ id: "test", summary: example.header + "\n\n正文", releases: [] },
			"patch",
			null,
		);
		expect(line.slice(line.indexOf("**"))).toBe(expectedLine(example));
	});

	test.each([
		["🐛 fix typo", "- 🐛 fix typo"],
		["🐛 fix(ui): 历史表情", "- 🐛 **fix**(ui): 历史表情"],
		["docs: 增加 breaking 的说明", "- 📃 **docs**: 增加 breaking 的说明"],
		["fix(alpha): win | mac\n\nNon-BREAKING CHANGE: again", "- 🐞 **fix**(alpha): win | mac"],
		["fix(alpha):\ttab\n\nBREAKING-CHANGE: old API", "- 🐞 **fix**(alpha): **BREAKING**: tab"],
	])("兼容历史摘要 %s", async (summary, expected) => {
		const line = await changelogFunctions.getReleaseLine({ id: "old", summary, releases: [] }, "patch", null);
		expect(line).toBe(expected);
	});

	test("隔离仓的历史、分组和单条哈希读取保留完整标题及链接", async () => {
		const original = process.cwd();
		const cwd = mkdtempSync(join(tmpdir(), "release-headers-"));
		const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
		try {
			for (const key of Object.keys(process.env)) {
				if (/^GIT_/i.test(key)) vi.stubEnv(key, undefined);
			}
			const gitconfig = join(cwd, "config");
			writeFileSync(gitconfig, "[user]\nname = Test\nemail = test@example.invalid\n");
			vi.stubEnv("GIT_CONFIG_GLOBAL", gitconfig);
			vi.stubEnv("GIT_CONFIG_NOSYSTEM", "1");
			process.chdir(cwd);
			git("init", "-q", "--template=");
			git("commit", "-qm", "i18n(git-commit): 初始译文", "--allow-empty");
			const base = git("rev-parse", "HEAD");
			git("tag", "v0.0.1");
			for (const { header } of examples) git("commit", "-qm", header, "--allow-empty");
			git("commit", "-qm", "🐞 fix(git-commit): 说明 call(arg)!: 新语义", "--allow-empty");
			git("commit", "-qm", "🔧 config(init-ai-md)!: 调整 call(arg): 接口", "--allow-empty");
			git("commit", "-qm", "docs(api): 旧版接口", "-m", "BREAKING CHANGE: 停止支持", "--allow-empty");
			const repo = "test/example";
			const expectedLines: string[] = [];
			const cases = [
				["fix(alpha): win | mac", "正文 | 分隔符\n----\n仍属于正文", "win | mac"],
				["fix(alpha):\ttab", "Co-authored-by: Tab <tab@example.invalid>", "tab"],
				["fix(alpha)!: switched", "Co-authored-by: Second <second@example.invalid>", "**BREAKING**: switched"],
				["fix(alpha): 说明", "Non-BREAKING CHANGE: again", "说明"],
				["fix(alpha): 破坏性尾注", "正文\n\nBREAKING CHANGE: old API", "**BREAKING**: 破坏性尾注"],
				["fix(alpha): 连字符", "BREAKING-CHANGE: old API", "**BREAKING**: 连字符"],
				[
					"🐛 fix(alpha): 历史标题",
					"仅提及 BREAKING CHANGE: 无改动\n\nCo-authored-by: Legacy <old@example.invalid>",
					"历史标题",
				],
			];
			for (const [header, body, subject] of cases) {
				git("commit", "-qm", header, "-m", body, "--allow-empty");
				const hash = git("rev-parse", "--short", "HEAD");
				const expected = `- 🐞 **fix**(alpha): ${subject} ([${hash}](https://github.com/${repo}/commit/${hash}))`;
				expectedLines.push(expected);
				const actual = await changelogFunctions.getReleaseLine(
					{ id: "single", summary: "docs: 意外回退", releases: [], commit: hash },
					"patch",
					{ repo },
				);
				expect.soft(actual, header).toBe(expected);
			}
			const hashes = git("log", "--reverse", "--format=%h", "v0.0.1..HEAD").split(/\r?\n/);
			for (const groupByType of [false, true]) {
				const log = await generateChangelogFromGitHistory("v0.0.1", "HEAD", { repo, groupByType });
				for (const expected of expectedLines) expect.soft(log.split("\n")).toContain(expected);
				if (!groupByType) {
					expect(await generateChangelogFromGitHistory("HEAD", "v0.0.1", { repo })).toBe(log);
					expect(log).not.toContain("### Contributors");
				}
				for (const [index, row] of examples.entries()) {
					const hash = hashes[index];
					expect.soft(log).toContain(`${expectedLine(row)} ([${hash}](https://github.com/${repo}/commit/${hash}))`);
				}
				expect.soft(log).toContain("**fix**(git-commit): 说明 call(arg)!: 新语义");
				expect.soft(log).toContain("**config**(init-ai-md): **BREAKING**: 调整 call(arg): 接口");
				expect.soft(log).toContain("**docs**(接口): **BREAKING**: 旧版接口");
			}
			const authors = await generateChangelogFromGitHistory("v0.0.1", "HEAD", { repo, includeAuthors: true });
			expect(authors.split("### Contributors\n\n")[1]).toBe("- Legacy\n- Second\n- Tab\n- Test\n");
			const line = await changelogFunctions.getReleaseLine(
				{ id: "single", summary: "docs: 不应使用回退摘要", releases: [], commit: base },
				"patch",
				{ repo },
			);
			const short = git("rev-parse", "--short", base);
			expect(line).toBe(`- 🌐 **i18n**(git-commit): 初始译文 ([${short}](https://github.com/${repo}/commit/${short}))`);
			const fallback = await changelogFunctions.getReleaseLine(
				{ id: "fallback", summary: "🐛 fix typo", releases: [], commit: "HEAD" },
				"patch",
				{ repo },
			);
			expect(fallback).toContain("- 🐛 fix typo");
		} finally {
			process.chdir(original);
			vi.unstubAllEnvs();
			rmSync(cwd, { recursive: true, force: true });
		}
	}, 15000);
});

// Helper to create mock commit
function createMockCommit(overrides: Partial<GitCommit>): GitCommit {
	return {
		shortHash: "abc1234",
		message: "test message",
		description: "test description",
		type: "feat",
		scope: "",
		isBreaking: false,
		authors: [],
		references: [],
		body: "",
		...overrides,
	} as GitCommit;
}

describe("changelog-parsing-verification", () => {
	describe("Requirement: 解析标准 Conventional Commits", () => {
		test("Scenario: 解析带作用域的标准提交", () => {
			const commit = createMockCommit({
				type: "feat",
				scope: "auth",
				description: "add login support",
			});
			const line = formatCommitToChangelogLine(commit);

			expect(line).toContain("**feat**");
			expect(line).toContain("(auth)");
			expect(line).toContain("add login support");
		});

		test("Scenario: 解析无作用域的标准提交", () => {
			const commit = createMockCommit({
				type: "fix",
				scope: "",
				description: "crash on startup",
			});
			const line = formatCommitToChangelogLine(commit);

			expect(line).toContain("**fix**");
			expect(line).not.toContain("()");
			expect(line).toContain("crash on startup");
		});
	});

	describe("Requirement: 解析 Breaking Changes", () => {
		test("Scenario: 解析感叹号标记的 Breaking Change", () => {
			const commit = createMockCommit({
				type: "feat",
				description: "remove legacy api",
				isBreaking: true,
			});
			const line = formatCommitToChangelogLine(commit);

			expect(line).toContain("**BREAKING**: ");
			expect(line).toContain("remove legacy api");
		});
	});

	describe("Requirement: 生成链接", () => {
		test("Scenario: 包含提交哈希链接", () => {
			const commit = createMockCommit({
				shortHash: "def5678",
				description: "update docs",
				type: "docs",
			});
			const repoUrl = "https://github.com/ruan-cat/monorepo";

			const line = formatCommitToChangelogLine(commit, repoUrl);

			expect(line).toContain("([def5678](https://github.com/ruan-cat/monorepo/commit/def5678))");
		});

		test("Scenario: 不提供 repoUrl 时不生成链接", () => {
			const commit = createMockCommit({
				shortHash: "def5678",
				description: "update docs",
				type: "docs",
			});

			const line = formatCommitToChangelogLine(commit); // No repoUrl

			expect(line).not.toContain("([def5678]");
			expect(line).not.toContain("http");
		});
	});
});
