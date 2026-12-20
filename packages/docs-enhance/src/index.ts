import { actionIcon } from "./icons.mjs";
import { enhanceDocs as mount } from "./enhance.mjs";
import type { labels } from "./contract";

type Labels = { [K in keyof typeof labels]: string };
export interface Options {
	theme?: "vitepress" | "docus" | "fumadocs";
	labels?: Partial<Labels>;
	copy?: (source: string, doc: Document) => Promise<void>;
}

const instances = new WeakMap<HTMLElement, () => void>();

/** Explicit activation after hydration. Do not register elements during SSR. */
export function enhanceDocs(root: HTMLElement, options: Options = {}): () => void {
	const existing = instances.get(root);
	if (existing) return existing;
	const win = root.ownerDocument.defaultView;
	if (!win?.customElements) return () => {};
	if (!win.customElements.get("rc-doc-toolbar")) {
		win.customElements.define(
			"rc-doc-toolbar",
			class extends win.HTMLElement {
				configure(text: Labels, diagram: boolean, source: boolean, preview: boolean, clipboard: boolean) {
					this.className = "rdi-actions";
					const add = (action: string, label: string) => {
						const button = this.ownerDocument.createElement("button");
						button.type = "button";
						button.dataset.rdiAction = action;
						if (action === "open") button.setAttribute("aria-haspopup", "dialog");
						if (action === "copy" || action === "open") button.append(actionIcon(this.ownerDocument, action));
						const caption = this.ownerDocument.createElement("span");
						if (action === "copy") {
							caption.dataset.copyLabel = "";
							caption.setAttribute("aria-live", "polite");
						}
						caption.textContent = label;
						button.append(caption);
						this.append(button);
					};
					this.dataset.kind = diagram ? "diagram" : "table";
					if (source) add("copy", diagram ? text.copyDiagram : text.copyTable);
					if (preview) add("open", diagram ? text.openDiagram : text.openTable);
					if (diagram && clipboard) add("copy-image", text.copyImage);
					if (diagram) add("png", text.png);
				}
			},
		);
	}
	const original = ["data-rdi-root", "data-rdi-theme", "data-rdi-ready"].map(
		(key) => [key, root.getAttribute(key)] as const,
	);
	root.dataset.rdiRoot = "";
	if (options.theme) root.dataset.rdiTheme = options.theme;
	const cleanup = mount(root, options);
	const dispose = () => {
		if (instances.get(root) !== dispose) return;
		cleanup();
		for (const [key, value] of original) {
			if (value === null) root.removeAttribute(key);
			else root.setAttribute(key, value);
		}
		instances.delete(root);
	};
	instances.set(root, dispose);
	return dispose;
}
