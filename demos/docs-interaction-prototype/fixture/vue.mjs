import { createSSRApp, defineComponent, h, onBeforeUnmount, onMounted, ref } from "vue";
import { enhanceDocs } from "../src/enhance.mjs";
import { labels } from "../src/contract.mjs";
import { chart, headers, markdown, row, unsupported } from "./content.mjs";

export function vueApp(images) {
	return createSSRApp(
		defineComponent({
			setup() {
				const root = ref();
				let dispose;
				onMounted(() => {
					dispose = enhanceDocs(root.value);
				});
				onBeforeUnmount(() => dispose?.());
				const action = (name, label) =>
					h(
						"button",
						{
							type: "button",
							"data-rdi-action": name,
							...(name === "open" ? { "aria-haspopup": "dialog" } : {}),
						},
						label,
					);
				return () =>
					h("article", { ref: root, "data-rdi-root": "", class: "fixture-docus" }, [
						h("h1", "Docus / Vue 原型"),
						h("p", "Vue SSR + 客户端挂载 · Nuxt UI 主题令牌映射"),
						h("section", { "data-rdi-table": "", "data-rdi-source": markdown }, [
							h("div", { class: "rdi-actions" }, [action("copy", labels.copyTable), action("open", labels.openTable)]),
							h("div", { class: "rdi-inline", tabindex: 0 }, [
								h("table", [
									h("thead", [
										h(
											"tr",
											headers.map((cell, index) => h("th", { scope: "col", id: "col-" + index }, cell)),
										),
									]),
									h("tbody", [
										h(
											"tr",
											row.map((cell, index) =>
												h("td", { headers: "col-" + index }, index === 2 ? h("a", { href: "#reference" }, cell) : cell),
											),
										),
									]),
								]),
							]),
						]),
						h("figure", { "data-rdi-diagram": "", "data-rdi-source": chart }, [
							h("div", { class: "rdi-actions" }, [
								action("copy", labels.copyDiagram),
								action("copy-image", labels.copyImage),
								action("png", labels.png),
								action("open", labels.openDiagram),
							]),
							h(
								"div",
								{ class: "rdi-inline" },
								Object.entries(images).map(([mode, src]) =>
									h("img", { src, "data-rdi-diagram-image": mode, alt: "Markdown 经过站点编译进入共享查看器" }),
								),
							),
							h("details", [h("summary", "查看 Mermaid 源码"), h("pre", chart)]),
						]),
						h("pre", { "data-render-fallback": "" }, unsupported),
						h("p", { id: "reference" }, "原文锚点：全屏内打开链接后仍可跳转。"),
					]);
			},
		}),
	);
}
