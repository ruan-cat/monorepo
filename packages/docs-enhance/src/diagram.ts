import { renderMermaidSVG } from "beautiful-mermaid";
import { prepareSvg, svgImageUrl } from "./contract";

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

function renderPair(source: string, layout?: { nodeSpacing: number }) {
	const lightSvg = renderMermaidSVG(source, { bg: "#ffffff", fg: "#222c45", muted: "#475569", ...layout });
	const darkSvg = renderMermaidSVG(source, { bg: "#151927", fg: "#eff0fa", muted: "#cbd5e1", ...layout });
	return { lightSvg, darkSvg };
}

function renderWithLayoutFallback(source: string) {
	try {
		return renderPair(source);
	} catch (error) {
		if (
			!(error instanceof Error) ||
			!/^(?:java\.lang\.IllegalStateException: )?Invalid hitboxes for scanline constraint calculation\.?$/.test(
				error.message,
			)
		) {
			throw error;
		}
		const header = source
			.split("\n")
			.map((line) => line.trim())
			.find((line) => line && !line.startsWith("%%"));
		if (header?.toLowerCase() !== "statediagram-v2") throw error;

		// Tighter spacing avoids the ELK scanline failure on labeled transitions from multiple starts.
		return renderPair(source, { nodeSpacing: 12 });
	}
}

/** Only use for trusted build inputs. Never inject renderer output into HTML. */
export function renderDiagram(source: string) {
	try {
		const { lightSvg, darkSvg } = renderWithLayoutFallback(source);
		if (!hasRenderableSvgRoot(lightSvg) || !hasRenderableSvgRoot(darkSvg)) return;
		const light = svgImageUrl(prepareSvg(lightSvg));
		const dark = svgImageUrl(prepareSvg(darkSvg));
		if (light && dark) return { light, dark };
	} catch {
		// Unsupported syntax stays in the host's code block.
	}
}
