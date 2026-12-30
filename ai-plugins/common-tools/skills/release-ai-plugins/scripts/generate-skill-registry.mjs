import { readSkillSources } from "./read-skill-sources.mjs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const registryRelativePath = "ai-plugins/skill-registry.json";
function fail(message) {
	console.error(`[ERROR] ${message}`);
	process.exit(1);
}

function info(message) {
	console.log(`[INFO]  ${message}`);
}

function ok(message) {
	console.log(`[OK]    ${message}`);
}

function reportFirstDifference(actual, expected) {
	const actualLines = actual.split("\n");
	const expectedLines = expected.split("\n");
	const lineCount = Math.max(actualLines.length, expectedLines.length);

	for (let i = 0; i < lineCount; i += 1) {
		if (actualLines[i] === expectedLines[i]) continue;
		console.error(`[DIFF]  first mismatch at line ${i + 1}`);
		console.error(`[DIFF]  actual:   ${JSON.stringify(actualLines[i] ?? "<EOF>")}`);
		console.error(`[DIFF]  expected: ${JSON.stringify(expectedLines[i] ?? "<EOF>")}`);
		return;
	}
}

function findRepoRoot() {
	let current = dirname(fileURLToPath(import.meta.url));
	for (let i = 0; i < 15; i += 1) {
		if (existsSync(join(current, "pnpm-workspace.yaml")) || existsSync(join(current, ".git"))) {
			return current;
		}
		const parent = dirname(current);
		if (parent === current) break;
		current = parent;
	}
	fail("无法定位仓库根目录");
}

function canonicalJson(value) {
	// JSON.stringify 的缩进与转义是唯一 canonical authority；显式追加一个 LF。
	return `${JSON.stringify(value, null, 2)}\n`;
}

const cliArgs = process.argv.slice(2);
for (const arg of cliArgs) {
	if (arg !== "--check" && arg !== "--apply") fail(`未知参数: ${arg}`);
}

const check = cliArgs.includes("--check");
const apply = cliArgs.includes("--apply");
if (check && apply) fail("不能同时指定 --check 与 --apply");

const repoRoot = findRepoRoot();
const registryPath = join(repoRoot, registryRelativePath);
const { roots, skills } = readSkillSources(repoRoot);
const registry = { schemaVersion: "1", roots, skills };
const expected = canonicalJson(registry);

for (const root of roots) {
	const plugin = root.split("/")[1];
	const count = skills.filter((entry) => entry.plugin === plugin).length;
	info(`${plugin} skills: ${count}`);
}
info(`total skills: ${skills.length}`);

if (apply) {
	writeFileSync(registryPath, expected, "utf8");
	const actual = readFileSync(registryPath, "utf8");
	if (actual !== expected) {
		reportFirstDifference(actual, expected);
		fail("写入后的 skill-registry.json 与 canonical output 不一致");
	}
	ok("skill-registry.json 已生成（Node JSON.stringify / UTF-8 / LF）");
	process.exit(0);
}

if (!existsSync(registryPath)) {
	fail(
		"skill-registry.json 不存在。Run: node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.mjs --apply",
	);
}

const actual = readFileSync(registryPath, "utf8");
if (actual !== expected) {
	reportFirstDifference(actual, expected);
	fail(
		"skill-registry.json 已过期或不是 Node canonical output。Run: node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.mjs --apply",
	);
}

ok("skill-registry.json is current");
