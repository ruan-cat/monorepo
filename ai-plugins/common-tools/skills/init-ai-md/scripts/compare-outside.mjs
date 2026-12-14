import { isDeepStrictEqual } from "node:util";

// Magpie 可能在 Markdown 受管区前移除一个多余的 LF。保留区块位置、后文和 JSON 的严格比较。
export function sameOutside(before, after) {
	if (isDeepStrictEqual(before, after)) return true;
	const { prefix, suffix, config } = before;
	if (config || after.config || suffix !== after.suffix) return false;
	return (prefix === "\n" || prefix.endsWith("\n\n\n")) && prefix.slice(0, -1) === after.prefix;
}
