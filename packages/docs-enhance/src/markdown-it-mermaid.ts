import type MarkdownIt from "markdown-it";
import { renderDiagram } from "./diagram";

export default function mermaid(md: MarkdownIt) {
	const fence = md.renderer.rules.fence!;
	md.renderer.rules.fence = (tokens, i, options, env, self) => {
		const token = tokens[i];
		if (token.info.trim() === "mermaid") {
			const source = token.content.replace(/\n$/, "");
			const image = renderDiagram(source);
			if (image)
				return (
					'<figure data-rdi-diagram data-rdi-source="' +
					md.utils.escapeHtml(source).replaceAll("{", "&#123;") +
					'"><img alt="Mermaid" data-rdi-diagram-image="light" src="' +
					image.light +
					'"><img alt="Mermaid" data-rdi-diagram-image="dark" src="' +
					image.dark +
					'"></figure>\n'
				);
		}
		return fence(tokens, i, options, env, self);
	};
}
