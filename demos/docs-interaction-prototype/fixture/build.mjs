import { renderToString } from "vue/server-renderer";
import { createElement } from "react";
import { renderToStaticMarkup, renderToString as reactRender } from "react-dom/server";
import { renderMermaidSVG } from "beautiful-mermaid";
import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { svgImageUrl } from "../src/contract.mjs";
import { chart } from "./content.mjs";
import { vueApp } from "./vue.mjs";
import { DocsContent, ReactDocs } from "./react.mjs";

const dist = new URL("./dist/", import.meta.url);
await mkdir(dist, { recursive: true });
const images = Object.fromEntries(
	[
		["light", { bg: "#fff", fg: "#222c45" }],
		["dark", { bg: "#151927", fg: "#eff0fa" }],
	].map(([name, colors]) => [name, svgImageUrl(renderMermaidSVG(chart, colors))]),
);
const html = renderToStaticMarkup(createElement(DocsContent, { images }));
const fixtures = [
	["vue", await renderToString(vueApp(images)), { images }],
	["react", reactRender(createElement(ReactDocs, { html })), { html }],
];
for (const [kind, markup, data] of fixtures) {
	const payload = JSON.stringify({ kind, ...data }).replaceAll("<", "\\u003c");
	const page = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>文档互动原型 · ${kind}</title><link rel="stylesheet" href="./styles.css"><link rel="stylesheet" href="./fixture.css"></head>
<body><main><nav aria-label="原型导航"><a href="./vue.html">Vue</a> <a href="./react.html">React</a> <button type="button" id="theme">切换主题</button> <button type="button" id="leave">卸载正文</button></nav><div id="app">${markup}</div></main>
<script type="application/json" id="fixture-data">${payload}</script><script type="module" src="./client.js"></script></body></html>`;
	await writeFile(new URL(kind + ".html", dist), page);
}
await writeFile(new URL("styles.css", dist), await readFile(new URL("../src/styles.css", import.meta.url)));
await writeFile(new URL("fixture.css", dist), await readFile(new URL("./fixture.css", import.meta.url)));
await build({
	entryPoints: [fileURLToPath(new URL("./client.mjs", import.meta.url))],
	outfile: fileURLToPath(new URL("client.js", dist)),
	bundle: true,
	format: "esm",
	minify: true,
	define: { "process.env.NODE_ENV": '"production"' },
});
