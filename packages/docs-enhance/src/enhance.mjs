import { actionIcon } from "./icons.mjs";
import { upgradeDiagrams } from "./viewer.mjs";
import { writeClipboard } from "./clipboard.mjs";
import { labels as defaults, zoomStep } from "./contract";
import { currentSvg, downloadFile, pngFromSvg } from "./diagram-export.mjs";
import { canPreviewTable, cloneStaticTable } from "./table.mjs";

const mounted = new WeakMap();
const collapsed = { opacity: 0, transform: "translateY(8px) scale(.985)" };
let nextId = 0;

/** Mount after Vue onMounted / React useEffect. Dispose before replacing a route. */
export function enhanceDocs(root, { labels = {}, copy = writeClipboard } = {}) {
	if (mounted.has(root)) return mounted.get(root);
	const text = { ...defaults, ...labels };
	const doc = root.ownerDocument;
	const win = doc.defaultView;
	const controller = new win.AbortController();
	const { signal } = controller;
	const dialog = doc.createElement("dialog");
	const bar = doc.createElement("div");
	const viewport = doc.createElement("div");
	const title = doc.createElement("strong");
	const actions = doc.createElement("div");
	const close = button(text.close, dismiss);
	close.prepend(actionIcon(doc, "close"));
	const status = doc.createElement("span");
	status.setAttribute("role", "status");
	status.className = "rdi-status";
	dialog.className = "rdi-dialog";
	bar.className = "rdi-dialog-bar";
	actions.className = "rdi-actions";
	viewport.className = "rdi-viewport";
	viewport.tabIndex = 0;
	bar.append(title, actions, close);
	dialog.append(bar, viewport);
	root.append(dialog, status);
	root.dataset.rdiReady = "";
	const frames = new Map();
	const extras = [];
	const isDiagram = (frame) => frame.matches("[data-rdi-diagram],img[data-rdi-dark]");
	function diagramImages(frame) {
		return frame.matches("img")
			? [frame, frame.nextElementSibling].filter(Boolean)
			: [...frame.querySelectorAll("img[data-rdi-diagram-image]")];
	}
	for (const frame of root.querySelectorAll("[data-rdi-table],[data-rdi-diagram],[data-rdi-source]")) {
		if (
			frame.closest("[data-rdi-root]") !== root ||
			frame.parentElement?.closest("[data-rdi-table],[data-rdi-diagram]")
		)
			continue;
		const diagram = isDiagram(frame);
		const table = frame.matches("table") ? frame : frame.querySelector("table");
		if (!diagram && !table) continue;
		if (frame.matches("img")) {
			const dark = frame.cloneNode(false);
			dark.removeAttribute("id");
			dark.removeAttribute("data-rdi-source");
			dark.removeAttribute("data-rdi-dark");
			dark.removeAttribute("srcset");
			dark.src = frame.dataset.rdiDark;
			dark.dataset.rdiDiagramImage = "dark";
			frame.dataset.rdiDiagramImage = "light";
			frame.after(dark);
			extras.push(() => {
				dark.remove();
				delete frame.dataset.rdiDiagramImage;
			});
		}
		const toolbar = doc.createElement("rc-doc-toolbar");
		const preview =
			typeof dialog.showModal === "function" &&
			(diagram || (frame.hasAttribute("data-rdi-static") && canPreviewTable(table)));
		toolbar.configure?.(
			text,
			diagram,
			Boolean(frame.dataset.rdiSource),
			preview,
			!!win.ClipboardItem && !!win.navigator.clipboard?.write,
		);
		if (!toolbar.childElementCount) continue;
		frames.set(toolbar, frame);
		frame.before(toolbar);
	}

	if (typeof window !== "undefined" && win === window && [...frames.values()].some(isDiagram)) {
		extras.push(upgradeDiagrams(root, frames, isDiagram, text, signal));
	}

	let opener,
		motion,
		exiting = false,
		zoom = 100,
		kind;
	const busy = new WeakSet();

	function button(label, handler) {
		const element = doc.createElement("button");
		element.type = "button";
		element.className = "rdi-button";
		element.textContent = label;
		element.addEventListener("click", handler);
		return element;
	}

	const feedback = new Map();
	function showFeedback(trigger, message) {
		const caption = trigger.querySelector("[data-copy-label]");
		if (!caption) return;
		const label = trigger.closest("rc-doc-toolbar").dataset.kind === "diagram" ? text.copyDiagram : text.copyTable;
		win.clearTimeout(feedback.get(trigger));
		caption.textContent = message;
		feedback.set(
			trigger,
			win.setTimeout(() => {
				caption.textContent = label;
				feedback.delete(trigger);
			}, 3000),
		);
	}
	async function copyText(value, trigger) {
		if (!value || busy.has(trigger)) return;
		busy.add(trigger);
		trigger.setAttribute("aria-busy", "true");
		status.textContent = "";
		try {
			await copy(value, doc);
			if (!signal.aborted) showFeedback(trigger, text.copied);
		} catch {
			if (!signal.aborted) showFeedback(trigger, text.copyFailed);
		} finally {
			busy.delete(trigger);
			trigger.removeAttribute("aria-busy");
		}
	}

	function shouldAnimate() {
		return typeof dialog.animate === "function" && !win.matchMedia("(prefers-reduced-motion: reduce)").matches;
	}

	win.addEventListener(
		"keydown",
		(event) => {
			if (
				(dialog.open || doc.querySelector("#diagview-modal.open")) &&
				event.key.toLowerCase() === "k" &&
				event.ctrlKey !== event.metaKey &&
				!event.altKey &&
				!event.shiftKey
			) {
				event.preventDefault();
				event.stopPropagation();
			}
		},
		{ capture: true, signal },
	);

	function reset(restoreFocus) {
		const previous = opener;
		opener = undefined;
		const animation = motion;
		motion = undefined;
		animation?.cancel();
		exiting = false;
		if (dialog.open) dialog.close();
		if (status.parentNode === dialog) root.append(status);
		viewport.replaceChildren();
		actions.replaceChildren();
		viewport.removeAttribute("data-rdi-canvas");
		viewport.style.removeProperty("--rdi-zoom");
		if (restoreFocus && previous?.isConnected) previous.focus({ preventScroll: true });
	}

	function dismiss() {
		if (!dialog.open || exiting) return;
		if (!shouldAnimate()) return reset(true);
		const { opacity, transform } = win.getComputedStyle(dialog);
		motion?.cancel();
		const exit = dialog.animate([{ opacity, transform }, collapsed], {
			duration: 130,
			easing: "ease-in",
			fill: "forwards",
		});
		motion = exit;
		exiting = true;
		const finish = () => {
			if (motion === exit) reset(true);
		};
		void exit.finished.then(finish, finish);
	}

	function applyZoom(action) {
		zoom = zoomStep(zoom, action);
		viewport.style.setProperty("--rdi-zoom", zoom + "%");
	}

	async function exportDiagram(frame, action) {
		const image = currentSvg(frame);
		try {
			if (!image) throw new Error("No diagram");
			if (action === "svg") return downloadFile(doc, image.src, "mermaid.svg");
			if (action === "copy-image") {
				if (!win.ClipboardItem || !win.navigator.clipboard?.write) throw new Error("Image clipboard unavailable");
				// Start clipboard write in the button activation; encode through the item promise.
				await win.navigator.clipboard.write([new win.ClipboardItem({ "image/png": pngFromSvg(image, doc) })]);
				if (!signal.aborted) status.textContent = text.copied;
				return;
			}
			const blob = await pngFromSvg(image, doc);
			if (signal.aborted) return;
			const url = win.URL.createObjectURL(blob);
			downloadFile(doc, url, "mermaid.png");
			win.setTimeout(() => win.URL.revokeObjectURL(url), 1000);
		} catch {
			if (!signal.aborted) status.textContent = text.exportFailed;
		}
	}

	function setDiagramActions() {
		const canvasMode = doc.createElement("select");
		canvasMode.setAttribute("aria-label", text.canvas);
		for (const [mode, name] of [
			["site", text.canvasSite],
			["light", text.canvasLight],
			["dark", text.canvasDark],
		]) {
			const option = doc.createElement("option");
			option.value = mode;
			option.textContent = name;
			canvasMode.append(option);
		}
		canvasMode.addEventListener("change", () => {
			viewport.dataset.rdiCanvas = canvasMode.value;
		});
		actions.append(
			button(text.zoomOut, () => applyZoom("out")),
			button(text.zoomIn, () => applyZoom("in")),
			button(text.zoomReset, () => applyZoom("reset")),
			canvasMode,
			button(text.download, () => void exportDiagram(viewport, "svg")),
		);
	}

	function open(trigger, frame, nextKind) {
		if (typeof dialog.showModal !== "function" || doc.querySelector(".rdi-dialog[open]")) return;
		const table = frame.matches("table") ? frame : frame.querySelector("table");
		if (nextKind === "table" && !canPreviewTable(table)) {
			status.textContent = text.previewUnavailable;
			return;
		}
		const images = diagramImages(frame);
		if (nextKind === "diagram" && !images.length) return;
		opener = trigger;
		kind = nextKind;
		title.textContent = kind === "table" ? text.tableTitle : text.diagramTitle;
		dialog.setAttribute("aria-label", title.textContent);
		viewport.dataset.rdiKind = kind;
		if (kind === "table") {
			viewport.replaceChildren(cloneStaticTable(table, "rdi-preview-" + ++nextId + "-"));
		} else {
			const canvas = doc.createElement("div");
			canvas.className = "rdi-diagram-canvas";
			canvas.append(...images.map((img) => img.cloneNode(true)));
			viewport.replaceChildren(canvas);
			applyZoom("reset");
			setDiagramActions();
		}
		trigger.focus({ preventScroll: true });
		try {
			dialog.append(status);
			dialog.showModal();
		} catch {
			reset(false);
			return;
		}
		close.focus({ preventScroll: true });
		viewport.scrollTo(0, 0);
		if (shouldAnimate()) {
			motion = dialog.animate([collapsed, { opacity: 1, transform: "none" }], { duration: 180, easing: "ease-out" });
		}
	}

	root.addEventListener(
		"click",
		(event) => {
			const target = event.target instanceof win.Element ? event.target : null;
			const trigger = target?.closest("button[data-rdi-action]");
			const frame = frames.get(trigger?.closest("rc-doc-toolbar"));
			if (!frame || frame.closest("[data-rdi-root]") !== root) return;
			const action = trigger.dataset.rdiAction;
			if (action === "copy") void copyText(frame.getAttribute("data-rdi-source"), trigger);
			if (action === "open") open(trigger, frame, isDiagram(frame) ? "diagram" : "table");
			if ((action === "png" || action === "copy-image") && isDiagram(frame)) {
				void exportDiagram(frame, action);
			}
		},
		{ signal },
	);

	viewport.addEventListener(
		"click",
		(event) => {
			const link = event.target?.closest?.("a[href]");
			if (
				kind === "table" &&
				link &&
				(!link.target || link.target === "_self") &&
				!link.hasAttribute("download") &&
				!event.ctrlKey &&
				!event.metaKey &&
				!event.shiftKey &&
				!event.altKey
			)
				reset(true);
		},
		{ signal },
	);
	dialog.addEventListener(
		"cancel",
		(event) => {
			event.preventDefault();
			dismiss();
		},
		{ signal },
	);
	dialog.addEventListener(
		"close",
		() => {
			if (!dialog.open && opener) reset(true);
		},
		{ signal },
	);

	function dispose() {
		if (signal.aborted) return;
		controller.abort();
		for (const timer of feedback.values()) win.clearTimeout(timer);
		feedback.clear();
		for (const toolbar of frames.keys()) toolbar.remove();
		frames.clear();
		for (const clean of extras) clean();
		reset(false);
		delete root.dataset.rdiReady;
		dialog.remove();
		status.remove();
		mounted.delete(root);
	}
	mounted.set(root, dispose);
	return dispose;
}
