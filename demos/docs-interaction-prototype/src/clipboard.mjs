/** Copy exact Markdown. Never substitute rendered text or report false success. */
export async function writeClipboard(text, doc) {
	const clipboard = doc.defaultView.navigator.clipboard;
	if (clipboard?.writeText) {
		try {
			await clipboard.writeText(text);
			return;
		} catch {
			// Permission or insecure preview: try the browser's legacy copy path.
		}
	}
	const active = doc.activeElement;
	const selection = doc.getSelection();
	const ranges = Array.from({ length: selection?.rangeCount ?? 0 }, (_, i) => selection.getRangeAt(i).cloneRange());
	const input = doc.createElement("textarea");
	input.value = text;
	input.readOnly = true;
	input.className = "rdi-clipboard";
	// Preserve native dialog focus when copying inside the top layer.
	(active?.closest("dialog[open]") ?? doc.body).append(input);
	try {
		input.select();
		if (!doc.execCommand?.("copy")) throw new Error("Clipboard write rejected");
	} finally {
		input.remove();
		active?.focus?.({ preventScroll: true });
		selection?.removeAllRanges();
		for (const range of ranges) selection?.addRange(range);
	}
}
