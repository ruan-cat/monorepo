import { spawnSync } from "node:child_process";
import { checkReleaseCatalog } from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/check-release-catalog.mjs";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	renameSync,
	rmSync,
	statSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import {
	compareSkillCatalog,
	renderSkillCatalog,
} from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/render-skill-catalog.mjs";

import { readSkillSources } from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/read-skill-sources.mjs";

const roots = [
	"ai-plugins/common-tools/skills",
	"ai-plugins/dev-skills/skills",
	"ai-plugins/low-frequency-skill/skills",
];

function skill(plugin: string, id: string, description = "示例技能") {
	return { id, plugin, name: id, description, version: "1.2.3", entry: `ai-plugins/${plugin}/skills/${id}/SKILL.md` };
}

function registry(...skills: ReturnType<typeof skill>[]) {
	return { schemaVersion: "1", roots, skills };
}

function source(dependencies = "") {
	return `---\ndescription: >-\n  dependencies: 这里是描述\nmetadata:\n  version: "1.2.3"\n${dependencies}\n---\ndependencies: 正文示例\n`;
}

const low = skill("low-frequency-skill", "clean-vercel-deployment-storage");
const dev = skill("dev-skills", "sample-dev");
const common = skill("common-tools", "common");
const longText = "完整用途说明。".repeat(100);
const special = skill(
	"common-tools",
	"alpha",
	longText + " | \r\n`x` <script>alert(1)</script> & [跳转](evil.md) *强调*",
);
const samples = registry(low, dev, common, special);
const texts = new Map([
	[low.entry, source()],
	[dev.entry, source("  dependencies: >-\n    common\n    https://example.com/docs?a=1&b=2").replaceAll("\n", "\r\n")],
	[common.entry, source('  dependencies: "alpha"')],
	[special.entry, source()],
]);

