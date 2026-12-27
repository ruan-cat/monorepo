import { createRequire } from "node:module";
import { dirname, join, normalize } from "node:path";

// fdir 默认在消费端探测可选依赖。改为静态导入，确保离开 node_modules 后仍能使用 glob。
const tiny = createRequire(import.meta.resolve("tinyglobby"));
const fdir = join(dirname(tiny.resolve("fdir/package.json")), "dist/index.mjs");
const probe =
	'let pm = null;\n/* c8 ignore next 6 */\ntry {\n\t__require.resolve("picomatch");\n\tpm = __require("picomatch");\n} catch {}';

/** @param {string} code @param {string} id */
export function transformFdir(code, id) {
	if (normalize(id) !== fdir) return;
	const patched = code.replace(probe, 'import pm from "picomatch";');
	if (patched === code || patched.includes("__require(") || patched.includes("__require.resolve(")) {
		throw new Error("fdir 的 picomatch 探测代码已改变，请重新核对静态导入");
	}
	return { code: patched, map: null };
}
