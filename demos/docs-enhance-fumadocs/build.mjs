import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { evaluate } from "@mdx-js/mdx";
import { build } from "esbuild";
import { frontmatter } from "fumadocs-core/content/md/frontmatter";
import { applyMdxPreset } from "fumadocs-mdx/config";
import mdx from "fumadocs-ui/mdx";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as runtime from "react/jsx-runtime";
import remark from "@ruan-cat/docs-enhance/remark";
import mermaid from "@ruan-cat/docs-enhance/remark-mermaid";

const options = await applyMdxPreset({
	remarkPlugins: [remark, mermaid],
	remarkImageOptions: false,
	rehypeCodeOptions: false,
})();
// Keep the Fumadocs table wrapper. Static pages need native links and no React-only controls.
const components = {
	...mdx,
	a: "a",
	img: "img",
	pre: "pre",
	h1: "h1",
	h2: "h2",
	h3: "h3",
	h4: "h4",
	h5: "h5",
	h6: "h6",
};
const pages = [];
for (const file of (await readdir("content")).sort()) {
	if (!file.endsWith(".md")) continue;
	const path = "content/" + file;
	const { content, data } = frontmatter(await readFile(path, "utf8"));
	const { default: Body } = await evaluate({ path, value: content }, { ...options, ...runtime, format: "md" });
	pages.push({ file: file.slice(0, -3) + ".html", title: data.title, Body });
}

await mkdir("dist", { recursive: true });
await build({ entryPoints: ["client.mjs"], outdir: "dist", bundle: true, format: "esm" });
for (const { file, title, Body } of pages) {
	const html = h(
		"html",
		{ lang: "zh-CN" },
		h(
			"head",
			null,
			h("meta", { charSet: "utf-8" }),
			h("meta", { name: "viewport", content: "width=device-width, initial-scale=1" }),
			h("title", null, title),
			h("link", { rel: "stylesheet", href: "./client.css" }),
		),
		h(
			"body",
			{ style: { maxWidth: "56rem", margin: "auto", padding: "1rem" } },
			h(
				"nav",
				{ style: { display: "flex", gap: "1rem", flexWrap: "wrap" } },
				...pages.map((p) => h("a", { href: "./" + encodeURIComponent(p.file) }, p.title)),
				h("button", { id: "theme" }, "切换主题"),
			),
			h("article", { className: "prose" }, h("h1", null, title), h(Body, { components })),
			h("script", { type: "module", src: "./client.js" }),
		),
	);
	// HTML parsing otherwise normalizes literal CRLF inside attributes to LF.
	const markup = renderToStaticMarkup(html).replace(/data-rdi-source="[^"]*"/g, (attr) =>
		attr.replaceAll("\r", "&#13;"),
	);
	await writeFile("dist/" + file, "<!doctype html>" + markup);
}

if (process.argv.includes("--dev")) {
	const { default: sirv } = await import("sirv");
	createServer(sirv("dist", { dev: true })).listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173"));
}