describe("技能目录纯渲染", () => {
	it("按插件分组，保留长描述，转义 Markdown 和 HTML，仅链接各自真实入口", ({ onTestFinished }) => {
		const root = mkdtempSync(join(tmpdir(), "skill-catalog-"));
		onTestFinished(() => rmSync(root, { recursive: true, force: true }));
		const docs = join(root, "ai-plugins/docs");
		mkdirSync(docs, { recursive: true });
		for (const [entry, content] of texts) {
			mkdirSync(dirname(join(root, entry)), { recursive: true });
			writeFileSync(join(root, entry), content);
		}
		const initial = structuredClone(samples);
		const catalog = renderSkillCatalog(samples, texts);
		const second = renderSkillCatalog(registry(...[...samples.skills].reverse()), texts);
		expect(Buffer.from(second)).toEqual(Buffer.from(catalog));
		expect(samples).toEqual(initial);
		expect(catalog).toMatch(/^---\n/);
		expect(catalog).not.toMatch(/\r|<script>|\[跳转\]\(evil.md\)|\n\n$/);
		expect(catalog.endsWith("\n")).toBe(true);
		expect(catalog).toContain("skills/*/SKILL.md");
		expect(catalog).not.toContain("skill-registry.json");
		expect(catalog).toContain("release-ai-plugins/scripts/generate-skill-catalog.mjs --apply");
		expect(catalog).toContain("release-ai-plugins/scripts/generate-skill-catalog.mjs --check");
		expect(catalog).toContain(longText);
		expect(catalog).toContain("&lt;script&gt;alert(1)&lt;/script&gt; &amp;");
		expect(catalog).toContain("\\| \\`x\\`");
		expect(catalog).toContain("必要依赖 `common`、`https://example.com/docs?a=1&b=2`");
		expect(catalog).toContain("必要依赖 `alpha`");
		expect(catalog).toContain("必要依赖 无");
		expect(catalog).not.toMatch(/这里是描述|正文示例/);
		const links = [...catalog.matchAll(/^- \[`([\w-]+)`\]\(([^)]+)\) · 版本 `([^\x60]+)`/gm)];
		expect(links.map(([, id]) => id)).toEqual([special.id, common.id, dev.id, low.id]);
		for (const [, id, href, version] of links) {
			const item = samples.skills.find((s) => s.id === id)!;
			expect(version).toBe(item.version);
			expect(resolve(docs, href)).toBe(join(root, item.entry));
			expect(readFileSync(resolve(docs, href), "utf8")).toBe(texts.get(item.entry));
		}
		const stale = renderSkillCatalog(registry(dev, common, special), texts);
		const path = join(docs, "skills-catalog.md");
		writeFileSync(path, stale);
		expect(compareSkillCatalog(catalog, second)).toBeNull();
		expect(compareSkillCatalog(stale, catalog)).toMatchObject({
			line: expect.any(Number),
			expected: expect.stringContaining(low.plugin),
		});
		expect(readFileSync(path, "utf8")).toBe(stale);
	});

	it("同一插件先按技能名称排序，重名时按目录 ID 排序并保留真实链接", () => {
		const first = { ...skill("common-tools", "alpha"), name: "zulu" };
		const last = { ...skill("common-tools", "zulu"), name: "alpha" };
		const same = { ...skill("common-tools", "middle"), name: "alpha" };
		const sources = new Map([first, last, same].map(({ entry }) => [entry, source()]));
		const catalog = renderSkillCatalog(registry(first, last, same), sources);
		expect(
			[...catalog.matchAll(/^- \[\x60([\w-]+)\x60\]\(\.\.\/common-tools\/skills\/([\w-]+)\/SKILL.md\)/gm)].map(
				([, name, id]) => [name, id],
			),
		).toEqual([
			["alpha", "middle"],
			["alpha", "zulu"],
			["zulu", "alpha"],
		]);
	});

	it("改名、迁移与删除仅保留当前入口，未登记的模板和局部技能不进入目录", () => {
		const moved = skill("dev-skills", common.id);
		const renamed = skill(dev.plugin, "renamed");
		const sources = new Map(texts)
			.set(moved.entry, source())
			.set(renamed.entry, source())
			.set(".agents/skills/local/SKILL.md", source());
		const catalog = renderSkillCatalog(registry(renamed, moved), sources);
		expect(catalog).toContain("../dev-skills/skills/common/SKILL.md");
		expect(catalog).toContain("../dev-skills/skills/renamed/SKILL.md");
		expect(catalog).not.toMatch(/sample-dev|low-frequency-skill\/skills\/common-tools\/skills\/common\/|local\/SKILL/);
	});

	it.each([
		"../outside/SKILL.md",
		"/ai-plugins/common-tools/skills/common/SKILL.md",
		"D:\\outside\\SKILL.md",
		"ai-plugins/common-tools/skills/../skills/common/SKILL.md",
		"ai-plugins/common-tools/skills/common/templates/SKILL.md",
		"ai-plugins/dev-skills/skills/common/SKILL.md",
	])("拒绝非规范来源 %s", (entry) => {
		expect(() => renderSkillCatalog(registry({ ...common, entry }), new Map([[entry, source()]]))).toThrow(entry);
	});

	it("拒绝伪造插件、重复 ID 和缺失入口，错误指出对应标识或路径", () => {
		expect(() => renderSkillCatalog(registry(skill("other", "bad-plugin")), texts)).toThrow("bad-plugin");
		expect(() => renderSkillCatalog(registry(common, skill(dev.plugin, common.id)), texts)).toThrow(/重复.*common/);
		expect(() => renderSkillCatalog(samples, new Map(texts).set(low.entry, ""))).toThrow(low.entry);
		expect(() => renderSkillCatalog(registry(dev), new Map())).toThrow(dev.entry);
	});

	it.each([
		'dependencies: "alpha"',
		'  depends: "alpha"',
		'  "dependencies": "alpha"',
		'metadata: { dependencies: "alpha" }',
		'  dependencies: "alpha"\n   more: true',
		"  dependencies: >-\n     alpha",
		'  dependencies: "alpha\tcommon"',
		"  <<: *additional-metadata",
		'  dependencies: ["alpha"]',
		'  dependencies: "alpha"\n  dependencies: "common"',
		'  dependencies: "../other"',
		'  dependencies: "https://example.com/`x`"',
		"  dependencies: >-",
	])("不静默忽略不支持的依赖声明 %s", (declaration) => {
		expect(() => renderSkillCatalog(registry(dev), new Map([[dev.entry, source(declaration)]]))).toThrow(dev.entry);
	});
});

