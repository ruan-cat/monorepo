import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

const repo = resolve(import.meta.dirname, "../..");
const skillPath = "ai-plugins/common-tools/skills/use-other-model";
const registryPath = "ai-plugins/skill-registry.json";
const marketplacePath = ".agents/plugins/marketplace.json";
const generatorPath = "ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.mjs";
const grokReference = "references/grok-build-cli.md";

interface RegistryEntry {
	id: string;
	version: string;
	entry: string;
}

function readJson<T>(file: string) {
	return JSON.parse(readFileSync(file, "utf8")) as T;
}

function execute(command: string, args: string[], cwd: string) {
	return execFileSync(command, args, { cwd, encoding: "utf8", windowsHide: true, timeout: 30_000 });
}

describe("use-other-model 隔离发布包", () => {
	let fixture: string;
	let snapshot: string;
	let baselineRegistry: RegistryEntry[];

	beforeAll(() => {
		fixture = realpathSync(mkdtempSync(join(tmpdir(), "use-other-model-package-")));
		snapshot = join(fixture, "snapshot");
		mkdirSync(snapshot);
		const archive = join(fixture, "baseline.tar");
		execute(
			"git",
			[
				"archive",
				"--format=tar",
				"--output",
				archive,
				"HEAD",
				"pnpm-workspace.yaml",
				marketplacePath,
				"ai-plugins/common-tools",
				"ai-plugins/dev-skills",
				"ai-plugins/low-frequency-skill",
				registryPath,
			],
			repo,
		);
		execute("tar", ["-xf", archive, "-C", snapshot], repo);
		baselineRegistry = readJson<{ skills: RegistryEntry[] }>(join(snapshot, registryPath)).skills;

		const targetSkill = join(snapshot, skillPath);
		if (realpathSync(targetSkill) !== targetSkill) throw new Error("Unexpected target path in archived skill tree");
		rmSync(targetSkill, { recursive: true, force: true });
		cpSync(join(repo, skillPath), targetSkill, { recursive: true });
		execute(process.execPath, [join(snapshot, generatorPath), "--apply"], snapshot);
	}, 40_000);

	afterAll(() => {
		if (fixture) rmSync(fixture, { recursive: true, force: true });
	});

	test("候选快照只带入目标技能，隔离其他技能的工作区改动", () => {
		execute(process.execPath, [join(snapshot, generatorPath), "--check"], snapshot);
		const registry = readJson<{ skills: RegistryEntry[] }>(join(snapshot, registryPath));
		const entry = registry.skills.find(({ id }) => id === "use-other-model");
		expect(entry?.entry).toBe(`${skillPath}/SKILL.md`);
		expect(entry?.version).toBeDefined();
		const skill = readFileSync(join(snapshot, skillPath, "SKILL.md"), "utf8");
		expect(skill).toContain(`version: "${entry?.version}"`);
		expect(skill).toContain(grokReference);
		expect(existsSync(join(snapshot, skillPath, grokReference))).toBe(true);
		expect(registry.skills.filter(({ id }) => id !== "use-other-model")).toEqual(
			baselineRegistry.filter(({ id }) => id !== "use-other-model"),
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
