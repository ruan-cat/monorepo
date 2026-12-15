#!/usr/bin/env node

import { readFileSync, writeFileSync, existsSync, lstatSync } from "node:fs";
import { createRequire } from "node:module";
import { join, dirname, win32 } from "node:path";
import { fileURLToPath } from "node:url";
import { Command, Option } from "commander";
import consola from "consola";

// 获取当前模块的文件名和目录名
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 模板文件所在目录
const TEMPLATE_DIR = join(__dirname, "..", "templates");

// 读取 package.json 获取版本号
const packageJsonPath = join(__dirname, "..", "package.json");
const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf-8"));
const { version } = packageJson;

// 需要复制的模板文件列表
const TEMPLATE_FILES = [".czrc", "commitlint.config.cjs"] as const;

/**
 * 复制模板文件到目标目录
 * @param filename 文件名
 * @param targetDir 目标目录
 */
function copyTemplateFile(filename: string, targetDir: string): void {
	const templatePath = join(TEMPLATE_DIR, filename);
	const targetPath = join(targetDir, filename);

	// 检查模板文件是否存在
	if (!existsSync(templatePath)) {
		consola.error(`Template file not found: ${templatePath}`);
		return;
	}

	try {
		// 读取模板文件内容并写入到目标位置
		const content = readFileSync(templatePath, "utf-8");
		writeFileSync(targetPath, content, "utf-8");
		consola.success(`Created: ${filename}`);
	} catch (error) {
		consola.error(`Failed to copy ${filename}:`, error);
	}
}

/**
 * 执行初始化命令
 * @param options 命令选项
 */
function initCommand(options: { force?: boolean }): void {
	const cwd = process.cwd();

	consola.info("正在初始化 @ruan-cat/commitlint-config 配置文件...");
	consola.info("Initializing @ruan-cat/commitlint-config configuration files...");

	// 检查哪些文件将被覆盖
	const existingFiles = TEMPLATE_FILES.filter((file) => existsSync(join(cwd, file)));

	// 如果有文件将被覆盖且没有 --force 选项，给出警告并询问用户
	if (existingFiles.length > 0 && !options.force) {
		consola.warn(`以下文件将被覆盖 / The following files will be overwritten: ${existingFiles.join(", ")}`);
		consola.info("使用 --force 选项可以跳过此警告 / Use --force option to skip this warning");
	}

	// 复制所有模板文件
	for (const file of TEMPLATE_FILES) {
		copyTemplateFile(file, cwd);
	}

	consola.success("配置文件初始化成功！");
	consola.success("Configuration files initialized successfully!");

	// 特别提示 commitlint.config.cjs 文件被覆盖
	if (existingFiles.includes("commitlint.config.cjs")) {
		consola.info("注意：已覆盖现有的 commitlint.config.cjs 文件");
		consola.info("Note: The existing commitlint.config.cjs file has been overwritten.");
	}

	// 显示后续操作提示
	consola.box(`🎉 初始化完成！/ Initialization completed!

创建的文件 / Created files:
  • .czrc - commitizen 配置文件
  • commitlint.config.cjs - commitlint 配置文件

下一步 / Next steps:
  1. 安装依赖 / Install dependencies:
     pnpm i -D commitizen cz-git @ruan-cat/commitlint-config

  2. 开始使用 / Start using:
     git add .
     pnpm cz  # 或 npm run cz`);
}

function isProjectPath(path: unknown): path is string {
	return (
		typeof path === "string" &&
		path.trim().length > 0 &&
		!path.includes("\0") &&
		!win32.parse(path).root &&
		!path.split(/[/\\]/).includes("..")
	);
}

function loadScopeQuery(config: string) {
	if (!isProjectPath(config) || !config.endsWith(".cjs")) {
		throw new Error("--config 必须是当前项目内的相对 .cjs 文件路径");
	}
	let file = process.cwd();
	for (const part of config.split(/[/\\]/)) {
		file = join(file, part);
		if (lstatSync(file).isSymbolicLink()) throw new Error("--config 路径不能经过链接");
	}
	if (!lstatSync(file).isFile()) throw new Error("--config 必须指向普通文件");

	// 只执行显式指定的受信配置。独立构建的 CLI 与配置包通过全局 Symbol 共享查询入口。
	const project = createRequire(import.meta.url)(file);
	const query = project?.[Symbol.for("@ruan-cat/commitlint-config/queryScopes")];
	if (typeof query !== "function") throw new Error("请核对配置包版本，并在 getUserConfig 中显式开启 skillScopes");
	return query;
}

function scopesCommand(options: { config: string; filesFrom?: string; staged?: boolean }) {
	// 配置和依赖可能直接写 stdout。为本次命令保留原始写入函数，只让最终 JSON 使用它。
	const writeResult = process.stdout.write.bind(process.stdout);
	process.stdout.write = process.stderr.write.bind(process.stderr);
	try {
		let files: string[] | undefined;
		if (options.filesFrom !== undefined) {
			const input: unknown = JSON.parse(readFileSync(options.filesFrom, "utf8").replace(/^\uFEFF/, ""));
			if (!Array.isArray(input) || !input.every(isProjectPath)) {
				throw new Error("--files-from 的内容必须是项目内相对文件路径组成的 JSON 数组");
			}
			files = input;
		}
		const query = loadScopeQuery(options.config);
		const result = query({ files, staged: options.staged });
		const fields = ["allowed", "recommended", "matchedFiles", "unmatchedFiles", "ambiguous", "diagnostics"];
		if (result?.schemaVersion !== 1 || !fields.every((key) => Array.isArray(result[key])) || !result.sources) {
			throw new Error("范围查询结果无效，请核对配置包和本地 CLI 版本");
		}
		writeResult(JSON.stringify(result) + "\n");
	} catch (error) {
		console.error("scopes:", error instanceof Error ? error.message : error);
		process.exitCode = 1;
	}
}

// 创建 commander 程序实例
const program = new Command();

// 设置程序基本信息
program
	.name("@ruan-cat/commitlint-config")
	.description(
		`阮喵喵自用的 commitlint 配置工具
Ruan Cat's commitlint configuration tool`,
	)
	.version(version);

// 添加 init 命令
program
	.command("init")
	.description(
		`初始化配置文件
Initialize configuration files`,
	)
	.option(
		"-f, --force",
		`强制覆盖已存在的文件
Force overwrite existing files`,
	)
	.action((options) => {
		initCommand(options);
	});

program
	.command("scopes")
	.description("只读查询当前受信项目的合法提交范围与推荐依据")
	.requiredOption("--json", "仅向 stdout 输出一份 JSON")
	.requiredOption("--config <path>", "显式指定受信任的项目内 CJS 配置，例如 ./commitlint.config.cjs")
	.addOption(new Option("--files-from <path>", "读取包含项目相对路径数组的 JSON 文件").conflicts("staged"))
	.option("--staged", "只分析当前 Git 索引中的暂存变更")
	.action(scopesCommand);

// 自定义帮助信息
program.on("--help", () => {
	consola.box(`🚀 使用示例 / Usage Examples

# 基本用法 / Basic usage
pnpm dlx @ruan-cat/commitlint-config init
npx @ruan-cat/commitlint-config init

# 强制覆盖 / Force overwrite
pnpm dlx @ruan-cat/commitlint-config init --force

# 查看帮助 / Show help
pnpm dlx @ruan-cat/commitlint-config --help

# 查看版本 / Show version
pnpm dlx @ruan-cat/commitlint-config --version`);
});

// 解析命令行参数
program.parse();
