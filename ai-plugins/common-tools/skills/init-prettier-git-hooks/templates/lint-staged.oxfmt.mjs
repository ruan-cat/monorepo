/** @type {import("lint-staged").Configuration} */
export default {
	// 两组互斥，防止并发写回。先补正文间距，再按最终文本对齐 Markdown 表格。
	"*.{md,markdown}": [
		"rumdl fmt --no-cache",
		"oxfmt --write --no-error-on-unmatched-pattern",
	],
	"!(*.md|*.markdown)": "oxfmt --write --no-error-on-unmatched-pattern",
};
