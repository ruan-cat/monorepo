import { execFileSync, spawnSync } from "node:child_process";
import {
	copyFileSync,
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	realpathSync,
	renameSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, parse } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildCreatorBundle, creatorBundleStatus, licenseNotices } from "../scripts/creator-bundle.mjs";
import { transformFdir } from "../scripts/fdir-static-picomatch.mjs";
import { checkSkills, version } from "../src/index";

const packageDir = fileURLToPath(new URL("../", import.meta.url));
const repository = fileURLToPath(new URL("../../../", import.meta.url));
const creatorScripts = join(repository, "ai-plugins/common-tools/skills/ruancat-skill-creator/scripts");
const distributed = join(creatorScripts, "skill-check.mjs");
const skillsEntry = process.env.SKILL_CHECK_SKILLS_CLI;
const python = process.env.SKILL_CHECK_PYTHON ?? "python";
const hasPython = spawnSync(python, ["--version"]).status === 0;
const name = "synthetic-creator";

function writeJson(path: string, value: unknown) {
	writeFileSync(path, JSON.stringify(value));
}

function header(name: string, version: string) {
	return `---\nname: ${name}\ndescription: 用于验证分发的合成技能\nmetadata:\n  version: ${version}\n---\n\n# 合成样本\n`;
}

function businessFixture(directory: string, superseded = false) {
	const skill = join(directory, ".agents", "skills", name);
	const evals = join(skill, "evals");
	mkdirSync(evals, { recursive: true });
	writeFileSync(join(skill, "SKILL.md"), header(name, "1.0.0"));
	writeJson(join(evals, "evals.json"), {
		skill_name: name,
		evals: [
			{
				id: 1,
				name: "describe-artifact",
				prompt: "描述合成产物",
				expected_output: "给出名称",
				expectations: ["包含名称"],
				files: [],
			},
		],
	});
	const positive = { id: "positive", query: "检查合成产物", should_trigger: true };
	const negative = { id: "negative", query: "整理今天的日程", should_trigger: false };
	writeJson(join(evals, "triggers.json"), {
		skill_name: name,
		cases: superseded
			? [
					{ ...positive, lifecycle: { status: "superseded", superseded_by: "replacement", reason: "更新合成判据" } },
					negative,
					{ ...positive, id: "replacement" },
				]
			: [positive, negative],
	});
	return { skill, evals };
}

function runCli(entry: string, cwd: string, args: string[]) {
	return spawnSync(process.execPath, [entry, ...args], {
		cwd,
		encoding: "utf8",
		env: { ...process.env, NODE_PATH: "", NODE_OPTIONS: "" },
	});
}

function snapshot(directory: string) {
	return Object.fromEntries(
		readdirSync(directory, { recursive: true, withFileTypes: true }).map((entry) => {
			const path = join(entry.parentPath, entry.name);
			return [path, entry.isFile() ? readFileSync(path, "base64") : { directory: entry.isDirectory() }];
		}),
	);
}

it("检查器仅供工作区与 Creator 使用，禁止 npm 发布", () => {
	const manifest = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"));
	expect(manifest.private).toBe(true);
	expect(manifest).not.toHaveProperty("publishConfig");
});

it.each([
	["scripts/creator-bundle.mjs", "用法 node scripts/creator-bundle.mjs"],
	["src/central.ts", "中央巡检未完成"],
])("通过工作区链接执行 %s 不能静默跳过参数检查", (entry, message) => {
	const file = join(repository, "node_modules/@ruan-cat/skill-check", entry);
	const args = entry.endsWith(".ts") ? ["--import", "vite-plus/register"] : [];
	const result = spawnSync(process.execPath, [...args, file, "--invalid"], {
		cwd: repository,
		encoding: "utf8",
		env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP },
	});
	expect(result.status, result.stderr).toBe(2);
	expect(result.stderr).toContain(message);
});

