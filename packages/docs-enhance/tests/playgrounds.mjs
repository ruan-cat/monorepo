// Check generated HTML without running browser scripts or fetching external assets.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Window } from "happy-dom";
import { enhanceDocs } from "../dist/index.js";

const paths = {
	vitepress: (page) => ".vitepress/dist/" + page + ".html",
	fumadocs: (page) => "dist/" + page + ".html",
	docus: (page) => ".output/public/docs" + (page === "index" ? "" : "/" + page) + ".html",
};
const requested = process.argv.slice(2);
for (const theme of requested.length ? requested : Object.keys(paths)) {
	assert.ok(Object.hasOwn(paths, theme), "Unknown playground " + theme);
	const base = new URL("../../../demos/docs-enhance-" + theme + "/", import.meta.url);
	for (const [page, tables, diagrams] of [
		["index", 1, 1],
		["cases", 6, 2],
		["navigation", 2, 1],
	]) {
		const html = await readFile(new URL(paths[theme](page), base), "utf8");
		const source = await readFile(new URL("../docs-enhance-content/" + page + ".md", base), "utf8");
		const win = new Window({
			settings: {
				disableJavaScriptEvaluation: true,
				disableJavaScriptFileLoading: true,
				disableCSSFileLoading: true,
				disableIframePageLoading: true,
			},
		});
		try {
			// Nuxt's relative fetch preloads cannot resolve against happy-dom's about:blank.
			const body = new win.DOMParser().parseFromString(
				html.replace(/<link[^>]*as="fetch"[^>]*>/gi, ""),
				"text/html",
			).body;
			const article = body.querySelector(theme === "vitepress" ? ".vp-doc" : "article");
			assert.ok(article, theme + "/" + page);
			if (theme === "docus") {
				assert.ok(article.hasAttribute("data-rdi-root"), "Docus SSR needs the CSS scope before hydration");
				assert.equal(article.dataset.rdiTheme, "docus");
				assert.equal(article.hasAttribute("data-rdi-ready"), false);
			}
			const blocks = [...article.querySelectorAll("table")];
			assert.equal(blocks.length, tables);
			const expected = source.replaceAll("\r\n", "\n").match(/(?:^\|.*\|$\n?)+/gm) ?? [];
			assert.deepEqual(
				blocks.map((node) => node.dataset.rdiSource?.replaceAll("\r\n", "\n")),
				expected.map((text) => text.trimEnd()),
			);
			for (const table of blocks) assert.ok(table.hasAttribute("data-rdi-static"));
			const pictures = article.querySelectorAll("[data-rdi-diagram],img[data-rdi-dark]");
			assert.equal(pictures.length, diagrams);
			for (const picture of pictures) {
				assert.ok(picture.dataset.rdiSource && source.replaceAll("\r\n", "\n").includes(picture.dataset.rdiSource));
				assert.match((picture.querySelector("img") ?? picture).getAttribute("src"), /^data:image\/svg\+xml/);
			}
			if (page === "cases") assert.match(article.textContent, /提交\[任务提交\]/);
			if (page === "index") assert.match(article.textContent, /timeline/);
			// Mount in a connected document to exercise the same element registry.
			win.document.body.innerHTML = article.innerHTML;
			const copied = [];
			const dispose = enhanceDocs(win.document.body, {
				theme,
				copy: async (value) => {
					copied.push(value);
				},
			});
			assert.equal(win.document.querySelectorAll("rc-doc-toolbar").length, tables + diagrams);
			for (const button of win.document.querySelectorAll('[data-rdi-action="copy"]')) button.click();
			assert.equal(copied.length, tables + diagrams);
			for (const text of copied) assert.ok(source.replaceAll("\r\n", "\n").includes(text.replaceAll("\r\n", "\n")));
			dispose();
			assert.equal(win.document.querySelectorAll("dialog,rc-doc-toolbar").length, 0);
			console.log(theme, page, { tables, diagrams });
		} finally {
			await win.happyDOM.close();
		}
	}
}
