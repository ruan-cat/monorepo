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
