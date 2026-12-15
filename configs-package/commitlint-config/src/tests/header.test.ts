import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { commitTypes } from "../commit-types.ts";
import { createHeaderParserPreset } from "../header.ts";

interface Example {
	header: string;
	type: string | null;
	scope: string | null;
	subject: string | null;
	breaking: boolean;
	allowed: boolean;
}

const fixture = new URL("../../../../tests/fixtures/skill-commit-headers.json", import.meta.url);
const examples: Example[] = JSON.parse(readFileSync(fixture, "utf8"));
const cli = createRequire(import.meta.url).resolve("commitlint/cli.js");
const { parserOpts } = createHeaderParserPreset();

it.each([
	"🐞 fix(git-commit)!:   ",
	"🚀 feat(git-commit): 未登记的 emoji",
	"fix( ): 空白范围",
	"fix(git-commit/use-other-model): 斜杠不能代替逗号",
	"fix(git-commit\\use-other-model): 反斜杠不能代替逗号",
])("拒绝不能作为有效标题的输入 %s", (header) => {
	expect(header).not.toMatch(parserOpts.headerPattern);
	expect(header).not.toMatch(parserOpts.breakingHeaderPattern);
});

for (const { type, emoji } of commitTypes) {
	for (const prefix of ["", emoji + " "]) {
		examples.push({
			header: prefix + type + "(git-commit): 检查类型",
			type,
			scope: "git-commit",
			subject: "检查类型",
			breaking: false,
			allowed: true,
		});
	}
}

// 把 CLI 实际传给规则的字段随逐条校验结果返回，避免只检查整批退出码。
const config = `
	const {fields} = require("./format.cjs");
	module.exports = {
		parserPreset: {parserOpts: {
			headerPattern: ${parserOpts.headerPattern},
			headerCorrespondence: ${JSON.stringify(parserOpts.headerCorrespondence)},
			breakingHeaderPattern: ${parserOpts.breakingHeaderPattern}
		}},
		defaultIgnores: false,
		plugins: [{rules: {
			"record-fields": ({header, type, scope, subject, notes}) => {
				const breaking = notes.some(note => note.title === "BREAKING CHANGE" && note.text === subject);
				fields.set(header, {header, type, scope, subject, breaking});
				return [true];
			}
		}}],
		rules: {
			"record-fields": [2, "always"],
			"type-empty": [2, "never"],
			"subject-empty": [2, "never"],
			"type-enum": [2, "always", ${JSON.stringify(commitTypes.map(({ type }) => type))}],
			"scope-enum": [2, "always", ["git-commit", "use-other-model", "init-ai-md", "ai-plugins"]]
		}
	};
`;

it.each([true, false])(
	"真实 commitlint 解析标题并逐条校验类型与范围，预期放行 %s",
	(allowed) => {
		const batch = examples.filter((example) => example.allowed === allowed);
		const cwd = mkdtempSync(join(tmpdir(), "commitlint-headers-"));
		const env = {
			...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key))),
			GIT_CONFIG_GLOBAL: join(cwd, "empty.gitconfig"),
			GIT_CONFIG_NOSYSTEM: "1",
		};
		try {
			// 仅在隔离仓批量导入合成标题，不触发提交钩子或使用实际仓库的索引。
			writeFileSync(env.GIT_CONFIG_GLOBAL, "");
			execFileSync("git", ["init", "-q", "--template=", "-b", "sample"], { cwd, env });
			const input = batch
				.map(({ header }) =>
					[
						"commit refs/heads/sample",
						"committer Test <test@example.invalid> 1700000000 +0000",
						"data " + Buffer.byteLength(header),
						header,
						"",
						"",
					].join("\n"),
				)
				.join("");
			execFileSync("git", ["fast-import", "--quiet"], { cwd, env, input });
			writeFileSync(join(cwd, "commitlint.config.cjs"), config);
			writeFileSync(
				join(cwd, "format.cjs"),
				`
			const fields = new Map();
			module.exports = ({results}) => JSON.stringify(results.map(({input, valid}) =>
				({...fields.get(input), allowed: valid})));
			module.exports.fields = fields;
		`,
			);
			const result = spawnSync(process.execPath, [cli, "--strict", "--to", "HEAD", "--format", "./format.cjs"], {
				cwd,
				env,
				encoding: "utf8",
			});
			expect(result.status, result.stderr || result.stdout).toBe(allowed ? 0 : 3);
			expect(JSON.parse(result.stdout)).toEqual(batch.toReversed());
		} finally {
			rmSync(cwd, { recursive: true, force: true });
		}
	},
	15000,
);
