import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { isBuiltin, createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const packageDirectory = fileURLToPath(new URL("../", import.meta.url));
const repository = resolve(packageDirectory, "../..");
const source = "packages/skill-check/scripts/creator-bundle.mjs";
const target = "ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs";
const require = createRequire(import.meta.url);

function dependencyDirectory(input, directory) {
	directory = dirname(resolve(directory, input));
	while (directory !== dirname(directory)) {
		const parent = dirname(directory);
		if (
			basename(parent) === "node_modules" ||
			(basename(parent).startsWith("@") && basename(dirname(parent)) === "node_modules")
		) {
			return directory;
		}
		directory = parent;
	}
}

function dependencyMetadata(metadata, directory) {
	const cli = Object.entries(metadata.outputs).find(([filename]) => basename(filename) === "cli.js")?.[1];
	if (!cli || cli.imports.some(({ external, path }) => !external || !isBuiltin(path))) {
		throw new Error("CLI 产物包含未内联的运行时依赖");
	}
	const notices = new Map([["@ruan-cat/skill-check", readFileSync(join(repository, "LICENSE.md"), "utf8").trim()]]);
	const labels = new Map();
	const packages = new Map();
	for (const input of Object.keys(cli.inputs)) {
		const root = dependencyDirectory(input, directory);
		if (!root) continue;
		if (!packages.has(root)) packages.set(root, []);
		packages.get(root).push([input, relative(root, resolve(directory, input)).split(sep).join("/")]);
	}
	for (const [directory, inputs] of packages) {
		const { name, version } = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"));
		for (const [input, file] of inputs) labels.set(input, `${name}@${version}/${file}`);
		const filenames = readdirSync(directory).sort();
		const license = filenames.find((filename) => /^licen[sc]e(?:\.(?:md|txt))?$/i.test(filename));
		if (!license) throw new Error(`缺少 ${name}@${version} 许可证`);
		const texts = [license, ...filenames.filter((filename) => /^notice(?:\.(?:md|txt))?$/i.test(filename))];
		notices.set(
			`${name}@${version}`,
			texts.map((filename) => readFileSync(join(directory, filename), "utf8").trim()).join("\n\n"),
		);
	}
	const license = [...notices.keys()]
		.sort()
		.map((key) => `${key}\n${notices.get(key)}`)
		.join("\n\n");
	return { license, labels };
}

export function buildCreatorBundle(directory = packageDirectory) {
	const temporary = mkdtempSync(join(tmpdir(), "skill-check-bundle-"));
	const dist = join(temporary, "dist");
	try {
		const tsupDirectory = dirname(require.resolve("tsup/package.json"));
		const { bin } = JSON.parse(readFileSync(join(tsupDirectory, "package.json"), "utf8"));
		execFileSync(process.execPath, [join(tsupDirectory, bin.tsup), "--out-dir", dist, "--metafile"], {
			cwd: directory,
			stdio: ["ignore", "pipe", "inherit"],
		});
		const cli = readFileSync(join(dist, "cli.js"), "utf8").replaceAll("\r\n", "\n");
		const firstLine = cli.indexOf("\n");
		if (firstLine < 0 || cli.slice(0, firstLine) !== "#!/usr/bin/env node")
			throw new Error("CLI 产物缺少 Node shebang");
		const metadata = JSON.parse(readFileSync(join(dist, "metafile-esm.json"), "utf8"));
		const { license: notices, labels } = dependencyMetadata(metadata, directory);
		const license = notices.replaceAll("\r\n", "\n").replaceAll("*/", "* /");
		// esbuild 的输入注释与 CommonJS 模块名会带上实际存储路径。只替换元数据中的依赖标签。
		const body = cli
			.slice(firstLine + 1)
			.replace(/^(\/\/ |  ")([^"\n]+)(?=$|"\(exports(?:, module)?\) \{$)/gm, (line, prefix, input) =>
				labels.has(input) ? prefix + labels.get(input) : line,
			);
		const header = [
			`由 ${source} 生成，请勿直接编辑。`,
			"生成 pnpm --filter @ruan-cat/skill-check run creator:bundle",
			"核对 pnpm --filter @ruan-cat/skill-check run creator:check",
			"",
			...license.split("\n"),
		]
			.map((line) => (line ? ` * ${line}` : " *"))
			.join("\n");
		return { cli, creator: `#!/usr/bin/env node\n/*!\n${header}\n */\n${body}` };
	} finally {
		rmSync(temporary, { recursive: true, force: true });
	}
}

export function creatorBundleStatus(destination, expected) {
	if (!existsSync(destination)) return "missing";
	return readFileSync(destination).equals(Buffer.from(expected)) ? "current" : "drift";
}

function main(args) {
	if (args.length > 1 || (args.length === 1 && args[0] !== "--check")) {
		console.error("用法 node scripts/creator-bundle.mjs [--check]");
		return 2;
	}
	try {
		const { creator } = buildCreatorBundle();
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
	process.exitCode = main(process.argv.slice(2));
}
