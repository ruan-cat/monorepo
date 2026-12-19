import "fumadocs-ui/style.css";
import "@ruan-cat/docs-enhance/style.css";
import { enhanceDocs } from "@ruan-cat/docs-enhance";

const THEME_STORAGE_KEY = "docs-enhance:fumadocs:theme";

function readStoredTheme() {
	try {
		return sessionStorage.getItem(THEME_STORAGE_KEY);
	} catch {
		return null;
	}
}

function writeStoredTheme(isDark) {
	try {
		sessionStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
	} catch {
		// sessionStorage 被禁用或配额失败时保持当前页主题，不抛错
	}
}

function applyStoredTheme() {
	const stored = readStoredTheme();
	if (stored === "dark") {
		document.documentElement.classList.add("dark");
	} else if (stored === "light") {
		document.documentElement.classList.remove("dark");
	}
}

const article = document.querySelector("article");
let dispose;
applyStoredTheme();
window.addEventListener("pageshow", () => {
	applyStoredTheme();
	dispose = enhanceDocs(article, { theme: "fumadocs" });
});
window.addEventListener("pagehide", () => dispose?.());
document.querySelector("#theme").onclick = () => {
	document.documentElement.classList.toggle("dark");
	writeStoredTheme(document.documentElement.classList.contains("dark"));
};
