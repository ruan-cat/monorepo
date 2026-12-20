import { Copy, Maximize2, X } from "lucide";

/** Create nodes in the host document, including iframe and SSR test documents. */
export function actionIcon(doc, name) {
	const ns = "http://www.w3.org/2000/svg";
	const svg = doc.createElementNS(ns, "svg");
	for (const [key, value] of Object.entries({
		width: 16,
		height: 16,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": 2,
		"stroke-linecap": "round",
		"stroke-linejoin": "round",
		"aria-hidden": true,
	}))
		svg.setAttribute(key, String(value));
	for (const [tag, attrs] of { copy: Copy, open: Maximize2, close: X }[name]) {
		const part = doc.createElementNS(ns, tag);
		for (const [key, value] of Object.entries(attrs)) part.setAttribute(key, value);
		svg.append(part);
	}
	return svg;
}
