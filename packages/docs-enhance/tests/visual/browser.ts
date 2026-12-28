import { once } from "node:events";
import { createServer } from "node:http";
import { resolve } from "node:path";
import type { Locator, Page } from "playwright";
import sirv from "sirv";
import { afterAll, expect } from "vitest";

export const shots = resolve(process.env.RDI_SHOTS || "node_modules/.cache/docs-enhance-visual");

const servers: ReturnType<typeof createServer>[] = [];

export async function preview(root: string) {
	const server = createServer(sirv(root, { extensions: ["html"] }));
	servers.push(server);
	server.listen(0, "127.0.0.1");
	await once(server, "listening");
	const address = server.address();
	if (!address || typeof address === "string") throw new Error("Missing local preview port");
	return "http://127.0.0.1:" + address.port;
}

afterAll(() => {
	for (const server of servers) {
		server.close();
		server.closeAllConnections();
	}
});

export async function checkIcon(scope: Locator, name: string) {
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
export async function checkRing(page: Page, trigger: Locator) {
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

export async function checkViewerFocus(page: Page, modal: Locator) {
	const menu = modal.getByRole("button", { name: "切换图表菜单" });
	// Keep the pointer away from the preset's floating controls behind the menu.
	await menu.press("Enter");
	await modal.locator(".diagview-menu.active:focus").waitFor();
	await page.keyboard.press("Tab");
	const button = modal.locator("#dv-zoomout:focus-visible");
	await button.waitFor();
	const panel = modal.locator(".diagview-menu");
	const png = await panel.screenshot({ animations: "disabled", scale: "css" });
	const contrast = await button.evaluate(async (el, data) => {
		const image = new Image();
		image.src = "data:image/png;base64," + data;
		await image.decode();
		const canvas = document.createElement("canvas");
		canvas.width = image.width;
		canvas.height = image.height;
		const ctx = canvas.getContext("2d")!;
		ctx.drawImage(image, 0, 0);
		const panel = el.closest(".diagview-menu")!.getBoundingClientRect();
		const rect = el.getBoundingClientRect();
		const x = Math.round(rect.left) - Math.floor(panel.left);
		const y = Math.round(rect.top) - Math.floor(panel.top);
		const w = Math.round(rect.width);
		const h = Math.round(rect.height);
		function luminance(px: number, py: number) {
			const [r, g, b] = Array.from(ctx.getImageData(px, py, 1, 1).data, (v) => v / 255).map((v) =>
				v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
			);
			return 0.2126 * r + 0.7152 * g + 0.0722 * b;
		}
		// The outer ring is 3–4 px from the button. Check both the gap and the adjacent zoom row border.
		function edge(sample: (distance: number) => number) {
			const backgrounds = [sample(2), sample(5)];
			return Math.min(
				...[sample(3), sample(4)].flatMap((ring) =>
					backgrounds.map((bg) => (Math.max(ring, bg) + 0.05) / (Math.min(ring, bg) + 0.05)),
				),
			);
		}
		return {
			left: edge((d) => luminance(x - d, y + h / 2)),
			right: edge((d) => luminance(x + w - 1 + d, y + h / 2)),
			top: edge((d) => luminance(x + w / 2, y - d)),
			bottom: edge((d) => luminance(x + w / 2, y + h - 1 + d)),
		};
	}, png.toString("base64"));
	for (const [side, ratio] of Object.entries(contrast)) {
		expect(ratio, "DiagView 缩小按钮焦点外环对比度 " + side).toBeGreaterThanOrEqual(3);
	}
	await page.keyboard.press("Escape");
	expect(await menu.evaluate((el) => el === document.activeElement)).toBe(true);
}
