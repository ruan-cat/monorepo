import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rename, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, expect, test } from "vitest";
import { discover, readWorktree, registryPath, skillFiles, type Snapshot } from "../src/discover.ts";
import { compare, readBaseline } from "../src/history.ts";
import { checkSkills, checkSnapshot } from "../src/index.ts";
import { validate } from "../src/validate.ts";

const workspaces: string[] = [];
const canonical = ".agents/skills/sample";
const entry =
	"---\nname: sample\ndescription: 'Synthetic skill for local tests'\nmetadata:\n  version: '1.0.0'\n---\n\nExample body.\n";
const evalRow = {
	id: 1,
	name: "use-input",
	prompt: "Read the fixture",
	expected_output: "Read-only summary",
	expectations: ["Returns a summary"],
	files: ["fixtures/输入 data.txt"],
	custom: { rule: "keep me" },
};
const cases = [
	{ id: "yes", query: "Summarize this fixture", should_trigger: true },
	{ id: "no", query: "Do unrelated work", should_trigger: false },
];

afterEach(async () => {
	await Promise.all(workspaces.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

function git(root: string, ...args: string[]): Buffer {
	return execFileSync("git", ["--no-optional-locks", ...args], { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
}

async function workspace(): Promise<string> {
	const root = await mkdtemp(join(tmpdir(), "skill-check 中文 "));
	workspaces.push(root);
	return root;
}

async function set(root: string, path: string, value: string | Buffer) {
	const absolute = join(root, path);
	await mkdir(dirname(absolute), { recursive: true });
	await writeFile(absolute, value);
}

function snapshot(path = canonical): Snapshot {
	return new Map([
		[`${path}/SKILL.md`, Buffer.from(entry)],
		[`${path}/evals/evals.json`, Buffer.from(JSON.stringify({ skill_name: "sample", evals: [evalRow] }))],
		[`${path}/evals/triggers.json`, Buffer.from(JSON.stringify({ skill_name: "sample", cases }))],
		[`${path}/evals/fixtures/输入 data.txt`, Buffer.from("ORIGINAL\n")],
	]);
}

function updateEvals(files: Snapshot, items: unknown[]) {
	files.set(`${canonical}/evals/evals.json`, Buffer.from(JSON.stringify({ skill_name: "sample", evals: items })));
}

test("discovers source roots, untracked skills and lock evidence without following links or nested repos", async () => {
	const root = await workspace();
	const outside = await workspace();
	const plugin = "ai-plugins/local/skills/sample";
	const installed = ".agents/skills/installed";
	const customized = ".agents/skills/customized";
	const unknown = ".agents/skills/unknown";
	const installedBody = entry.replace("sample", "installed");
	const size = Buffer.byteLength(installedBody);
	const hash = createHash("sha256").update(`SKILL.md\0${size}\0`).update(installedBody).digest("hex");
	await set(root, `${canonical}/SKILL.md`, entry);
	await set(root, `${plugin}/SKILL.md`, entry);
	await set(root, `${canonical}/templates/nested/SKILL.md`, entry);
	await set(root, ".agents/skills/templates/SKILL.md", entry);
	await set(root, ".claude/skills/copied/SKILL.md", entry);
	await set(root, ".agents/skills/nested/SKILL.md", entry);
	await set(root, ".agents/skills/nested/.git", "gitdir: elsewhere");
	await set(root, `${installed}/SKILL.md`, installedBody.replaceAll("\n", "\r\n"));
	await set(root, `${customized}/SKILL.md`, entry.replace("sample", "customized"));
	await set(root, `${customized}/evals/evals.json`, "{}");
	await set(root, `${unknown}/SKILL.md`, entry.replace("sample", "unknown"));
	await set(
		root,
		"skills-lock.json",
		JSON.stringify({
			version: 2,
			skills: {
				installed: { source: "some/skill", sourceType: "github", computedHash: hash },
				customized: { source: "some/skill", sourceType: "github", computedHash: hash },
				unknown: { source: "some/skill", sourceType: "github", computedHash: "" },
				sample: { source: "some/skill", sourceType: "github", computedHash: "" },
			},
		}),
	);
	await set(outside, "SKILL.md", entry);
	await set(outside, "hidden.txt", "must stay outside the snapshot");
	await symlink(outside, join(root, ".agents/skills/link"), "junction");
	await symlink(outside, join(root, canonical, "linked-assets"), "junction");
	const files = await readWorktree(root);
	const result = discover(files);
	expect(result.roots).toEqual([customized, canonical, unknown, plugin]);
	expect(result.findings).toEqual(
		expect.arrayContaining([
			{ code: "installed-copy", severity: "review", path: installed },
			{ code: "customized-dependency", severity: "review", path: customized },
			{ code: "ownership-unknown", severity: "review", path: unknown },
		]),
	);
	expect(result.findings.find((item) => item.path === plugin)).toBeUndefined();
	expect(files.get(`${canonical}/linked-assets`)).toBeNull();
	expect([...files.keys()].some((path) => path.endsWith("hidden.txt") || path.includes("/nested/.git"))).toBe(false);
});

test("整仓只读当前和基线各自的 Registry，删除提供方后旧登记不能补全当前依赖", { timeout: 15_000 }, async () => {
	const root = await workspace();
	const skills = "ai-plugins/common-tools/skills";
	const caller = `${skills}/sample`;
	const provider = `${skills}/provider`;
	const registry = (...names: string[]) =>
		JSON.stringify({
			schemaVersion: "1",
			roots: [skills],
			skills: names.map((name) => ({ name, entry: `${skills}/${name}/SKILL.md` })),
		});
	git(root, "init", "-q");
	await set(root, `${caller}/SKILL.md`, entry.replace("metadata:", "metadata:\n  dependencies: provider"));
	await set(root, `${provider}/SKILL.md`, entry.replace("sample", "provider"));
	await set(root, registryPath, registry("sample", "provider"));
	git(root, "add", ".");
	git(
		root,
		"-c",
		"user.name=Test",
		"-c",
		"user.email=test@example.invalid",
		"-c",
		"core.hooksPath=.git/no-hooks",
		"commit",
		"-qm",
		"baseline",
	);
	const { files: old } = await readBaseline(root, "HEAD");
	expect(old?.get(registryPath)?.toString()).toBe(registry("sample", "provider"));
	expect(checkSnapshot(await readWorktree(root), old).exitCode).toBe(0);
	await rm(join(root, provider, "SKILL.md"));
	await set(root, registryPath, registry("sample"));
	const current = await readWorktree(root);
	expect(current.get(registryPath)?.toString()).toBe(registry("sample"));
	expect(skillFiles(current, ".").has(registryPath)).toBe(false);
	const report = checkSnapshot(current, old, undefined, undefined, true);
	expect(report.exitCode).toBe(1);
	expect(report.findings).toContainEqual(expect.objectContaining({ code: "missing-dependency", severity: "error" }));
	expect(report.skills).toContainEqual(expect.objectContaining({ path: caller, changes: [], skipped: false }));

	await set(root, "private/SKILL.md", "must not be read via the registry");
	const escape = registry("sample").replace(`${caller}/SKILL.md`, `${skills}/../../../private/SKILL.md`);
	for (const invalid of ["{", escape, registry()]) {
		await set(root, registryPath, invalid);
		const files = await readWorktree(root);
		expect([...files.keys()].sort()).toEqual([`${caller}/SKILL.md`, registryPath]);
		const broken = checkSnapshot(files, old, undefined, undefined, true);
		expect(broken.exitCode).toBe(2);
		expect(broken.findings).toContainEqual(
			expect.objectContaining({ code: "invalid-registry", severity: "incomplete" }),
		);
		expect(checkSnapshot(current, files).findings).toContainEqual(
			expect.objectContaining({ code: "baseline-invalid-registry", severity: "incomplete" }),
		);
	}
	const single = await readWorktree(root, caller);
	const base = await readBaseline(root, "HEAD", caller);
	expect([...single.keys()]).toEqual([`${caller}/SKILL.md`]);
	expect([...base.files!.keys()]).toEqual([...single.keys()]);
	expect(checkSnapshot(single, base.files, caller).exitCode).toBe(0);
	await rm(join(root, registryPath));
	const ordinary = await readWorktree(root);
	const deleted = checkSnapshot(ordinary, old);
	expect(deleted.findings).toContainEqual(expect.objectContaining({ code: "registry-missing", severity: "review" }));
	expect(checkSnapshot(ordinary)).toMatchObject({
		exitCode: 0,
		findings: expect.arrayContaining([expect.objectContaining({ code: "unverified-dependency", severity: "review" })]),
	});
});

test("Registry 不跟随父目录或文件链接，独立单款不读取清单", async () => {
	const root = await workspace();
	const outside = await workspace();
	await set(outside, "skill-registry.json", "outside");
	await symlink(outside, join(root, "ai-plugins"), "junction");
	expect((await readWorktree(root)).has(registryPath)).toBe(false);
	const standalone = await workspace();
	await set(standalone, "SKILL.md", entry);
	await set(standalone, registryPath, "not a skill asset");
	expect((await readWorktree(standalone, ".")).has(registryPath)).toBe(false);
	await rm(join(standalone, registryPath));
	await symlink(outside, join(standalone, registryPath), "junction");
	const linked = await readWorktree(standalone);
	expect(linked.get(registryPath)).toBeNull();
	expect(checkSnapshot(linked).exitCode).toBe(2);
});

test("parses YAML and current question shapes, keeping version guidance advisory", () => {
	const files = snapshot();
	files.set(
		`${canonical}/SKILL.md`,
		Buffer.from(
			"\uFEFF---\r\n'name': 'sample'\r\ndescription: >-\r\n  Synthetic skill\r\n  for local tests\r\n---\r\n",
		),
	);
	const result = validate(files, canonical);
	expect(result).toMatchObject({ description: "Synthetic skill for local tests", totalEvals: 1, totalTriggers: 2 });
	expect(result.evals).toEqual([evalRow]);
	expect(result.findings).toEqual([{ code: "missing-version", severity: "review", path: `${canonical}/SKILL.md` }]);
	files.set(`${canonical}/SKILL.md`, Buffer.from(entry.replace("name: sample", "name: sample\nname: duplicate")));
	expect(validate(files, canonical).findings[0]).toMatchObject({ code: "invalid-frontmatter", severity: "error" });
	files.set(`${canonical}/SKILL.md`, Buffer.from(entry.replace("'1.0.0'", "1.0")));
	expect(validate(files, canonical).findings[0]).toMatchObject({ code: "invalid-version", severity: "review" });
	files.set(
		`${canonical}/SKILL.md`,
		Buffer.from(
			entry.replace("name: sample", "name: &alias sample").replace("'Synthetic skill for local tests'", "*alias"),
		),
	);
	expect(validate(files, canonical).findings[0]).toMatchObject({ code: "invalid-frontmatter", severity: "error" });
});

test("validates duplicates, effective coverage and unsafe attachment paths without retaining malformed questions", () => {
	const files = snapshot();
	files.set(
		`${canonical}/evals/triggers.json`,
		Buffer.from(JSON.stringify({ skill_name: "sample", cases: [cases[0]] })),
	);
	files.set(`${canonical}/evals/link`, null);
	updateEvals(files, [
		{ ...evalRow, prompt: " ", files: ["../secret", "link/target", "C:/external"] },
		{ ...evalRow, name: "same-id" },
	]);
	const result = validate(files, canonical);
	expect(result.totalEvals).toBe(2);
	expect(result.evals).toEqual([]);
	expect(result.findings.map((item) => item.code)).toEqual(
		expect.arrayContaining([
			"empty-prompt",
			"invalid-attachment-path",
			"invalid-attachment-file",
			"duplicate-id",
			"missing-trigger-polarity",
		]),
	);
	files.set(`${canonical}/evals/triggers.json`, Buffer.from('{"skill_name":"sample","cases":[],"cases":[]}'));
	expect(validate(files, canonical).findings.map((item) => item.code)).toContain("invalid-triggers-document");
});

test("retains historical attachment bytes and permits new paths and active replacement requests", () => {
	const before = snapshot();
	const current = new Map(before);
	const oldInput = `${canonical}/evals/fixtures/输入 data.txt`;
	const replacement = { ...evalRow, id: 2, files: ["fixtures/new.txt"], expected_output: "Updated requirement" };
	updateEvals(current, [
		{ ...evalRow, lifecycle: { status: "superseded", superseded_by: 2, reason: "Requirement changed" } },
		replacement,
	]);
	current.set(`${canonical}/evals/fixtures/new.txt`, Buffer.from("NEW\n"));
	const result = validate(current, canonical, before);
	expect(result.totalEvals).toBe(2);
	expect(result.evals).toEqual([replacement]);
	expect(result.findings.map((item) => item.code)).toEqual(["review-lifecycle"]);
	current.set(oldInput, Buffer.from("ORIGINAL\r\n"));
	expect(validate(current, canonical, before).findings.map((item) => item.code)).toContain(
		"history-attachment-changed",
	);
	current.set(oldInput, Buffer.from("OVERWRITTEN\n"));
	expect(validate(current, canonical, before).findings).toContainEqual({
		code: "history-attachment-changed",
		severity: "error",
		id: 1,
		path: `${canonical}/evals/evals.json`,
	});
	before.set(oldInput, Buffer.from([0, 13, 10]));
	current.set(oldInput, Buffer.from([0, 10]));
	expect(validate(current, canonical, before).findings.map((item) => item.code)).toContain(
		"history-attachment-changed",
	);
});

test("honors Git's text and binary attributes when comparing matching attachment paths", async () => {
	const root = await workspace();
	git(root, "init", "-q");
	git(root, "config", "core.autocrlf", "false");
	const files = snapshot();
	const binaryRow = { ...evalRow, id: 2, name: "read-binary", files: ["fixtures/data.bin"] };
	updateEvals(files, [{ ...evalRow, files: ["./fixtures/输入 data.txt"] }, binaryRow]);
	for (const [path, bytes] of files) await set(root, path, bytes!);
	await set(root, ".gitattributes", "*.txt text eol=lf\n*.bin binary\n");
	await set(root, `${canonical}/evals/fixtures/data.bin`, "BYTES\n");
	git(root, "add", ".");
	git(
		root,
		"-c",
		"user.name=Test",
		"-c",
		"user.email=test@example.invalid",
		"-c",
		"core.hooksPath=.git/no-hooks",
		"commit",
		"-qm",
		"baseline",
	);
	const { files: baseline } = await readBaseline(root);
	await set(root, `${canonical}/evals/fixtures/输入 data.txt`, "ORIGINAL\r\n");
	await set(root, `${canonical}/evals/fixtures/data.bin`, "BYTES\r\n");
	const current = await readWorktree(root);
	const result = validate(current, canonical, baseline);
	expect(result.findings).toEqual([
		{
			code: "history-attachment-changed",
			id: 2,
			severity: "error",
			path: `${canonical}/evals/evals.json`,
		},
	]);
});

test(
	"reads Git baseline bytes and staged or untracked worktree files with no writes or script execution",
	{ timeout: 15_000 },
	async () => {
		const root = await workspace();
		expect(await readBaseline(root)).toMatchObject({ reason: "baseline-not-a-repository" });
		git(root, "init", "-q");
		git(root, "config", "user.email", "synthetic@example.invalid");
		git(root, "config", "user.name", "Synthetic test");
		git(root, "config", "core.autocrlf", "false");
		expect(await readBaseline(root)).toMatchObject({ reason: "baseline-unborn" });
		expect(await readBaseline(root, "0".repeat(40))).toMatchObject({ reason: "baseline-zero" });
		expect(await readBaseline(root, "--help")).toMatchObject({ reason: "baseline-invalid" });
		for (const [path, bytes] of snapshot()) await set(root, path, bytes!);
		const script =
			"import { writeFileSync } from 'node:fs'; writeFileSync('sentinel', 'executed'); throw Error('unexpected execution');";
		await set(root, `${canonical}/scripts/fail.mjs`, script);
		await set(root, `${canonical}/evals/fixtures/二进制 内容.bin`, Buffer.from([0x00, 0xff, 0x0a]));
		git(root, "add", ".");
		git(root, "-c", "core.hooksPath=.git/no-hooks", "commit", "-qm", "baseline");
		const originalHead = git(root, "rev-parse", "HEAD");
		await set(root, `${canonical}/SKILL.md`, entry.replace("'1.0.0'", '"2.0.0"'));
		git(root, "add", `${canonical}/SKILL.md`);
		await set(root, "ai-plugins/local/skills/new-skill/SKILL.md", entry.replace("sample", "new-skill"));
		const index = await readFile(join(root, ".git/index"));
		const state = git(root, "status", "--porcelain", "-z", "--untracked-files=all");
		const { files: old } = await readBaseline(root);
		expect(old?.get(`${canonical}/evals/fixtures/二进制 内容.bin`)).toEqual(Buffer.from([0x00, 0xff, 0x0a]));
		const files = await readWorktree(root);
		const result = compare(files, old!, discover(files).roots, discover(old!).roots);
		expect(result.changes.get(canonical)).toEqual(["version"]);
		expect(result.changes.get("ai-plugins/local/skills/new-skill")).toEqual(["new"]);
		expect(await readBaseline(join(root, canonical))).toMatchObject({ reason: "baseline-wrong-root" });
		expect(await readBaseline(root, "missed-ref")).toMatchObject({ reason: "baseline-unavailable" });
		expect(git(root, "rev-parse", "HEAD")).toEqual(originalHead);
		expect(git(root, "status", "--porcelain", "-z", "--untracked-files=all")).toEqual(state);
		expect(await readFile(join(root, ".git/index"))).toEqual(index);
		await expect(readFile(join(root, "sentinel"))).rejects.toMatchObject({ code: "ENOENT" });
	},
);

test("relates a unique moved skill and records last-skill removal and ambiguous replacement", async () => {
	const root = await workspace();
	git(root, "init", "-q");
	for (const [path, bytes] of snapshot()) await set(root, path, bytes!);
	git(root, "add", ".");
	git(
		root,
		"-c",
		"user.name=Test",
		"-c",
		"user.email=test@example.invalid",
		"-c",
		"core.hooksPath=.git/no-hooks",
		"commit",
		"-qm",
		"baseline",
	);
	const { files: old } = await readBaseline(root);
	const oldRoots = discover(old!).roots;
	const replacement = "ai-plugins/local/skills/sample";
	await mkdir(join(root, "ai-plugins/local/skills"), { recursive: true });
	await rename(join(root, canonical), join(root, replacement));
	const current = await readWorktree(root);
	const moved = compare(current, old!, discover(current).roots, oldRoots);
	expect(moved.previous.get(replacement)).toBe(canonical);
	expect(moved.changes.get(replacement)).toEqual(["ownership"]);
	await set(root, `${replacement}/SKILL.md`, entry.replace("Example body.", "Rewritten with weak identity."));
	const rewritten = await readWorktree(root);
	expect(compare(rewritten, old!, discover(rewritten).roots, oldRoots).findings).toContainEqual({
		code: "skill-removal-ambiguous",
		severity: "review",
		path: canonical,
	});
	const deleted = compare(new Map(), old!, [], oldRoots);
	expect(deleted.findings).toEqual([{ code: "skill-removed", severity: "review", path: canonical }]);
});

test("正式三根在迁移前后分别取证，局部同名项不补位，空根和残留都不能通过", async () => {
	const root = await workspace();
	const roots = ["common-tools", "dev-skills", "low-frequency-skill"].map((plugin) => `ai-plugins/${plugin}/skills`);
	const skills = ["sample", "other", "extra"].map((name, index) => {
		const path = `${roots[index]}/${name}`;
		return { name, entry: `${path}/SKILL.md` };
	});
	for (const { name, entry: path } of skills) {
		const text = entry.replace("name: sample", `name: ${name}`);
		await set(root, path, name === "sample" ? text.replace("metadata:", "metadata:\n  dependencies: provider") : text);
	}
	await set(root, ".agents/skills/provider/SKILL.md", entry.replace("name: sample", "name: provider"));
	await set(root, registryPath, JSON.stringify({ schemaVersion: "1", roots, skills }));
	git(root, "init", "-q");
	git(root, "add", ".");
	git(root, "-c", "user.name=unit", "-c", "user.email=unit@example.com", "commit", "-qm", "fixture");
	await rm(join(root, registryPath));
	const check = () => checkSkills({ root, distribution: true });
	const strict = await check();
	expect(strict.history).toBe("compared");
	expect(strict.exitCode).toBe(1);
	expect(strict.findings.map(({ code }) => code)).toContain("missing-dependency");
	expect(strict.findings.map(({ code }) => code)).not.toContain("registry-missing");
	expect((await checkSkills({ root })).findings.map(({ code }) => code)).toContain("registry-missing");
	await set(root, `${roots[1]}/provider/SKILL.md`, entry.replace("name: sample", "name: provider"));
	expect((await check()).exitCode).toBe(0);
	expect((await checkSkills({ root, distribution: true, base: "invalid" })).exitCode).toBe(2);
	await set(root, `${roots[2]}/provider/SKILL.md`, entry.replace("name: sample", "name: provider"));
	expect((await check()).findings.map(({ code }) => code)).toContain("duplicate-distribution-name");
	await rm(join(root, roots[2], "provider"), { recursive: true });
	await set(root, `${roots[1]}/provider/scripts/file.mjs`, "export {}");
	await rm(join(root, roots[1], "provider/SKILL.md"));
	expect((await check()).findings.map(({ code }) => code)).toContain("missing-or-unreadable-entry");
	await rm(join(root, roots[2]), { recursive: true });
	expect(await check()).toMatchObject({
		exitCode: 2,
		findings: expect.arrayContaining([expect.objectContaining({ code: "missing-distribution-root", path: roots[2] })]),
	});
});

test("无清单基线只有附件时，补回当前入口仍须报告历史不完整", () => {
	const files: Snapshot = new Map();
	for (const plugin of ["common-tools", "dev-skills", "low-frequency-skill"]) {
		files.set(
			`ai-plugins/${plugin}/skills/${plugin}/SKILL.md`,
			Buffer.from(entry.replace("name: sample", `name: ${plugin}`)),
		);
	}
	const path = "ai-plugins/common-tools/skills/common-tools/SKILL.md";
	files.set(
		path,
		Buffer.from(
			entry.replace("name: sample", "name: common-tools").replace("metadata:", "metadata:\n  dependencies: absent"),
		),
	);
	const old = new Map(files);
	old.delete(path);
	old.set("ai-plugins/common-tools/skills/common-tools/scripts/file.mjs", Buffer.from("export {}"));
	expect(checkSnapshot(files).findings).toContainEqual(expect.objectContaining({ code: "unverified-dependency" }));
	expect(checkSnapshot(old, undefined, undefined, undefined, false, true).exitCode).toBe(1);
	const report = checkSnapshot(files, old, undefined, undefined, true, true);
	expect(report.exitCode).toBe(2);
	expect(report.findings).toContainEqual(
		expect.objectContaining({
			code: "baseline-missing-or-unreadable-entry",
			severity: "incomplete",
			path,
		}),
	);
});
