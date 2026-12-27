import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire, findPackageJSON, isBuiltin } from "node:module";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build, Rolldown } from "tsdown";
import { transformFdir } from "./fdir-static-picomatch.mjs";

const packageDirectory = fileURLToPath(new URL("../", import.meta.url));
const repository = resolve(packageDirectory, "../..");
const source = "packages/skill-check/scripts/creator-bundle.mjs";
const target = "ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs";
const runtime = dirname(createRequire(import.meta.resolve("tsdown")).resolve("rolldown/package.json"));
const ownManifest = findPackageJSON(import.meta.url);
const shebang = "#!/usr/bin/env node\n";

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
		if (!module.renderedLength) continue;
		if (id === Rolldown.RUNTIME_MODULE_ID) {
			directories.add(runtime);
			continue;
		}
		const manifest = isAbsolute(id) && findPackageJSON(pathToFileURL(id));
		if (!manifest) throw new Error(`无法确定内联模块来源 ${id}`);
		if (manifest !== ownManifest) directories.add(dirname(manifest));
	}
	for (const directory of directories) {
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

/** @type {import("tsdown").Rolldown.Plugin} */
export const standalone = {
	name: "skill-check:standalone",
	transform: transformFdir,
	generateBundle(_, bundle) {
		const [entry, extra] = Object.values(bundle).filter(
			(item) => item.type === "chunk" && item.fileName.endsWith(".js"),
		);
		if (!entry?.isEntry || extra) throw new Error("只允许单个独立 JS 入口");
		this.emitFile({ type: "asset", fileName: `NOTICES-${entry.name}.txt`, source: licenseNotices(entry) });
	},
};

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
	if (!cli?.startsWith(shebang)) throw new Error("CLI 产物缺少 Node shebang");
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
	return { cli, creator: `${shebang}/*!\n${header}\n */\n${cli.slice(shebang.length)}` };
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
