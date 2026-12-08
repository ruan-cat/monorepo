import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";

vi.setConfig({ testTimeout: 300000 });

const dirs: string[] = [];
const repoRoot = resolve(import.meta.dirname, "../..");
const script = resolve(
	repoRoot,
	"ai-plugins/common-tools/skills/release-ai-plugins/scripts/release-ai-plugins.ps1",
);
function resolvePowerShell() {
	if (process.env.USE_MEMORIX_PS_EXE) return process.env.USE_MEMORIX_PS_EXE;
	const candidates =
		process.platform === "win32" ? ["pwsh.exe", "powershell.exe"] : ["pwsh"];
	for (const candidate of candidates) {
		const probe = spawnSync(candidate, ["-NoProfile", "-Command", "exit 0"], {
			encoding: "utf8",
		});
		if (probe.status === 0) return candidate;
	}
	return "";
}
const psExe = resolvePowerShell();
const powershellTest = psExe ? test : test.skip;

function run(command: string, args: string[], cwd: string) {
	return spawnSync(command, args, { cwd, encoding: "utf8", env: process.env });
}
function json(path: string, value: unknown) {
	mkdirSync(resolve(path, ".."), { recursive: true });
	writeFileSync(path, JSON.stringify(value, null, 2));
}
function text(path: string, value: string) {
	mkdirSync(resolve(path, ".."), { recursive: true });
	writeFileSync(path, value);
}
function fixture() {
	const root = mkdtempSync(join(tmpdir(), "release-same-version-"));
	dirs.push(root);
	run("git", ["init"], root);
	run("git", ["config", "user.email", "fixture@example.invalid"], root);
	run("git", ["config", "user.name", "Fixture"], root);
	text(join(root, "pnpm-workspace.yaml"), "packages: []\n");
	for (const plugin of ["common-tools", "dev-skills", "low-frequency-skill"]) {
		const old = `fixture-${plugin}`;
		text(
			join(root, `ai-plugins/${plugin}/skills/${old}/SKILL.md`),
			`---\nname: ${old}\ndescription: fixture\nmetadata:\n  version: "1.0.0"\n---\n`,
		);
		text(join(root, `ai-plugins/${plugin}/README.md`), `# ${plugin}\n${old}\n`);
		text(
			join(root, `ai-plugins/${plugin}/CHANGELOG.md`),
			"# Changelog\n\n## [Unreleased]\n",
		);
		for (const host of ["claude", "cursor", "codex"])
			json(join(root, `ai-plugins/${plugin}/.${host}-plugin/plugin.json`), {
				name: plugin,
				version: "13.4.0",
				skills: "./skills",
				description: "中文描述",
				interface: {
					displayName: "中文",
					shortDescription: "中文",
					longDescription: "中文",
					developerName: "中文",
					category: "工具",
					capabilities: ["技能"],
					defaultPrompt: ["中文"],
				},
			});
	}
	text(
		join(root, "ai-plugins/common-tools/skills/pinned-skill/SKILL.md"),
		'---\nname: pinned-skill\ndescription: fixture\nmetadata:\n  version: "1.0.0"\n---\n',
	);
	text(
		join(root, "ai-plugins/common-tools/README.md"),
		"# common-tools\nfixture-common-tools\npinned-skill\n",
	);
	json(join(root, ".claude-plugin/marketplace.json"), {
		metadata: { version: "13.4.0" },
		plugins: [],
	});
	json(join(root, ".cursor-plugin/marketplace.json"), {
		metadata: { version: "13.4.0" },
		plugins: [],
	});
	json(join(root, ".agents/plugins/marketplace.json"), {
		plugins: ["common-tools", "dev-skills", "low-frequency-skill"].map(
			(name) => ({
				name,
				source: { source: "local", path: `./ai-plugins/${name}` },
				policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
				category: "tools",
			}),
		),
	});
	for (const file of [
		"ai-plugins/docs/README.md",
		"ai-plugins/docs/use-vercel-skills-install.md",
		".claude-plugin/README.md",
		".cursor-plugin/README.md",
		".agents/plugins/README.md",
		"README.md",
	])
		text(join(root, file), "ai-plugins/common-tools\n");
	text(
		join(root, ".github/workflows/ai-plugins-skill-registry-check.yml"),
		[
			"ai-plugins/common-tools/skills/**",
			"ai-plugins/dev-skills/skills/**",
			"ai-plugins/low-frequency-skill/skills/**",
			"ai-plugins/skill-registry.json",
			"generate-skill-registry.ps1",
			"skill-transitions.ps1",
			"tests/release-ai-plugins",
			"-Check",
			"contents: read",
		].join("\n"),
	);
	const generator = join(
		root,
		"ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.ps1",
	);
	text(
		generator,
		[
			"param([switch]$Apply,[switch]$Check)",
			`$calls = Join-Path '${root.replaceAll("'", "''")}' 'calls.log'`,
			"Add-Content -Path $calls -Value $(if($Apply){'Apply'}else{'Check'})",
			`if($Apply){Set-Content -Path (Join-Path '${root.replaceAll("'", "''")}' 'ai-plugins/skill-registry.json') -Value '{\"schemaVersion\":\"1\",\"roots\":[],\"skills\":[]}'}`,
		].join("\n"),
	);
	cpSync(
		resolve(script, "../skill-transitions.ps1"),
		resolve(generator, "../skill-transitions.ps1"),
	);
	run("git", ["add", "."], root);
	run("git", ["commit", "-m", "fixture"], root);
	return root;
}
afterEach(() =>
	dirs
		.splice(0)
		.forEach((dir) => rmSync(dir, { recursive: true, force: true })),
);

