import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { vueApp } from "./vue.mjs";
import { ReactDocs } from "./react.mjs";

const config = JSON.parse(document.querySelector("#fixture-data").textContent);
const root = document.querySelector("#app");
let unmount;
if (config.kind === "vue") {
	const app = vueApp(config.images);
	app.mount(root);
	unmount = () => app.unmount();
} else {
	const app = hydrateRoot(root, createElement(ReactDocs, { html: config.html }));
	unmount = () => app.unmount();
}
document.querySelector("#theme").addEventListener("click", () => {
	document.documentElement.classList.toggle("dark");
});
document.querySelector("#leave").addEventListener("click", unmount);
