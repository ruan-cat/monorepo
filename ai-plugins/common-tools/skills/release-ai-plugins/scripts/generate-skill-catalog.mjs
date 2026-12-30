import { checkedPath, readSkillSources, readSource } from "./read-skill-sources.mjs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { compareSkillCatalog, renderSkillCatalog } from "./render-skill-catalog.mjs";

const root = resolve(import.meta.dirname, "../../../../..");
const scripts = "ai-plugins/common-tools/skills/release-ai-plugins/scripts";
const catalogPath = "ai-plugins/docs/skills-catalog.md";
const repair = `node ${scripts}/generate-skill-catalog.mjs --apply`;

function main(args) {
	if (args.length > 1 || (args.length && !["--apply", "--check"].includes(args[0]))) {
		throw new Error("仅可指定一个参数 --check 或 --apply，默认只读检查");
	}
	if (
		join(root, scripts) !== import.meta.dirname ||
		!["pnpm-workspace.yaml", ".git"].some((file) => existsSync(join(root, file)))
	) {
		throw new Error("请从正式仓库的 release-ai-plugins/scripts 运行目录生成器");
	}

	const { roots, skills, sources } = readSkillSources(root);
	const catalog = checkedPath(root, catalogPath, "output");
	const expected = renderSkillCatalog({ schemaVersion: "1", roots, skills }, sources);
	let actual = existsSync(catalog) ? readFileSync(catalog, "utf8") : undefined;
	if (args[0] === "--apply" && actual !== expected) {
		writeFileSync(checkedPath(root, catalogPath, "output"), expected, { flag: actual === undefined ? "wx" : "w" });
		actual = readSource(root, catalogPath);
	}
	if (actual === undefined) throw new Error(`缺少 ${catalogPath}。请运行 ${repair}`);
	const diff = compareSkillCatalog(actual, expected);
	if (diff) {
		throw new Error(
			`${catalogPath} 第 ${diff.line} 行不一致，实际 ${JSON.stringify(diff.actual)}，预期 ${JSON.stringify(diff.expected)}。请运行 ${repair}`,
		);
	}
	console.log(`[OK] ${catalogPath} 已核对 ${skills.length} 个技能`);
}

try {
	main(process.argv.slice(2));
} catch (error) {
	console.error(`[ERROR] ${error.message}`);
	process.exitCode = 1;
}
