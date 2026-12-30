#!/usr/bin/env node
import { parseArgs } from "node:util";
import { checkSkills, version } from "./index";

async function run() {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: {
			distribution: { type: "boolean" },
			base: { type: "string" },
			json: { type: "boolean" },
			version: { type: "boolean" },
			help: { type: "boolean" },
		},
	});
	if (values.version) {
		console.log(version);
		return 0;
	}
	if (values.help) {
		console.log("skill-check <目录> [--distribution] [--base <commit>] [--json]");
		return 0;
	}
	if (positionals.length !== 1 || values.base === "") throw Error();
	const result = await checkSkills({ root: positionals[0], base: values.base, distribution: values.distribution });
	if (values.json) console.log(JSON.stringify(result));
	else {
		console.log(
			"skill-check",
			version,
			"技能",
			result.skills.length,
			result.history === "compared" ? "已对照历史" : "仅检查当前结构",
			"受影响调用方",
			result.impacts.length,
			"行为未测",
		);
		const location = (path = "", line?: number) => JSON.stringify(line ? `${path}:${line}` : path);
		for (const { path, sources } of result.impacts) {
			console.log("复核调用接口", JSON.stringify(path));
			for (const source of sources) {
				console.log(
					source.snapshot === "current" ? "  当前" : "  基线",
					source.kind,
					location(source.path, source.line),
					"→",
					JSON.stringify(source.target),
				);
			}
		}
		for (const item of result.findings) {
			const details = [
				item.severity,
				item.code,
				location(item.path, item.line),
				item.kind,
				JSON.stringify(item.id),
				JSON.stringify(item.target),
				item.reason,
			];
			console.log(details.filter(Boolean).join(" "));
		}
	}
	return result.exitCode;
}
run()
	.then((code) => {
		process.exitCode = code;
	})
	.catch(() => {
		console.error("参数或执行失败。用法 skill-check <目录> [--distribution] [--base <commit>] [--json]");
		process.exitCode = 2;
	});