describe("Creator 独立检查器", () => {
	let temporary: string;
	let build: Awaited<ReturnType<typeof buildCreatorBundle>>;
	beforeAll(async () => {
		temporary = mkdtempSync(join(tmpdir(), "skill-check-distribution-"));
		build = await buildCreatorBundle();
		writeFileSync(join(temporary, "package-cli.mjs"), build.cli);
		copyFileSync(distributed, join(temporary, "creator-cli.mjs"));
	}, 30_000);
	afterAll(() => {
		if (temporary) rmSync(temporary, { recursive: true, force: true });
	});

	it("生成副本与重建字节相同并保留 shebang 和依赖许可证，缺件或漂移均可检出", () => {
		expect(creatorBundleStatus(distributed, build.creator)).toBe("current");
		expect(build.creator.startsWith("#!/usr/bin/env node\n")).toBe(true);
		expect(build.creator).not.toMatch(/^\/\/ (?:.*node_modules[/\\]|[A-Za-z]:[/\\]|\/)/m);
		for (const license of [
			"@ruan-cat/skill-check",
			"yaml@",
			"fdir@",
			"tinyglobby@",
			"picomatch@",
			"acorn@",
			"rolldown@",
		]) {
			expect(build.creator).toContain(` * ${license}`);
		}
		const copy = join(temporary, "missing.mjs");
		expect(creatorBundleStatus(copy, build.creator)).toBe("missing");
		expect(existsSync(copy)).toBe(false);
		writeFileSync(copy, `${build.creator}\n// changed\n`);
		expect(creatorBundleStatus(copy, build.creator)).toBe("drift");
		expect(readFileSync(copy, "utf8")).toMatch(/\/\/ changed\n$/);
	});

	it("拒绝缺失或空许可、未知模块及未内联依赖，忽略无输出的模块", () => {
		const dependency = join(temporary, "licenses/node_modules/example");
		mkdirSync(dependency, { recursive: true });
		writeJson(join(dependency, "package.json"), {
			name: "example",
			version: "1.0.0",
		});
		const input = join(dependency, "index.js");
		writeFileSync(input, "export default 1;");
		const chunk = {
			fileName: "cli.js",
			imports: ["node:fs"],
			dynamicImports: [],
			modules: { [input]: { renderedLength: 1 } },
		};
		expect(() => licenseNotices(chunk)).toThrow("缺少 example@1.0.0 许可证");
		writeFileSync(join(dependency, "LICENSE"), "  ");
		expect(() => licenseNotices(chunk)).toThrow("空许可证");
		writeFileSync(join(dependency, "LICENSE"), "test-license");
		writeFileSync(join(dependency, "NOTICE"), "test-notice");
		expect(licenseNotices(chunk)).toContain("example@1.0.0\ntest-license\n\ntest-notice");
		expect(() => licenseNotices({ ...chunk, imports: ["example"] })).toThrow("未内联");
		expect(() => licenseNotices({ ...chunk, dynamicImports: ["example"] })).toThrow("未内联");
		expect(() => licenseNotices({ ...chunk, modules: { unknown: { renderedLength: 1 } } })).toThrow("模块来源");
		expect(licenseNotices({ ...chunk, modules: { unknown: { renderedLength: 0 } } })).not.toContain("example@");
	});

	it("只替换本包 fdir 对 picomatch 的探测，探测方式改变时停止", () => {
		const tiny = createRequire(import.meta.resolve("tinyglobby"));
		const path = join(dirname(tiny.resolve("fdir/package.json")), "dist/index.mjs");
		const source = readFileSync(path, "utf8");
		expect(transformFdir(source, path)?.code).toContain('import pm from "picomatch";');
		expect(transformFdir(source, join(temporary, "other.mjs"))).toBeUndefined();
		expect(() => transformFdir(source.replace("__require.resolve", "other.resolve"), path)).toThrow("探测代码已改变");
		expect(build.cli).not.toContain('__require.resolve("picomatch")');
	});

	it("安装副本和源码均要求显式选择三根，普通仓沿用待复核", async () => {
		const directory = join(temporary, "official");
		for (const plugin of ["common-tools", "dev-skills", "low-frequency-skill"]) {
			const path = join(directory, "ai-plugins", plugin, "skills", plugin);
			mkdirSync(path, { recursive: true });
			const entry = header(plugin, "1.0.0");
			writeFileSync(
				join(path, "SKILL.md"),
				plugin === "common-tools" ? entry.replace("metadata:", "metadata:\n  dependencies: provider") : entry,
			);
		}
		for (const distribution of [true, false]) {
			const report = await checkSkills({ root: directory, distribution });
			const expected = distribution ? 1 : 0;
			expect(report.exitCode).toBe(expected);
			expect(report.findings.map(({ code }) => code)).toContain(
				distribution ? "missing-dependency" : "unverified-dependency",
			);
			for (const script of ["package-cli.mjs", "creator-cli.mjs"]) {
				const args = distribution ? ["--distribution"] : [];
				const result = runCli(join(temporary, script), temporary, [directory, "--json", ...args]);
				expect(result.status, result.stderr).toBe(expected);
				expect(JSON.parse(result.stdout)).toEqual(JSON.parse(JSON.stringify(report)));
			}
		}
	});

	it("同一业务夹具的 API、包 CLI 和离开仓库的 Creator 返回同一版本、发现和退出码", { timeout: 20_000 }, async () => {
		const directory = join(temporary, "business");
		const { evals } = businessFixture(directory);
		for (const expected of [0, 1, 2]) {
			if (expected === 1) writeFileSync(join(evals, "triggers.json"), "{}");
			const base = expected === 2 ? "invalid-base" : undefined;
			const before = snapshot(directory);
			const report = await checkSkills({ root: directory, base });
			expect(report).toMatchObject({ exitCode: expected, version, skills: [{ path: `.agents/skills/${name}` }] });
			for (const script of ["package-cli.mjs", "creator-cli.mjs"]) {
				const entry = join(temporary, script);
				const args = base ? ["--base", base] : [];
				const result = runCli(entry, temporary, [directory, "--json", ...args]);
				expect(result.status, result.stderr).toBe(expected);
				expect(JSON.parse(result.stdout)).toEqual(JSON.parse(JSON.stringify(report)));
				expect(runCli(entry, temporary, ["--version"]).stdout.trim()).toBe(version);
			}
			expect(snapshot(directory)).toEqual(before);
		}
		expect(existsSync(join(temporary, "node_modules"))).toBe(false);
	});

	it("独立检查器和包入口对未改调用方的断链与修复给出相同证据", { timeout: 20_000 }, async () => {
		const directory = join(temporary, "dependencies");
		const { skill } = businessFixture(directory);
		const provider = join(dirname(skill), "support");
		const script = join(skill, "scripts/start.mjs");
		const target = "../../support/scripts/api.mjs";
		mkdirSync(dirname(script));
		mkdirSync(join(provider, "scripts"), { recursive: true });
		writeFileSync(
			join(skill, "SKILL.md"),
			header(name, "1.0.0").replace("metadata:", "metadata:\n  dependencies: support"),
		);
		writeFileSync(script, `import "${target}";`);
		writeFileSync(join(provider, "SKILL.md"), header("support", "1.0.0"));
		writeFileSync(join(provider, "scripts/api.mjs"), 'throw new Error("禁止执行快照内容");');
		const git = (...args: string[]) =>
			execFileSync("git", ["-c", "core.hooksPath=.git/no-hooks", ...args], {
				cwd: directory,
				env: Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key))),
				stdio: "pipe",
			});
		git("init", "--template=", "-q");
		git("add", "--", ".agents/skills");
		git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--no-gpg-sign", "-qm", "fixture");
		renameSync(join(provider, "scripts/api.mjs"), join(provider, "scripts/new.mjs"));

		for (const expected of [1, 0]) {
			if (!expected) writeFileSync(script, `import "${target.replace("api.mjs", "new.mjs")}";`);
			const report = await checkSkills({ root: directory });
			expect(report).toMatchObject({
				exitCode: expected,
				behavior: "not_run",
				impacts: [{ path: `.agents/skills/${name}` }],
			});
			const errors = report.findings.filter(({ severity }) => severity === "error");
			expect(errors).toMatchObject(expected ? [{ code: "missing-module", line: 1, target }] : []);
			for (const file of ["package-cli.mjs", "creator-cli.mjs"]) {
				const entry = join(temporary, file);
				const result = runCli(entry, temporary, [directory, "--json"]);
				expect(result.status, result.stderr).toBe(expected);
				expect(JSON.parse(result.stdout)).toEqual(JSON.parse(JSON.stringify(report)));
				if (expected) {
					const text = runCli(entry, temporary, [directory]);
					expect(text.status).toBe(1);
					expect(text.stdout).toContain(`复核调用接口 ".agents/skills/${name}"`);
					expect(text.stdout).toContain(
						`missing-module ".agents/skills/${name}/scripts/start.mjs:1" module "${target}"`,
					);
				}
			}
		}
	});

	it.skipIf(!hasPython)("有效题替代仍可和旧 Python 门禁的重复查询规则区分", async () => {
		const directory = join(temporary, "legacy-check");
		const { skill } = businessFixture(directory, true);
		const modern = await checkSkills({ root: directory });
		expect(modern).toMatchObject({ exitCode: 0, skills: [{ triggers: 2, totalTriggers: 3 }] });
		const legacy = spawnSync(
			python,
			["-X", "utf8", "-B", join(creatorScripts, "inspect_skill.py"), skill, "--require-evals"],
			{
				cwd: temporary,
				encoding: "utf8",
			},
		);
		expect(legacy.status, legacy.stderr).toBe(1);
		expect(JSON.parse(legacy.stdout).error).toMatch(/query.*重复/);
	});
});