const scripts = "ai-plugins/common-tools/skills/release-ai-plugins/scripts";
const cli = `${scripts}/generate-skill-catalog.mjs`;
const catalogFile = "ai-plugins/docs/skills-catalog.md";

function workspace() {
	const parent = mkdtempSync(join(tmpdir(), "skill-catalog-cli-"));
	onTestFinished(() => rmSync(parent, { recursive: true, force: true }));
	const root = join(parent, "临时 workspace");
	const catalog = join(root, catalogFile);
	const manifest = join(root, "ai-plugins/skill-registry.json");
	mkdirSync(dirname(catalog), { recursive: true });
	mkdirSync(join(root, scripts), { recursive: true });
	writeFileSync(join(root, "pnpm-workspace.yaml"), "packages: []\n");
	for (const file of [cli, scripts + "/read-skill-sources.mjs", scripts + "/render-skill-catalog.mjs"]) {
		copyFileSync(resolve(import.meta.dirname, "../..", file), join(root, file));
	}
	for (const item of [...samples.skills, skill("common-tools", "release-ai-plugins")]) {
		const target = join(root, item.entry);
		mkdirSync(dirname(target), { recursive: true });
		const content = texts.get(item.entry) ?? source();
		writeFileSync(target, content.replace("---", `---\nname: ${item.name}`));
		if (item.entry === common.entry) {
			const attachment = join(dirname(target), "references", "fixture.md");
			mkdirSync(dirname(attachment), { recursive: true });
			writeFileSync(attachment, "保留的技能附件\n");
		}
	}
	const run = (script: string, ...args: string[]) => {
		const { status, stdout, stderr, error } = spawnSync(process.execPath, [script, ...args], {
			cwd: root,
			encoding: "utf8",
			timeout: 8000,
		});
		if (error) throw error;
		return { status, output: stdout + stderr };
	};
	return {
		root,
		parent,
		manifest,
		catalog,
		run: (...args: string[]) => run(cli, ...args),
	};
}

describe("正式源码读取", () => {
	it("无 JSON 时也能按手工清单读取三个根，排除嵌套模板及局部技能", () => {
		const { root, manifest, catalog } = workspace();
		for (const relative of [".agents/skills/local", dirname(low.entry) + "/templates/example"]) {
			mkdirSync(join(root, relative), { recursive: true });
			writeFileSync(join(root, relative, "SKILL.md"), "忽略");
		}
		const { skills, sources } = readSkillSources(root);
		expect(skills.map(({ id, plugin, version }) => [id, plugin, version])).toEqual([
			["alpha", "common-tools", "1.2.3"],
			["clean-vercel-deployment-storage", "low-frequency-skill", "1.2.3"],
			["common", "common-tools", "1.2.3"],
			["release-ai-plugins", "common-tools", "1.2.3"],
			["sample-dev", "dev-skills", "1.2.3"],
		]);
		expect(sources.get(dev.entry)).toContain("https://example.com/docs");
		expect(existsSync(catalog)).toBe(false);
		expect(existsSync(manifest)).toBe(false);
	});

	it("拒绝跨插件重复 ID、缺失入口、无效版本和非法依赖", () => {
		const { root } = workspace();
		const duplicate = join(root, roots[1], "common");
		mkdirSync(duplicate);
		expect(() => readSkillSources(root)).toThrow(/common.*common-tools.*dev-skills/);
		rmSync(duplicate, { recursive: true });
		const entry = join(root, common.entry);
		const original = readFileSync(entry, "utf8");
		rmSync(entry);
		expect(() => readSkillSources(root)).toThrow(common.entry);
		writeFileSync(entry, original.replace("1.2.3", "invalid"));
		expect(() => readSkillSources(root)).toThrow("metadata.version");
		writeFileSync(entry, original.replace('"alpha"', '["alpha"]'));
		expect(() => readSkillSources(root)).toThrow("metadata.dependencies");
	});
});

