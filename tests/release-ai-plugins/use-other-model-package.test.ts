import { readSkillSources } from "../../ai-plugins/common-tools/skills/release-ai-plugins/scripts/read-skill-sources.mjs";
import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

const repo = resolve(import.meta.dirname, "../..");
const skillPath = "ai-plugins/common-tools/skills/use-other-model";
const registryPath = "ai-plugins/skill-registry.json";
const marketplacePath = ".agents/plugins/marketplace.json";
const grokReference = "references/grok-build-cli.md";

type SourceEntry = ReturnType<typeof readSkillSources>["skills"][number];

function readJson<T>(file: string) {
	return JSON.parse(readFileSync(file, "utf8")) as T;
}

function execute(command: string, args: string[], cwd: string) {
	return execFileSync(command, args, { cwd, encoding: "utf8", windowsHide: true, timeout: 30_000 });
}

describe("实际委托封包与 git-commit 的只读核对", () => {
	const gitSkill = join(repo, "ai-plugins/common-tools/skills/git-commit");
	const example = (file: string) => {
		const text = readFileSync(file, "utf8");
		const block = text.match(/```json\s+([\s\S]*?)\s*```/);
		if (!block) throw new Error(`缺少 JSON 封包示例 ${file}`);
		return JSON.parse(block[1]);
	};
	const plan = example(join(gitSkill, "SKILL.md"));
	const contract = example(join(repo, skillPath, "references/delegation-contract.md"));
	const template = example(join(repo, skillPath, "references/context-packet-template.md"));
	const { allowedPaths, groups, ...rest } = plan;
	const { commitScopes, ...group } = groups[0];
	const legacy = { ...rest, scope: allowedPaths, groups: [{ ...group, scope: commitScopes.join(",") }] };
	const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
	let fixture: string;
	let root: string;
	let index: Buffer;

	beforeAll(() => {
		fixture = realpathSync(mkdtempSync(join(tmpdir(), "commit-plan-")));
		root = join(fixture, "repo");
		mkdirSync(join(root, "tests/git-commit"), { recursive: true });
		cpSync(join(gitSkill, "scripts/inspect.mjs"), join(fixture, "inspect.mjs"));
		const path = "tests/git-commit/inspect.test.mjs";
		writeFileSync(join(root, path), "staged\n");
		execFileSync("git", ["init", "-q"], { cwd: root, env });
		execFileSync("git", ["add", "--", path], { cwd: root, env });
		index = readFileSync(join(root, ".git/index"));
	});

	afterAll(() => {
		if (fixture) rmSync(fixture, { recursive: true, force: true });
	});

	function inspect(packet: unknown, number = "1", extra: string[] = [], target = root) {
		const file = join(fixture, "plan.json");
		writeFileSync(file, JSON.stringify(packet));
		const result = spawnSync(
			process.execPath,
			[join(fixture, "inspect.mjs"), "--target", target, "--plan", file, "--group", number, ...extra],
			{ cwd: root, env, encoding: "utf8", windowsHide: true, timeout: 10_000 },
		);
		expect(result.error).toBeUndefined();
		expect(readFileSync(join(root, ".git/index"))).toEqual(index);
		expect(result.stdout + result.stderr).not.toMatch(/Assisted-by|ExampleModel|private-value|git diff --cached/);
		return result;
	}

	test("三份真实示例的字段和内容一致，完整旧包和一致混合包仍可用", () => {
		expect(contract.git_commit_plan).toEqual(plan);
		expect(template.git_commit_plan).toEqual(plan);
		expect(allowedPaths).toEqual(["tests/git-commit/inspect.test.mjs"]);
		expect(commitScopes).toEqual(["git-commit"]);
		const mixed = { ...plan, scope: [join(root, allowedPaths[0])], groups: [{ ...groups[0], scope: "git-commit" }] };
		for (const packet of [plan, contract, template, legacy, mixed]) {
			const result = inspect(packet);
			expect(result.status, result.stderr).toBe(0);
			expect(JSON.parse(result.stdout)).toMatchObject({ commitScopes, expectation: { missing: [], unexpected: [] } });
		}
	}, 15_000);

	test("授权目录按边界匹配，组号从 1 起，不执行验证字符串，不泄露身份", () => {
		const packet = {
			...plan,
			allowedPaths: ["tests/git-commit"],
			groups: [
				{ ...groups[0], files: ["tests/git-commit/other"] },
				{ ...group, scope: "git-commit,utils" },
			],
			verification: [`node -e "require('node:fs').writeFileSync('unexpected', 'private-value')"`],
			identityCheck: { ...plan.identityCheck, model: "private-value" },
		};
		expect(inspect(packet).status).toBe(1);
		const selected = inspect({ git_commit_plan: packet }, "2");
		expect(selected.status, selected.stderr).toBe(0);
		expect(JSON.parse(selected.stdout).commitScopes).toEqual(["git-commit", "utils"]);
		expect(existsSync(join(root, "unexpected"))).toBe(false);
		for (const number of ["0", "3", "1.0"]) expect(inspect(packet, number).status).toBe(2);
		expect(inspect(packet, "2", ["--expect", allowedPaths[0]]).status).toBe(2);
	}, 15_000);

	test.each([
		["缺授权", { allowedPaths: undefined }],
		["空授权", { allowedPaths: [] }],
		["同层授权冲突", { scope: ["notes.md"] }],
		["同层标题冲突", { groups: [{ ...groups[0], scope: "utils" }] }],
		["目录前缀越界", { allowedPaths: ["tests/git"] }],
		["上级目录", { allowedPaths: ["../repo/tests"] }],
		["缺排除清单", { exclude: undefined }],
		["命中排除目录", { exclude: ["tests/git-commit"] }],
		["缺组内文件", { groups: [{ ...groups[0], files: [] }] }],
		["缺组内标题", { groups: [group] }],
		["空标题项", { groups: [{ ...group, scope: "git-commit," }] }],
		["缺验证", { verification: [] }],
		["空验证", { verification: [" "] }],
		["缺身份", { identityCheck: undefined }],
		["缺 trailer 结论", { identityCheck: { ...plan.identityCheck, trailer: "" } }],
	] as const)("拒绝 %s", (_, changes) => {
		const result = inspect({ git_commit_plan: { ...plan, ...changes } });
		expect(result.status).toBe(2);
		expect(result.stdout).toBe("");
		expect(result.stderr).toMatch(/封包/);
	});

	test("绝对路径必须属于当前 Git 根", () => {
		expect(inspect({ ...plan, allowedPaths: [join(fixture, "outside")] }).status).toBe(2);
		expect(inspect({ ...plan, groups: [{ ...groups[0], files: [join(fixture, "outside")] }] }).status).toBe(2);
	});

	test("Git 展开根目录别名后仍能核对绝对路径，子目录不能冒充仓库根", () => {
		const alias = join(fixture, "repo-alias");
		symlinkSync(root, alias, "junction");
		const mixed = { ...plan, scope: [join(alias, allowedPaths[0])] };
		const result = inspect(mixed, "1", [], alias);
		expect(result.status, result.stderr).toBe(0);
		const subdir = join(root, "tests");
		expect(inspect({ ...plan, scope: [join(subdir, allowedPaths[0])] }, "1", [], subdir).status).toBe(2);
	});

	test("计划不能扩大外层权限或静默覆盖另一套计划", () => {
		expect(inspect({ ...template, write_allowlist: ["tests"] }).status).toBe(0);
		expect(inspect({ ...template, write_allowlist: ["notes.md"] }).status).toBe(2);
		expect(inspect({ ...template, forbidden_paths: ["tests"] }).status).toBe(2);
		expect(inspect({ ...template, scope: ["notes.md"] }).status).toBe(2);
	});
});

