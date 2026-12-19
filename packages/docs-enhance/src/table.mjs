const dynamic =
	"input,button,select,textarea,details,summary,iframe,object,embed,video,audio,canvas,dialog,[contenteditable],[tabindex],[is],[data-rdi-live]";

/**
 * Preview only static Markdown. Never move framework-managed nodes or pretend
 * cloned interactive widgets have their original framework state.
 */
export function canPreviewTable(table) {
	return (
		table?.localName === "table" &&
		!table.hasAttribute("is") &&
		!table.hasAttribute("data-rdi-live") &&
		!table.querySelector(dynamic) &&
		![...table.querySelectorAll("*")].some((el) => el.localName.includes("-"))
	);
}

export function cloneStaticTable(table, prefix) {
	const clone = table.cloneNode(true);
	const ids = new Map();
	const nodes = [clone, ...clone.querySelectorAll("*")];
	for (const node of nodes) {
		if (node.id) {
			const old = node.id;
			node.id = prefix + ids.size;
			if (ids.has(old)) node.removeAttribute("id");
			else ids.set(old, node.id);
		}
	}
	for (const node of nodes) {
		for (const attribute of ["headers", "aria-labelledby", "aria-describedby", "aria-details"]) {
			const value = node.getAttribute(attribute);
			if (value)
				node.setAttribute(
					attribute,
					value
						.split(/\s+/)
						.map((id) => ids.get(id) ?? id)
						.join(" "),
				);
		}
		// A documentation anchor is still a link to the original page, not a new modal anchor.
	}
	return clone;
}
