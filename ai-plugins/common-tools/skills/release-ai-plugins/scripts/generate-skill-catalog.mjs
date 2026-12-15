import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { compareSkillCatalog, renderSkillCatalog, validateCatalogRegistry } from "./render-skill-catalog.mjs";

const root = resolve(import.meta.dirname, "../../../../..");
const scripts = "ai-plugins/common-tools/skills/release-ai-plugins/scripts";
const registryPath = "ai-plugins/skill-registry.json";
const catalogPath = "ai-plugins/docs/skills-catalog.md";
const repair = `node ${scripts}/generate-skill-catalog.mjs --apply`;

// 相对路径仅来自固定常量、已验证的 Registry 或 readdir 的单个文件名。
// 逐段 lstat 也能拦下悬空链接、父目录链接和 Windows junction。
function checkedPath(relative, kind = "file") {
	let path = root;
	const parts = relative.split("/");
	for (const [index, part] of parts.entries()) {
		path = join(path, part);
		const stat = lstatSync(path, { throwIfNoEntry: false });
		const last = index === parts.length - 1;
		if (!stat && last && kind === "output") return path;
		if (!stat) throw new Error(`缺少路径 ${relative}`);
		if (stat.isSymbolicLink() || (last && kind === "output" && stat.nlink > 1)) {
			throw new Error(`拒绝链接路径 ${path}`);
		}
		if (last && kind !== "directory" ? !stat.isFile() : !stat.isDirectory()) throw new Error(`路径类型错误 ${path}`);
	}
	return path;
}

function readSource(relative) {
	const bytes = readFileSync(checkedPath(relative));
	try {
		return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
	} catch {
		throw new Error(`无效的 UTF-8 文件 ${relative}`);
	}
}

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

	const generator = checkedPath(`${scripts}/generate-skill-registry.mjs`);
	const catalog = checkedPath(catalogPath, "output");
	const text = readSource(registryPath);
	let registry;
	try {
		registry = JSON.parse(text);
	} catch (error) {
		throw new Error(`${registryPath} 不是有效的 JSON 文件，${error.message}`);
	}
	validateCatalogRegistry(registry);
	// Registry 检查器还会读取尚未登记的目录，须先核对它能触及的所有入口。
	for (const dir of registry.roots) {
		for (const item of readdirSync(checkedPath(dir, "directory"), { withFileTypes: true })) {
			if (item.isSymbolicLink()) throw new Error(`拒绝链接路径 ${dir}/${item.name}`);
			if (item.isDirectory()) checkedPath(`${dir}/${item.name}/SKILL.md`);
		}
	}
	const check = spawnSync(process.execPath, [generator, "--check"], { cwd: root, stdio: "inherit" });
	if (check.error) throw check.error;
	if (check.status !== 0) throw new Error(`${registryPath} 检查失败，未写目录`);

	const sources = new Map(registry.skills.map(({ entry }) => [entry, readSource(entry)]));
	const expected = renderSkillCatalog(registry, sources);
	let actual = existsSync(catalog) ? readFileSync(catalog, "utf8") : undefined;
	if (args[0] === "--apply" && actual !== expected) {
		writeFileSync(checkedPath(catalogPath, "output"), expected, { flag: actual === undefined ? "wx" : "w" });
		actual = readSource(catalogPath);
	}
	if (actual === undefined) throw new Error(`缺少 ${catalogPath}。请运行 ${repair}`);
	const diff = compareSkillCatalog(actual, expected);
	if (diff) {
		throw new Error(
			`${catalogPath} 第 ${diff.line} 行不一致，实际 ${JSON.stringify(diff.actual)}，预期 ${JSON.stringify(diff.expected)}。请运行 ${repair}`,
		);
	}
	console.log(`[OK] ${catalogPath} 已核对 ${registry.skills.length} 个技能`);
}

try {
	main(process.argv.slice(2));
} catch (error) {
	console.error(`[ERROR] ${error.message}`);
	process.exitCode = 1;
}
