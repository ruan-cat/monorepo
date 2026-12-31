import { readFileSync } from "node:fs";
import { posix, resolve } from "node:path";
import { expect, test } from "vitest";
import { checkSnapshot, type Snapshot } from "../src/index.ts";

const root = "ai-plugins/common-tools/skills";
const provider = `${root}/init-ai-md/scripts`;
const connect = `${root}/install-skills/scripts/connect-client.mjs`;
const release = `${root}/release-ai-plugins/scripts/complete-release.mjs`;
const sync = `${provider}/sync-instructions.mjs`;
const optional = `${provider}/optional-clients.mjs`;
const renamed = `${provider}/renamed-clients.mjs`;
const read = (path: string) => readFileSync(resolve(import.meta.dirname, "../../..", path), "utf8");

function pilot() {
	const registry = "ai-plugins/skill-registry.json";
	const names = ["init-ai-md", "install-skills", "release-ai-plugins"];
	const catalog = {
		schemaVersion: "1",
		roots: [root],
		skills: names.map((name) => ({ name, entry: `${root}/${name}/SKILL.md` })),
	};
	const original: Snapshot = new Map([[registry, Buffer.from(JSON.stringify(catalog))]]);
	for (const name of names) {
		const entry = `${root}/${name}/SKILL.md`;
		// 只保留试点内的协作关系，省略其他技能的声明与 rebase2main 的导入。
		const text = read(entry).replace(
			/^  dependencies: "([^"]+)"$/m,
			(_, value: string) =>
				`  dependencies: "${value
					.split(/\s+/)
					.filter((id) => names.includes(id))
					.join(" ")}"`,
		);
		original.set(entry, Buffer.from(text));
	}
	for (const file of [connect, optional, sync, `${provider}/compare-outside.mjs`, release]) {
		const source = read(file).replace(/^import .* from "\.\.\/\.\.\/rebase2main\/scripts\/sync-main\.mjs";$/m, "");
		original.set(file, Buffer.from(source));
	}
	const broken = new Map(original);
	broken.set(renamed, original.get(optional)!);
	broken.delete(optional);
	const fixed = new Map(broken);
	for (const file of [connect, sync, release]) {
		fixed.set(
			file,
			Buffer.from(broken.get(file)!.toString().replaceAll("optional-clients.mjs", "renamed-clients.mjs")),
		);
	}
	return { original, broken, fixed };
}

function importedClient(files: Snapshot) {
	const source = files.get(connect)!.toString();
	const match = /^import \{ optionalClients \} from "([^"]+)";/m.exec(source)!;
	return {
		path: posix.join(posix.dirname(connect), match[1]),
		line: source.slice(0, match.index).split("\n").length,
	};
}

test("三款技能的实际脚本均指向同一份同步入口", () => {
	const { original } = pilot();
	expect(original.has(sync)).toBe(true);
	expect(original.get(connect)!.toString()).toContain('resolve(skills, "init-ai-md/scripts/sync-instructions.mjs")');
	const source = original.get(release)!.toString();
	expect(source).toContain('resolve(homedir(), ".agents/skills/init-ai-md")');
	expect(source).toContain('const entry = "scripts/sync-instructions.mjs"');
	expect(source).toContain("resolve(root, entry)");
	expect(checkSnapshot(original).exitCode).toBe(0);
});

test("提供方改名后，接入方未变的导入悬空，同步修复后重新解析", () => {
	const { original, broken, fixed } = pilot();
	expect(importedClient(original).path).toBe(optional);
	expect(original.has(optional)).toBe(true);
	expect(broken.get(connect)).toBe(original.get(connect));
	expect(broken.has(importedClient(broken).path)).toBe(false);
	expect(importedClient(fixed).path).toBe(renamed);
	expect(fixed.get(renamed)).toEqual(original.get(optional));
	const result = checkSnapshot(broken, original, undefined, undefined, true);
	expect(result.skills.find(({ path }) => path === posix.dirname(provider))?.changes).toContain("implementation");
	expect(result.behavior).toBe("not_run");
	expect(result.exitCode).toBe(1);
	expect(result.findings).toContainEqual(
		expect.objectContaining({
			code: "missing-module",
			severity: "error",
			path: connect,
			line: importedClient(original).line,
			target: posix.relative(posix.dirname(connect), optional),
		}),
	);
	const callers = [`${root}/install-skills`, `${root}/release-ai-plugins`];
	expect(result.impacts.map(({ path }) => path)).toEqual(callers);
	for (const path of callers) {
		expect(result.skills.find((skill) => skill.path === path)).toMatchObject({ changes: [], skipped: false });
	}
	const repaired = checkSnapshot(fixed, original, undefined, undefined, true);
	expect(repaired.exitCode).toBe(0);
	expect(repaired.findings.some(({ code }) => code === "missing-module")).toBe(false);
});

test("无清单的正式目录仍沿旧边和新边复核资源改名", () => {
	const { original, broken, fixed } = pilot();
	for (const files of [original, broken, fixed]) {
		files.delete("ai-plugins/skill-registry.json");
		for (const plugin of ["dev-skills", "low-frequency-skill"]) {
			files.set(
				`ai-plugins/${plugin}/skills/${plugin}/SKILL.md`,
				Buffer.from(`---\nname: ${plugin}\ndescription: demo\n---\nRead.`),
			);
		}
	}
	const report = checkSnapshot(broken, original, undefined, undefined, true, true);
	expect(report.exitCode).toBe(1);
	expect(report.impacts.map(({ path }) => path)).toContain(`${root}/install-skills`);
	expect(report.findings).toContainEqual(expect.objectContaining({ code: "missing-module", path: connect }));
	expect(checkSnapshot(fixed, original, undefined, undefined, true, true).exitCode).toBe(0);
});
