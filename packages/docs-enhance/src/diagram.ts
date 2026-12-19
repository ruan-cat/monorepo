import { renderMermaidSVG } from "beautiful-mermaid";
import { svgImageUrl } from "./contract.mjs";

/** Only use for trusted build inputs. Never inject renderer output into HTML. */
export function renderDiagram(source: string) {
	try {
		const light = svgImageUrl(renderMermaidSVG(source, { bg: "#ffffff", fg: "#222c45" }));
		const dark = svgImageUrl(renderMermaidSVG(source, { bg: "#151927", fg: "#eff0fa" }));
		if (light && dark) return { light, dark };
	} catch {
		// Unsupported syntax stays in the host's code block.
	}
}
