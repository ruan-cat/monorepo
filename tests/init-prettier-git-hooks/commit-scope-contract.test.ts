import { spawnSync } from "node:child_process";
import {
	chmodSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import hooks from "../../simple-git-hooks.mjs";

const repo = resolve(import.meta.dirname, "../..");
const require = createRequire(import.meta.url);
const packageName = "@ruan-cat/commitlint-config";
const installed = join(repo, "node_modules", packageName);
const manifest = JSON.parse(readFileSync(join(installed, "package.json"), "utf8"));
const cli = join(installed, manifest.bin[packageName]);
const commitlint = require.resolve("commitlint/cli.js");
const logPlugin = require.resolve("@ruan-cat/release-toolkit/plugins/changelog-with-changelogen");
const skills = "ai-plugins/common-tools/skills";
const entries = ["git-commit", "use-other-model"].map((name) => ({ name, entry: `${skills}/${name}/SKILL.md` }));
const registry = "ai-plugins/skill-registry.json";
const testFile = "tests/git-commit/inspect.test.mjs";
const config = "./commitlint.config.cjs";
const legacyConfig = "./legacy.commitlint.config.cjs";
const sourceConfig = readFileSync(join(repo, config), "utf8");
const distributedConfig = sourceConfig;
const explicitRegistryConfig = sourceConfig.includes(`registry: "${registry}"`)
	? sourceConfig
	: sourceConfig.replace("root: __dirname,", `root: __dirname,\n\t\tregistry: "${registry}",`);
const yaml = createRequire(require.resolve(packageName))("js-yaml");
const workflow = yaml.load(readFileSync(join(repo, ".github/workflows/cloud-pr-prettier.yml"), "utf8"));
const steps: { id?: string; run?: string; env?: Record<string, string> }[] = workflow.jobs["format-pr"].steps;

let cwd: string;
let env: NodeJS.ProcessEnv;

function write(path: string, content: string) {
	const file = join(cwd, path);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, content);
}

function run(command: string, args: string[], success = true) {
	const result = spawnSync(command, args, { cwd, env, encoding: "utf8", timeout: 15_000, windowsHide: true });
	if (result.error) throw result.error;
	const diagnostic = result.stderr + result.stdout;
	if (success) expect(result.status, diagnostic).toBe(0);
	else expect(result.status, diagnostic).toBeGreaterThan(0);
	return success ? result.stdout.trim() : diagnostic;
}

const git = (...args: string[]) => run("git", args);
const node = (...args: string[]) => run(process.execPath, args);

beforeEach(() => {
	cwd = realpathSync(mkdtempSync(join(tmpdir(), "skill commit contract-")));
	env = {
		...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(GIT_|PATH$)/i.test(key))),
		PATH: join(repo, "node_modules/.bin") + delimiter + process.env.PATH,
		GIT_CONFIG_GLOBAL: join(cwd, "empty.gitconfig"),
		GIT_CONFIG_NOSYSTEM: "1",
	};
	write("empty.gitconfig", "");
	git("init", "--quiet", "--template=");
	git("config", "user.email", "test@example.invalid");
	git("config", "user.name", "Test");
	mkdirSync(join(cwd, "node_modules/@ruan-cat"), { recursive: true });
	symlinkSync(realpathSync(installed), join(cwd, "node_modules", packageName), "junction");
	write(config, distributedConfig);
	write(legacyConfig, explicitRegistryConfig);
	write("package.json", '{"private":true}');
	write("pnpm-workspace.yaml", 'packages: ["packages/*"]\nverifyDepsBeforeRun: false\n');
	write("packages/git-commit/package.json", '{"name":"@example/git-commit"}');
	for (const { name, entry } of entries) write(entry, `---\nname: ${name}\n---\n`);
	write(".agents/skills/local-sample/SKILL.md", "---\nname: local-sample\n---\n");
	git("add", "--", "package.json", "pnpm-workspace.yaml", "packages", "ai-plugins", ".agents");
	git("commit", "--quiet", "-m", "chore: 初始化隔离仓");
});