describe("独立目录 CLI", () => {
	it("暂存检查跟随本次提交索引，允许目录滞后并保留工作区", () => {
		const { root, run, catalog } = workspace();
		const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
		const git = (...args: string[]) => {
			const result = spawnSync("git", ["-c", "core.autocrlf=false", "-c", "core.hooksPath=.git/hooks", ...args], {
				cwd: root,
				env,
				encoding: "utf8",
			});
			if (result.error) throw result.error;
			return { status: result.status, output: result.stdout + result.stderr };
		};
		const ok = (...args: string[]) => {
			const result = git(...args);
			expect(result.status, result.output).toBe(0);
		};
		expect(run("--apply").status).toBe(0);
		ok("init", "-q", "--template=");
		ok("config", "user.name", "Fixture");
		ok("config", "user.email", "fixture@example.invalid");
		ok("config", "commit.gpgsign", "false");
		mkdirSync(join(root, ".git/hooks"), { recursive: true });
		const gate = resolve(import.meta.dirname, "../../scripts/check-staged-skills.mjs").replaceAll("\\", "/");
		writeFileSync(join(root, ".git/hooks/pre-commit"), '#!/bin/sh\nnode "' + gate + '"\n', { mode: 0o755 });
		writeFileSync(join(root, "note.txt"), "before");
		ok("add", "ai-plugins", "note.txt", "pnpm-workspace.yaml");
		ok("commit", "-qm", "baseline");
		const entry = join(root, common.entry);
		const updated = readFileSync(entry, "utf8").replace(common.version, "1.2.4");
		writeFileSync(entry, updated);
		ok("add", common.entry);
		expect(run("--apply").status).toBe(0);
		const before = git("write-tree").output;
		const reviewed = git("rev-parse", "HEAD").output.trim();
		expect(checkReleaseCatalog(reviewed, root)).toBe(true);
		expect(git("write-tree").output).toBe(before);
		const stale = git("commit-tree", before.trim(), "-m", "stale release").output.trim();

		expect(checkReleaseCatalog(stale, root)).toBe(false);
		expect(git("write-tree").output).toBe(before);
		writeFileSync(join(root, "note.txt"), "after");
		ok("commit", "--only", "-qm", "unrelated", "--", "note.txt");
		writeFileSync(entry, "unstaged edit");
		ok("commit", "-qm", "source only");
		expect(readFileSync(entry, "utf8")).toBe("unstaged edit");
		expect(git("show", "HEAD:" + common.entry).output).toBe(updated);
		ok("add", catalog);
		ok("commit", "-qm", "refresh catalog");
		expect(checkReleaseCatalog(git("rev-parse", "HEAD").output.trim(), root)).toBe(true);
		ok("add", common.entry);
		writeFileSync(entry, updated);
		const invalid = git("commit-tree", git("write-tree").output.trim(), "-m", "invalid source").output.trim();
		expect(() => checkReleaseCatalog(invalid, root)).toThrow();
		expect(git("commit", "-qm", "invalid source").status).toBe(1);
		const attachment = "ai-plugins/common-tools/skills/common/references/fixture.md";
		ok("restore", "--staged", common.entry);
		ok("rm", "--cached", common.entry);
		expect(git("ls-files", "--error-unmatch", attachment).status).toBe(0);
		expect(git("ls-files", "--error-unmatch", common.entry).status).toBe(1);
		expect(git("commit", "-qm", "missing entry")).toMatchObject({
			status: 1,
			output: expect.stringContaining("请核对暂存的技能入口及其分发目录。"),
		});
	}, 20000);

	it("提交快照缺少目录生成脚本时拒绝发布检查", () => {
		const { root } = workspace();
		const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
		const git = (...args: string[]) => {
			const result = spawnSync("git", ["-c", "core.autocrlf=false", ...args], {
				cwd: root,
				env,
				encoding: "utf8",
			});
			if (result.error) throw result.error;
			return { status: result.status, output: result.stdout + result.stderr };
		};
		const ok = (...args: string[]) => {
			const result = git(...args);
			expect(result.status, result.output).toBe(0);
			return result.output.trim();
		};
		ok("init", "-q", "--template=");
		ok("config", "user.name", "Fixture");
		ok("config", "user.email", "fixture@example.invalid");
		ok("add", "ai-plugins", "pnpm-workspace.yaml");
		ok("commit", "-qm", "baseline");
		ok("rm", "--cached", cli);
		const snapshot = ok("write-tree");
		const commit = ok("commit-tree", snapshot, "-m", "missing catalog generator");
		expect(() => checkReleaseCatalog(commit, root)).toThrow();
	});

	it("单款技能只升版本时独立检出旧目录，正文独立修改可通过", () => {
		const { root, run } = workspace();
		const entry = join(root, common.entry);
		expect(run("--apply").status).toBe(0);
		const updated = readFileSync(entry, "utf8") + "\n只改正文\n";
		writeFileSync(entry, updated);
		expect(run("--check").status).toBe(0);
		writeFileSync(entry, updated.replace(common.version, "1.2.4"));
		expect(run("--check")).toMatchObject({ status: 1, output: expect.stringContaining(catalogFile) });
		expect(run("--apply").status).toBe(0);
		expect(run("--check").status).toBe(0);
	});

	it("默认只读，缺页和陈旧页可定位，显式生成后复查且连续两次字节相同", () => {
		const { run, catalog, manifest } = workspace();
		expect(run()).toMatchObject({ status: 1, output: expect.stringContaining(catalogFile) });
		expect(existsSync(catalog)).toBe(false);
		const applied = run("--apply");
		expect(applied.status, applied.output).toBe(0);
		expect(applied.output).not.toContain("skill-registry.json");
		const expected = readFileSync(catalog);
		expect(expected.toString()).toContain(low.id);
		const mtime = statSync(catalog).mtimeMs;
		expect(run("--check").status).toBe(0);
		expect(run("--apply").status).toBe(0);
		expect(readFileSync(catalog)).toEqual(expected);
		expect(statSync(catalog).mtimeMs).toBe(mtime);
		const stale = expected.toString().replace(low.id, "removed");
		writeFileSync(catalog, stale);
		expect(run("--check")).toMatchObject({ status: 1, output: expect.stringMatching(/skills-catalog\.md.*第 \d+ 行/) });
		expect(readFileSync(catalog, "utf8")).toBe(stale);
		expect(existsSync(manifest)).toBe(false);
		expect(readdirSync(dirname(catalog))).toEqual(["skills-catalog.md"]);
	});

	it("参数冲突和依赖非法都保留现有目录", () => {
		const { run, root, catalog } = workspace();
		writeFileSync(catalog, "保留原页");
		for (const args of [
			["--check", "--apply"],
			["--apply", "--other"],
			["--apply", "--apply"],
		]) {
			expect(run(...args).status).toBe(1);
		}
		const entry = join(root, common.entry);
		writeFileSync(entry, readFileSync(entry, "utf8").replace('"alpha"', '["alpha"]'));
		expect(run("--apply")).toMatchObject({ status: 1, output: expect.stringContaining("metadata.dependencies") });
		expect(readFileSync(catalog, "utf8")).toBe("保留原页");
	});

	it.each([
		'  ? dependencies\n  : "git-commit"',
		"  dependencies: >-\n    git-commit\n   unresolved",
		'  dependencies: "git-commit"\n    unresolved',
		"  dependencies: >-\n    git-commit\talpha",
		'metadata:\n  dependencies: "git-commit"',
	])("拒绝无法可靠读取的依赖 %s，检查和生成均保留无依赖旧页", (declaration) => {
		const { run, root, catalog } = workspace();
		expect(run("--apply").status).toBe(0);
		const before = readFileSync(catalog);
		const path = join(root, low.entry);
		writeFileSync(path, readFileSync(path, "utf8").replace("\n---\n", `\n${declaration}\n---\n`));
		for (const arg of ["--check", "--apply"]) {
			const result = run(arg);
			expect(result.status, result.output).toBe(1);
			expect(result.output).toContain("metadata.dependencies");
			expect(result.output).toContain(low.entry);
			expect(readFileSync(catalog)).toEqual(before);
		}
	});

	it("允许依赖前后的同级字段，保留折叠和引号字符串的全部依赖", () => {
		const { run, root, catalog } = workspace();
		for (const item of [common, dev]) {
			const path = join(root, item.entry);
			const input = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
			writeFileSync(
				path,
				input
					.replace("metadata:\n", "metadata:\n  author: example\n")
					.replace("\n---\n", '\n  generatedBy: tools\n  template-version: "1.2.3"\n---\n'),
			);
		}
		const applied = run("--apply");
		expect(applied.status, applied.output).toBe(0);
		expect(run("--check").status).toBe(0);
		const page = readFileSync(catalog, "utf8");
		expect(page).toContain("必要依赖 `alpha`");
		expect(page).toContain("必要依赖 `common`、`https://example.com/docs?a=1&b=2`");
	});

	it.each([undefined, "{", "../outside/SKILL.md"])("缺失、损坏或过期 JSON 均不影响独立生成 %s", (json) => {
		const { run, root, manifest, catalog } = workspace();
		if (json !== undefined) writeFileSync(manifest, json);
		expect(run("--apply").status).toBe(0);
		const before = readFileSync(catalog, "utf8");
		expect(before).toContain(low.entry.replace("ai-plugins/", "../"));
		const next = join(root, roots[2], "new-id");
		renameSync(join(root, dirname(low.entry)), next);
		expect(run("--check")).toMatchObject({ status: 1, output: expect.stringContaining(catalogFile) });
		expect(readFileSync(catalog, "utf8")).toBe(before);
		expect(run("--apply").status).toBe(0);
		expect(run("--check").status).toBe(0);
		const page = readFileSync(catalog, "utf8");
		expect(page).toContain("../low-frequency-skill/skills/new-id/SKILL.md");
		expect(page).not.toContain(low.entry.replace("ai-plugins/", "../"));
		if (json === undefined) expect(existsSync(manifest)).toBe(false);
		else expect(readFileSync(manifest, "utf8")).toBe(json);
	});

	it.each(["ai-plugins/docs", dirname(low.entry)])("拒绝目录链接逃逸 %s，读写两种模式均不更改链接目标", (relative) => {
		const { run, root, parent, catalog } = workspace();
		writeFileSync(catalog, "原页");
		const outside = join(parent, "outside");
		const path = join(root, relative);
		renameSync(path, outside);
		symlinkSync(outside, path, "junction");
		for (const arg of ["--check", "--apply"]) {
			expect(run(arg)).toMatchObject({ status: 1, output: expect.stringContaining("链接") });
		}
		expect(readFileSync(catalog, "utf8")).toBe("原页");
	});

	it("安装副本无仓库标记时拒绝生成", () => {
		const { run, root, catalog } = workspace();
		rmSync(join(root, "pnpm-workspace.yaml"));
		expect(run("--apply")).toMatchObject({ status: 1, output: expect.stringContaining("仓库") });
		expect(existsSync(catalog)).toBe(false);
	});
});
