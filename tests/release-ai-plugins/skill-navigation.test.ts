import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { readSkillSources } from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/read-skill-sources.mjs";
import { renderSkillCatalog } from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/render-skill-catalog.mjs";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, relative, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "../..");
const read = (file: string) => readFileSync(resolve(root, file), "utf8");
const home = "README.md";
const overview = "ai-plugins/docs/README.md";
const install = "ai-plugins/docs/use-vercel-skills-install.md";
const catalog = "ai-plugins/docs/skills-catalog.md";
const instructions = "ai-plugins/docs/ai-instructions.md";
const development = "ai-plugins/docs/skills-development.md";
const fullText = "docs/global-ai-instructions.md";
const maintenance = "docs/agent-maintenance.md";
const preferences = "ai-plugins/common-tools/skills/install-skills/references/personal-install-preferences.md";
const markets = [".claude-plugin/README.md", ".cursor-plugin/README.md", ".agents/plugins/README.md"];
const roots = ["common-tools", "dev-skills", "low-frequency-skill"].map((plugin) => `ai-plugins/${plugin}/skills`);

// 只跟踪 Markdown 实际渲染的本地链接。标题锚点另由 Lychee 核对。
const markdown = createRequire(import.meta.url)("markdown-it")();
function localLinks(file: string, source = read(file), base = root) {
	const links: string[] = [];
	for (const block of markdown.parse(source, {})) {
		for (const token of block.children ?? []) {
			if (token.type !== "link_open") continue;
			const href: string = token.attrGet("href");
			if (/^(?:[a-z]+:|#)/i.test(href)) continue;
			const target = resolve(base, dirname(file), decodeURIComponent(href.split("#")[0]));
			const path = relative(base, target).split(sep).join("/");
			if (path !== catalog && !existsSync(target)) throw new Error(`${file} -> ${href}`);
			links.push(path);
		}
	}
	return links;
}

describe("技能文档导航", () => {
	it.each([home, overview])("%s 直接链接目录、全文、维护说明、旧安装页和三平台", (file) => {
		const links = localLinks(file);
		expect(links).toEqual(expect.arrayContaining([catalog, fullText, instructions, development, install, ...markets]));
		expect(links).toContain(file === home ? overview : maintenance);
		for (const path of roots) expect(links).toContain(`${dirname(path)}/README.md`);
	});

	it("保留发布脚本校验的正式路径及旧安装页的双向导航", () => {
		for (const file of [home, overview, install]) {
			expect(read(file)).toContain("ai-plugins/");
			expect(read(file)).not.toContain("claude-code-marketplace/");
		}
		expect(localLinks(install)).toEqual(expect.arrayContaining([overview, catalog, ...markets]));
		expect(localLinks(maintenance)).toEqual(expect.arrayContaining([catalog, fullText, instructions, development]));
	});

	it("指令与开发页能到达正式源、操作入口、评测与中央巡检", () => {
		const tools = "ai-plugins/common-tools/skills";
		expect(localLinks(instructions)).toEqual(
			expect.arrayContaining([
				fullText,
				`${tools}/init-ai-md/instructions`,
				`${tools}/init-ai-md/distribution.json`,
				`${tools}/init-ai-md/references/magpie.md`,
				`${tools}/install-skills/SKILL.md`,
			]),
		);
		expect(localLinks(development)).toEqual(
			expect.arrayContaining([
				maintenance,
				`${tools}/ruancat-skill-creator/SKILL.md`,
				`${tools}/ruancat-skill-creator/references/evaluation.md`,
				`${tools}/release-ai-plugins/SKILL.md`,
				"packages/skill-check/README.md",
			]),
		);
	});

	it("公开组安装示例限定在正式目录，个人默认值只链接到安装技能的偏好", () => {
		const page = read(install);
		expect(localLinks(install).filter((target) => target.endsWith("/personal-install-preferences.md"))).toEqual([
			preferences,
		]);
		expect(page).not.toContain("/tree/dev/ai-plugins/");
		const sources = roots.map((path) => `https://github.com/ruan-cat/monorepo/tree/main/${path}`);
		const commands = [...page.matchAll(/^(?:npx )?skills add (\S+).*$/gm)];
		expect(new Set(commands.map((match) => match[1]))).toEqual(new Set(sources));
		for (const url of sources) {
			expect(page).toContain(`skills add ${url} --list`);
			expect(page).toContain(`skills add ${url} --skill '*'`);
		}
		expect(commands.some(([command]) => /--skill [a-z0-9-]+\b/.test(command))).toBe(true);
		expect(page).toMatch(/^.*skills remove [a-z0-9-]+\b/gm);
	});

	it("每个正式条目都有且仅有一个真实源码链接，包括低频技能", () => {
		const { skills, sources, roots: groups } = readSkillSources(root);
		const candidate = renderSkillCatalog({ schemaVersion: "1", roots: groups, skills }, sources);
		const entries = localLinks(catalog, candidate).filter((path) => path.endsWith("/SKILL.md"));
		const expected = roots.flatMap((path) =>
			readdirSync(resolve(root, path), { withFileTypes: true })
				.filter((entry) => entry.isDirectory())
				.map((entry) => `${path}/${entry.name}/SKILL.md`),
		);
		expect(new Set(entries).size).toBe(entries.length);
		expect(entries.sort()).toEqual(expected.sort());
	});

	it("能发现旧入口的失效链接，代码块里的同名链接不能冒充导航", () => {
		const page = read(overview);
		const broken = page.replace("./use-vercel-skills-install.md", "./missing-install-page.md");
		expect(() => localLinks(overview, broken)).toThrow("missing-install-page.md");
		expect(localLinks(overview, "```md\n[安装](./use-vercel-skills-install.md)\n```")).toEqual([]);
	});
});

it("真实链接钩子允许缺页和改名前的已提交目录，普通断链仍失败", ({ onTestFinished }) => {
	const cwd = mkdtempSync(resolve(tmpdir(), "catalog-navigation-"));
	onTestFinished(() => rmSync(cwd, { recursive: true, force: true }));
	const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
	const git = (...args: string[]) =>
		execFileSync(
			"git",
			["-c", "user.name=Fixture", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false", ...args],
			{ cwd, env },
		);
	const check = () => {
		const result = spawnSync(process.execPath, [resolve(root, "scripts/check-links.mjs")], {
			cwd,
			env,
			encoding: "utf8",
		});
		if (result.error) throw result.error;
		return { status: result.status, output: result.stdout + result.stderr };
	};
	git("init", "--template=", "-q");
	copyFileSync(resolve(root, "lychee.toml"), resolve(cwd, "lychee.toml"));
	mkdirSync(resolve(cwd, dirname(catalog)), { recursive: true });
	for (const group of roots) {
		const id = "sample-" + dirname(group).split("/").pop();
		mkdirSync(resolve(cwd, group, id), { recursive: true });
		writeFileSync(
			resolve(cwd, group, id, "SKILL.md"),
			"---\nname: " + id + "\ndescription: example\nmetadata:\n  version: 1.0.0\n---\n",
		);
	}
	const nav = "[目录](" + catalog + ")";
	writeFileSync(resolve(cwd, home), nav);
	expect(localLinks(home, nav, cwd)).toEqual([catalog]);
	expect(check()).toMatchObject({
		status: 0,
		output: expect.stringContaining(catalog),
	});
	expect(existsSync(resolve(cwd, catalog))).toBe(false);
	const { skills, sources, roots: groups } = readSkillSources(cwd);
	const old = renderSkillCatalog({ schemaVersion: "1", roots: groups, skills }, sources);
	writeFileSync(resolve(cwd, catalog), old);
	git("add", ".");
	git("commit", "-qm", "baseline");
	rmSync(resolve(cwd, catalog));
	expect(check()).toMatchObject({
		status: 0,
		output: expect.stringContaining(catalog),
	});
	writeFileSync(resolve(cwd, catalog), old);
	git("mv", roots[0] + "/sample-common-tools", roots[0] + "/renamed");
	expect(() => localLinks(catalog, old, cwd)).toThrow("sample-common-tools");
	expect(check()).toMatchObject({
		status: 0,
		output: expect.stringContaining(catalog),
	});
	expect(readFileSync(resolve(cwd, catalog), "utf8")).toBe(old);
	writeFileSync(resolve(cwd, home), nav + "\n[错误](missing.md)");
	expect(check()).toMatchObject({
		status: 2,
		output: expect.stringContaining("missing.md"),
	});
}, 20000);
