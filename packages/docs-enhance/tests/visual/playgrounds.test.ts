import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { chromium, type Browser } from "playwright";
import { checkIcon, checkRing, preview, shots } from "./browser";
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
					await page.keyboard.press("Escape");
					await modal.waitFor({ state: "hidden" });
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

it("三站原版交互回归（复制、图表工具栏、中文查看器、导出、快捷键与换页）", async () => {
	const urls = sites.map((site) => new URL(site.base, origins.get(site.name)).href);
	await promisify(execFile)(process.execPath, ["tests/browser-parity.mjs", ...urls], {
		env: { ...process.env, RDI_SHOTS: shots },
		timeout: 150_000,
	});
}, 160_000);
