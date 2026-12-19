import { renderDiagram } from "./diagram";

type Block = { type: string; lang?: string | null; value?: string };
export default function mermaid() {
	return (tree: { children: Block[] }) => {
		tree.children.forEach((node, i) => {
			if (node.type !== "code" || node.lang !== "mermaid" || !node.value) return;
			const image = renderDiagram(node.value);
			if (!image) return;
			const picture = {
				type: "image",
				url: image.light,
				alt: "Mermaid",
				data: { hProperties: { "data-rdi-source": node.value, "data-rdi-dark": image.dark } },
			};
			const paragraph = { type: "paragraph", children: [picture] };
			tree.children[i] = paragraph;
		});
	};
}
