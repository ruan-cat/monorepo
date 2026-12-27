// 手工验收新 tsdown 产物：node 此文件 [dist] [项目目录] [配置文件] [另一次dist]
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { createRequire } from "node:module";

const project = path.resolve(process.argv[3] ?? path.join(import.meta.dirname, "../.."));
const repo = path.resolve(project, "../.."),
	dist = path.resolve(process.argv[2] ?? path.join(project, "dist"));
const files = (dir) =>
	fs
		.readdirSync(dir, { recursive: true })
		.filter((p) => fs.statSync(path.join(dir, p)).isFile())
		.sort();
const pkg = (dir) => JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
const groups = new Map(),
	maps = files(dist).filter((p) => p.endsWith(".map"));
const equalSource = (file, content) => assert.deepEqual(fs.readFileSync(file), Buffer.from(content));
let sources = 0,
	mapped = 0,
	licenses = 0;
for (const rel of maps) {
	const map = JSON.parse(fs.readFileSync(path.join(dist, rel), "utf8"));
	assert.equal(map.sources.length, map.sourcesContent.length);
	assert.ok(map.mappings);
	const prefix = rel.split(path.sep)[0],
		group = ["cli", "node-cjs", "node-esm"].includes(prefix) ? prefix : "root";
	const deps = groups.get(group) ?? new Set();
	groups.set(group, deps);
	for (const [i, src] of map.sources.entries()) {
		assert.ok(!path.isAbsolute(src) && !path.win32.isAbsolute(src) && !src.includes("file://"));
		// 归档副本仍按实际项目的dist位置解析源，禁止越出工作区。
		const file = fs.realpathSync(path.resolve(project, "dist", path.dirname(rel), map.sourceRoot ?? "", src));
		assert.ok(file.startsWith(repo + path.sep));
		equalSource(file, map.sourcesContent[i]);
		if (!sources++) assert.throws(() => equalSource(file, map.sourcesContent[i] + "!"));
		if (file.startsWith(project + path.sep) && !file.includes(path.sep + "node_modules" + path.sep)) continue;
		let owner = path.dirname(file);
		while (owner.startsWith(repo + path.sep) && !fs.existsSync(path.join(owner, "package.json")))
			owner = path.dirname(owner);
		assert.ok(owner.startsWith(repo + path.sep) && pkg(owner).name && pkg(owner).version);
		deps.add(owner);
		mapped++;
	}
}
assert.ok(groups.size === 4 && sources && mapped);
const config = path.resolve(process.argv[4] ?? path.join(project, "tsdown.config.ts"));
const runtime = path.dirname(
	fs.realpathSync(createRequire(createRequire(config).resolve("tsdown/package.json")).resolve("rolldown/package.json")),
);
// 以各入口 source map 里的真实来源为准，再加入不出现在映射中的运行时和 CJS 内联类型。
const owners = new Set([runtime, fs.realpathSync(path.join(project, "node_modules/pnpm-workspace-yaml"))]);
for (const deps of groups.values()) for (const owner of deps) owners.add(owner);

const directory = path.join(dist, "licenses");
const expected = [];
for (const owner of owners) {
	const { name } = pkg(owner);
	const selected = fs
		.readdirSync(owner)
		.filter((file) => /^(licen[cs]e|notice|copying|third-party-licenses?)(\.(md|txt))?$/i.test(file));
	assert.ok(
		selected.some((file) => /^licen[cs]e/i.test(file)),
		name,
	);
	if (owner === runtime) assert.ok(selected.includes("THIRD-PARTY-LICENSE"));
	for (const file of selected) {
		const rel = `${name}-${path.parse(file).name}.txt`;
		const original = fs.readFileSync(path.join(owner, file));
		assert.ok(original.toString("utf8").trim(), rel);
		const verify = (bytes) => assert.deepEqual(bytes, original, rel);
		verify(fs.readFileSync(path.join(directory, rel)));
		if (!licenses) {
			assert.throws(() => verify(Buffer.alloc(0)));
			assert.throws(() => verify(Buffer.concat([original, Buffer.from("!")])));
		}
		expected.push(rel);
		licenses++;
	}
}
const checkFiles = (entries) => assert.deepEqual(entries, expected.sort());
checkFiles(files(directory));
assert.throws(() => checkFiles(files(directory).slice(1)));
if (process.argv[5]) {
	const repeat = path.resolve(process.argv[5]);
	assert.deepEqual(files(dist), files(repeat));
	for (const file of files(dist))
		assert.deepEqual(fs.readFileSync(path.join(dist, file)), fs.readFileSync(path.join(repeat, file)));
}
console.log(
	JSON.stringify({ maps: maps.length, sources, mapped, licenses, negative: 4, repeat: Boolean(process.argv[5]) }),
);
