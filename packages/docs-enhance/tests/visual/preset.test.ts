import { resolve } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { afterAll, beforeAll, expect, it } from "vitest";
import { checkIcon, checkRing, checkViewerFocus, preview, shots } from "./browser";

let origin: string;
let browser: Browser;

beforeAll(async () => {
	origin = await preview(resolve("../vitepress-preset-config/src/docs/.vitepress/dist"));
	browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
});

afterAll(async () => {
	await browser?.close();
});

async function checkDiagrams(page: Page) {
	const doc = page.locator(".vp-doc");
	const figures = doc.locator("figure[data-rdi-diagram]");
	const canvases = doc.locator(".rdi-viewer-canvas");
	const timeline = doc.locator(".mermaid-container .mermaid-diagram-container > svg");
	// DiagView lazily initializes each canvas near the viewport.
	for (const index of [0, 1]) {
		await canvases.nth(index).scrollIntoViewIfNeeded();
		await doc.locator(".rdi-viewer-canvas[data-diagview-init]").nth(index).waitFor();
	}
	await doc.locator(".mermaid-container").first().scrollIntoViewIfNeeded();
	await timeline.first().waitFor();
	expect(await figures.count()).toBe(2);
	expect(await canvases.count()).toBe(2);
	expect(await doc.locator(".diagview-wrapper").count()).toBe(2);
	for (const [i, kind] of ["flowchart", "sequenceDiagram"].entries()) {
		expect(await figures.nth(i).getAttribute("data-rdi-source")).toMatch(new RegExp("^" + kind));
		expect(await figures.nth(i).isVisible()).toBe(false);
		await canvases.nth(i).locator("svg").first().waitFor();
	}
	expect(await doc.locator(".mermaid-container").count()).toBe(1);
	expect(await timeline.count()).toBe(1);
	expect(await timeline.textContent()).toContain("上线页面");
	return canvases.first();
}

type Shot = (state: string) => Promise<unknown>;

async function checkHistory(page: Page, path: string, shot: Shot) {
	// The preset can render controls before external resources finish loading.
	const url = new URL(path, origin).href;
	const response = await page.goto(url, { waitUntil: "commit" });
	expect(response?.ok()).toBe(true);
	expect(page.url()).toBe(url);
	const canvas = await checkDiagrams(page);
	const variant = path.includes(".html") ? "html-anchor" : "clean";
	await shot(variant + "-timeline");
	// Teek follows the heading at the top of the viewport and replaces the hash on scroll.
	if (variant === "html-anchor") {
		await page
			.locator(".vp-doc h2#渲染效果")
			.evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().top - 100, behavior: "instant" }));
		await page.waitForFunction(() => decodeURIComponent(location.hash) === "#渲染效果");
	} else {
		await canvas.scrollIntoViewIfNeeded();
	}
	await canvas.hover();
	const card = page.locator(".vp-doc .diagview-wrapper").first();
	for (const name of ["复制图片", "下载 PNG", "全屏查看"]) await checkIcon(card, name);
	await shot(variant + "-inline");
	const opener = await canvas.elementHandle();
	if (!opener) throw new Error("缺少流程图焦点节点");
	const beforeOpen = page.url();
	expect(new URL(beforeOpen).pathname).toBe(new URL(url).pathname);
	if (variant === "html-anchor") expect(beforeOpen).toBe(url);
	await canvas.press("Enter");
	const modal = page.locator("#diagview-modal.open");
	await modal.getByRole("textbox", { name: "搜索图中节点" }).waitFor();
	await page.waitForFunction(() => history.state?.diagviewModal);
	await shot(variant + "-modal");
	if (variant === "clean") await checkViewerFocus(page, modal);
	await page.keyboard.press("Escape");
	await modal.waitFor({ state: "hidden" });
	await page.waitForFunction(() => !history.state?.diagviewModal);
	// popstate can replace the article *after* focus was initially restored.
	await page.waitForTimeout(600);
	await shot(variant + "-return");
	expect(page.url()).toBe(beforeOpen);
	expect(
		await opener.evaluate((el) => el.isConnected && document.activeElement === el),
		path + " Esc 未返回原图面",
	).toBe(true);
	await opener.dispose();
}

async function checkTableRoute(page: Page, shot: Shot) {
	const doc = page.locator(".vp-doc");
	const documentRoot = await page.locator("html").elementHandle();
	if (!documentRoot) throw new Error("缺少预设站根节点");
	await doc.getByRole("link", { name: "Markdown 表格增强", exact: true }).click();
	const actions = doc.locator('rc-doc-toolbar[data-kind="table"]');
	const expand = actions.first().getByRole("button", { name: "放大表格" });
	await expand.waitFor();
	expect(new URL(page.url()).pathname.replace(/\.html$/, "")).toBe("/features/markdown-table");
	expect(await actions.count()).toBe(3);
	expect(await doc.getByRole("button", { name: "放大表格" }).count()).toBe(2);
	const live = doc.getByRole("checkbox", { name: "标记已读" });
	await live.check();
	expect(await actions.last().getByRole("button", { name: "放大表格" }).count()).toBe(0);
	await actions.last().getByRole("button", { name: "复制表格" }).click();
	expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("标记已读");
	expect(await live.isChecked()).toBe(true);
	await expand.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
	await checkIcon(actions.first(), "放大表格");
	await expand.click();
	await page.locator("dialog[open] table").waitFor();
	await shot("table-fullscreen");
	await page.keyboard.press("Escape");
	await page.locator("dialog[open]").waitFor({ state: "hidden" });
	await shot("table-return");
	expect(await expand.evaluate((el) => el === document.activeElement && el.matches(":focus-visible"))).toBe(true);
	await checkRing(page, expand);
	await doc.getByRole("link", { name: "Mermaid 流程图", exact: true }).click();
	await checkDiagrams(page);
	expect(await documentRoot.evaluate((el) => el === document.documentElement)).toBe(true);
	await documentRoot.dispose();
}

for (const width of [1440, 390]) {
	for (const colorScheme of ["light", "dark"] as const) {
		const label = "preset-" + width + "-" + colorScheme;
		it(label + " 新旧 Mermaid、.html 锚点、Esc 还焦与换页", async () => {
			const page = await browser.newPage({
				viewport: { width, height: 900 },
				colorScheme,
				permissions: ["clipboard-read", "clipboard-write"],
			});
			page.setDefaultTimeout(12_000);
			const shot = (state: string) =>
				page.screenshot({ path: resolve(shots, label + "-" + state + ".png"), animations: "disabled" });
			try {
				await page.route("**/*", (route) =>
					new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
				);
				for (const path of ["/features/mermaid", "/features/mermaid.html#渲染效果"]) {
					await checkHistory(page, path, shot);
					expect(await page.locator("html").evaluate((el) => el.classList.contains("dark"))).toBe(
						colorScheme === "dark",
					);
				}
				await checkTableRoute(page, shot);
			} catch (error) {
				await shot("failure").catch(() => {});
				throw error;
			} finally {
				await page.close();
			}
		});
	}
}
