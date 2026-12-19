import assert from "node:assert/strict";
import test from "node:test";
import { labels, svgImageUrl, zoomStep } from "../src/contract.mjs";
import { enhanceDocs } from "../src/enhance.mjs";

test("shared browser controller and contract import in Node without a DOM", () => {
	assert.equal(typeof enhanceDocs, "function");
	assert.equal(labels.openTable, "放大表格");
});

test("diagram zoom keeps fit, lower and upper bounds", () => {
	assert.equal(zoomStep(100, "in"), 125);
	assert.equal(zoomStep(100, "out"), 75);
	assert.equal(zoomStep(75, "out"), 75);
	assert.equal(zoomStep(300, "in"), 300);
	assert.equal(zoomStep(300, "reset"), 100);
});

test("renderer output is encoded as a standalone SVG image, not HTML", () => {
	const svg = '<svg xmlns="http://www.w3.org/2000/svg"><text>中 &amp; 文</text></svg>';
	assert.equal(decodeURIComponent(svgImageUrl(svg).split(",")[1]), svg);
	assert.equal(svgImageUrl("<div>not an SVG</div>"), null);
	assert.equal(svgImageUrl(undefined), null);
});
