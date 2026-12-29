import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { chromium, type Browser } from "playwright";
import { checkIcon, checkRing, checkViewerFocus, preview, shots } from "./browser";
import { afterAll, beforeAll, expect, it } from "vitest";

const sites = [
	{ name: "docus", output: ".output/public", base: "/docs", path: "/docs/cases", table: "建议机器" },
	{ name: "fumadocs", output: "dist", base: "/", path: "/cases", table: "入队任务" },
	{ name: "vitepress", output: ".vitepress/dist", base: "/", path: "/", table: "检查项" },
];
const origins = new Map<string, string>();
let browser: Browser;

beforeAll(async () => {
	for (const site of sites) {
		const root = resolve("../../demos/docs-enhance-" + site.name, site.output);
		origins.set(site.name, await preview(root));
	}
	browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
});

afterAll(async () => {
	await browser?.close();
});

for (const site of sites) {
	for (const width of [1440, 390]) {
		for (const colorScheme of ["light", "dark"] as const) {
			const label = [site.name, width, colorScheme].join("-");
			it(label + " 表格焦点框与 Mermaid 工具栏、查看器", async () => {
				const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme });
				page.setDefaultTimeout(8_000);
				const shot = (state: string) =>
					page.screenshot({ path: resolve(shots, label + "-" + state + ".png"), animations: "disabled" });
				try {
					const response = await page.goto(new URL(site.path, origins.get(site.name)).href);
					expect(response?.ok()).toBe(true);
					const table = page.locator("table[data-rdi-source]").filter({ hasText: site.table });
					const bar = table.locator("xpath=preceding-sibling::rc-doc-toolbar[1]");
					const expand = bar.getByRole("button", { name: "放大表格" });
					await expand.waitFor();
					if (site.name === "fumadocs" && colorScheme === "dark") await page.locator("#theme").click();
					await page.waitForFunction(
						(dark) => document.documentElement.classList.contains("dark") === dark,
						colorScheme === "dark",
					);
					await page.evaluate(() => document.fonts.ready);
					await expand.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
					for (const name of ["复制表格", "放大表格"]) await checkIcon(bar, name);
					const before = await expand.boundingBox();
					expect(before).toMatchObject({ width: 106, height: 40 });
					const copy = await bar.getByRole("button", { name: "复制表格" }).boundingBox();
					expect(before!.x - copy!.x - copy!.width).toBeCloseTo(8, 0);
					expect((await table.boundingBox())!.y - before!.y - before!.height).toBeCloseTo(8, 0);
					await shot("before");
					for (const via of ["escape", "close"]) {
						if (via === "escape") await expand.click();
						else await expand.press("Enter");
						const dialog = page.locator("dialog[open]");
						await dialog.locator("table").waitFor();
						if (via === "escape") await shot("fullscreen");
						if (via === "escape") await page.keyboard.press("Escape");
						else await dialog.getByRole("button", { name: "关闭" }).click();
						await dialog.waitFor({ state: "hidden" });
						await shot(via);
						expect(await expand.evaluate((el) => el === document.activeElement && el.matches(":focus-visible"))).toBe(
							true,
						);
						expect(await expand.boundingBox()).toEqual(before);
						await checkRing(page, expand);
					}
					const preview = page.getByRole("button", { name: "放大 Mermaid 图表" }).first();
					await preview.scrollIntoViewIfNeeded();
					await preview.hover();
					const card = page.locator(".diagview-wrapper").first();
					await card.locator("[data-diagview-init] > svg").waitFor();
					for (const name of ["复制图片", "下载 PNG", "全屏查看"]) await checkIcon(card, name);
					await shot("toolbar");
					await preview.press("Enter");
					const modal = page.locator("#diagview-modal.open");
					await modal.getByRole("textbox", { name: "搜索图中节点" }).waitFor();
					await modal.locator("svg .node").first().waitFor();
					await shot("viewer");
					// Common hides the extra edge on selected buttons. Keyboard focus must still be visible.
					const reset =
						site.name === "docus" && width === 390
							? await page.addStyleTag({ content: "#diagview-modal { --dv-accent-edge: initial; }" })
							: undefined;
					if (reset) {
						expect(await modal.evaluate((el) => getComputedStyle(el).getPropertyValue("--dv-accent-edge").trim())).toBe(
							"",
						);
					}
					await checkViewerFocus(page, modal);
					await reset?.evaluate((el) => el.remove());
					await page.keyboard.press("Escape");
					await modal.waitFor({ state: "hidden" });

					if (site.name === "vitepress") {
						await page.goto(new URL("/cases", origins.get(site.name)).href);
						await page.waitForFunction(
							(dark) => document.documentElement.classList.contains("dark") === dark,
							colorScheme === "dark",
						);
					}
					const state = page.locator(".rdi-diagram").filter({ hasText: "stateDiagram-v2" });
					const graph = state.locator(".rdi-viewer-canvas > svg");
					await graph.waitFor();
					await graph.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
					expect(await graph.locator(".node").count()).toBe(4);
					expect(await graph.locator(".edge").count()).toBe(2);
					for (const [from, to, label] of [
						["_start", "A", "abc"],
						["_start2", "B", "测试标签测试标签"],
					]) {
						const endpoints = `[data-from="${from}"][data-to="${to}"]`;
						for (const id of [from, to]) {
							expect(await graph.locator(`.node[data-id="${id}"]`).isVisible()).toBe(true);
						}
						const arrow = await graph.locator(".edge" + endpoints).getAttribute("marker-end");
						expect(arrow).toMatch(/^url\(#rdi-\d+-arrowhead\)$/);
						expect(await graph.locator(`marker[id="${arrow!.slice(5, -1)}"] polygon`).count()).toBe(1);
						const text = graph.locator(".edge-label" + endpoints + " text");
						expect(await text.textContent()).toBe(label);
						expect(await text.isVisible()).toBe(true);
					}
					const overlaps = await graph.evaluate((svg) => {
						const rects = Array.from(svg.querySelectorAll(".node, .edge-label text"), (el) =>
							el.getBoundingClientRect(),
						);
						return rects.some((a, i) =>
							rects
								.slice(i + 1)
								.some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom),
						);
					});
					expect(overlaps).toBe(false);
					await shot("state");
				} catch (error) {
					await shot("failure").catch(() => {});
					throw error;
				} finally {
					await page.close();
				}
			});
		}
	}
}

