import { prepareSvg } from "./contract";

// DiagView wraps its target in place. Give it a private subtree, never the framework's image or article.
const selector = ".rdi-viewer-canvas";
let pending;
let serial = 0;
const active = new Set();

function loadViewer() {
	return (pending ??= Promise.all([import("@panzoom/panzoom"), import("diagview")])
		.then(async ([{ default: Panzoom }, { default: viewer }]) => {
			window.Panzoom ??= Panzoom;
			await viewer.init({ diagramSelector: selector, layout: "floating", showBranding: false });
			return viewer;
		})
		.catch((error) => {
			pending = undefined;
			throw error;
		}));
}

function cleanImage(image, viewer) {
	const prefix = "data:image/svg+xml;charset=utf-8,";
	if (!image?.src.startsWith(prefix)) return;
	const raw = decodeURIComponent(image.src.slice(prefix.length));
	const parsed = new DOMParser().parseFromString(prepareSvg(raw), "image/svg+xml").documentElement;
	if (parsed.localName !== "svg") return;
	const svg = viewer.utils.sanitizeSVG(parsed, "strict");
	if (!(svg instanceof SVGSVGElement)) return;
	// Each diagram owns its arrows, even when two articles have identical source.
	const id = "rdi-" + ++serial + "-";
	for (const marker of svg.querySelectorAll("marker[id]")) marker.id = id + marker.id;
	for (const edge of svg.querySelectorAll("[marker-start],[marker-end]")) {
		for (const attr of ["marker-start", "marker-end"]) {
			const ref = edge.getAttribute(attr);
			if (ref?.startsWith("url(#")) edge.setAttribute(attr, ref.replace("url(#", "url(#" + id));
		}
	}
	// Use DiagView's actual canvas palette, including custom colours and standalone export.
	svg.style.removeProperty("background");
	svg.style.setProperty("--bg", "var(--dv-bg, #fff)");
	svg.style.setProperty("--fg", "var(--dv-text-color, #222c45)");
	svg.style.setProperty("--line", "color-mix(in srgb, var(--fg) 65%, var(--bg))");
	svg.style.setProperty("--muted", "var(--dv-text-color, #475569)");
	return svg;
}

export function upgradeDiagrams(root, frames, isDiagram, text, signal) {
	const cards = [];
	active.add(root);
	const undo = [];
	let api;
	for (const [toolbar, frame] of frames) {
		if (!isDiagram(frame)) continue;
		const picture = frame.matches("img");
		const image = picture ? frame : frame.querySelector('img[data-rdi-diagram-image="light"]');
		const host = document.createElement("div");
		host.className = "rdi-diagram";
		host.dataset.diagviewNoAutoInit = "";
		toolbar.before(host);
		const details = document.createElement("details");
		const summary = document.createElement("summary");
		summary.textContent = text.viewSource;
		const pre = document.createElement("pre");
		const code = document.createElement("code");
		code.textContent = frame.dataset.rdiSource;
		pre.append(code);
		details.append(summary, pre);
		const canvas = document.createElement("div");
		canvas.tabIndex = 0;
		canvas.setAttribute("role", "button");
		canvas.setAttribute("aria-label", text.openDiagram);
		canvas.addEventListener(
			"keydown",
			(event) => {
				if (event.key === "Enter" || event.key === " ") {
					event.preventDefault();
					canvas.click();
				}
			},
			{ signal },
		);
		const images = picture ? [frame, frame.nextElementSibling] : [frame];
		cards.push({ toolbar, host, image, canvas, details, images });
		undo.push(() => {
			host.remove();
			for (const el of images) el?.removeAttribute("data-rdi-upgraded");
		});
	}
	void loadViewer()
		.then((viewer) => {
			if (signal.aborted) return;
			api = viewer;
			for (const { toolbar, host, image, canvas, details, images } of cards) {
				try {
					const svg = cleanImage(image, viewer);
					if (!svg) continue;
					canvas.className = "rdi-viewer-canvas";
					canvas.append(svg);
					for (const button of toolbar.querySelectorAll("button:not([data-rdi-action=copy])")) button.remove();
					details.append(toolbar);
					host.append(canvas, details);
					for (const el of images) el?.setAttribute("data-rdi-upgraded", "");
				} catch (error) {
					console.warn("Mermaid 图片保留静态预览", error);
				}
			}
			viewer.refresh();
		})
		.catch((error) => {
			if (!signal.aborted) console.warn("DiagView 加载失败，保留基础工具栏", error);
		});
	return () => {
		for (const clean of undo) clean();
		active.delete(root);
		if (!active.size && pending) {
			const current = pending;
			pending = undefined;
			void current.then((viewer) => viewer.destroy()).catch(() => {});
		} else if (api?.state.isModalOpen && cards.some(({ host }) => host.contains(api.state.lastActiveElement))) {
			void api.closeModal();
		}
	};
}
