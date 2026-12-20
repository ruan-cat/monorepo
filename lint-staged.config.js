/** @type {import("lint-staged").Configuration} */
export default {
	// 两组互斥，防止并发写回。Markdown 覆盖 .md / .markdown 的大小写，先补正文间距，再按最终文本对齐 Markdown 表格。
	"*.{[mM][dD],[mM][aA][rR][kK][dD][oO][wW][nN]}": [
		"rumdl fmt --no-cache",
		"oxfmt --write --no-error-on-unmatched-pattern",
	],
	// 其余普通文件只交给 Oxfmt；不支持的类型由 --no-error-on-unmatched-pattern 跳过。
	"!(*.{[mM][dD],[mM][aA][rR][kK][dD][oO][wW][nN]})": "oxfmt --write --no-error-on-unmatched-pattern",
};
