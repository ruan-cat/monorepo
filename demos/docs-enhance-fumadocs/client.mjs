import "fumadocs-ui/style.css";
import "@ruan-cat/docs-enhance/style.css";
import { enhanceDocs } from "@ruan-cat/docs-enhance";

const article = document.querySelector("article");
let dispose;
window.addEventListener("pageshow", () => {
	dispose = enhanceDocs(article, { theme: "fumadocs" });
});
window.addEventListener("pagehide", () => dispose?.());
document.querySelector("#theme").onclick = () => document.documentElement.classList.toggle("dark");
