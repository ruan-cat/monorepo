import { renderMermaidSVG } from "beautiful-mermaid";
import { svgImageUrl } from "./contract";

// beautiful-mermaid can return an empty canvas instead of throwing for unsupported IDs.
function hasRenderableSvgRoot(svg: string) {
	const root = svg.match(/^\s*<svg\b[^>]*>/)?.[0];
	if (!root) return false;
	for (const [, value] of root.matchAll(/\s(?:width|height)=["']([^"']+)["']/g)) {
		if (parseFloat(value) <= 0) return false;
	}
	const box = root.match(/\sviewBox=["']([^"']+)["']/)?.[1];
	if (!box) return true;
	const [, , width, height] = box
		.trim()
		.split(/[\s,]+/)
		.map(Number);
	return width > 0 && height > 0;
}

// Strict SVG sanitization drops a whole stylesheet containing a remote font import.
// Keep the renderer palette, scoped to this diagram (never style the host's SVG icons).
function prepareSvg(svg: string) {
	return svg.replace("<svg ", '<svg class="rdi-graph" ').replace(/<style>[\s\S]*?<\/style>/, (style) =>
		style
			.replace(/@import url\([^)]+\);/g, "")
			.replace("svg {", ".rdi-graph {")
			.replace("text {", ".rdi-graph text {")
			.replace(".mono {", ".rdi-graph .mono {"),
	);
}

/** Only use for trusted build inputs. Never inject renderer output into HTML. */
export function renderDiagram(source: string) {
	try {
		const lightSvg = renderMermaidSVG(source, { bg: "#ffffff", fg: "#222c45", muted: "#475569" });
		const darkSvg = renderMermaidSVG(source, { bg: "#151927", fg: "#eff0fa", muted: "#cbd5e1" });
		if (!hasRenderableSvgRoot(lightSvg) || !hasRenderableSvgRoot(darkSvg)) return;
		const light = svgImageUrl(prepareSvg(lightSvg));
		const dark = svgImageUrl(prepareSvg(darkSvg));
		if (light && dark) return { light, dark };
	} catch {
		// Unsupported syntax stays in the host's code block.
	}
}
