export { default as docsEnhance } from "./markdown-it";
import { enhanceDocs } from "./index";

export function mountDocs(root: HTMLElement) {
	return enhanceDocs(root, { theme: "vitepress" });
}
