// commitlint.config.cjs
/** @type {import('cz-git').UserConfig} */
module.exports = require("@ruan-cat/commitlint-config").getUserConfig({
	config: {
		isPrintScopes: false,
	},
	userScopes: [
		{ name: "docs | 文档", value: "docs" },
		{ name: "format | 格式化", value: "format" },
		{ name: "hooks | Git 钩子", value: "hooks" },
		{ name: "demos | 示例", value: "demos" },
		{ name: "vscode | 编辑器配置", value: "vscode" },
		{ name: "plan | 计划", value: "plan" },
		{ name: "memory | 项目记忆", value: "memory" },
		{ name: "skill-registry | 技能登记", value: "skill-registry" },
	],
	skillScopes: {
		root: __dirname,
		registry: "ai-plugins/skill-registry.json",
		distributedRoots: [
			"ai-plugins/common-tools/skills",
			"ai-plugins/dev-skills/skills",
			"ai-plugins/low-frequency-skill/skills",
		],
		localRoots: [".agents/skills"],
		testRoots: ["tests"],
		relatedFiles: ["ai-plugins/docs/skills-catalog.md"],
		aggregates: { skills: "skills", plugins: "ai-plugins" },
	},
});
