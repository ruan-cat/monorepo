import { commitTypes } from "./commit-types.ts";

/** 增强模式仅识别本包已知的 emoji，类型和范围的合法值交给枚举规则校验。 */
export function createHeaderParserPreset() {
	const emojis = commitTypes.map(({ emoji }) => emoji).join("|");
	const scope = String.raw`[^\s(),!:/\\]+`;
	const prefix = String.raw`^(?:(?:${emojis}) +)?([a-z][a-z0-9-]*)(?:\((${scope}(?:, ?${scope})*)\))?`;
	const subject = String.raw`:[ \t]+(\S.*)$`;

	return {
		parserOpts: {
			headerPattern: new RegExp(prefix + "!?" + subject, "u"),
			headerCorrespondence: ["type", "scope", "subject"],
			// conventional-commits-parser 用第三个捕获组填充 BREAKING CHANGE 说明。
			breakingHeaderPattern: new RegExp(prefix + "!" + subject, "u"),
		},
	};
}
