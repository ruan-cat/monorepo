// Ported from Common's prose-table + mermaid E2E and QQ's mermaid-viewer browser checks.
// RDI_SHOTS=/absolute/path [CHROME_PATH=...] node browser-parity.mjs [docusURL fumadocsURL vitepressURL]
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { chromium } from "playwright";

const sites = ["docus", "fumadocs", "vitepress"];
const urls = process.argv.slice(2);
assert.ok(!urls.length || urls.length === sites.length, "Pass all three base article URLs or none");
const dir = process.env.RDI_SHOTS;
assert.ok(dir && isAbsolute(dir), "Set RDI_SHOTS to a dedicated absolute evidence directory");
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const report = { browser: browser.version(), runs: [] };
const button = (root, name) => root.getByRole("button", { name, exact: true });

async function icon(control) {
	await control.waitFor();
	const svg = control.locator("svg");
	assert.equal(await svg.count(), 1);
	assert.ok(await svg.isVisible());
	assert.ok(
		await svg.evaluate((el) => {
			const box = el.getBoundingClientRect();
			return box.width >= 14 && box.height >= 14 && el.getBBox().width > 0 && getComputedStyle(el).opacity !== "0";
		}),
		"button needs a visible nonempty icon",
	);
}

async function table(page, shot) {
	const copy = button(page, "复制表格");
	const expand = button(page, "放大表格");
	await icon(copy);
	await icon(expand);
	await copy.scrollIntoViewIfNeeded();
	const geometry = await page.evaluate(() => {
		const left = document.querySelector('[data-rdi-action="copy"]').getBoundingClientRect();
		const right = document.querySelector('[data-rdi-action="open"]').getBoundingClientRect();
		const top = document.querySelector("table[data-rdi-source]").getBoundingClientRect().top;
		return [
			left.width,
			right.width,
			left.height,
			right.height,
			right.left - left.right,
			top - left.bottom,
			top - right.bottom,
		];
	});
	assert.deepEqual(geometry.map(Math.round), [106, 106, 40, 40, 8, 8, 8]);
	const edge = await page.evaluate(() => {
		const table = document.querySelector("table[data-rdi-source]");
		return (
			table.querySelector("thead tr th:last-child").getBoundingClientRect().right -
			document.querySelector('[data-rdi-action="open"]').getBoundingClientRect().right
		);
	});
	assert.ok(Math.abs(edge) <= 2, "visible table edge vs toolbar: " + edge);
	await shot("table-controls");
	const source = await page.locator("table[data-rdi-source]").getAttribute("data-rdi-source");
	assert.match(source, /\[示例\]\(https:\/\/example\.com\/\)/);
	await copy.click();
	const feedback = page.locator('[data-rdi-action="copy"]').filter({ hasText: "已复制" });
	await feedback.waitFor({ timeout: 3000 });
	assert.equal((await feedback.boundingBox()).width, 106);
	assert.equal(
		(await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n"),
		source.replaceAll("\r\n", "\n"),
	);
	await copy.waitFor({ timeout: 4000 });
	const beforeOpen = await expand.boundingBox();
	await expand.click();
	const dialog = page.locator("dialog[open]");
	await icon(button(dialog, "关闭"));
	await dialog.locator("table").waitFor();
	await shot("table-fullscreen");
	await page.keyboard.press("Escape");
	await dialog.waitFor({ state: "hidden" });
	assert.ok(await expand.evaluate((el) => document.activeElement === el));
	assert.deepEqual(await expand.boundingBox(), beforeOpen, "Opening the table must not shift its trigger");
	const ring = await expand.evaluate((el) => {
		const style = getComputedStyle(el);
		const width = parseFloat(style.outlineWidth);
		return {
			visible: el.matches(":focus-visible") && width > 0,
			outside: width + parseFloat(style.outlineOffset),
		};
	});
	assert.ok(ring.visible && ring.outside <= 0, "The restored focus ring must fit inside the scroll area");
	await shot("table-focus-return");
}

async function downloadPng(page, card) {
	const [file] = await Promise.all([page.waitForEvent("download"), button(card, "下载 PNG").click()]);
	assert.match(file.suggestedFilename(), /\.png$/i);
	assert.equal((await readFile(await file.path())).subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
}

async function diagram(page, shot) {
	const preview = button(page, "放大 Mermaid 图表");
	await preview.scrollIntoViewIfNeeded();
	await preview.hover();
	const card = page.locator(".diagview-wrapper");
	await card.locator("[data-diagview-init] > svg").waitFor();
	for (const name of ["复制图片", "下载 PNG", "全屏查看"]) await icon(button(card, name));
	assert.deepEqual(
		await card.locator(".diagview-btn svg").evaluateAll((nodes) => nodes.map((el) => getComputedStyle(el).filter)),
		["none", "none", "none"],
	);
	// Accept CSS Color 4 / oklch values, and measure the resolved icon stroke against the host surface.
	const ratios = await card.locator(".diagview-btn svg").evaluateAll((nodes) => {
		const ctx = document.createElement("canvas").getContext("2d");
		const luminance = (color) => {
			ctx.fillStyle = color;
			ctx.fillRect(0, 0, 1, 1);
			const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data)
				.map((c) => c / 255)
				.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
			return 0.2126 * r + 0.7152 * g + 0.0722 * b;
		};
		return nodes.map((el) => {
			const style = getComputedStyle(el);
			const fg = luminance(style.color);
			const bg = luminance(style.getPropertyValue("--dv-page-bg"));
			return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
		});
	});
	assert.ok(
		ratios.every((value) => value >= 3),
		"toolbar contrast " + ratios.join(", "),
	);
	const paint = await card.evaluate((el) => ({
		text: getComputedStyle(el.querySelector(".node text")).fill,
		box: getComputedStyle(el.querySelector(".node rect")).fill,
		line: getComputedStyle(el.querySelector(".edge")).stroke,
		arrow: getComputedStyle(el.querySelector("marker polygon")).fill,
	}));
	assert.notEqual(paint.text, paint.box, "diagram text and node fill must differ");
	assert.notEqual(paint.line, "none");
	assert.notEqual(paint.arrow, "none");
	await shot("diagram-controls");
	await downloadPng(page, card);
	const summary = page.locator("details > summary").filter({ hasText: "查看 Mermaid 源码" });
	await summary.click();
	const code = page.locator("details[open] pre").filter({ hasText: "flowchart LR" });
	await code.waitFor();
	assert.match(await code.innerText(), /A\[来源\] --> B\[渲染\]/);
	await button(page, "复制 Mermaid 源码").click();
	assert.equal(
		(await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n"),
		await code.innerText(),
	);
	await summary.click();
	await preview.click();
	const modal = page.locator("#diagview-modal.open");
	await modal.waitFor();
	await page.keyboard.press("Control+k");
	assert.equal(await page.locator("dialog[open]").count(), 0);
	const search = modal.getByRole("textbox", { name: "搜索图中节点" });
	assert.equal(await search.getAttribute("placeholder"), "搜索图中节点…");
	assert.equal(await modal.locator(".diagview-branding").isVisible(), false);
	await button(modal, "切换文字选择，复制节点文字").waitFor();
	await search.fill("渲染");
	await modal.locator(".dv-search-match").first().waitFor({ state: "attached" });
	await search.press("Enter");
	await shot("search");
	await search.press("Escape");
	await page.waitForFunction(() => !document.querySelector("#diagview-modal .dv-search-match"));
	const menu = button(modal, "切换图表菜单");
	if ((await menu.getAttribute("aria-expanded")) !== "true") await menu.click();
	const panel = modal.locator(".diagview-menu");
	await button(panel, "增强对比").waitFor();
	const text = await panel.innerText();
	for (const label of [
		"缩放",
		"画布主题",
		"浅色",
		"深色",
		"跟随站点",
		"文字颜色",
		"原色",
		"增强对比",
		"导出",
		"透明背景",
		"工具",
		"分享链接",
		"旋转",
		"演示模式",
	]) {
		assert.ok(text.includes(label), "菜单缺少" + label);
	}
	assert.deepEqual(await panel.locator(".dv-exp button").allTextContents(), [
		"无损图片",
		"压缩图片",
		"矢量图",
		"复制源码",
		"网页图片",
		"文档",
		"复制图片",
	]);
	assert.equal(await panel.getByText("矢量图", { exact: true }).getAttribute("title"), "矢量图（SVG）");
	await shot("viewer-menu");
	for (const name of ["深色", "浅色", "跟随站点", "增强对比", "原色"]) {
		await button(panel, name).click();
		await panel.locator(".dv-theme-btn.active").filter({ hasText: name }).waitFor();
	}
	await button(panel, "放大").click();
	await page.waitForFunction(() => parseInt(document.querySelector(".diagview-zoom-display")?.textContent) > 100);
	await button(panel, "重置缩放").click();
	await panel.locator("#dv-rotate").click();
	await modal.locator('.dv-rot-g[transform^="rotate(90"]').first().waitFor({ state: "attached" });
	// The rotation menu item closes the floating panel after loading its module.
	await modal.locator('button[aria-expanded="false"][aria-label="切换图表菜单"]').waitFor();
	await menu.click();
	await panel.locator("#dv-meeting").click();
	await modal.locator(".meeting").first().waitFor({ state: "attached" });
	await shot("meeting");
	await modal.focus();
	await page.keyboard.press("m");
	await modal.locator(".meeting").waitFor({ state: "detached" });
	await page.keyboard.press("+");
	await page.waitForFunction(() => parseInt(document.querySelector(".diagview-zoom-display")?.textContent) > 100);
	await page.keyboard.press("Escape");
	await modal.waitFor({ state: "hidden" });
	const original = await preview.elementHandle();
	await preview.press("Enter");
	await modal.waitFor();
	await button(modal, "退出全屏").click();
	await modal.waitFor({ state: "hidden" });
	// History traversal can detach the just-focused trigger after the close animation.
	await page.waitForTimeout(500);
	assert.ok(
		await original.evaluate((el) => el.isConnected && document.activeElement === el),
		"viewer trigger lost focus after popstate",
	);
	await preview.hover();
	await button(card, "全屏查看").click();
	await modal.waitFor();
	await page.keyboard.press("Escape");
	await modal.waitFor({ state: "hidden" });
}

try {
	for (const [index, site] of sites.entries()) {
		const url = new URL(
			urls[index] ?? "https://docs-enhance-" + site + ".ruan-cat.com/" + (site === "docus" ? "docs" : ""),
		);
		const context = await browser.newContext({
			viewport: { width: 1440, height: 900 },
			permissions: ["clipboard-read", "clipboard-write"],
			colorScheme: "light",
		});
		const page = await context.newPage();
		page.setDefaultTimeout(12000);
		const run = { site, url: url.href, errors: [], shots: [] };
		report.runs.push(run);
		page.on("pageerror", (error) => run.errors.push(error.message));
		page.on("console", (message) => {
			if (/hydration.*mismatch/i.test(message.text())) run.errors.push(message.text());
		});
		const shot = async (name) => {
			const file = site + "-" + name + ".png";
			await page.screenshot({ path: join(dir, file), animations: "disabled" });
			run.shots.push(file);
		};
		try {
			assert.ok((await page.goto(url.href))?.ok());
			await page.evaluate(() => document.fonts.ready);
			// First close from a fresh history entry can trigger an otherwise invisible page reload.
			const first = button(page, "放大 Mermaid 图表");
			await page.locator(".rdi-viewer-canvas").scrollIntoViewIfNeeded();
			await page.locator(".diagview-wrapper [data-diagview-init]").waitFor();
			const opener = await first.elementHandle();
			await first.press("Enter");
			await page.locator("#diagview-modal.open").waitFor();
			await page.waitForFunction(() => history.state?.diagviewModal);
			await page.keyboard.press("Escape");
			await page.locator("#diagview-modal.open").waitFor({ state: "hidden" });
			await page.waitForTimeout(500);
			assert.ok(
				await opener.evaluate((el) => el.isConnected && document.activeElement === el),
				"initial Enter/Esc lost focus",
			);
			if (site === "vitepress") {
				const heading = page.locator(".VPDocAsideOutline a").filter({ hasText: "基础用例" }).first();
				await heading.click();
				await page.waitForURL((next) => Boolean(next.hash));
				const anchor = page.url();
				const target = await first.elementHandle();
				await page.waitForTimeout(550);
				for (let n = 0; n < 24 && !(await target.evaluate((el) => el === document.activeElement)); n++)
					await page.keyboard.press("Tab");
				assert.ok(await target.evaluate((el) => el === document.activeElement), "Tab must reach the actual diagram");
				await page.keyboard.press("Enter");
				await page.locator("#diagview-modal.open").waitFor();
				await page.waitForFunction(() => history.state?.diagviewModal);
				await page.waitForTimeout(450);
				await page.keyboard.press("Escape");
				await page.locator("#diagview-modal.open").waitFor({ state: "hidden" });
				await page.waitForTimeout(550);
				assert.equal(page.url(), anchor);
				assert.ok(
					await target.evaluate((el) => el.isConnected && document.activeElement === el),
					"anchor lost the original trigger",
				);
				await shot("anchor-focus");
				await page.goto(url.href);
			}
			await table(page, shot);
			await diagram(page, shot);
			// Use real article links. Docus and VitePress perform soft navigation.
			const target = site === "docus" ? "/docs/cases" : "/cases";
			const link = page.locator('a[href$="' + target + '"]:visible, a[href$="' + target + '.html"]:visible').first();
			await link.click();
			await page.waitForURL((next) => next.pathname.replace(/\.html$/, "") === target);
			await button(page, "复制表格").nth(5).waitFor();
			for (const idx of [0, 1, 2]) {
				const diagram = button(page, "放大 Mermaid 图表").nth(idx);
				await diagram.scrollIntoViewIfNeeded();
				await page.locator(".diagview-wrapper").nth(idx).waitFor();
			}
			assert.equal(await page.locator(".diagview-wrapper").count(), 3);
			const state = page.locator(".rdi-diagram").filter({ hasText: "stateDiagram-v2" });
			await button(state, "放大 Mermaid 图表").hover();
			await downloadPng(page, state);
			await state.locator("summary").click();
			await button(state, "复制 Mermaid 源码").click();
			assert.equal(
				(await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n").trimEnd(),
				"stateDiagram-v2\n[*] --> A: abc\n[*] --> B: 测试标签测试标签",
			);
			await state.locator("summary").click();
			await button(state, "放大 Mermaid 图表").click();
			const viewer = page.locator("#diagview-modal.open");
			const search = viewer.getByRole("textbox", { name: "搜索图中节点" });
			await search.fill("B");
			// The case-insensitive substring search also highlights the edge label "abc".
			const match = viewer.locator('.node[data-id="B"].dv-search-match > text');
			await match.waitFor();
			assert.equal(await match.textContent(), "B");
			await shot("state-search");
			await search.press("Escape");
			await button(viewer, "退出全屏").click();
			await viewer.waitFor({ state: "hidden" });
			const ids = await page.locator(".diagview-wrapper marker[id]").evaluateAll((els) => els.map((el) => el.id));
			assert.ok(ids.length && new Set(ids).size === ids.length);
			await page.goBack();
			await page.waitForURL(url.href);
			// The router updates the address before the previous article has left the DOM.
			await page.locator('table[data-rdi-source*="example.com"]').waitFor();
			await page.waitForFunction(
				() =>
					document.querySelectorAll(".rdi-viewer-canvas").length === 1 &&
					document.querySelector(".rdi-viewer-canvas .node")?.textContent.includes("来源"),
			);
			await button(page, "放大 Mermaid 图表").scrollIntoViewIfNeeded();
			await page.locator(".diagview-wrapper").waitFor();
			assert.equal(await button(page, "复制表格").count(), 1);
			assert.equal(await page.locator("#diagview-modal.open,dialog[open]").count(), 0);
			assert.deepEqual(run.errors, []);
			console.log("PASS", site);
		} catch (error) {
			run.failure = error.stack;
			console.error("FAIL", site, error.message);
			process.exitCode = 1;
			await shot("failure").catch(() => {});
		} finally {
			await context.close();
			await writeFile(join(dir, "parity.json"), JSON.stringify(report, null, 2));
		}
	}
} finally {
	await browser.close();
}
