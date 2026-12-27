// 手工验收新 tsdown 产物：node 此文件 [dist] [项目目录] [配置文件] [另一次dist]
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { createRequire, findPackageJSON } from "node:module";

const project = path.resolve(process.argv[3] ?? path.join(import.meta.dirname, "../.."));
const dist = path.resolve(process.argv[2] ?? path.join(project, "dist"));
const files = (dir) =>
	fs
		.readdirSync(dir, { recursive: true })
		.filter((p) => fs.statSync(path.join(dir, p)).isFile())
		.sort();
const pkg = (dir) => JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
// 两次构建可能漏掉同一文件。先以公开入口为准，再比较目录。
const manifest = pkg(project);
const entries = [
	...Object.values(manifest.bin),
	...Object.values(manifest.exports).flatMap((entry) => (typeof entry === "string" ? [entry] : Object.values(entry))),
];
for (const entry of new Set(entries)) {
	if (!entry.startsWith("./dist/") || entry.includes("*")) continue;
	const file = path.join(dist, entry.slice("./dist/".length));
	assert.ok(fs.statSync(file, { throwIfNoEntry: false })?.isFile(), `缺少公开入口：${entry}`);
	if (entry.endsWith(".js") || entry.endsWith(".cjs"))
		assert.ok(fs.existsSync(file + ".map"), `缺少映射：${entry}.map`);
}

const config = path.resolve(process.argv[4] ?? path.join(project, "tsdown.config.ts"));
const require = createRequire(config);
const groups = new Set();
const maps = files(dist).filter((p) => p.endsWith(".map"));
const equalSource = (file, content) => assert.deepEqual(fs.readFileSync(file), Buffer.from(content));
let sources = 0,
	mapped = 0;
for (const rel of maps) {
	const map = JSON.parse(fs.readFileSync(path.join(dist, rel), "utf8"));
	assert.equal(map.sources.length, map.sourcesContent.length);
	assert.ok(map.mappings);
	const prefix = rel.split(path.sep)[0],
		group = ["cli", "node-cjs", "node-esm"].includes(prefix) ? prefix : "root";
	groups.add(group);
	for (const [i, src] of map.sources.entries()) {
		assert.ok(!path.isAbsolute(src) && !path.win32.isAbsolute(src) && !src.includes("file://"));
		let root = project;
		let source = path.resolve(project, "dist", path.dirname(rel), map.sourceRoot ?? "", src);
		if (src.startsWith("npm:///")) {
			const [name, ...parts] = src.slice("npm:///".length).split("/");
			const parent = ["fdir", "picomatch"].includes(name) ? require.resolve("tinyglobby") : config;
			root = fs.realpathSync(path.dirname(findPackageJSON(name, parent)));
			assert.equal(pkg(root).name, name);
			source = path.join(root, ...parts);
			mapped++;
		}
		const file = fs.realpathSync(source);
		assert.ok(file.startsWith(root + path.sep), src);
		equalSource(file, map.sourcesContent[i]);
		if (!sources++) assert.throws(() => equalSource(file, map.sourcesContent[i] + "!"));
	}
}
assert.ok(groups.size === 4 && sources && mapped);

if (process.argv[5]) {
	const repeat = path.resolve(process.argv[5]);
	assert.deepEqual(files(dist), files(repeat));
	for (const file of files(dist))
		assert.deepEqual(fs.readFileSync(path.join(dist, file)), fs.readFileSync(path.join(repeat, file)));
}
console.log(JSON.stringify({ maps: maps.length, sources, mapped, repeat: Boolean(process.argv[5]) }));
