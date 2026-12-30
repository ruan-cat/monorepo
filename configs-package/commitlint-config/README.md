# commitlint.config.cjs 配置

<!-- automd:badges color="yellow" name="@ruan-cat/commitlint-config" -->

[![npm version](https://img.shields.io/npm/v/@ruan-cat/commitlint-config?color=yellow)](https://npmjs.com/package/@ruan-cat/commitlint-config)
[![npm downloads](https://img.shields.io/npm/dm/@ruan-cat/commitlint-config?color=yellow)](https://npm.chart.dev/@ruan-cat/commitlint-config)

<!-- /automd -->

阮喵喵自用的 `commitlint.config.cjs` 的配置，是一个 `cjs` 的包。

## 功能

- 🚀 **一键初始化**：提供 CLI 命令，快速初始化项目的 `commitlint` 配置
- 📦 **自动识别包**：根据 `pnpm-workspace.yaml` 自动识别 monorepo 项目内的全部包。如果根目录不存在 `pnpm-workspace.yaml` 文件，则不会扫描整个工作区。
- 🎯 **自定义提交域**：用户可以自定义提交域，满足不同项目需求
- [按项目启用技能范围](#按项目启用技能范围) 后，可在提交前查询建议值，并按暂存文件校验技能原名。

### 自动识别包功能

根据提交内容的路径，组装出提交范围。如下图所示：

![2025-09-14-15-26-38](https://s2.loli.net/2025/09/14/9bYhej5cNnBPzdA.png)

### 智能 Glob 匹配功能

除了基础的包路径匹配，还支持基于 glob 模式的智能范围匹配：

- **叠加匹配**：保留原有的包路径匹配，同时根据文件路径匹配预定义的范围模式
- **多范围支持**：一个文件可以同时匹配多个范围，如 `turbo.json` 文件会同时匹配 `config` 和 `turbo` 范围
- **预设模式**：内置常用文件的匹配模式，如配置文件、提示词文件、路由文件等

示例：

- `configs-package/commitlint-config/prompts/test.md` → `commitlint-config` + `prompt`
- `packages/utils/turbo.json` → `utils` + `config` + `turbo`

## 安装

<!-- automd:pm-install name="@ruan-cat/commitlint-config" dev -->

```sh
# ✨ Auto-detect
npx nypm install -D @ruan-cat/commitlint-config

# npm
npm install -D @ruan-cat/commitlint-config

# yarn
yarn add -D @ruan-cat/commitlint-config

# pnpm
pnpm add -D @ruan-cat/commitlint-config

# bun
bun install -D @ruan-cat/commitlint-config

# deno
deno install --dev npm:@ruan-cat/commitlint-config
```

<!-- /automd -->

### 安装对等依赖

本库应当作为开发环境依赖。其中，`commitizen` 和 `cz-git` 为本包的**必需对等依赖**，需要同时安装：

```sh
# pnpm（推荐）
pnpm add -D @ruan-cat/commitlint-config commitizen cz-git

# npm
npm install -D @ruan-cat/commitlint-config commitizen cz-git

# yarn
yarn add -D @ruan-cat/commitlint-config commitizen cz-git
```

## 侧重点

本包为 Commitizen 和 cz-git 提供交互候选，为 Commitlint 提供提交校验。自 5.1.0 起，启用 `skillScopes` 的项目还可以通过 `scopes --json` 让脚本和 Agent 查询同一套范围规则。

## 快速初始化

**推荐使用方式**：无需手动安装，直接使用一行命令快速初始化配置文件：

> 尽管可以通过命令行的方式初始化配置，但是在具体项目应用时，还是应该安装好上述依赖。

```bash
# 使用 pnpm
pnpm dlx @ruan-cat/commitlint-config init

# 或使用 npm
npx @ruan-cat/commitlint-config init
```

该命令会自动在当前目录创建：

- `.czrc` - `commitizen` 配置文件
- `commitlint.config.cjs` - `commitlint` 配置文件

### 命令选项

```bash
# 基本用法
pnpm dlx @ruan-cat/commitlint-config init

# 强制覆盖已存在的文件（跳过警告提示）
pnpm dlx @ruan-cat/commitlint-config init --force
pnpm dlx @ruan-cat/commitlint-config init -f

# 查看帮助信息
pnpm dlx @ruan-cat/commitlint-config --help
pnpm dlx @ruan-cat/commitlint-config init --help

# 查看版本号
pnpm dlx @ruan-cat/commitlint-config --version
```

**选项说明：**

- `-f, --force` - 强制覆盖已存在的文件，跳过覆盖警告提示

> **注意**：如果目录中已存在同名配置文件，默认会显示警告信息。使用 `--force` 选项可以跳过警告直接覆盖。

## 使用方式

### 最简使用

直接导入默认的配置即可。

```js
// commitlint.config.cjs
/** @type {import('cz-git').UserConfig} */
module.exports = require("@ruan-cat/commitlint-config").default;
```

### 可拓展配置

可以使用 `getUserConfig` 函数来拓展配置。

<!-- automd:file src="./templates/commitlint.config.cjs" code -->

```cjs [commitlint.config.cjs]
// commitlint.config.cjs
/** @type {import('cz-git').UserConfig} */
module.exports = require("@ruan-cat/commitlint-config").getUserConfig({
	config: {
		// 推荐不打印提交范围
		isPrintScopes: false,
	},
});
```

<!-- /automd -->

### 类型标注

可以使用 `ScopesItemWithDesc` 类型来标注配置数组。

```js
// commitlint.config.cjs
// @ts-check
/**
 * @type { import("@ruan-cat/commitlint-config").ScopesItemWithDesc[] }
 */
const userScopes = [
	{ code: "process", value: "流程应用管理", desc: "流程应用管理" },
	{ code: "personal", value: "个人设置", desc: "个人设置" },
];
/** @type {import('cz-git').UserConfig} */
module.exports = require("@ruan-cat/commitlint-config").getUserConfig({
	userScopes,
	config: {
		isPrintScopes: false,
	},
});
```

### 按项目启用技能范围

普通单包项目可以在根目录的 `commitlint.config.cjs` 中启用项目内的技能范围。已有配置时，把 `skillScopes` 加到现有 `getUserConfig(...)` 的参数里，保留 `userScopes` 等自定义项。默认导出和 `init` 模板继续使用旧规则。

#### 普通单包项目

如果技能位于 `.agents/skills/`，使用 `true` 即可。

```cjs
module.exports = require("@ruan-cat/commitlint-config").getUserConfig({
	skillScopes: true,
});
```

从项目根运行命令。默认本地技能根是 `['.agents/skills']`，测试根是 `['tests']`，分发根是 `[]`。批量技能维护用 `skills`，插件发布用 `plugins`。纯本地项目可以直接采用这组默认值，无需创建登记表。

例如建立 `.agents/skills/alpha/SKILL.md`，在 YAML 头声明 `name: alpha`。技能名必须与目录名相同，只允许小写字母、数字及分隔各段的单个短横线，例如 `alpha-2`。范围由每个已配置根下直接子目录中的 `SKILL.md` 提供。`.agents/skills/alpha/templates/example/SKILL.md` 不会注册另一个技能。`tests/alpha/example.test.ts` 归属 `alpha`，`tests/alpha.test.ts` 不属于同名测试目录。修改已识别技能的附件或同名测试时，也使用技能原名。

从 5.2.1 起，单包项目的 `pnpm-workspace.yaml` 可以只写 `allowBuilds`、`overrides` 等设置。省略 `packages` 与写 `packages: []` 一样，都不会添加工作区包范围，技能范围照常生效。声明 `packages` 时必须使用字符串数组，`null`、单个字符串和损坏的 YAML 仍会报错。

#### 多个本地技能根

只需指定多个 `localRoots` 也可以启用。例如 `localRoots: [".agents/skills", "tools/skills"]`。以下示例再加入子项目里的技能目录，测试根和聚合值仍用默认值。

```cjs
module.exports = require("@ruan-cat/commitlint-config").getUserConfig({
	skillScopes: {
		localRoots: [".agents/skills", "tools/skills", "apps/app/.agents/skills"],
	},
});
```

例如 `apps/app/.agents/skills/app-skill/SKILL.md` 对应 `app-skill`，默认测试目录为 `tests/app-skill/`。如需同时识别子项目中的测试，可设 `testRoots: ["tests", "apps/app/tests"]`。`localRoots` 和 `testRoots` 各自覆盖对应的默认值，设为 `[]` 可分别关闭本地技能发现或测试目录归属。`root` 默认为当前工作目录，可用 `root: __dirname` 显式定位项目根。暂存查询和校验要求它与 Git 根一致，其余路径均相对于该根。用户目录里的全局技能不会自动参与识别。

TypeScript 可以直接将简写传给 `getUserConfig`，也可以用 `satisfies GetUserConfigParams` 检查单独声明的参数对象，例如 `const options = { skillScopes: true } satisfies GetUserConfigParams`。`SkillScopeOptions` 仍用于标注完整对象。

#### 分发技能与完整配置

仅配置 `skillScopes: { distributedRoots: ["plugins/example/skills"] }` 即可从源码发现分发技能。每个分发根只识别直接子目录下的 `SKILL.md`，例如 `plugins/example/skills/alpha/SKILL.md`。声明的 `name` 必须与目录同名，使用小写字母、数字和单个短横线分段。不同分发根中的重复技能名会导致查询失败。合法范围的 `sources.alpha` 包含 `distributed`，同名包和本地技能仍可贡献其他来源。

显式指定 `registry` 会启用登记表模式，已登记的来源仍为 `registry`。即使分发根为 `[]` 也会校验登记表，文件缺失、损坏或根目录不一致时直接报错。完整配置仍可使用，并可分别指定批量技能维护和插件发布的聚合名称。

```cjs
module.exports = require("@ruan-cat/commitlint-config").getUserConfig({
	config: { isPrintScopes: false },
	skillScopes: {
		root: __dirname,
		registry: "registry.json",
		distributedRoots: ["plugins/example/skills"],
		localRoots: ["local-skills"],
		testRoots: ["tests"],
		relatedFiles: ["docs/catalog.md"], // 可选，随技能更新的目录等生成物
		aggregates: { skills: "skills", plugins: "plugins" },
	},
});
```

`registry.json` 的 `roots` 要与 `distributedRoots` 一致。`entry` 从项目根起算，指向技能目录下的 `SKILL.md`。例如，以下条目对应的 Markdown 文件须有含 `name: alpha` 的 YAML 头。

```json
{
	"schemaVersion": "1",
	"roots": ["plugins/example/skills"],
	"skills": [{ "name": "alpha", "entry": "plugins/example/skills/alpha/SKILL.md" }]
}
```

交互候选、校验与只读查询共用包名、公共范围、`userScopes`、分发技能、本地技能和聚合值。同名只列一次。仅修改 `alpha`、其测试或一并更新登记表与关联文件时，标题须含 `alpha`，例如 `test(alpha): 补充空输入用例`。不可拆分的多技能变更可用逗号列出原名，统一维护可用 `skills`。`publish(plugins)` 需要插件发布清单或发布记录作为依据。

升级到支持源码发现的构建后，保留 `distributedRoots`，移除配置中的 `registry`，用下方命令分别核对工作树与暂存结果。需要保留旧登记表的归属时，将其相对路径加入 `relatedFiles`。确认其他工具已迁移后再删除登记表。回退前先恢复与技能入口匹配的登记表及原配置，再切回旧构建。

#### 从 5.1.0 迁移或退回旧规则

5.1.0 的增强模式要求完整配置和登记表。纯本地项目可以继续使用完整对象，设置 `distributedRoots: []`，并让登记表包含 `{"schemaVersion":"1","roots":[],"skills":[]}`。`true` 和仅配置 `localRoots` 的写法需要支持简写的构建，在 5.1.0 上查询会报 `非法项目路径：undefined`。

换用支持简写的构建后，先确认 `distributedRoots` 为 `[]`，并且登记表内容为空。目录与默认值相同的项目可把完整对象改为 `true`。保留仍在使用的自定义 `root`、`localRoots`、`testRoots`、`relatedFiles` 或 `aggregates`，去掉 `registry` 和采用默认值的字段。确认脚本和其他工具均未引用登记表后，再移除该文件。使用下方命令核对合法值及实际暂存文件的归属。需要退回 5.1.0 时，恢复完整对象和空登记表。

要关闭增强模式，可移除 `skillScopes` 并停用对应的查询调用。支持简写的构建也接受 `skillScopes: false`。保留现有的 Commitlint、cz-git 和钩子配置即可。若旧版帮助未列出 `scopes`，可继续使用该版本原有的提交规则。

### 只读查询范围

在已安装本地依赖的受信项目根运行。`--config` 必须显式指定项目内的相对 `.cjs` 路径，不能经过符号链接。加载配置会执行其中的 JavaScript，先核对配置及其依赖。`scopes` 不安装依赖、不运行 `init`、不修改暂存区。

只读自动化可直接运行已核对的本地 bin。缺少入口时停止，不下载或初始化依赖。

```bash
node ./node_modules/@ruan-cat/commitlint-config/dist/cli.cjs scopes --json --config ./commitlint.config.cjs
```

pnpm 会在执行命令前检查依赖，有时会自动更新安装状态。确认本地命令存在且依赖齐全后，也可以使用以下写法。需要禁用 pnpm 的运行前依赖检查时，在当前进程环境中设置 `PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false`。

```bash
# 先核对 Commands 中是否有 scopes
pnpm exec commitlint-config --help
# 只列当前工作树的合法值
pnpm exec commitlint-config scopes --json --config ./commitlint.config.cjs
# 预览指定文件组。group.json 是 UTF-8 文件，内容示例为 ["tests/alpha/example.test.ts"]
pnpm exec commitlint-config scopes --json --config ./commitlint.config.cjs --files-from group.json
# 暂存后用实际索引复核，保留同仓的 GIT_INDEX_FILE
pnpm exec commitlint-config scopes --json --config ./commitlint.config.cjs --staged
```

`--files-from` 与 `--staged` 互斥。文件数组只接受项目相对路径。空数组或无暂存变更时查询成功，`recommended` 为空。暂存查询从索引读取技能声明及显式配置的登记表，删除时可从 HEAD 核对旧名，改名时保留新旧路径。

成功时 stdout 只输出一份 `schemaVersion: 1` 的 JSON。`allowed` 是合法值，`sources` 记录每个值的来源。`recommended` 给出建议，`matchedFiles` 给出路径、匹配依据与范围。先复核 `unmatchedFiles`、`ambiguous` 和 `diagnostics`，再决定如何分组和拟定标题。例如，新增技能尚未登记时，请核对入口声明与登记表。

命令失败会以非零状态退出，原因写入 stderr。工作树查询出现 `ENOENT` 时，核对 `registry` 路径和文件是否存在。暂存查询出现 `当前快照缺少 Registry` 时，用 `git ls-files --stage -- registry.json` 检查当前索引是否含该文件，并用 `git show :registry.json` 核对该快照的内容。若登记表是本次新增或更新的文件，核对后将它和相应技能一并暂存。出现 `Registry.roots 与配置的分发根不一致` 时，按正在查询的快照检查 `roots` 与 `distributedRoots`。修复后用相同参数复查。

#### 用真实暂存区验证钩子

以普通单包的 `alpha` 示例为例，暂存 `.agents/skills/alpha/SKILL.md` 和 `tests/alpha/example.test.ts`，然后运行 `--staged` 查询。`recommended` 应为 `["alpha"]`，`matchedFiles` 应给出技能和测试两条归属。使用项目已有的 cz-git 入口时，默认推荐 `alpha`。先用下面两条命令检查现有暂存区与标题是否一致。

```bash
echo 'test(alpha): 补充空输入用例' | pnpm exec commitlint --strict
echo 'test(skills): 补充空输入用例' | pnpm exec commitlint --strict
```

第一条应通过。第二条应返回非零状态并提示标题范围必须包含 `alpha`。安装了 simple-git-hooks 的项目可在现有配置中设置 `"commit-msg": 'pnpm exec commitlint --edit "${1}" --strict'`，再按项目流程安装或更新钩子。项目下一次提交时，Git 会把提交信息文件路径交给钩子，Commitlint 会按同一份索引校验标题。

## 类似功能的依赖包

- [@commitlint/config-pnpm-scopes](https://npm.im/@commitlint/config-pnpm-scopes)
- [commitlint-config-pnpm-workspace](https://npm.im/commitlint-config-pnpm-workspace)

## 被封装的配置文件

如下所示：

<details>

<summary>
被封装的配置文件
</summary>

<!-- prettier-ignore-start -->
<!-- automd:file src="./src/config.ts" code -->

```ts [config.ts]
import { type SyncRule, type UserConfig } from "cz-git";
import { cloneDeep } from "lodash";
import { convertCommitTypesToCzGitFormat, getScopes, getTypes, type ScopesTypeItem } from "./utils.ts";
import { getDefaultScope } from "./get-default-scope.ts";
import { createHeaderParserPreset } from "./header.ts";
import { analyzeSkillScopes, type ResolvedSkillScopeOptions, type ScopeQueryInput } from "./skill-scopes.ts";

/**
 * @description
 * 这个配置文件不能使用ts格式 ts不被支持
 *
 * 该配置没有 scopes 范围
 *
 * @see https://cz-git.qbb.sh/zh/config/#中英文对照模板
 * @see https://cz-git.qbb.sh/zh/recipes/#
 */
const base: UserConfig = {
	/**
	 * @see https://blog.csdn.net/gitblog_00135/article/details/150699293
	 * @see https://commitlint.js.org/#/reference-rules
	 */
	rules: {
		// 提交类型做报错
		"type-enum": [2, "always", getTypes()],
	},

	prompt: {
		alias: { fd: "docs: fix typos" },

		messages: {
			type: "选择你要提交的类型 :",
			scope: "选择一个提交范围（可选）:",
			customScope: "请输入自定义的提交范围 :",
			subject: "填写简短精炼的变更描述 :\n",
			body: '填写更加详细的变更描述（可选）。使用 "|" 换行 :\n',
			breaking: '列举非兼容性重大的变更（可选）。使用 "|" 换行 :\n',
			footerPrefixesSelect: "选择关联issue前缀（可选）:",
			customFooterPrefix: "输入自定义issue前缀 :",
			footer: "列举关联issue (可选) 例如: #31, #I3244 :\n",
			confirmCommit: "是否提交或修改commit ?",
		},

		/**
		 * 基于monorepo内项目，决定提交范围域
		 *
		 * 该配置可以用 getUserConfig 函数设置
		 */
		// scopes,

		// https://cz-git.qbb.sh/zh/recipes/#多选模式
		enableMultipleScopes: true,
		scopeEnumSeparator: ",",

		allowCustomScopes: true,
		allowEmptyScopes: true,
		customScopesAlign: "bottom",
		customScopesAlias: "custom",
		emptyScopesAlias: "empty",

		types: convertCommitTypesToCzGitFormat(),
		useEmoji: true,
		emojiAlign: "center",
		useAI: false,
		aiNumber: 1,
		themeColorCode: "",

		upperCaseSubject: false,
		/** 允许使用破坏性变更的标记 */
		markBreakingChangeMode: true,
		allowBreakingChanges: ["feat", "fix"],
		breaklineNumber: 100,
		breaklineChar: "|",
		skipQuestions: [],
		issuePrefixes: [
			// 如果使用 gitee 作为开发管理
			{ value: "link", name: "link:     链接 ISSUES 进行中" },
			{ value: "closed", name: "closed:   标记 ISSUES 已完成" },
		],
		customIssuePrefixAlign: "top",
		emptyIssuePrefixAlias: "skip",
		customIssuePrefixAlias: "custom",
		allowCustomIssuePrefix: true,
		allowEmptyIssuePrefix: true,
		confirmColorize: true,
		scopeOverrides: undefined,
		defaultBody: "",
		defaultIssues: "",
		defaultSubject: "",
	},
};

/** 保留未启用项目的旧规则和默认值，单纯加载模块不扫描工作区或打印文件。 */
export function createLegacyConfig(): UserConfig {
	const userConfig = cloneDeep(base);
	// 第一次读写之后仍是普通可修改属性，兼容直接定制默认配置的项目。
	function lazy(target: object, key: string, read: () => unknown) {
		const set = (value: unknown) =>
			Object.defineProperty(target, key, { enumerable: true, configurable: true, writable: true, value });
		Object.defineProperty(target, key, {
			enumerable: true,
			configurable: true,
			set,
			get() {
				const value = read();
				set(value);
				return value;
			},
		});
	}
	lazy(userConfig.rules!, "scope-enum", () => [1, "always", getScopes()]);
	lazy(userConfig.prompt!, "defaultScope", () => getDefaultScope() || "");
	return userConfig;
}

export const config = createLegacyConfig();

/** 仅从 packages 列表提取工作区包范围，单包项目可省略该字段并继续使用技能范围。 */
export function createSkillConfig(options: ResolvedSkillScopeOptions, user: ScopesTypeItem[]): UserConfig {
	// commitlint 和 cz-git 都会读取多个字段，单次加载绑定同一份索引快照。
	let cached: ReturnType<typeof analyzeSkillScopes> | undefined;
	const current = () => (cached ??= analyzeSkillScopes(options, user, { staged: true }));
	const scopeRule: SyncRule = ({ scope, type, subject }) => {
		const data = current();
		if (data.empty) return [true];
		const selected = scope?.split(/, ?/) ?? [];
		const { skills, plugins } = options.aggregates;
		const names = [...data.subjects];
		if (type === "publish" && selected.includes(plugins)) {
			return data.pluginRelease
				? [true]
				: [false, `${plugins} 发版必须有对应插件的版本清单或发布记录，不得夹带业务修改`];
		}
		if (!data.mixed && names.length === 1 && !selected.includes(names[0])) {
			return [false, `本次只修改了 ${names[0]}，提交范围必须包含 ${names[0]}`];
		}
		if (selected.includes(skills) && names.length < 2) return [false, `${skills} 仅适用于多技能批量维护`];
		if (
			!data.mixed &&
			names.length > 1 &&
			!selected.includes(skills) &&
			!names.every((name) => selected.includes(name))
		) {
			return [false, `请使用涉及的技能原名 ${names.join(",")} 或批量维护范围 ${skills}`];
		}
		if (type === "publish" && !scope && subject === "release package(s)" && !data.packageRelease) {
			return [false, "自动发包标题仅适用于包版本和发布记录"];
		}
		return [true];
	};
	const userConfig = cloneDeep(base);
	userConfig.parserPreset = createHeaderParserPreset();
	userConfig.defaultIgnores = false;
	userConfig.ignores = [
		(message) =>
			/^Merge (?:branch|remote-tracking branch|tag) '[^'\r\n]+'(?: of [^\r\n]+)?(?: into \S+)?(?:\r?\n|$)/.test(
				message,
			),
		(message) => /^Merge pull request #\d+ from \S+\/\S+(?:\r?\n|$)/.test(message),
		(message) => /^Revert "[^\n]+"\r?\n\r?\nThis reverts commit [0-9a-f]{40,64}\./.test(message),
	];
	userConfig.plugins = [{ rules: { "skill-scope": scopeRule } }];
	userConfig.rules = {
		...userConfig.rules,
		"type-empty": [2, "never"],
		"subject-empty": [2, "never"],
		get "scope-enum"(): [2, "always", string[]] {
			return [2, "always", current().result.allowed];
		},
		"skill-scope": [2, "always"],
	};
	userConfig.prompt = {
		...userConfig.prompt,
		get scopes() {
			return current().choices;
		},
		get defaultScope() {
			const { recommended } = current().result;
			return recommended.length > 1 ? recommended : (recommended[0] ?? "");
		},
	};
	// CLI 可能与项目配置使用不同的 CJS 实例。非枚举接口不会进入 commitlint 配置校验。
	return Object.defineProperty(userConfig, Symbol.for("@ruan-cat/commitlint-config/queryScopes"), {
		value: (input: ScopeQueryInput = {}) => {
			const analysis = analyzeSkillScopes(options, user, input);
			if (input.staged) cached = analysis;
			return analysis.result;
		},
	});
}
```

<!-- /automd -->
<!-- prettier-ignore-end -->

## 提交类型 commit-types.ts

<!-- automd:file src="./src/commit-types.ts" code -->

```ts [commit-types.ts]
import { CommitType } from "./type.ts";

export const commitTypes: CommitType[] = [
	{
		emoji: "✨",
		type: "feat",
		semver: "minor",
		description: "新增功能",
		longDescription: "A new feature",
	},
	{
		emoji: "🐞",
		type: "fix",
		semver: "patch",
		description: "修复缺陷",
		longDescription: "A bug fix",
	},
	{
		emoji: "📃",
		type: "docs",
		description: "文档更新",
		longDescription: "Documentation only changes",
	},
	{
		emoji: "📦",
		type: "deps",
		semver: "patch",
		description: "依赖更新",
	},
	{
		emoji: "🧪",
		type: "test",
		description: "测试相关",
		longDescription: "Adding missing tests or correcting existing tests",
	},
	{
		emoji: "🔨",
		type: "build",
		semver: "patch",
		description: "构建相关",
		longDescription: "Changes that affect the build system or external dependencies",
	},
	{
		emoji: "🐎",
		type: "ci",
		description: "持续集成",
		longDescription: "Changes to our CI configuration files and scripts",
	},
	{
		emoji: "📢",
		type: "publish",
		description: "发布依赖包",
		longDescription: "依赖包发布版本。",
	},
	{
		emoji: "🦄",
		type: "refactor",
		semver: "patch",
		description: "代码重构",
		longDescription: "A code change that neither fixes a bug nor adds a feature",
	},
	{
		emoji: "🎈",
		type: "perf",
		semver: "patch",
		description: "性能提升",
		longDescription: "A code change that improves performance",
	},
	{
		emoji: "🎉",
		type: "init",
		semver: "patch",
		description: "初始化项目",
		longDescription: "项目初始化。",
	},
	{
		emoji: "🔧",
		type: "config",
		semver: "patch",
		description: "更新配置",
		longDescription: "配置更新。通用性的配置更新。",
	},
	{
		emoji: "🐳",
		type: "chore",
		semver: "patch",
		description: "其他修改",
		longDescription: "Other changes that do not modify src or test files",
	},
	{
		emoji: "🔙",
		type: "revert",
		description: "回退代码",
		longDescription: "Revert to a commit",
	},
	{
		emoji: "🔪",
		type: "delete",
		description: "删除垃圾",
		longDescription: "删除无意义的东西，注释，文件，代码段等。",
	},
	{
		emoji: "🌐",
		type: "i18n",
		description: "国际化",
		longDescription: "专门设置国际化的翻译文本。",
	},
	{
		emoji: "🌈",
		type: "style",
		description: "代码格式",
		longDescription: "Changes that do not affect the meaning of the code",
	},
	{
		emoji: "🤔",
		type: "save-file",
		description: "保存文件",
		longDescription: "仅仅是为了保存文件。",
	},
	// 暂不需要该提交类型。
	// {
	// 	emoji: "✋",
	// 	type: "main-pull-update",
	// 	description: "主分支拉取更新",
	// 	longDescription: "主分支拉取更新。",
	// },
	// {
	// 	emoji: "⏩",
	// 	type: "mark-progress",
	// 	description: "标记进度",
	// 	longDescription: "标记进度。",
	// },
];
```

<!-- /automd -->

## 常用提交范围 common-scopes.ts

<!-- automd:file src="./src/common-scopes.ts" code -->

```ts [common-scopes.ts]
/**
 * 用户自己额外配置的范围项 拆分出表述文本的配置项
 * @description
 */
export type ScopesItemWithDesc = {
	/** 输入时的提示词 */
	code: string;

	/**
	 * 最终显示在 git commit 的文本
	 * @description
	 * 即 git commit 的 scope 值。
	 */
	value: string;

	/** 表述文本 */
	desc: string;

	/**
	 * 生成git提交范围用的 glob 匹配路径
	 * @description
	 * 如果 glob 存在，则表示该范围的提交范围，会根据 glob 的匹配结果，进行范围的合并。
	 */
	glob?: string[];
};

/**
 * 常用的范围配置
 * @description
 * 该配置是为了提供更多的范围配置，以便于更好的管理提交范围。
 *
 * 这里罗列一些高频更改配置的文件，并定位为专门的提交范围。
 *
 * 这些配置范围，大多数是从具体项目中 不断提炼出来的常用范围
 */
export const commonScopes: ScopesItemWithDesc[] = [
	// 根目录
	{
		code: "root",
		value: "root",
		desc: "根目录",
		glob: [
			// === 基础点配置文件 ===
			".gitignore",
			".gitattributes",
			".czrc",
			".nvmrc",
			".npmrc",
			".editorconfig",

			// Prettier 配置
			".prettierrc",
			".prettierrc.js",
			".prettierrc.cjs",
			".prettierrc.mjs",
			".prettierrc.json",
			".prettierrc.yaml",
			".prettierrc.yml",
			".prettierignore",

			// ESLint 配置（根目录的）
			".eslintrc",
			".eslintrc.js",
			".eslintrc.cjs",
			".eslintrc.json",
			".eslintrc.yaml",
			".eslintrc.yml",
			".eslintignore",

			// === 文档文件 ===
			"README",
			"README.md",
			"README.txt",
			"LICENSE",
			"LICENSE.md",
			"LICENSE.txt",
			"CHANGELOG",
			"CHANGELOG.md",
			"CONTRIBUTING",
			"CONTRIBUTING.md",
			"CODE_OF_CONDUCT",
			"CODE_OF_CONDUCT.md",
			"SECURITY",
			"SECURITY.md",

			// === 根目录脚本 ===
			"*.sh", // Shell 脚本
			"*.bat", // Windows 批处理
			"*.ps1", // PowerShell 脚本
			"*.cmd", // Windows 命令脚本

			// === 其他常见根目录配置 ===
			"Makefile",
			"Dockerfile",
			".dockerignore",
		],
	},

	// 配置文件
	{
		code: "config",
		value: "config",
		desc: "各种配置文件",
		glob: [
			"**/*.config.js",
			"**/*.config.ts",
			"**/*.config.cjs",
			"**/*.config.mjs",
			"**/*.config.json",
			".config/**",
			"**/turbo.json",
		],
	},

	// 任务调度器
	{
		code: "turbo",
		value: "turbo",
		desc: "任务调度器",
		glob: ["**/turbo.json"],
	},

	// 包配置
	{
		code: "package.json",
		value: "package.json",
		desc: "包配置",
		glob: ["**/package.json", "pnpm-workspace.yaml"],
	},

	// vite打包工具配置
	{
		code: "vite.config.js/ts",
		value: "vite",
		desc: "vite打包工具配置",
		glob: ["**/vite.config.js", "**/vite.config.ts"],
	},

	// vitepress文档工具配置
	{
		code: "vitepress",
		value: "vitepress",
		desc: "vitepress文档工具配置",
		glob: ["**/.vitepress/config.mts", "**/.vitepress/config.ts", "**/.vitepress/theme/index.ts"],
	},

	// cz配置，即git提交工具的配置
	{
		code: "commitlint.config.cjs",
		value: "commitlint",
		desc: "cz配置，即git提交工具的配置",
		glob: ["**/commitlint.config.cjs"],
	},

	// typescript项目配置
	{
		code: "tsconfig",
		value: "tsc",
		desc: "typescript项目配置",
		glob: ["**/tsconfig*.json"],
	},

	// server 服务端接口
	{
		code: "server",
		value: "server",
		desc: "服务端接口",
		glob: ["**/server/**/*.ts", "**/servers/**/*.ts"],
	},

	// 路由
	{
		code: "router",
		value: "router",
		desc: "路由配置",
		glob: ["**/router/**/*.ts", "**/routers/**/*.ts"],
	},

	// vscode配置
	{
		code: "vscode/settings.json",
		value: "vsc",
		desc: "vscode配置",
		glob: ["**/.vscode/**"],
	},

	// 国际化
	{
		code: "i18n",
		value: "i18n",
		desc: "国际化",
		glob: [
			"**/locales/**",
			"**/lang/**",
			"**/i18n/**",
			"**/i18n.config.{js,ts,cjs,mjs}",
			"**/i18n.{js,ts,cjs,mjs}",
			"**/plugins/i18n.{js,ts,cjs,mjs}",
		],
	},

	// 提示词
	{
		code: "prompt",
		value: "prompt",
		desc: "提示词。特指和AI协作使用的提示词文件。",
		glob: ["**/prompts/**/*.md", ".github/prompts/**/*.md"],
	},

	// API接口
	{
		code: "api",
		value: "api",
		desc: "API接口",
	},

	// openspec 提示词文档配置
	{
		code: "openspec",
		value: "openspec",
		desc: "openspec提示词文档配置。特指高强度在 openspec 目录内迭代更新的任务说明文档。",
		glob: ["**/openspec/**/*.md"],
	},

	// claude code的配置
	{
		code: "claude",
		value: "claude",
		desc: "claude code的配置。特指在claude code生成或使用的文件。包括配置、提示词、代理、记忆文件等。",
		glob: ["**/.claude/**", "**/.claude-plugin/**", "**/CLAUDE*.md"],
	},
];
```

<!-- /automd -->

</details>

## 其他参考

本包经常用于给阮喵喵维护的项目初始化简单的 `cz` 配置，这里提供 [阮喵喵常用的 cz 配置笔记](https://notes.ruan-cat.com/cz)，便于阅读。

## 随包说明

构建产物含 Rolldown 运行时及其源自 esbuild 的互操作代码，适用包内 `LICENSE.md` 的 MIT 条款。Copyright (c) 2024-present VoidZero Inc. & Contributors. Copyright (c) 2020 Evan Wallace.
