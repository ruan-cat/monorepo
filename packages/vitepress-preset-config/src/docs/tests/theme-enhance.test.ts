/** @vitest-environment node */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
	onContentUpdated: vi.fn(),
	useRouter: vi.fn(),
	onBeforeUnmount: vi.fn(),
	mountDocs: vi.fn(),
	teekSetup: vi.fn(),
	Mermaid: { name: "Mermaid" },
	Llms: { name: "Llms" },
	Nolebase: {},
	Twoslash: {},
}));

vi.mock("vitepress", () => ({ onContentUpdated: h.onContentUpdated, useRouter: h.useRouter }));
vi.mock("vue", () => ({ onBeforeUnmount: h.onBeforeUnmount }));
vi.mock("@ruan-cat/docs-enhance/vitepress", () => ({ mountDocs: h.mountDocs }));
vi.mock("vitepress-theme-teek", () => ({ default: { setup: h.teekSetup } }));
vi.mock("@nolebase/vitepress-plugin-git-changelog/client", () => ({ NolebaseGitChangelogPlugin: h.Nolebase }));
vi.mock("@shikijs/vitepress-twoslash/client", () => ({ default: h.Twoslash }));
vi.mock("vitepress-plugin-llms/vitepress-components/CopyOrDownloadAsMarkdownButtons.vue", () => ({ default: h.Llms }));
vi.mock("@leelaa/vitepress-plugin-extended", () => ({ default: { Mermaid: h.Mermaid } }));

import { defaultTheme, defineRuancatPresetTheme } from "../../theme";

const findArticle = vi.fn();
beforeEach(() => {
	vi.clearAllMocks();
	vi.stubGlobal("window", globalThis);
	vi.stubGlobal("location", new URL("https://example.org/features/mermaid"));
	vi.stubGlobal("document", { activeElement: null, querySelector: findArticle });
});
afterEach(() => {
	vi.unstubAllGlobals();
});

describe("theme-enhance", () => {
	it("先注册旧组件，再调用用户的 enhanceAppCallBack", () => {
		const order: string[] = [];
		const app = { use: vi.fn(), component: vi.fn((name: string) => order.push(name)) };
		defineRuancatPresetTheme({ enhanceAppCallBack: () => order.push("user") }).enhanceApp({
			app,
			router: {},
			siteData: {},
		} as unknown as import("vitepress").EnhanceAppContext);
		expect(app.component).toHaveBeenCalledWith("Mermaid", h.Mermaid);
		expect(app.component).toHaveBeenCalledWith("CopyOrDownloadAsMarkdownButtons", h.Llms);
		expect(order).toEqual(["Mermaid", "CopyOrDownloadAsMarkdownButtons", "user"]);
	});

	it("保留 Teek 初始化、路由拒绝结果与卸载恢复", async () => {
		const previous = vi.fn(async () => false);
		const router: { onBeforePageLoad?: (href: string) => unknown } = { onBeforePageLoad: previous };
		h.useRouter.mockReturnValue(router);
		let unmount = () => {};
		h.onBeforeUnmount.mockImplementation((cb: () => void) => {
			unmount = cb;
		});
		defaultTheme.setup?.();
		expect(h.teekSetup).toHaveBeenCalledOnce();
		expect(await router.onBeforePageLoad?.("/n")).toBe(false);
		unmount();
		expect(router.onBeforePageLoad).toBe(previous);
	});

	it("同节点不重复挂载，换页与卸载释放旧实例", () => {
		h.useRouter.mockReturnValue({ onBeforePageLoad: undefined });
		let updated = () => {};
		let unmount = () => {};
		h.onContentUpdated.mockImplementation((cb: () => void) => {
			updated = cb;
		});
		h.onBeforeUnmount.mockImplementation((cb: () => void) => {
			unmount = cb;
		});
		const a = {};
		const b = {};
		const article = { querySelector: vi.fn(() => a) };
		findArticle.mockReturnValue(article);
		const disposeA = vi.fn();
		const disposeB = vi.fn();
		h.mountDocs.mockReturnValueOnce(disposeA).mockReturnValueOnce(disposeB);
		defaultTheme.setup?.();
		updated();
		updated();
		expect(h.mountDocs).toHaveBeenCalledTimes(1);
		article.querySelector.mockReturnValue(b);
		updated();
		expect(disposeA).toHaveBeenCalledOnce();
		expect(h.mountDocs).toHaveBeenCalledTimes(2);
		unmount();
		expect(disposeB).toHaveBeenCalledOnce();
	});

	it("图面返回时识别 VitePress 的 .html 地址，同时放行真正换页和查询变化", async () => {
		const previous = vi.fn(async () => undefined);
		const router: { onBeforePageLoad?: (href: string) => unknown } = { onBeforePageLoad: previous };
		h.useRouter.mockReturnValue(router);
		const node = { isConnected: true };
		findArticle.mockReturnValue({ querySelector: () => node });
		vi.stubGlobal("document", { activeElement: { closest: () => true }, querySelector: findArticle });
		defaultTheme.setup();
		h.onContentUpdated.mock.calls[0][0]();
		expect(await router.onBeforePageLoad?.("/features/mermaid.html#图例")).toBe(false);
		expect(await router.onBeforePageLoad?.("/features/markdown-table.html")).not.toBe(false);
		expect(await router.onBeforePageLoad?.("/features/mermaid.html?q=1")).not.toBe(false);
		expect(previous).toHaveBeenCalledTimes(3);
	});
});