it.skipIf(!skillsEntry)(
	"通过真实 skills CLI 从隔离的双版本 Git 源首装并更新",
	async () => {
		const sandbox = realpathSync(mkdtempSync(join(tmpdir(), "skill-check-install-")));
		try {
			expect(isAbsolute(skillsEntry!)).toBe(true);
			const cli = realpathSync(skillsEntry!);
			const cliPackage = JSON.parse(readFileSync(join(dirname(cli), "../package.json"), "utf8"));
			expect(cliPackage.name).toBe("skills");
			const source = join(sandbox, "source");
			const workstation = join(sandbox, "workstation");
			const business = join(sandbox, "business");
			const validation = join(sandbox, "validation");
			const profile = join(sandbox, "profile");
			const scratch = join(sandbox, "scratch");
			const appData = join(profile, "roaming");
			const localAppData = join(profile, "local");
			const config = join(profile, "config");
			for (const directory of [source, workstation, validation, scratch, appData, localAppData, config]) {
				mkdirSync(directory, { recursive: true });
			}
			businessFixture(business);
			const before = snapshot(business);
			const globalGit = join(config, "gitconfig");
			writeFileSync(globalGit, "");
			const remote = "https://skill-check-install.invalid/synthetic.git";
			const localSource = pathToFileURL(source).href;
			const env = {
				PATH: process.env.PATH,
				SystemRoot: process.env.SystemRoot,
				ComSpec: process.env.ComSpec,
				HOME: profile,
				USERPROFILE: profile,
				HOMEDRIVE: parse(profile).root.slice(0, 2),
				HOMEPATH: profile.slice(2),
				APPDATA: appData,
				LOCALAPPDATA: localAppData,
				XDG_CONFIG_HOME: config,
				XDG_CACHE_HOME: scratch,
				XDG_DATA_HOME: profile,
				XDG_STATE_HOME: profile,
				TMPDIR: scratch,
				TEMP: scratch,
				TMP: scratch,
				SKILLS_NO_CONFIG: "1",
				DISABLE_TELEMETRY: "1",
				DO_NOT_TRACK: "1",
				NODE_DISABLE_COMPILE_CACHE: "1",
				GIT_CONFIG_NOSYSTEM: "1",
				GIT_CONFIG_GLOBAL: globalGit,
				GIT_TERMINAL_PROMPT: "0",
				GIT_ALLOW_PROTOCOL: "file",
				GIT_CONFIG_COUNT: "1",
				GIT_CONFIG_KEY_0: `url.${localSource}.insteadOf`,
				GIT_CONFIG_VALUE_0: remote,
				SKILL_CHECK_SANDBOX: sandbox,
				SKILL_CHECK_INSTALL_CWD: workstation,
			};
			const git = (cwd: string, args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();
			git(source, ["init", "--template=", "-b", "main"]);
			git(workstation, ["init", "--template=", "-b", "main"]);
			expect(git(workstation, ["ls-remote", "--get-url", remote])).toBe(localSource);
			const guard = join(sandbox, "isolation.mjs");
			writeFileSync(
				guard,
				`
			import { strict as assert } from "node:assert";
			import { homedir, tmpdir } from "node:os";
			import { dirname } from "node:path";
			assert.equal(homedir(), process.env.USERPROFILE);
			assert.equal(tmpdir(), process.env.TMPDIR);
			assert.equal(process.cwd(), process.env.SKILL_CHECK_INSTALL_CWD);
			assert.equal(process.permission.has("fs.write", process.cwd()), true);
			assert.equal(process.permission.has("fs.write", dirname(process.env.SKILL_CHECK_SANDBOX)), false);
			globalThis.fetch = async () => { throw new Error("HTTP is disabled in the isolated fixture"); };
		`,
			);
			const runSkills = (args: string[]) => {
				const result = spawnSync(
					process.execPath,
					[
						"--permission",
						"--allow-fs-read=*",
						`--allow-fs-write=${sandbox}`,
						"--allow-child-process",
						"--import",
						pathToFileURL(guard).href,
						cli,
						...args,
					],
					{ cwd: workstation, env, encoding: "utf8", timeout: 20_000 },
				);
				expect(result.status, result.stdout + result.stderr + (result.error?.message ?? "")).toBe(0);
				return result.stdout;
			};
			expect(runSkills(["--version"])).toContain(cliPackage.version);
			const previous = join(sandbox, "previous", "packages", "skill-check");
			mkdirSync(previous, { recursive: true });
			copyFileSync(join(repository, "tsconfig.base.json"), join(previous, "../../tsconfig.base.json"));
			copyFileSync(join(repository, "LICENSE.md"), join(previous, "../../LICENSE.md"));
			mkdirSync(join(previous, "scripts"));
			for (const file of [
				"tsdown.config.ts",
				"tsconfig.json",
				"scripts/fdir-static-picomatch.mjs",
				"scripts/creator-bundle.mjs",
			])
				copyFileSync(join(packageDir, file), join(previous, file));
			cpSync(join(packageDir, "src"), join(previous, "src"), { recursive: true });
			const manifest = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"));
			for (const dep of ["tsdown", "typescript", "@types/node", ...Object.keys(manifest.dependencies)]) {
				const link = join(previous, "node_modules", dep);
				mkdirSync(dirname(link), { recursive: true });
				symlinkSync(
					realpathSync(join(packageDir, "node_modules", dep)),
					link,
					process.platform === "win32" ? "junction" : "dir",
				);
			}
			const oldVersion = "0.0.0";
			writeJson(join(previous, "package.json"), { ...manifest, version: oldVersion });
			const previousBundle = (await buildCreatorBundle(previous)).creator;
			const sourceSkill = join(source, "skills", name);
			mkdirSync(join(sourceSkill, "scripts"), { recursive: true });
			const commit = (checker: string, skillVersion: string) => {
				writeFileSync(join(sourceSkill, "SKILL.md"), header(name, skillVersion));
				writeFileSync(join(sourceSkill, "scripts", "skill-check.mjs"), checker);
				git(source, ["add", "--", "skills"]);
				git(source, [
					"-c",
					"user.name=Synthetic Fixture",
					"-c",
					"user.email=fixture@example.invalid",
					"commit",
					"-m",
					`fixture ${skillVersion}`,
				]);
			};
			const installed = join(workstation, ".agents", "skills", name, "scripts", "skill-check.mjs");
			const verify = async (checker: string, installedVersion: string) => {
				expect(realpathSync(installed)).toBe(installed);
				expect(readFileSync(installed, "utf8")).toBe(checker);
				expect(runCli(installed, validation, ["--version"]).stdout.trim()).toBe(installedVersion);
				const command = runCli(installed, validation, [business, "--json"]);
				expect(command.status, command.stderr).toBe(0);
				expect(JSON.parse(command.stdout)).toEqual(
					JSON.parse(JSON.stringify({ ...(await checkSkills({ root: business })), version: installedVersion })),
				);
			};
			commit(previousBundle, "1.0.0");
			runSkills(["add", remote, "--skill", name, "--agent", "codex", "--yes", "--copy", "--bypass-audit"]);
			await verify(previousBundle, oldVersion);
			const current = readFileSync(distributed, "utf8");
			commit(current, "2.0.0");
			runSkills(["update", name, "--project", "--yes", "--bypass-audit"]);
			await verify(current, version);
			expect(snapshot(business)).toEqual(before);
		} finally {
			rmSync(sandbox, { recursive: true, force: true });
		}
	},
	60_000,
);
