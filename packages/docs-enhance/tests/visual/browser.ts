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
