import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { resolveConfig } from "prettier";
import ts from "typescript";

const skillRoot = new URL("../../ai-plugins/common-tools/skills/init-vscode/", import.meta.url);
const script = fileURLToPath(new URL("scripts/init-vscode.mjs", skillRoot));
const evaluation = new URL("evals/evals.json", skillRoot);
const settings = ".vscode/settings.json";
const extensions = ".vscode/extensions.json";
const oldTodo = "Gruntfuggly.todo-tree";
const newTodo = "FanaticPythoner.better-todo-tree";

function workspace(t, files = {}) {
	const root = mkdtempSync(join(tmpdir(), "init-vscode-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	if (Object.keys(files).some((name) => name.startsWith(".vscode/"))) {
		mkdirSync(join(root, ".vscode"));
	}
	for (const [name, fixture] of Object.entries(files)) {
		copyFileSync(new URL(`fixtures/${fixture}`, evaluation), join(root, name));
	}
	return root;
}

function run(root, command, { expectedExit = 0, keepLegacy = false, nestingOnly = false } = {}) {
	const args = [script, command, "--target", root];
	if (keepLegacy) {
		args.push("--keep-legacy");
	}
	if (nestingOnly) {
		args.push("--nesting-only");
	}
	const { status, stdout, stderr, error } = spawnSync(process.execPath, args, {
		cwd: tmpdir(),
		encoding: "utf8",
		timeout: 10_000,
	});
	assert.ifError(error);
	assert.equal(status, expectedExit, `${command}\n${stdout}\n${stderr}`);
	return JSON.parse(stdout);
}

function read(root, name) {
	return readFileSync(join(root, name), "utf8");
}

function parse(root, name) {
	const { config, error } = ts.parseConfigFileTextToJson(name, read(root, name));
	assert.ifError(error && new Error(ts.flattenDiagnosticMessageText(error.messageText, "\n")));
	return config;
}

test("内置评测含 21 个用例，附件从 evals.json 所在目录解析", () => {
	const { skill_name, evals } = JSON.parse(readFileSync(evaluation, "utf8"));
	assert.equal(skill_name, "init-vscode");
	assert.equal(evals.length, 21);
	assert.equal(new Set(evals.map(({ id }) => id)).size, evals.length);
	assert.equal(new Set(evals.map(({ name }) => name)).size, evals.length);
	for (const item of evals) {
		assert.ok(Number.isInteger(item.id));
		assert.match(item.name, /^[a-z0-9]+(?:-[a-z0-9]+)+$/);
		assert.match(item.prompt, /\p{Script=Han}/u);
		assert.match(item.expected_output, /\p{Script=Han}/u);
		assert.ok(item.expectations.length > 0 && item.expectations.every((entry) => typeof entry === "string"));
		assert.ok(Array.isArray(item.files));
		for (const file of item.files) {
			assert.match(file, /^fixtures\/[^/]+$/);
			assert.ok(statSync(new URL(file, evaluation)).isFile());
		}
	}
});

test("check、plan 和有差异的 verify 只读，apply 初始化，verify 静态通过", (t) => {
	const root = workspace(t);
	for (const command of ["check", "plan"]) {
		assert.deepEqual(run(root, command).changed.sort(), [extensions, settings].sort());
		assert.equal(existsSync(join(root, ".vscode")), false);
	}
	assert.equal(run(root, "verify", { expectedExit: 1 }).status, "drift");
	assert.equal(existsSync(join(root, ".vscode")), false);

	assert.equal(run(root, "apply").status, "applied");
	const result = parse(root, settings);
	assert.equal(result["files.eol"], "\n");
	for (const key of ["files.exclude", "files.watcherExclude", "search.exclude"]) {
		assert.ok(Object.keys(result[key]).length > 0, key);
	}
	assert.ok(parse(root, extensions).recommendations.includes(newTodo));
	assert.equal(run(root, "verify").status, "clean");
});

test("合并保留 JSONC 注释、用户值、扩展附加字段，重复执行保持逐字节一致", async (t) => {
	const root = workspace(t, {
		[settings]: "user-settings.jsonc",
		[extensions]: "user-extensions.jsonc",
		".prettierrc.json": "prettier-config.json",
	});
	const prettierBefore = read(root, ".prettierrc.json");
	assert.equal(run(root, "apply").status, "applied");

	const configured = parse(root, settings);
	assert.equal(configured["editor.fontSize"], 17);
	assert.equal(configured["terminal.integrated.cwd"], "${workspaceFolder}/apps");
	assert.equal(configured["files.exclude"]["**/dist"], false);
	assert.equal(configured["files.exclude"]["**/scratch"], true);
	assert.equal(configured["files.associations"]["*.draft"], "markdown");
	assert.match(read(root, settings), /\/\/ 保留团队自行选择的字体大小与项目关联/);

	const recommended = parse(root, extensions);
	assert.equal(recommended.recommendations.filter((id) => id === "sample.team-tools").length, 1);
	assert.equal(recommended.unwantedRecommendations.filter((id) => id === "sample.retired-tools").length, 1);
	assert.deepEqual(recommended["x-team-metadata"], { keep: true });
	assert.match(read(root, extensions), /\/\/ 团队自有工具/);
	assert.equal(read(root, ".prettierrc.json"), prettierBefore);
	for (const file of [settings, extensions]) {
		const prettier = await resolveConfig(join(root, file));
		assert.equal(prettier.parser, "jsonc");
		assert.equal(prettier.trailingComma, "none");
		assert.equal(prettier.printWidth, 96);
	}

	const before = [read(root, settings), read(root, extensions)];
	assert.equal(run(root, "apply").status, "clean");
	assert.deepEqual([read(root, settings), read(root, extensions)], before);
	assert.equal(run(root, "verify").status, "clean");
});

test("任一文件 JSONC 损坏时，应用不会写入另一份配置", (t) => {
	for (const broken of [settings, extensions]) {
		const root = workspace(t, { [broken]: "invalid-settings.txt" });
		const before = read(root, broken);
		const result = run(root, "apply", { expectedExit: 1 });
		assert.ok(["blocked", "error"].includes(result.status));
		assert.equal(read(root, broken), before);
		const other = broken === settings ? extensions : settings;
		assert.equal(existsSync(join(root, other)), false);
	}
});

test("固定策略键、补入监视选项及默认 tsdk，同时保留更大的内存上限", (t) => {
	const root = workspace(t, { [settings]: "policy-settings.jsonc" });
	run(root, "apply");
	const configured = parse(root, settings);
	assert.equal(configured["files.eol"], "\n");
	assert.deepEqual(configured["vue.server.includeLanguages"], ["vue"]);
	assert.equal(configured["search.indexing.maxFileSize"], 1048576);
	assert.equal(configured["typescript.disableAutomaticTypeAcquisition"], true);
	assert.equal(configured["typescript.tsserver.maxTsServerMemory"], 4096);
	assert.equal(configured["typescript.tsdk"], "node_modules/typescript/lib");
	assert.equal(configured["typescript.tsserver.watchOptions"].watchDirectory, "useFsEvents");
	assert.equal(configured["typescript.tsserver.watchOptions"].fallbackPolling, "dynamicPriority");
	assert.equal(configured["typescript.tsserver.watchOptions"].watchFile, "useFsEvents");
	assert.deepEqual(configured["typescript.tsserver.watchOptions"].excludeDirectories, ["**/scratch"]);

	const larger = workspace(t);
	mkdirSync(join(larger, ".vscode"));
	writeFileSync(join(larger, settings), JSON.stringify({ "typescript.tsserver.maxTsServerMemory": 8192 }));
	run(larger, "apply");
	assert.equal(parse(larger, settings)["typescript.tsserver.maxTsServerMemory"], 8192);
});

test("Todo 替代迁移只操作活动键，静态通过后 GUI 仍待验", (t) => {
	const root = workspace(t, {
		[settings]: "legacy-settings.jsonc",
		[extensions]: "legacy-extensions.jsonc",
	});
	assert.equal(run(root, "apply").status, "applied");
	const configured = parse(root, settings);
	assert.deepEqual(configured["better-todo-tree.general.tags"], ["TODO", "FIXME"]);
	assert.equal(configured["editor.fontSize"], 17);
	for (const prefix of ["todo-tree", "better-todo-tree"]) {
		for (const key of ["general.statusBar", "regex.subTagRegex"]) {
			assert.equal(Object.hasOwn(configured, `${prefix}.${key}`), false);
		}
	}
	assert.equal(Object.hasOwn(configured, "todo-tree.general.tags"), false);
	assert.match(read(root, settings), /\/\/ "todo-tree.general.statusBar": "tags"/);
	assert.match(read(root, settings), /\/\/ "todo-tree.regex.subTagRegex": "\["/);

	const recommended = parse(root, extensions);
	assert.ok(recommended.recommendations.includes(newTodo));
	assert.ok(recommended.recommendations.includes("sample.team-tools"));
	assert.ok(!recommended.recommendations.includes(oldTodo));
	assert.ok(recommended.unwantedRecommendations.includes(oldTodo));
	assert.ok(recommended.unwantedRecommendations.includes("sample.retired-tools"));

	const verified = run(root, "verify");
	assert.equal(verified.status, "clean");
	assert.equal(verified.guiRuntime, "pending");
});

test("活动 subTagRegex 无效会阻断整个迁移", (t) => {
	const root = workspace(t, {
		[settings]: "invalid-regex-settings.jsonc",
		[extensions]: "legacy-extensions.jsonc",
	});
	const before = [read(root, settings), read(root, extensions)];
	const result = run(root, "apply", { expectedExit: 1 });
	assert.equal(result.status, "blocked");
	assert.match(JSON.stringify(result), /subTagRegex/);
	assert.deepEqual([read(root, settings), read(root, extensions)], before);
});

test("显式保留旧 Todo 时，保留旧推荐和活动设置", (t) => {
	const root = workspace(t, {
		[settings]: "legacy-settings.jsonc",
		[extensions]: "legacy-extensions.jsonc",
	});
	run(root, "apply", { keepLegacy: true });
	const recommended = parse(root, extensions);
	assert.ok(recommended.recommendations.includes(oldTodo));
	assert.ok(!recommended.unwantedRecommendations.includes(oldTodo));
	assert.deepEqual(parse(root, settings)["todo-tree.general.tags"], ["TODO", "FIXME"]);
	assert.equal(run(root, "verify", { keepLegacy: true }).guiRuntime, "pending");
});

test("迁移示例用根配置处理高频提示词，关闭 Prettier 并保留用户的自动保存偏好", () => {
	const guide = readFileSync(new URL("reference/workspace.md", skillRoot), "utf8");
	const example = guide.split("## Oxfmt 与 rumdl")[1].split("```jsonc")[1].split("```")[0];
	const { config, error } = ts.parseConfigFileTextToJson("settings.json", example);
	assert.equal(error, undefined);
	assert.equal(config["prettier.enable"], false);
	assert.equal(config["editor.formatOnSave"], true);
	for (const language of ["markdown", "prompt", "skill"]) {
		assert.equal(config[`[${language}]`]["editor.defaultFormatter"], "oxc.oxc-vscode");
	}
	assert.equal(config["rumdl.fixOnSave"], false);
	assert.equal(config["editor.codeActionsOnSave"]["source.fixAll.rumdl"], "explicit");
	assert.equal(config["oxc.path.oxfmt"], "./node_modules/oxfmt/bin/oxfmt");
	assert.equal(String(config["oxc.path.oxfmt"]).includes("${workspaceFolder}"), false);
	for (const key of ["files.autoSave", "oxc.fmt.configPath", "rumdl.configPath"]) {
		assert.ok(!(key in config), key);
	}
});

test("已有 Oxfmt 工作区增量折叠配置，保留自定义模式和注释，不重新建议 ESLint 或 Prettier", (t) => {
	const root = workspace(t);
	mkdirSync(join(root, ".vscode"));
	writeFileSync(
		join(root, settings),
		`{
		"eslint.enable": false,
		"explorer.fileNesting.patterns": {
			// 自定义
			"package.json": "foo.*, lychee.toml, .oxfmtrc.json"
		}
	}`,
	);
	writeFileSync(join(root, ".oxfmtrc.json"), "{}");
	writeFileSync(join(root, ".rumdl.toml"), '[global]\nenable = ["MD089"]');
	assert.equal(run(root, "plan").status, "planned");
	assert.ok(!existsSync(join(root, extensions)));
	run(root, "apply");
	assert.equal(
		parse(root, settings)["explorer.fileNesting.patterns"]["package.json"],
		"foo.*, lychee.toml, .oxfmtrc.json,.rumdl.toml",
	);
	assert.match(read(root, settings), /自定义/);
	const ids = parse(root, extensions).recommendations;
	assert.ok(ids.includes("oxc.oxc-vscode") && ids.includes("rvben.rumdl"));
	assert.ok(!ids.includes("dbaeumer.vscode-eslint") && !ids.includes("esbenp.prettier-vscode"));
	assert.equal(parse(root, settings)["prettier.enable"], false);
	assert.equal(parse(root, settings)["editor.defaultFormatter"], "oxc.oxc-vscode");
	assert.equal(parse(root, settings)["[markdown]"]["editor.defaultFormatter"], "oxc.oxc-vscode");
	assert.equal(run(root, "verify").status, "clean");
	assert.equal(run(root, "apply").status, "clean");
});

test("仅移除精确匹配的旧嵌套模板，保留其他用户自定义规则", (t) => {
	const root = workspace(t, { [settings]: "nesting-settings.jsonc" });
	run(root, "apply");
	const patterns = parse(root, settings)["explorer.fileNesting.patterns"];
	assert.equal(Object.hasOwn(patterns, "CLAUDE.md"), false);
	assert.equal(patterns["AGENTS.md"], "DECISIONS.md");
	assert.equal(patterns["*.ts"], "${capture}.test.ts");
	assert.equal(patterns["package.json"], "lychee.toml,.oxfmtrc.json,.rumdl.toml");

	const custom = workspace(t);
	mkdirSync(join(custom, ".vscode"));
	writeFileSync(
		join(custom, settings),
		JSON.stringify({ "explorer.fileNesting.patterns": { "CLAUDE.md": "TEAM.md" } }),
	);
	run(custom, "apply");
	assert.equal(parse(custom, settings)["explorer.fileNesting.patterns"]["CLAUDE.md"], "TEAM.md");
});

test("预览仅披露变动键与扩展差异，不写文件或泄露原值", (t) => {
	const root = workspace(t);
	mkdirSync(join(root, ".vscode"));
	const original = JSON.stringify({ "editor.fontFamily": "private-font", "files.eol": "auto" });
	writeFileSync(join(root, settings), original);
	writeFileSync(join(root, extensions), JSON.stringify({ recommendations: [oldTodo] }));
	const plan = run(root, "plan");
	assert.ok(plan.preview.updatedSettings.includes("files.eol"));
	assert.ok(plan.preview.recommendations.removed.includes(oldTodo));
	assert.ok(plan.preview.recommendations.added.includes(newTodo));
	assert.equal(JSON.stringify(plan).includes("private-font"), false);
	assert.equal(read(root, settings), original);
});

test("Vite+ 工作区写入项目 oxfmt 相对路径，保留有效自定义并纠正工作区变量", (t) => {
	const root = workspace(t);
	mkdirSync(join(root, ".vscode"));
	writeFileSync(
		join(root, "package.json"),
		JSON.stringify({
			devDependencies: { "vite-plus": "0.1.0", oxfmt: "0.82.0" },
			scripts: { format: "vp fmt --write" },
		}),
	);
	writeFileSync(join(root, ".oxfmtrc.json"), "{}");
	writeFileSync(join(root, ".rumdl.toml"), '[global]\nenable = ["MD089"]');
	writeFileSync(join(root, settings), "{}\n");
	run(root, "apply");
	const configured = parse(root, settings);
	assert.equal(configured["oxc.path.oxfmt"], "./node_modules/oxfmt/bin/oxfmt");
	assert.equal(configured["prettier.enable"], false);
	assert.equal(configured["rumdl.fixOnSave"], false);
	assert.match(JSON.stringify(run(root, "plan")), /未发现项目 node_modules\/oxfmt\/bin\/oxfmt/);

	mkdirSync(join(root, "node_modules/oxfmt/bin"), { recursive: true });
	writeFileSync(join(root, "node_modules/oxfmt/bin/oxfmt"), "#!/usr/bin/env node\n");
	assert.match(JSON.stringify(run(root, "plan")), /已发现项目真实二进制 node_modules\/oxfmt\/bin\/oxfmt/);

	const custom = workspace(t);
	mkdirSync(join(custom, ".vscode"));
	writeFileSync(join(custom, "package.json"), JSON.stringify({ scripts: { format: "vp fmt" } }));
	writeFileSync(join(custom, ".oxfmtrc.json"), "{}");
	writeFileSync(
		join(custom, settings),
		JSON.stringify({ "oxc.path.oxfmt": "./tools/custom-oxfmt", "editor.formatOnSave": false }),
	);
	run(custom, "apply");
	assert.equal(parse(custom, settings)["oxc.path.oxfmt"], "./tools/custom-oxfmt");
	assert.equal(parse(custom, settings)["editor.formatOnSave"], false);
	const customPath = "${workspaceFolder}/tools/custom-oxfmt";
	writeFileSync(join(custom, settings), JSON.stringify({ "oxc.path.oxfmt": customPath }));
	run(custom, "apply");
	assert.equal(parse(custom, settings)["oxc.path.oxfmt"], customPath);

	const variable = workspace(t);
	mkdirSync(join(variable, ".vscode"));
	writeFileSync(join(variable, "package.json"), JSON.stringify({ devDependencies: { "vite-plus": "0.1.0" } }));
	writeFileSync(join(variable, ".oxfmtrc.json"), "{}");
	writeFileSync(
		join(variable, settings),
		JSON.stringify({ "oxc.path.oxfmt": "${workspaceFolder}/node_modules/oxfmt/bin/oxfmt" }),
	);
	run(variable, "apply");
	assert.equal(parse(variable, settings)["oxc.path.oxfmt"], "./node_modules/oxfmt/bin/oxfmt");
});

test("只折叠时追加 nesting-only，不写入 Oxfmt 保存键", (t) => {
	const root = workspace(t);
	mkdirSync(join(root, ".vscode"));
	writeFileSync(
		join(root, settings),
		`{
		"explorer.fileNesting.patterns": {
			"package.json": "foo.*, lychee.toml, .oxfmtrc.json"
		}
	}`,
	);
	writeFileSync(join(root, ".oxfmtrc.json"), "{}");
	writeFileSync(join(root, ".rumdl.toml"), '[global]\nenable = ["MD089"]');
	run(root, "apply", { nestingOnly: true });
	const configured = parse(root, settings);
	assert.equal(
		configured["explorer.fileNesting.patterns"]["package.json"],
		"foo.*, lychee.toml, .oxfmtrc.json,.rumdl.toml",
	);
	assert.equal("prettier.enable" in configured, false);
	assert.equal("editor.defaultFormatter" in configured, false);
	assert.equal("oxc.path.oxfmt" in configured, false);
	assert.equal(run(root, "verify", { nestingOnly: true }).status, "clean");
});

test("非 Vite+ 的 Oxfmt 工作区不强制写入 oxc.path.oxfmt", (t) => {
	const root = workspace(t);
	mkdirSync(join(root, ".vscode"));
	writeFileSync(join(root, "package.json"), JSON.stringify({ devDependencies: { oxfmt: "0.82.0" } }));
	writeFileSync(join(root, ".oxfmtrc.json"), "{}");
	writeFileSync(join(root, settings), "{}\n");
	run(root, "apply");
	assert.equal("oxc.path.oxfmt" in parse(root, settings), false);
	assert.equal(parse(root, settings)["prettier.enable"], false);
});

test("Vite+ 验收说明要求真实二进制、日志和显式保存，且不新增规则副本", () => {
	const skill = readFileSync(new URL("SKILL.md", skillRoot), "utf8");
	const guide = readFileSync(new URL("reference/workspace.md", skillRoot), "utf8");
	for (const source of [skill, guide]) {
		assert.match(source, /Vite\+/);
		assert.match(source, /\.\/node_modules\/oxfmt\/bin\/oxfmt/);
		assert.match(source, /workspaceFolder|工作区变量/);
		assert.match(source, /显式保存/);
	}
	assert.match(guide, /Using server binary at/);
	assert.match(skill, /不新增规则副本/);
	assert.match(skill, /--nesting-only/);
});
