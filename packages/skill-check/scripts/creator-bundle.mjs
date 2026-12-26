import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { isBuiltin, createRequire } from "node:module";
import { basename, dirname, isAbsolute, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build, Rolldown } from "tsdown";

const packageDirectory = fileURLToPath(new URL("../", import.meta.url));
const repository = resolve(packageDirectory, "../..");
const source = "packages/skill-check/scripts/creator-bundle.mjs";
const target = "ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs";
const runtime = dirname(createRequire(import.meta.resolve("tsdown")).resolve("rolldown/package.json"));

function dependencyDirectory(input) {
	if (input === Rolldown.RUNTIME_MODULE_ID) return runtime;
	if (!isAbsolute(input)) throw new Error(`无法确定内联模块来源 ${input}`);
	if (input === join(packageDirectory, "package.json") || input.startsWith(join(packageDirectory, "src") + sep)) return;
	let directory = dirname(input);
	while (directory !== dirname(directory)) {
		const parent = dirname(directory);
		if (
			basename(parent) === "node_modules" ||
			(basename(parent).startsWith("@") && basename(dirname(parent)) === "node_modules")
		)
			return directory;
		directory = parent;
	}
	throw new Error(`无法确定内联模块来源 ${input}`);
}

function notice(file) {
	const text = readFileSync(file, "utf8").trim();
	if (!text) throw new Error(`空许可证或声明 ${file}`);
	return text;
}

export function licenseNotices(chunk) {
	if (![...chunk.imports, ...chunk.dynamicImports].every(isBuiltin)) {
		throw new Error(`${chunk.fileName} 包含未内联的运行时依赖`);
	}
	const notices = new Map([["@ruan-cat/skill-check", notice(join(repository, "LICENSE.md"))]]);
	const directories = new Set();
	for (const [id, module] of Object.entries(chunk.modules)) {
		if (module.renderedLength > 0) directories.add(dependencyDirectory(id));
	}
	for (const directory of directories) {
		if (!directory) continue;
		const { name, version } = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"));
		const filenames = readdirSync(directory).sort();
		const license = filenames.find((filename) => /^licen[sc]e(?:\.(?:md|txt))?$/i.test(filename));
		if (!license) throw new Error(`缺少 ${name}@${version} 许可证`);
		const texts = [license, ...filenames.filter((filename) => /^notice(?:\.(?:md|txt))?$/i.test(filename))];
		if (directory === runtime) texts.push("THIRD-PARTY-LICENSE");
		notices.set(`${name}@${version}`, texts.map((filename) => notice(join(directory, filename))).join("\n\n"));
	}
	return [...notices.keys()]
		.sort()
		.map((key) => `${key}\n${notices.get(key)}`)
		.join("\n\n");
}

/** @returns {import("tsdown").Rolldown.Plugin} */
export function entryNotices(name) {
	return {
		name: "skill-check:entry-notices",
		generateBundle(_, bundle) {
			const chunks = Object.values(bundle).filter(
				(item) => item.type === "chunk" && !/\.d\.[cm]?ts$/.test(item.fileName),
			);
			if (chunks.length !== 1 || !chunks[0].isEntry || chunks[0].fileName !== `${name}.js`) {
				throw new Error(`只允许单个运行时入口 ${name}.js`);
			}
			this.emitFile({
				type: "asset",
				fileName: `NOTICES-${name}.txt`,
				source: licenseNotices(chunks[0]),
			});
		},
	};
}

export async function buildCreatorBundle(directory = packageDirectory) {
	const { bundles } = await build({
		cwd: directory,
		write: false,
		clean: false,
		dts: false,
		// 模块路径注释随 pnpm 存储布局变化，分发副本需要逐字节一致。
		inputOptions: { experimental: { attachDebugInfo: "none" } },
		logLevel: "silent",
	});
	const outputs = bundles.flatMap((bundle) => bundle.chunks);
	const cli = outputs.find((item) => item.fileName === "cli.js")?.code.replaceAll("\r\n", "\n");
	const notices = outputs.find((item) => item.fileName === "NOTICES-cli.txt")?.source;
	if (!cli?.startsWith("#!/usr/bin/env node\n")) throw new Error("CLI 产物缺少 Node shebang");
	if (!notices) throw new Error("CLI 缺少内联依赖许可清单");
	const license = String(notices).replaceAll("\r\n", "\n").replaceAll("*/", "* /");
	const header = [
		`由 ${source} 生成，请勿直接编辑。`,
		"生成 pnpm --filter @ruan-cat/skill-check run creator:bundle",
		"核对 pnpm --filter @ruan-cat/skill-check run creator:check",
		"",
		...license.split("\n"),
	]
		.map((line) => (line ? ` * ${line}` : " *"))
		.join("\n");
	return {
		cli,
		creator: cli.replace("#!/usr/bin/env node\n", () => `#!/usr/bin/env node\n/*!\n${header}\n */\n`),
	};
}

export function creatorBundleStatus(destination, expected) {
	if (!existsSync(destination)) return "missing";
	return readFileSync(destination).equals(Buffer.from(expected)) ? "current" : "drift";
}

async function main(args) {
	if (args.length > 1 || (args.length === 1 && args[0] !== "--check")) {
		console.error("用法 node scripts/creator-bundle.mjs [--check]");
		return 2;
	}
	try {
		const { creator } = await buildCreatorBundle();
		const destination = join(repository, target);
		const status = creatorBundleStatus(destination, creator);
		if (status === "current") {
			console.log(`Creator 脚本与重建产物一致 ${target}`);
		} else if (args[0] === "--check") {
			console.error(
				`Creator 脚本${status === "drift" ? "已漂移" : "缺失"}。请运行 pnpm --filter @ruan-cat/skill-check run creator:bundle`,
			);
			return 1;
		} else {
			writeFileSync(destination, creator, { encoding: "utf8", mode: 0o755 });
			console.log(`已生成 Creator 脚本 ${target}`);
		}
		return 0;
	} catch (error) {
		console.error(`Creator 脚本构建失败 ${error instanceof Error ? error.message : String(error)}`);
		return 2;
	}
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
	main(process.argv.slice(2)).then((code) => {
		process.exitCode = code;
	});
}
