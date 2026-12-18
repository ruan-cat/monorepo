import { createElement as h, useEffect, useRef } from "react";
import { enhanceDocs } from "../src/enhance.mjs";
import { labels } from "../src/contract.mjs";
import { chart, headers, markdown, row, unsupported } from "./content.mjs";

function action(name, label) {
	return h(
		"button",
		{
			key: name,
			type: "button",
			"data-rdi-action": name,
			...(name === "open" ? { "aria-haspopup": "dialog" } : {}),
		},
		label,
	);
}

// This content is rendered to static HTML. No React handlers reach the table or diagram.
export function DocsContent({ images }) {
	return h(
		"div",
		null,
		h("h1", null, "Fumadocs / React 原型"),
		h("p", null, "静态 MDX 形态 + React 正文根挂载 · Fumadocs 主题令牌映射"),
		h(
			"section",
			{ "data-rdi-table": "", "data-rdi-source": markdown },
			h("div", { className: "rdi-actions" }, action("copy", labels.copyTable), action("open", labels.openTable)),
			h(
				"div",
				{ className: "rdi-inline", tabIndex: 0 },
				h(
					"table",
					null,
					h(
						"thead",
						null,
						h(
							"tr",
							null,
							...headers.map((cell, index) => h("th", { key: cell, scope: "col", id: "col-" + index }, cell)),
						),
					),
					h(
						"tbody",
						null,
						h(
							"tr",
							null,
							...row.map((cell, index) =>
								h(
									"td",
									{ key: cell, headers: "col-" + index },
									index === 2 ? h("a", { href: "#reference" }, cell) : cell,
								),
							),
						),
					),
				),
			),
		),
		h(
			"figure",
			{ "data-rdi-diagram": "", "data-rdi-source": chart },
			h(
				"div",
				{ className: "rdi-actions" },
				action("copy", labels.copyDiagram),
				action("copy-image", labels.copyImage),
				action("png", labels.png),
				action("open", labels.openDiagram),
			),
			h(
				"div",
				{ className: "rdi-inline" },
				...Object.entries(images).map(([mode, src]) =>
					h("img", {
						key: mode,
						src,
						loading: "lazy",
						"data-rdi-diagram-image": mode,
						alt: "Markdown 经过站点编译进入共享查看器",
					}),
				),
			),
			h("details", null, h("summary", null, "查看 Mermaid 源码"), h("pre", null, chart)),
		),
		h("pre", { "data-render-fallback": "" }, unsupported),
		h("p", { id: "reference" }, "原文锚点：全屏内打开链接后仍可跳转。"),
	);
}

export function ReactDocs({ html }) {
	const root = useRef(null);
	useEffect(() => enhanceDocs(root.current), [html]);
	// Keep React's innerHTML sibling separate from the controller-owned dialog.
	return h(
		"article",
		{ ref: root, "data-rdi-root": "", className: "fixture-fumadocs" },
		h("div", { dangerouslySetInnerHTML: { __html: html } }),
	);
}