afterEach(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));

test("同一份临时索引下，交互、范围查询、委托、提交校验、钩子和日志消费一致", () => {
	write("notes.md", "留在默认索引");
	git("add", "--", "notes.md");
	const index = join(cwd, ".git", "contract-index");
	env.GIT_INDEX_FILE = index;
	git("read-tree", "HEAD");
	write(testFile, "测试变更");
	git("add", "--", testFile);
	write(`${skills}/use-other-model/SKILL.md`, "未暂存");
	const staged = git("write-tree");
	const result = JSON.parse(node(cli, "scopes", "--json", "--config", config, "--staged"));
	expect(result.matchedFiles).toEqual([{ path: testFile, source: "test", scopes: ["git-commit"] }]);
	expect(result.recommended).toEqual(["git-commit"]);
	expect(result.sources["git-commit"]).toEqual(expect.arrayContaining(["package", "distributed"]));
	expect(result.allowed.filter((name: string) => name === "git-commit")).toHaveLength(1);
	expect(result.allowed).toEqual(
		expect.arrayContaining(["local-sample", "docs", "format", "hooks", "skills", "ai-plugins"]),
	);
	const prompt = JSON.parse(
		node(
			"-e",
			`
		const { prompt, rules } = require("./commitlint.config.cjs");
		console.log(JSON.stringify({
			values: prompt.scopes.map(item => item.value), selected: prompt.defaultScope, allowed: rules["scope-enum"][2]
		}));
	`,
		),
	);
	expect(prompt).toEqual({ values: result.allowed, selected: "git-commit", allowed: result.allowed });
	const legacyIndex = join(cwd, ".git", "legacy-index");
	const primaryIndex = env.GIT_INDEX_FILE;
	env.GIT_INDEX_FILE = legacyIndex;
	git("read-tree", "HEAD");
	write(
		registry,
		JSON.stringify({
			schemaVersion: "1",
			roots: [skills, "ai-plugins/dev-skills/skills", "ai-plugins/low-frequency-skill/skills"],
			skills: entries,
		}),
	);
	git("add", "--", registry);
	const legacyResult = JSON.parse(node(cli, "scopes", "--json", "--config", legacyConfig, "--staged"));
	expect(legacyResult.sources["git-commit"]).toEqual(expect.arrayContaining(["package", "registry"]));
	env.GIT_INDEX_FILE = primaryIndex;

	const template = readFileSync(join(repo, skills, "use-other-model/references/context-packet-template.md"), "utf8");
	const example = template.split("## Git 提交类附加字段")[1].match(/```json\s+([\s\S]*?)```/);
	const packet = JSON.parse(example![1]);
	write("packet.json", JSON.stringify(packet));
	const inspect = join(repo, skills, "git-commit/scripts/inspect.mjs");
	const report = JSON.parse(
		node(
			inspect,
			"--target",
			cwd,
			"--plan",
			"packet.json",
			"--group",
			"1",
			"--index-file",
			index,
			"--expect-head",
			git("rev-parse", "HEAD"),
		),
	);
	const group = packet.git_commit_plan.groups[0];
	expect(report.commitScopes).toEqual(result.recommended);
	expect(group.commitScopes).toEqual(result.recommended);
	const header = `${group.emoji} ${group.type}(${group.commitScopes.join(",")}): ${group.summary}`;

	write(".git/hooks/commit-msg", `#!/bin/sh\n${hooks["commit-msg"]}\n`);
	chmodSync(join(cwd, ".git/hooks/commit-msg"), 0o755);
	const message = "提交 消息.txt";
	for (const title of [header, header.replace("(git-commit)", "(use-other-model)")]) {
		write(message, title + "\n");
		const valid = title === header;
		const lint = run(process.execPath, [commitlint, "--edit", message, "--strict"], valid);
		const hook = run("git", ["hook", "run", "commit-msg", "--", message], valid);
		if (!valid) {
			expect(lint).toContain("git-commit");
			expect(hook).toContain("git-commit");
		}
	}
	expect(git("write-tree")).toBe(staged);
	const hash = git("commit-tree", staged, "-p", "HEAD", "-m", header);
	const line = node(
		"-e",
		`
		const {changelogFunctions} = require(${JSON.stringify(logPlugin)});
		changelogFunctions.getReleaseLine({ id: "test", summary: "不应回退", releases: [], commit: process.argv[1] },
			"patch", { repo: "example/project" }).then(line => console.log(line));
	`,
		hash,
	);
	const short = git("rev-parse", "--short", hash);
	expect(line).toContain(
		`- 🧪 **test**(git-commit): ${group.summary} ([${short}](https://github.com/example/project/commit/${short}))`,
	);
	delete env.GIT_INDEX_FILE;
	expect(git("diff", "--cached", "--name-only")).toBe("notes.md");
}, 30_000);

