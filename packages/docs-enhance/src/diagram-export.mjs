/** Exports only the active image produced by the adapter, never raw document HTML. */
export function currentSvg(frame) {
	const images = frame.matches("img")
		? [frame, frame.nextElementSibling].filter(Boolean)
		: [...frame.querySelectorAll("img[data-rdi-diagram-image]")];
	return images.find(
		(img) =>
			img.getAttribute("src")?.startsWith("data:image/svg+xml;charset=utf-8,") &&
			img.ownerDocument.defaultView.getComputedStyle(img).display !== "none",
	);
}

export function downloadFile(doc, href, filename) {
	const link = doc.createElement("a");
	link.href = href;
	link.download = filename;
	link.click();
}

export async function pngFromSvg(image, doc) {
	if (!image) throw new Error("No diagram image");
	await image.decode();
	const { naturalWidth: width, naturalHeight: height } = image;
	if (!width || !height) throw new Error("Invalid diagram dimensions");
	// Bound the canvas allocation for very large diagrams.
	const scale = Math.min(2, 4096 / width, 4096 / height);
	const canvas = doc.createElement("canvas");
	canvas.width = Math.max(1, Math.floor(width * scale));
	canvas.height = Math.max(1, Math.floor(height * scale));
	const context = canvas.getContext("2d");
	if (!context) throw new Error("Canvas is unavailable");
	context.drawImage(image, 0, 0, canvas.width, canvas.height);
	return new Promise((resolve, reject) =>
		canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG encoding failed"))), "image/png"),
	);
}
