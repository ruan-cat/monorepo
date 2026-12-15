#!/usr/bin/env node
import { parseArgs } from "node:util";
import { checkSkills, version } from "./index";

async function run() {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: {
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
		console.log("skill-check <目录> [--base <commit>] [--json]");
		return 0;
	}
	if (positionals.length !== 1 || values.base === "") throw Error();
	const result = await checkSkills({ root: positionals[0], base: values.base });
	if (values.json) console.log(JSON.stringify(result));
	else {
		console.log(
			"skill-check",
			version,
			"技能",
			result.skills.length,
			result.history === "compared" ? "已对照历史" : "仅检查当前结构",
			"行为未测",
		);
		for (const item of result.findings)
			console.log(item.severity, item.code, JSON.stringify(item.path ?? ""), item.id ?? "");
	}
	return result.exitCode;
}
run()
	.then((code) => {
		process.exitCode = code;
	})
	.catch(() => {
		console.error("参数或执行失败。用法 skill-check <目录> [--base <commit>] [--json]");
		process.exitCode = 2;
	});
