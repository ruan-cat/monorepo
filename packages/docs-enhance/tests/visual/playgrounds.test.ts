import { execFile } from "node:child_process";
import { once } from "node:events";
import { createServer, type Server } from "node:http";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { chromium, type Browser, type Locator, type Page } from "playwright";
import sirv from "sirv";
import { afterAll, beforeAll, expect, it } from "vitest";

const sites = [
	{ name: "docus", output: ".output/public", base: "/docs", path: "/docs/cases", table: "建议机器" },
	{ name: "fumadocs", output: "dist", base: "/", path: "/cases", table: "入队任务" },
	{ name: "vitepress", output: ".vitepress/dist", base: "/", path: "/", table: "检查项" },
];
const shots = resolve(process.env.RDI_SHOTS || "node_modules/.cache/docs-enhance-visual");
const servers: Server[] = [];
const origins = new Map<string, string>();
let browser: Browser;

beforeAll(async () => {
	for (const site of sites) {
		const root = resolve("../../demos/docs-enhance-" + site.name, site.output);
		const server = createServer(sirv(root, { extensions: ["html"] }));
		servers.push(server);
		server.listen(0, "127.0.0.1");
		await once(server, "listening");
		const address = server.address();
		if (!address || typeof address === "string") throw new Error("Missing local preview port");
		origins.set(site.name, "http://127.0.0.1:" + address.port);
	}
	browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
});

afterAll(async () => {
	for (const server of servers) {
		server.close();
		server.closeAllConnections();
	}
	await browser?.close();
});

async function checkIcon(scope: Locator, name: string) {
	const icon = scope.getByRole("button", { name, exact: true }).locator("svg");
	expect(await icon.count(), name).toBe(1);
	await expect
		.poll(
			() =>
				icon.evaluate((el: SVGSVGElement) => {
					const rect = el.getBoundingClientRect();
					return (
						el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
						Math.min(rect.width, rect.height) >= 14 &&
						el.getBBox().width > 0
					);
				}),
			{ message: name + " 图标不可见" },
		)
		.toBe(true);
}

// Compare the actual paint with a transparent control in the same browser.
// This avoids OS-specific font and antialiasing baselines.
async function checkRing(page: Page, trigger: Locator) {
	const options = { animations: "disabled", scale: "css" } as const;
	const painted = await trigger.screenshot(options);
	const control = await trigger.screenshot({
		...options,
		style: "rc-doc-toolbar button:focus-visible { outline-color: transparent !important }",
	});
	const edges = await page.evaluate(
		async ([first, second]) => {
			async function decode(data: string) {
				const image = new Image();
				image.src = "data:image/png;base64," + data;
				await image.decode();
				const canvas = document.createElement("canvas");
				canvas.width = image.width;
				canvas.height = image.height;
				const ctx = canvas.getContext("2d")!;
				ctx.drawImage(image, 0, 0);
				return ctx.getImageData(0, 0, image.width, image.height);
			}
			const [a, b] = await Promise.all([decode(first), decode(second)]);
			const { width, height } = a;
			function changed(x: number, y: number) {
				const i = (y * width + x) * 4;
				return [0, 1, 2].some((c) => Math.abs(a.data[i + c] - b.data[i + c]) >= 40);
			}
			// Skip rounded corners. Sample the outer four CSS pixels along each straight edge.
			function coverage(length: number, sample: (position: number, depth: number) => boolean) {
				let count = 0;
				for (let i = 9; i < length - 9; i++) if ([0, 1, 2, 3].some((d) => sample(i, d))) count++;
				return count / (length - 18);
			}
			return {
				top: coverage(width, changed),
				bottom: coverage(width, (x, d) => changed(x, height - 1 - d)),
				left: coverage(height, (y, d) => changed(d, y)),
				right: coverage(height, (y, d) => changed(width - 1 - d, y)),
			};
		},
		[painted.toString("base64"), control.toString("base64")],
	);
	for (const [side, ratio] of Object.entries(edges)) expect(ratio, side + " focus coverage").toBeGreaterThan(0.9);
}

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