describe("release changelog same version", () => {
	powershellTest(
		"names a pinned skill, keeps its summary, and leaves sync notes on the other plugins",
		() => {
			const root = fixture();
			const result = run(
				psExe,
				[
					"-NoProfile",
					"-ExecutionPolicy",
					"Bypass",
					"-File",
					script,
					"-RepositoryRoot",
					root,
					"-Version",
					"15.0.0",
					"-Date",
					"2026-12-09",
					"-NewSkill",
					"pinned-skill",
					"-SkillVersion",
					"pinned-skill=1.0.0",
					"-Summary",
					"same-version-summary-token",
					"-Apply",
				],
				root,
			);
			expect(
				result.status,
				`${result.error ?? ""}\n${result.stdout}${result.stderr}`,
			).toBe(0);
			for (const plugin of [
				"common-tools",
				"dev-skills",
				"low-frequency-skill",
			]) {
				const manifest = JSON.parse(
					readFileSync(
						join(root, `ai-plugins/${plugin}/.claude-plugin/plugin.json`),
						"utf8",
					),
				);
				expect(manifest.version, plugin).toBe("15.0.0");
			}
			expect(
				readFileSync(
					join(root, "ai-plugins/common-tools/skills/pinned-skill/SKILL.md"),
					"utf8",
				),
			).toContain('version: "1.0.0"');
			const common = readFileSync(
				join(root, "ai-plugins/common-tools/CHANGELOG.md"),
				"utf8",
			);
			const dev = readFileSync(
				join(root, "ai-plugins/dev-skills/CHANGELOG.md"),
				"utf8",
			);
			const low = readFileSync(
				join(root, "ai-plugins/low-frequency-skill/CHANGELOG.md"),
				"utf8",
			);
			expect(common).toContain("**pinned-skill**");
			expect(common).toContain("保持");
			expect(common).toContain("`1.0.0`");
			expect(common).toContain("same-version-summary-token");
			expect(common).not.toContain("无内容变更");
			expect(dev).toContain("无内容变更");
			expect(low).toContain("无内容变更");
		},
	);
});