describe("use-other-model 隔离发布包", () => {
	let fixture: string;
	let snapshot: string;
	let sha: string;
	let baselineSources: SourceEntry[];

	beforeAll(() => {
		fixture = realpathSync(mkdtempSync(join(tmpdir(), "use-other-model-package-")));
		snapshot = join(fixture, "snapshot");
		mkdirSync(snapshot);
		sha = execute("git", ["rev-parse", "HEAD"], repo).trim();
		const archive = join(fixture, "baseline.tar");
		execute(
			"git",
			[
				"archive",
				"--format=tar",
				"--output",
				archive,
				sha,
				"pnpm-workspace.yaml",
				marketplacePath,
				"ai-plugins/common-tools",
				"ai-plugins/dev-skills",
				"ai-plugins/low-frequency-skill",
			],
			repo,
		);
		execute("tar", ["-xf", archive, "-C", snapshot], repo);
		baselineSources = readSkillSources(snapshot).skills;

		const targetSkill = join(snapshot, skillPath);
		if (realpathSync(targetSkill) !== targetSkill) throw new Error("Unexpected target path in archived skill tree");
		rmSync(targetSkill, { recursive: true, force: true });
		cpSync(join(repo, skillPath), targetSkill, { recursive: true });
	}, 40_000);

	afterAll(() => {
		if (fixture) rmSync(fixture, { recursive: true, force: true });
	});

	test("安装包先判断调度边界，再区分单支线和并行核验", () => {
		const read = (file: string) => readFileSync(join(snapshot, skillPath, file), "utf8");
		const entry = read("SKILL.md").split("# Use Other Model")[1];
		const first = entry.split("## 快速委托")[0];
		const single = read("references/quick-delegation.md");
		const batch = read("references/independent-side-task.md");
		expect(first).toMatch(/只读盘点.*不新增.*子代理.*工作树/);
		expect(first).toMatch(/查漏遗留资源.*核实通知.*不新增.*业务表查漏.*分组/);
		expect(first).toMatch(
			/不等用户.*按用户要的结果分组.*匹配或计算.*去掉一组.*仍能做.*一个脚本.*只读.*省钱.*不取消分工/,
		);
		expect(first).toMatch(/同一条记录.*日期和状态.*直接做/);
		expect(first).toMatch(/连续调用两次.*spawn_agent.*两个标识再查业务.*字段.*立即补分工/);
		expect(first).toMatch(/亲自运行只读计算.*检查数量.*差异.*异常编号.*打印整表.*读回执.*不算复算.*命令报错.*重算/);
		expect(first).toMatch(/计算输出.*补算.*无异常.*检查数量.*零差异/);
		expect(entry + batch).not.toMatch(/一次简单查询能全部完成|协调成本高于收益/);
		expect(first).toMatch(/主动安排.*Fast.*主线/);
		expect(first).toMatch(/低成本.*主代理.*执行包.*不再委托/);
		expect(first).toMatch(/先读到「宿主原生并行」末尾[\s\S]*### 宿主原生并行/);
		expect(first).toMatch(/两个.*子代理.*第一项.*第二项.*等待/);
		expect(first).toMatch(/任务标识.*逐项.*独立复核/);
		expect(first).toMatch(/时间.*重叠.*并行/);
		expect(first).toMatch(/其他会话摘要.*本任务.*绝对路径.*输入版本.*原始证据.*未核验/);
		expect(first).toMatch(/无创建工具.*未派单.*工具并发.*独立执行者/);
		expect(first).toContain("references/independent-side-task.md");
		expect(single).toMatch(/多条.*independent-side-task\.md/);
		expect(single).toContain("禁止再委托");
		expect(entry + batch).not.toMatch(/技能.*(?:只开一个 L1|仅一个一级子代理)|默认也只开一个 L1/);
		expect(batch).toMatch(/发布.*多个.*只读.*一个写入者/);
		expect(batch).toMatch(/首批最多 4 个.*宿主/);
		expect(batch).toMatch(/目标.*前进.*只复查/);
		expect(batch).toMatch(/删除前.*引用.*归属.*占用/);
		expect(batch).toMatch(/第二项.*失败.*第一项.*不重复/);
		expect(batch).toMatch(/只读.*不创建.*目录/);
		expect(first).toMatch(/限定提交.*只读.*同一.*SHA/);
		expect(first).toMatch(/rev-parse --show-toplevel.*log -1 --format=%H --end-of-options.*同一完整 SHA.*仓库根/);
		expect(batch).toContain("git rev-parse --verify '<提交>^{commit}'");
		expect(batch).toMatch(/ls-tree -r --full-tree.*git show/);
		expect(first).toMatch(/已获准.*允许下一层.*分工、回收和验收.*名额.*普通执行者.*禁止再委托/);
		expect(first).toMatch(/等待调用返回.*空状态.*不能证明执行完成.*只跟进缺少回执/);
		expect(first).toMatch(/另一项的原标识.*继续等待.*超时.*不减少.*取消.*未完成项/);
		expect(first).toMatch(/派出数.*已收回数.*已复核数.*每项成功返回.*独立证据/);
		expect(first).toMatch(/两个任务标识.*实际限额.*启动错误.*授权依据/);
		expect(first).toMatch(/派完两项.*不要直接等待.*每项.*实测值.*再等待.*依赖新产物/);
		expect(first).toMatch(/独立复核.*回执.*自己的实测值.*转述.*待核验/);
		expect(first).toMatch(/实际入口.*原始字节.*提交号.*文件名.*不能证明/);
		expect(first).toMatch(
			/技能目录.*有登记表.*双向核对.*无登记表.*同一 Git 树.*独立枚举.*实际分发集合.*指令分发.*正文路径.*目标客户端.*技能数不能证明/,
		);
		expect(first).toMatch(/自查为 0.*非零.*ls-tree -r --full-tree.*不一致.*未核验/);
		expect(first).toMatch(/affordable.*Fast.*实际型号.*停止扩展/);
		expect(batch).toContain("git show <SHA>:<路径>");
	});

	test("从子目录核验同一提交时独立枚举所有正式技能入口", () => {
		const nested = join(repo, skillPath);
		expect(execute("git", ["log", "-1", "--format=%H", "--end-of-options", sha, "--"], nested).trim()).toBe(sha);
		const paths = new Set(
			execute("git", ["ls-tree", "-r", "--full-tree", "--name-only", sha, "--", "ai-plugins"], nested)
				.trim()
				.split(/\r?\n/),
		);
		const entries = [...paths].filter((file) =>
			/^ai-plugins\/(common-tools|dev-skills|low-frequency-skill)\/skills\/[^/]+\/SKILL\.md$/.test(file),
		);
		expect(entries.sort()).toEqual(baselineSources.map(({ entry }) => entry).sort());
		expect(baselineSources.length).toBeGreaterThan(0);
		expect(existsSync(join(snapshot, registryPath))).toBe(false);
	});

	test("有登记表时双向比对能识别漏项和多余项", () => {
		const actual = readSkillSources(snapshot)
			.skills.map(({ entry }) => entry)
			.sort();
		const compare = (skills: SourceEntry[]) => {
			writeFileSync(join(snapshot, registryPath), JSON.stringify({ skills }));
			const registered = readJson<{ skills: SourceEntry[] }>(join(snapshot, registryPath));
			return registered.skills.map(({ entry }) => entry).sort();
		};
		try {
			expect(compare(baselineSources)).toEqual(actual);
			expect(compare(baselineSources.slice(1))).not.toEqual(actual);
			expect(compare([...baselineSources, { ...baselineSources[0], entry: "ghost/SKILL.md" }])).not.toEqual(actual);
		} finally {
			rmSync(join(snapshot, registryPath), { force: true });
		}
	});

	test("候选快照只带入目标技能，隔离其他技能的工作区改动", () => {
		const { skills } = readSkillSources(snapshot);
		const entry = skills.find(({ id }) => id === "use-other-model");
		expect(entry?.entry).toBe(`${skillPath}/SKILL.md`);
		expect(entry?.version).toBeDefined();
		const skill = readFileSync(join(snapshot, skillPath, "SKILL.md"), "utf8");
		expect(skill).toContain(`version: "${entry?.version}"`);
		expect(skill).toContain(grokReference);
		expect(existsSync(join(snapshot, skillPath, grokReference))).toBe(true);
		expect(skills.filter(({ id }) => id !== "use-other-model")).toEqual(
			baselineSources.filter(({ id }) => id !== "use-other-model"),
		);
	});

	test.skipIf(process.env.USE_OTHER_MODEL_LIVE_SMOKE !== "1")(
		"Codex 安装临时候选包后读取 Grok 参考文档，并清理临时安装",
		() => {
			const codex = process.env.USE_OTHER_MODEL_CODEX_BIN || "codex";
			const name = `grok-smoke-${randomUUID().slice(0, 8)}`;
			const pluginId = `common-tools@${name}`;
			const marketplaceFile = join(snapshot, marketplacePath);
			const marketplace = readJson<{ name: string; plugins: Array<{ name: string }> }>(marketplaceFile);
			marketplace.name = name;
			marketplace.plugins = marketplace.plugins.filter((plugin) => plugin.name === "common-tools");
			expect(marketplace.plugins).toHaveLength(1);
			writeFileSync(marketplaceFile, JSON.stringify(marketplace, null, 2) + "\n");

			const cli = (args: string[]) => execute(codex, ["plugin", ...args, "--json"], fixture);
			const installed = () =>
				(
					JSON.parse(cli(["list", "--marketplace", name])) as {
						installed: Array<{ pluginId: string; version: string }>;
					}
				).installed;
			const registered = () =>
				(JSON.parse(cli(["marketplace", "list"])) as { marketplaces: Array<{ name: string }> }).marketplaces.some(
					(market) => market.name === name,
				);
			let installedSkill: string | undefined;

			try {
				cli(["marketplace", "add", snapshot]);
				expect(registered()).toBe(true);
				cli(["add", pluginId]);
				const plugin = installed().find((entry) => entry.pluginId === pluginId);
				if (!plugin?.version) throw new Error(`Codex did not list installed plugin ${pluginId}`);
				const configRoot = process.env.CODEX_HOME || join(homedir(), ".codex");
				installedSkill = join(
					configRoot,
					"plugins",
					"cache",
					name,
					"common-tools",
					plugin.version,
					"skills",
					"use-other-model",
				);
				const entry = readFileSync(join(installedSkill, "SKILL.md"), "utf8");
				expect(entry).toContain(grokReference);
				expect(readFileSync(join(installedSkill, grokReference), "utf8")).toBe(
					readFileSync(join(snapshot, skillPath, grokReference), "utf8"),
				);
				console.info(`Codex installed ${pluginId} and loaded the Grok reference from its plugin cache.`);
			} finally {
				if (registered()) {
					try {
						if (installed().some((entry) => entry.pluginId === pluginId)) cli(["remove", pluginId]);
					} finally {
						cli(["marketplace", "remove", name]);
					}
				}
				expect(registered()).toBe(false);
				if (installedSkill) expect(existsSync(installedSkill)).toBe(false);
			}
		},
		90_000,
	);
});
