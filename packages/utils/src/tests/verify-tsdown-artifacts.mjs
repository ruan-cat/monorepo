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
const name = (dir) => {
	const p = pkg(dir);
	return p.name + "@" + p.version;
};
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
const verifyOwners = (sections, deps) => assert.deepEqual([...sections.keys()].sort(), [...deps].map(name).sort());
const verifyLicense = (section, licenses) => assert.deepEqual(Buffer.from(section), Buffer.concat(licenses));
for (const [group, deps] of groups) {
	// 本次真实图中root、node-cjs、node-esm含生成式运行时，CLI没有。
	if (group !== "cli") deps.add(runtime);
	if (group === "node-cjs") deps.add(fs.realpathSync(path.join(project, "node_modules/pnpm-workspace-yaml")));
	const notice = fs.readFileSync(
		path.join(dist, group === "root" ? "" : group, "THIRD-PARTY-BUILD-NOTICES-" + group + ".txt"),
		"utf8",
	);
	const pieces = notice.split(/\n===== (.+) =====\n/g),
		sections = new Map();
	for (let i = 1; i < pieces.length; i += 2) {
		assert.ok(!sections.has(pieces[i]));
		sections.set(pieces[i], pieces[i + 1]);
	}
	verifyOwners(sections, deps);
	if (!licenses) assert.throws(() => verifyOwners(new Map([...sections, ["unreviewed@0", ""]]), deps));
	for (const dir of deps) {
		const selected = fs
			.readdirSync(dir, { withFileTypes: true })
			.filter((f) => f.isFile() && /^(licen[cs]e|notice|copying|third-party-licenses?)(\.(md|txt))?$/i.test(f.name))
			.map((f) => f.name)
			.sort();
		assert.ok(selected.some((f) => /^licen[cs]e/i.test(f)));
		if (dir === runtime) assert.ok(selected.some((f) => /^third-party-license/i.test(f)));
		const blocks = selected.flatMap((file) => {
			const bytes = fs.readFileSync(path.join(dir, file));
			assert.ok(bytes.length);
			return [Buffer.from("\n--- " + file + " ---\n"), bytes, Buffer.from("\n")];
		});
		const section = sections.get(name(dir));
		verifyLicense(section, blocks);
		if (!licenses) {
			assert.throws(() => verifyLicense("", blocks));
			assert.throws(() => verifyLicense(section + "!", blocks));
		}
		licenses += selected.length;
	}
}
if (process.argv[5]) {
	const repeat = path.resolve(process.argv[5]);
	assert.deepEqual(files(dist), files(repeat));
	for (const file of files(dist))
		assert.deepEqual(fs.readFileSync(path.join(dist, file)), fs.readFileSync(path.join(repeat, file)));
}
console.log(
	JSON.stringify({ maps: maps.length, sources, mapped, licenses, negative: 4, repeat: Boolean(process.argv[5]) }),
);
