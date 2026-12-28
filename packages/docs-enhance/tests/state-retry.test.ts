import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { before, beforeEach, test } from "node:test";
import MarkdownIt from "markdown-it";
import { unified } from "unified";
import parse from "remark-parse";

const knownError = "java.lang.IllegalStateException: Invalid hitboxes for scanline constraint calculation.";
const state = "stateDiagram-v2\n[*] --> A";
const calls: [string, string, number | undefined][] = [];
let results: (string | Error)[];
let md: MarkdownIt;
const processor = unified().use(parse);

// Substitute only the external renderer while importing the two built adapters in this test process.
before(async () => {
	const hooks = registerHooks({
		resolve(specifier, context, nextResolve) {
			if (specifier === "beautiful-mermaid") return { url: import.meta.url, shortCircuit: true };
			return nextResolve(specifier, context);
		},
	});
	try {
		md = new MarkdownIt().use((await import("../dist/markdown-it-mermaid.js")).default);
		processor.use<[], ReturnType<typeof processor.parse>>((await import("../dist/remark-mermaid.js")).default);
	} finally {
		hooks.deregister();
	}
});

beforeEach(() => {
	calls.length = 0;
	results = [];
});

export function renderMermaidSVG(
	source: string,
	options: { bg: string; fg: string; muted: string; nodeSpacing?: number },
) {
	assert.deepEqual(
		[options.fg, options.muted],
		options.bg === "#ffffff" ? ["#222c45", "#475569"] : ["#eff0fa", "#cbd5e1"],
	);
	calls.push([source, options.bg, options.nodeSpacing]);
	const result = results.shift();
	if (result instanceof Error) throw result;
	return result ?? '<svg width="80" height="60"></svg>';
}

function fence(source: string) {
	return "```mermaid\n" + source + "\n```";
}

test("normal state diagrams use only the default light and dark layouts", () => {
	assert.match(md.render(fence(state)), /data-rdi-diagram/);
	assert.deepEqual(calls, [
		[state, "#ffffff", undefined],
		[state, "#151927", undefined],
	]);
});

test("a dark layout error restarts both themes once with the original source", () => {
	const directed = "%% keep comment\nstateDiagram-v2\ndirection LR\n[*] --> A";
	results = ['<svg id="discarded"/>', new Error(knownError)];
	const html = md.render(fence(directed));
	assert.match(html, /data-rdi-diagram/);
	assert.doesNotMatch(html, /discarded/);
	assert.deepEqual(calls, [
		[directed, "#ffffff", undefined],
		[directed, "#151927", undefined],
		[directed, "#ffffff", 12],
		[directed, "#151927", 12],
	]);
});

test("other diagram types and unrelated errors keep the original fence without retry", () => {
	for (const [source, message] of [
		["flowchart LR\n A --> B", knownError],
		["stateDiagram-v20\n[*] --> A", knownError],
		[state, "Invalid hitboxes"],
		[state, "Unexpected token"],
	]) {
		calls.length = 0;
		results = [new Error(message)];
		assert.equal(md.render(fence(source)), new MarkdownIt().render(fence(source)));
		assert.deepEqual(calls, [[source, "#ffffff", undefined]]);
	}
});

test("invalid dark dimensions fall back without a spacing retry", () => {
	results = ["<svg/>", '<svg viewBox="0 0 0 0"/>'];
	assert.equal(md.render(fence(state)), new MarkdownIt().render(fence(state)));
	assert.deepEqual(
		calls.map((call) => call[2]),
		[undefined, undefined],
	);
});

test("a failed retry leaves the original code in both hosts", () => {
	for (const host of ["Markdown-it", "remark"]) {
		calls.length = 0;
		results = [new Error(knownError), "<svg/>", new Error(knownError)];
		const text = fence(state);
		if (host === "Markdown-it") {
			assert.equal(md.render(text), new MarkdownIt().render(text));
		} else {
			const tree = processor.runSync(processor.parse(text), text);
			assert.deepEqual(tree, processor.parse(text));
		}
		assert.deepEqual(calls, [
			[state, "#ffffff", undefined],
			[state, "#ffffff", 12],
			[state, "#151927", 12],
		]);
	}
});