// 只运行工作流中读取本地 Git 的两个步骤，提交和推送步骤均不执行。
function workflowOutput(id: "gate" | "title", success = true) {
	const step = steps.find((item) => item.id === id);
	expect(step?.run).toBeTruthy();
	env.PR_NUMBER = "42";
	env.GITHUB_OUTPUT = "output.txt";
	write("output.txt", "");
	run("bash", ["-euo", "pipefail", "-c", step!.run!], success);
	return readFileSync(join(cwd, "output.txt"), "utf8").trim();
}

test("云端格式化读取实际暂存项，单款去重、多款聚合、非技能保留旧标题，查询失败中止", () => {
	const commit = steps.find((step) => step.run?.includes("git commit -m"));
	expect(commit?.env?.SUBJECT).toBe("${{ steps.title.outputs.subject }}");
	expect(commit?.run).toContain('git commit -m "$SUBJECT"');
	write("README.md", "普通文件");
	git("add", "--", "README.md");
	expect(workflowOutput("title")).toBe("subject=🌈 style: 自动格式化 PR #42 改动");
	write(testFile, "仅改一款技能的测试");
	git("add", "--", testFile);
	expect(workflowOutput("title")).toBe("subject=🌈 style(git-commit): 自动格式化 PR #42 改动");
	write(`${skills}/git-commit/README.md`, "同一款技能");
	git("add", "--", skills);
	expect(workflowOutput("title")).toBe("subject=🌈 style(git-commit): 自动格式化 PR #42 改动");
	write(".agents/skills/local-sample/README.md", "另一款技能");
	git("add", "--", ".agents");
	expect(workflowOutput("title")).toBe("subject=🌈 style(skills): 自动格式化 PR #42 改动");
	write(config, explicitRegistryConfig);
	write(registry, "损坏的登记");
	git("add", "--", registry);
	expect(workflowOutput("title", false)).toBe("");
}, 20_000);

test("仅机器人和同一 PR 的精确新旧格式化标题能跳过写回", () => {
	const bot = "github-actions[bot]";
	const old = "🌈 style: 自动格式化 PR #42 改动";
	const single = "🌈 style(git-commit): 自动格式化 PR #42 改动";
	for (const [author, subject, skip] of [
		[bot, old, true],
		[bot, single, true],
		[bot, "🌈 style(skills): 自动格式化 PR #42 改动", true],
		["Test", single, false],
		[bot, old + " 追加", false],
		[bot, single.replace("#42", "#43"), false],
		[bot, old.replace("#42", "#abc"), false],
	] as const) {
		git("-c", `user.name=${author}`, "commit", "--allow-empty", "--quiet", "-m", subject);
		expect(workflowOutput("gate")).toBe(`skip=${skip}`);
	}
}, 15_000);