// Start outside the viewport. Scrolling to the diagram first would let DiagView wrap it before Tab.
for (const fallback of [false, true]) {
	it(`窄屏暗色首次 Tab 到图表时保持键盘焦点（${fallback ? "兼容路径" : "原生移动"}）`, async () => {
		const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: "dark" });
		page.setDefaultTimeout(8_000);
		try {
			if (fallback) {
				await page.addInitScript(() => Object.defineProperty(Element.prototype, "moveBefore", { value: undefined }));
			}
			await page.goto(new URL("/cases", origins.get("vitepress")).href);
			await page.waitForFunction(() => document.documentElement.classList.contains("dark"));
			const canvas = await page.locator(".rdi-viewer-canvas").first().elementHandle();
			if (!canvas) throw new Error("缺少图表画布");
			await page
				.locator("#流转关系 .header-anchor")
				.evaluate((el) => (el as HTMLElement).focus({ preventScroll: true }));
			expect(await canvas.getAttribute("data-diagview-init")).toBeNull();
			await page.keyboard.press("Tab");
			await page.waitForFunction((el) => el.hasAttribute("data-diagview-init"), canvas);
			expect(await canvas.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
			await page.keyboard.press("Enter");
			const modal = page.locator("#diagview-modal.open");
			await modal.waitFor();
			await page.waitForFunction(() => history.state?.diagviewModal);
			await page.keyboard.press("Escape");
			await modal.waitFor({ state: "hidden" });
			await page.waitForFunction(() => !history.state?.diagviewModal);
			expect(await canvas.evaluate((el) => document.activeElement === el)).toBe(true);
		} finally {
			await page.close();
		}
	});
}

// Start each entry on a fresh article. Opening a flowchart first can mask the dual-start diagram's first-close bug.
for (const diagram of ["flowchart LR", "stateDiagram-v2"]) {
	for (const via of ["SVG", "Enter", "工具栏"]) {
		it(`VitePress 首次还焦 ${diagram} ${via}`, async () => {
			const page = await browser.newPage();
			page.setDefaultTimeout(8_000);
			try {
				const url = new URL("/cases", origins.get("vitepress")).href;
				await page.goto(url);
				const card = page.locator(".rdi-diagram").filter({ hasText: diagram });
				const canvas = card.locator(".rdi-viewer-canvas");
				await canvas.scrollIntoViewIfNeeded();
				await card.locator(".rdi-viewer-canvas[data-diagview-init]").waitFor();
				const svg = canvas.locator(":scope > svg");
				await svg.waitFor();
				if (via === "工具栏") await canvas.hover();
				const trigger = via === "工具栏" ? card.getByRole("button", { name: "全屏查看" }) : canvas;
				const opener = await trigger.elementHandle();
				if (!opener) throw new Error("缺少查看器触发节点");
				expect(page.url()).toBe(url);
				if (via === "SVG") await svg.click();
				else if (via === "Enter") await canvas.press("Enter");
				else await trigger.click();
				const modal = page.locator("#diagview-modal.open");
				await modal.getByRole("textbox", { name: "搜索图中节点" }).waitFor();
				await page.waitForFunction(() => history.state?.diagviewModal);
				await page.keyboard.press("Escape");
				await modal.waitFor({ state: "hidden" });
				await page.waitForFunction(() => !history.state?.diagviewModal);
				// VitePress may replace the article after popstate and the first focus event.
				await page.waitForTimeout(600);
				expect(page.url()).toBe(url);
				const focus = await opener.evaluate((el) => ({
					connected: el.isConnected,
					focused: document.activeElement === el,
				}));
				expect(focus).toEqual({ connected: true, focused: true });
			} catch (error) {
				const path = resolve(shots, `vitepress-first-focus-${diagram}-${via}-failure.png`);
				await page.screenshot({ path, animations: "disabled" }).catch(() => {});
				throw error;
			} finally {
				await page.close();
			}
		});
	}
}

it("三站原版交互回归（复制、图表工具栏、中文查看器、导出、快捷键与换页）", async () => {
	const urls = sites.map((site) => new URL(site.base, origins.get(site.name)).href);
	await promisify(execFile)(process.execPath, ["tests/browser-parity.mjs", ...urls], {
		env: { ...process.env, RDI_SHOTS: shots },
		timeout: 150_000,
	});
}, 160_000);
