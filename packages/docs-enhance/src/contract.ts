export const labels = Object.freeze({
	copyTable: "复制表格",
	openTable: "放大表格",
	tableTitle: "全屏表格",
	viewSource: "查看 Mermaid 源码",
	copyDiagram: "复制 Mermaid 源码",
	openDiagram: "放大 Mermaid 图表",
	diagramTitle: "图表查看器",
	close: "关闭",
	copied: "已复制",
	copyFailed: "复制失败",
	previewUnavailable: "此表格含交互内容，请在原位置操作。",
	zoomIn: "放大",
	zoomOut: "缩小",
	zoomReset: "重置缩放",
	canvas: "画布主题",
	canvasSite: "跟随站点",
	canvasLight: "浅色画布",
	canvasDark: "深色画布",
	download: "下载 SVG",
	png: "下载 PNG",
	copyImage: "复制图片",
	exportFailed: "无法导出或复制这张图。",
});

export function zoomStep(value: number, action: string) {
	const step = action === "in" ? 25 : action === "out" ? -25 : 0;
	return action === "reset" ? 100 : Math.min(300, Math.max(75, value + step));
}

/** SVG from the host renderer is transported as a non-interactive image, not injected HTML. */
export function svgImageUrl(svg: unknown) {
	if (typeof svg !== "string" || !/^\s*<svg(?:\s|>)/i.test(svg)) return null;
	return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

// Strict SVG sanitization drops a whole stylesheet containing a remote font import.
// Keep the renderer palette, scoped to this diagram (never style the host's SVG icons).
export function prepareSvg(svg: string) {
	if (svg.startsWith('<svg class="rdi-graph"')) return svg;
	return svg.replace("<svg ", '<svg class="rdi-graph" ').replace(/<style>[\s\S]*?<\/style>/, (style) =>
		style
			.replace(/@import url\([^)]+\);/g, "")
			.replace("svg {", ".rdi-graph {")
			.replace("text {", ".rdi-graph text {")
			.replace(".mono {", ".rdi-graph .mono {"),
	);
}
