import type MarkdownIt from "markdown-it";

const installed = new WeakSet<MarkdownIt>();

/** Capture before normalize, index once per article, and preserve existing renderers. */
export default function docsEnhance(md: MarkdownIt) {
	if (installed.has(md)) return;
	installed.add(md);
	const raw = new WeakMap<object, string>();
	md.core.ruler.before("normalize", "rdi-source", (state) => {
		raw.set(state, state.src);
	});
	md.core.ruler.after("block", "rdi-tables", (state) => {
		const source = raw.get(state);
		if (!source) return;
		const starts = [0];
		for (const match of source.matchAll(/\r\n?|\n/g)) starts.push(match.index! + match[0].length);
		let wrapping = false;
		for (const token of state.tokens) {
			if (token.type === "table_close" && token.level === 0 && wrapping) {
				token.meta = { ...token.meta, rdiClose: true };
				wrapping = false;
			}
			if (token.type !== "table_open" || token.level !== 0 || !token.map) continue;
			wrapping = true;
			const [start, end] = token.map;
			const text = source.slice(starts[start], starts[end]).replace(/(?:\r\n?|\n)$/, "");
			token.attrSet("data-rdi-source", text);
			if (!/<[a-zA-Z]|\{\{/.test(text)) token.attrSet("data-rdi-static", "");
		}
	});
	const previous = md.renderer.rules.table_open;
	md.renderer.rules.table_open = (tokens, i, options, env, self) => {
		const html = previous ? previous(tokens, i, options, env, self) : self.renderToken(tokens, i, options);
		// VitePress 1.6 writes a literal <table tabindex="0"> and drops token attributes.
		const source = tokens[i].attrGet("data-rdi-source");
		if (source === null) return html;
		const marked = html.includes('data-rdi-source="')
			? html
			: html.replace(
					/<table(?=[\s>])/,
					() =>
						'<table data-rdi-source="' +
						md.utils.escapeHtml(source) +
						'"' +
						(tokens[i].attrGet("data-rdi-static") === null ? "" : ' data-rdi-static=""'),
				);
		return (
			'<div class="rdi-table-scroll">\n' +
			marked.replace(/data-rdi-source="[^"]*"/g, (attr) => attr.replaceAll("\r", "&#13;").replaceAll("{", "&#123;"))
		);
	};
	const close = md.renderer.rules.table_close;
	md.renderer.rules.table_close = (tokens, i, options, env, self) => {
		const html = close ? close(tokens, i, options, env, self) : self.renderToken(tokens, i, options);
		return tokens[i].meta?.rdiClose ? html + "</div>\n" : html;
	};
}
