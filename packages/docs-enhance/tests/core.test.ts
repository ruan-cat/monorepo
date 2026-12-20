import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import MarkdownIt from "markdown-it";
import { unified } from "unified";
import parse from "remark-parse";
import gfm from "remark-gfm";
import { enhanceDocs } from "../dist/index.js";
import tables from "../dist/markdown-it.js";
import remark from "../dist/remark.js";
import diagrams from "../dist/markdown-it-mermaid.js";
import remarkDiagrams from "../dist/remark-mermaid.js";

const source = "| Name | Link |\r\n| :--- | ---: |\r\n| a\\|b | [x](#x) |";
const md = new MarkdownIt().use(tables).use(tables).use(diagrams);
const processor = unified().use(parse).use(gfm).use(remark).use(remarkDiagrams);
test("Markdown-it extracts an exact source range and escapes attributes", () => {
	const root = new Window().document.body;
	root.innerHTML = md.render("intro\r\n\r\n" + source + "\r\n\r\nafter");
	assert.equal(root.querySelector("table")?.dataset.rdiSource, source);
	root.innerHTML = md.render(source.replace("Name", '" autofocus="1'));
	assert.equal(root.querySelector("table")?.hasAttribute("autofocus"), false);
});
test("remark keeps exact positions and leaves dynamic cells alone", () => {
	const tree = processor.runSync(processor.parse(source), source);
	assert.equal(tree.children[0].data.hProperties["data-rdi-source"], source);
	const node = {
		type: "table",
		children: [{ type: "mdxJsxTextElement" }],
		position: { start: { offset: 0 }, end: { offset: 5 } },
	};
	remark()({ type: "root", children: [node] }, { value: source });
	assert.ok(!("data" in node));
});
test("two compilation paths preserve unsupported fences and render supported diagrams", () => {
	for (const ok of [true, false]) {
		const text = "```mermaid\n" + (ok ? "flowchart LR\n A --> B" : "timeline\n 2025 : test") + "\n```";
		assert.equal(md.render(text).includes("data-rdi-diagram"), ok);
		const tree = processor.runSync(processor.parse(text), text);
		assert.equal(tree.children[0].type, ok ? "paragraph" : "code");
	}
});
test("custom element mounts once and disposes with the original table intact", async () => {
	const win = new Window();
	const root = win.document.body;
	root.innerHTML = md.render(source);
	const table = root.querySelector("table");
	const copied: string[] = [];
	const dispose = enhanceDocs(root, {
		theme: "vitepress",
		copy: async (text) => {
			copied.push(text);
		},
	});
	assert.equal(enhanceDocs(root), dispose);
	assert.equal(root.querySelectorAll("rc-doc-toolbar").length, 1);
	root.querySelector('[data-rdi-action="copy"]').click();
	assert.deepEqual(copied, [source]);
	dispose();
	dispose();
	assert.equal(root.querySelector("table"), table);
	assert.equal(root.querySelector("dialog,rc-doc-toolbar"), null);
	assert.equal(root.hasAttribute("data-rdi-theme"), false);
	enhanceDocs(root)();
	await win.happyDOM.close();
});

test("VitePress literal table renderer retains focus and source", () => {
	const host = new MarkdownIt();
	host.renderer.rules.table_open = () => '<table tabindex="0">';
	const root = new Window().document.body;
	root.innerHTML = host.use(tables).render(source);
	const table = root.querySelector("table");
	assert.equal(table?.dataset.rdiSource, source);
	assert.equal(table?.tabIndex, 0);
	assert.equal(table?.dataset.rdiStatic, "");
});
test("a zero-size flowchart stays readable in both Markdown paths", () => {
	const source = "flowchart LR\n 提交[任务提交] --> 分流[地区分流]";
	const fence = "```mermaid\n" + source + "\n```";
	const doc = new Window().document;
	doc.body.innerHTML = md.render(fence);
	assert.equal(doc.querySelectorAll("[data-rdi-diagram]").length, 0);
	assert.equal(doc.querySelector("code")?.textContent.trim(), source);
	const tree = processor.runSync(processor.parse(fence), fence);
	assert.equal(tree.children[0].type, "code");
	assert.equal(tree.children[0].value, source);
});
test("modal blocks only unmodified site search chords and releases them on dispose", async () => {
	const win = new Window();
	const body = win.document.body;
	const dispose = enhanceDocs(body);
	const dialog = body.querySelector("dialog")!;
	const allowed = (options) =>
		dialog.dispatchEvent(new win.KeyboardEvent("keydown", { key: "k", bubbles: true, cancelable: true, ...options }));
	assert.ok(allowed({ ctrlKey: true }));
	dialog.open = true;
	assert.equal(allowed({ ctrlKey: true }), false);
	assert.equal(allowed({ metaKey: true }), false);
	assert.ok(allowed({ ctrlKey: true, shiftKey: true }));
	assert.ok(allowed({ key: "Escape" }));
	dialog.open = false;
	assert.ok(allowed({ ctrlKey: true }));
	dispose();
	await win.happyDOM.close();
});
test("sequence labels use a readable palette on both exported canvases", () => {
	const win = new Window();
	const doc = win.document;
	doc.body.innerHTML = md.render("```mermaid\nsequenceDiagram\n A->>B: test\n```");
	const images = Array.from(doc.querySelectorAll("img"));
	assert.equal(images.length, 2);
	function luminance(hex: string) {
		const [r, g, b] = hex
			.match(/../g)!
			.map((pair) => parseInt(pair, 16) / 255)
			.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	}
	for (const img of images) {
		const svg = decodeURIComponent(img.src);
		const [a, b] = ["bg", "muted"]
			.map((name) => luminance(svg.match(new RegExp("--" + name + ":#([0-9a-f]{6})", "i"))![1]))
			.sort((a, b) => a - b);
		assert.ok((b + 0.05) / (a + 0.05) >= 4.5);
	}
});

test("table icons and in-button failure feedback survive an unavailable clipboard", async () => {
	const win = new Window();
	const root = win.document.body;
	root.innerHTML = md.render(source);
	const dispose = enhanceDocs(root, {
		copy: async () => {
			throw new Error("denied");
		},
	});
	const buttons = root.querySelectorAll("rc-doc-toolbar button, .rdi-dialog-bar > button");
	assert.equal(buttons.length, 3);
	for (const button of buttons) {
		const svg = button.querySelector("svg");
		assert.equal(svg?.getAttribute("aria-hidden"), "true");
		assert.equal(svg?.getAttribute("width"), "16");
		assert.ok(svg?.querySelector("path"));
	}
	buttons[0].click();
	await new Promise((resolve) => setTimeout(resolve, 0));
	assert.equal(buttons[0].textContent, "复制失败");
	dispose();
	await win.happyDOM.close();
});
