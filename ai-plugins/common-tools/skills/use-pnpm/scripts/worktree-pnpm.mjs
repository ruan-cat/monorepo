import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// 不写 process.env。每次调用都给 pnpm 单独构造环境，后续 run/exec 也使用相同布局。
export function taskEnv(version, parent) {
	const major = Number(/^(\d+)\./.exec(version)?.[1]);
	if (!major || major < 11) throw Error("此入口适用于 pnpm 11 及以上，旧项目按自身约定处理");
	const env = { ...parent };
	for (const key of Object.keys(env)) {
		if (/^pnpm_config_verify_deps_before_run$/i.test(key)) delete env[key];
		if (/^pnpm_config_virtual_store_type$/i.test(key) && env[key] !== "global")
			throw Error("当前进程明确指定了其他布局");
	}
	env.PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN = "false";
	if (major === 11) env.PNPM_CONFIG_ENABLE_GLOBAL_VIRTUAL_STORE = "true";
	else env.PNPM_CONFIG_VIRTUAL_STORE_TYPE = "global";
	return env;
}

function pnpm(args, env, capture = false) {
	const options = {
		env,
		windowsHide: true,
		encoding: "utf8",
		stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit",
	};
	// Windows 的 pnpm 常由 PowerShell shim 提供。参数通过独立数组传递，不拼接 shell 命令。
	if (process.platform === "win32") {
		const command =
			"$ErrorActionPreference = 'Stop'; [string[]]$a = ConvertFrom-Json -InputObject $env:WT_PNPM_ARGS; Remove-Item Env:WT_PNPM_ARGS; & pnpm @a; exit $LASTEXITCODE";
		return spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", command], {
			...options,
			env: { ...env, WT_PNPM_ARGS: JSON.stringify(args) },
		});
	}
	return spawnSync("pnpm", args, options);
}

export function run(args, invoke = pnpm) {
	if (
		!["install", "exec", "run", "test", "build"].includes(args[0]) ||
		args.some((a) =>
			/^(?:-g|-C|--global|--dir|--config\.|--virtual-store|--store-dir|--enable-global-virtual-store)/.test(a),
		)
	) {
		throw Error("仅支持当前任务目录的 install、exec、run、test、build，不接受全局或改路径选项");
	}
	const git = (...a) => execFileSync("git", a, { encoding: "utf8", windowsHide: true }).trim();
	const root = realpathSync(git("rev-parse", "--show-toplevel"));
	const common = realpathSync(git("rev-parse", "--path-format=absolute", "--git-common-dir"));
	if (
		common === realpathSync(git("rev-parse", "--absolute-git-dir")) ||
		git("rev-parse", "--show-superproject-working-tree")
	)
		throw Error("仅在独立 Git Worktree 内运行，主检出和子模块保持原设置");
	if (realpathSync(".") !== root || !existsSync(join(root, "pnpm-lock.yaml")))
		throw Error("请在有 pnpm-lock.yaml 的任务仓库根运行，子包使用 --filter");
	const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
	if (manifest.packageManager && !manifest.packageManager.startsWith("pnpm@")) throw Error("项目使用其他包管理器");
	const workspace = join(root, "pnpm-workspace.yaml");
	if (
		existsSync(workspace) &&
		/^(?:virtualStoreType:\s*['"]?project|enableGlobalVirtualStore:\s*false|nodeLinker:\s*['"]?(?:hoisted|pnp)|virtualStoreDir:)/m.test(
			readFileSync(workspace, "utf8"),
		)
	)
		throw Error("项目有显式依赖布局，保留原设置");
	const version = invoke(["--version"], process.env, true);
	if (version.status !== 0) throw version.error ?? Error("无法确认 pnpm 版本");
	const env = taskEnv(version.stdout.trim(), process.env);
	const result = invoke(args, env);
	if (result.error) throw result.error;
	return result.status ?? 1;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
	try {
		process.exitCode = run(process.argv.slice(2));
	} catch (error) {
		console.error(error.message);
		process.exitCode = 1;
	}
}
