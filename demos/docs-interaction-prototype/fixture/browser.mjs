import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { markdown } from "./content.mjs";
import { startServer } from "./server.mjs";

const { server, url } = await startServer();
const shotDir = process.env.RDI_SHOTS;
if (shotDir) await mkdir(shotDir, { recursive: true });
let browser;
try {
	browser = await chromium.launch({
		executablePath: process.env.CHROME_PATH || undefined,
		chromiumSandbox: true,
	});
	console.log("Chromium " + browser.version());
	for (const kind of ["vue", "react"]) {
		for (const theme of ["light", "dark"]) {
			const mobile = theme === "dark";
			const context = await browser.newContext({
				permissions: ["clipboard-read", "clipboard-write"],
				viewport: mobile ? { width: 390, height: 844 } : { width: 1200, height: 800 },
				reducedMotion: mobile ? "reduce" : "no-preference",
				acceptDownloads: true,
			});
			try {
				const page = await context.newPage();
				const errors = [];
				page.on("pageerror", (error) => errors.push(error.message));
				page.on("console", (entry) => {
					if (entry.type() === "error") errors.push(entry.text());
				});
				const response = await page.goto(url + "/" + kind + ".html");
				const serverHtml = await response.text();
				assert.match(serverHtml, /<table>/);
				assert.match(serverHtml, /data:image\/svg\+xml/);
				await page.locator("[data-rdi-ready]").waitFor();
				if (mobile) await page.getByRole("button", { name: "切换主题" }).click();
				await page.locator(`figure img[data-rdi-diagram-image="${theme}"]`).waitFor({ state: "visible" });
				await page.waitForFunction((mode) => {
					const image = document.querySelector(`figure img[data-rdi-diagram-image="${mode}"]`);
					return image?.complete && image.naturalWidth > 0;
				}, theme);
				assert.match(await page.locator("[data-render-fallback]").textContent(), /timeline/);
				if (shotDir) await page.screenshot({ path: resolve(shotDir, `${kind}-${theme}-inline.png`) });

				await page.getByRole("button", { name: "复制表格" }).click();
				await page.getByRole("status").filter({ hasText: "已复制" }).waitFor();
				assert.equal(await page.evaluate(() => navigator.clipboard.readText()), markdown);
				const table = page.getByRole("button", { name: "放大表格" });
				await table.click();
				const dialog = page.getByRole("dialog");
				await dialog.waitFor();
				assert.equal(await dialog.evaluate((e) => e.getAnimations().length > 0), !mobile);
				const geometry = await dialog.evaluate((el) => {
					const box = el.getBoundingClientRect();
					const scroller = el.querySelector(".rdi-viewport").getBoundingClientRect();
					const cell = el.querySelector("tr").getBoundingClientRect();
					return {
						margin: scroller.left - box.left,
						middle: Math.abs((cell.left + cell.right - box.left - box.right) / 2),
						background: getComputedStyle(el).backgroundColor,
					};
				});
				assert.ok(geometry.margin >= 10 && geometry.middle < 4, JSON.stringify(geometry));
				const colors = {
					vue: ["rgb(255, 255, 255)", "rgb(17, 31, 35)"],
					react: ["rgb(251, 250, 255)", "rgb(33, 26, 50)"],
				};
				assert.equal(geometry.background, colors[kind][Number(mobile)]);
				const header = await dialog.locator("td").first().getAttribute("headers");
				assert.match(header, /^rdi-preview-/);
				assert.equal(await page.locator(`[id="${header}"]`).count(), 1);
				if (shotDir)
					await dialog.screenshot({ path: resolve(shotDir, `${kind}-${theme}-table.png`), animations: "disabled" });
				await page.keyboard.press("Escape");
				if (!mobile) assert.equal(await dialog.isVisible(), true, "exit motion keeps dialog modal until completion");
				await dialog.waitFor({ state: "hidden" });
				assert.equal(await table.evaluate((e) => document.activeElement === e), true);

				if (!mobile) {
					// Make the rendered table deliberately wide and long; this is not a second source table.
					await page.locator(".rdi-inline table").evaluate((t) => {
						for (let i = 0; i < 40; i++) t.tBodies[0].append(t.tBodies[0].rows[0].cloneNode(true));
						t.style.width = "1750px";
					});
					await table.click();
					await dialog.waitFor();
					const dimensions = await dialog
						.locator(".rdi-viewport")
						.evaluate((e) => [
							e.scrollWidth > e.clientWidth,
							e.scrollHeight > e.clientHeight,
							e.scrollLeft,
							e.scrollTop,
						]);
					assert.deepEqual(dimensions, [true, true, 0, 0]);
					await dialog.getByRole("link", { name: "查看原文" }).first().click();
					await dialog.waitFor({ state: "hidden" });
					assert.equal(new URL(page.url()).hash, "#reference");
				}

				await page.getByRole("button", { name: "复制 Mermaid 源码" }).click();
				await page.getByRole("status").filter({ hasText: "已复制" }).waitFor();
				assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^flowchart LR/);
				await page.getByRole("button", { name: "复制图片" }).click();
				await page.waitForFunction(async () =>
					(await navigator.clipboard.read()).some((item) => item.types.includes("image/png")),
				);
				const pngDownload = page.waitForEvent("download");
				await page.getByRole("button", { name: "下载 PNG" }).click();
				const png = await pngDownload;
				assert.equal(png.suggestedFilename(), "mermaid.png");
				assert.equal((await readFile(await png.path())).subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
				await page.getByRole("button", { name: "放大 Mermaid 图表" }).click();
				await dialog.waitFor();
				const view = dialog.locator(".rdi-viewport");
				await dialog.getByRole("button", { name: "放大", exact: true }).click();
				assert.equal(await view.evaluate((e) => e.style.getPropertyValue("--rdi-zoom")), "125%");
				await dialog.getByRole("button", { name: "重置缩放" }).click();
				assert.equal(await view.evaluate((e) => e.style.getPropertyValue("--rdi-zoom")), "100%");
				await dialog.getByLabel("画布主题").selectOption(mobile ? "light" : "dark");
				assert.equal(
					await dialog.locator(`img[data-rdi-diagram-image="${mobile ? "light" : "dark"}"]`).isVisible(),
					true,
				);
				const downloaded = page.waitForEvent("download");
				await dialog.getByRole("button", { name: "下载 SVG" }).click();
				const file = await downloaded;
				assert.equal(file.suggestedFilename(), "mermaid.svg");
				assert.match(await readFile(await file.path(), "utf8"), /<svg/);
				await dialog.getByLabel("画布主题").selectOption("site");
				if (shotDir)
					await dialog.screenshot({ path: resolve(shotDir, `${kind}-${theme}-diagram.png`), animations: "disabled" });
				await page.keyboard.press("Escape");
				await dialog.waitFor({ state: "hidden" });
				await page.getByRole("button", { name: "卸载正文" }).click();
				assert.equal(await page.locator(".rdi-dialog").count(), 0);
				assert.deepEqual(errors, []);
				console.log(
					`PASS ${kind}/${theme}: SSR, clipboard, table/dialog/focus, Mermaid zoom/theme/PNG clipboard/PNG+SVG download, cleanup`,
				);
			} finally {
				await context.close();
			}
		}
	}
} finally {
	await browser?.close();
	server.closeAllConnections();
	await new Promise((done) => server.close(done));
}
