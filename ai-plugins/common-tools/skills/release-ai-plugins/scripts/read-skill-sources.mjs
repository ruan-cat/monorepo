import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const roots = [
	{ plugin: "common-tools", relative: "ai-plugins/common-tools/skills" },
	{ plugin: "dev-skills", relative: "ai-plugins/dev-skills/skills" },
	{
		plugin: "low-frequency-skill",
		relative: "ai-plugins/low-frequency-skill/skills",
	},
];

function fail(message) {
	throw new Error(message);
}

function compareAscii(a, b) {
	return a < b ? -1 : a > b ? 1 : 0;
}

// 相对路径仅来自固定常量 或 readdir 的单个文件名。
// 逐段 lstat 也能拦下悬空链接、父目录链接和 Windows junction。
export function checkedPath(root, relative, kind = "file") {
	let path = root;
	const parts = relative.split("/");
	for (const [index, part] of parts.entries()) {
		path = join(path, part);
		const stat = lstatSync(path, { throwIfNoEntry: false });
		const last = index === parts.length - 1;
		if (!stat && last && kind === "output") return path;
		if (!stat) throw new Error(`缺少路径 ${relative}`);
		if (stat.isSymbolicLink() || (last && kind === "output" && stat.nlink > 1)) {
			throw new Error(`拒绝链接路径 ${path}`);
		}
		if (last && kind !== "directory" ? !stat.isFile() : !stat.isDirectory()) throw new Error(`路径类型错误 ${path}`);
	}
	return path;
}

export function readSource(root, relative) {
	const bytes = readFileSync(checkedPath(root, relative));
	try {
		return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
	} catch {
		throw new Error(`无效的 UTF-8 文件 ${relative}`);
	}
}

function unquoteYamlScalar(value) {
	let result = value.trim();
	if (result.length < 2) return result;

	const first = result[0];
	const last = result.at(-1);
	if (!((first === '"' && last === '"') || (first === "'" && last === "'"))) {
		return result;
	}

	result = result.slice(1, -1);
	return first === '"' ? result.replaceAll('\\"', '"') : result.replaceAll("''", "'");
}

function foldDescription(lines) {
	const parts = [];
	let sawBlank = false;

	for (const line of lines) {
		if (line.trim() === "") {
			sawBlank = true;
			continue;
		}
		if (sawBlank && parts.length > 0) parts.push("\n");
		parts.push(line.trim());
		sawBlank = false;
	}

	// Registry 既有契约会折叠所有 description block；空段落保留一个换行标记。
	return parts.join(" ").trim();
}

function parseFrontmatter(path, source) {
	const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
	const lines = text.split("\n");

	if (lines.length < 3 || lines[0] !== "---") {
		fail(`SKILL.md 缺少 YAML frontmatter: ${path}`);
	}

	const close = lines.indexOf("---", 1);
	if (close < 0) fail(`SKILL.md frontmatter 未闭合: ${path}`);

	let name;
	let description;
	let version;
	let inMetadata = false;

	for (let i = 1; i < close; i += 1) {
		const line = lines[i];

		const nameMatch = line.match(/^name:\s*(.*?)\s*$/);
		if (nameMatch) {
			name = unquoteYamlScalar(nameMatch[1]);
			inMetadata = false;
			continue;
		}

		const descriptionMatch = line.match(/^description:\s*(.*?)\s*$/);
		if (descriptionMatch) {
			const raw = descriptionMatch[1];
			const blockMatch = raw.match(/^([>|])[+-]?\s*$/);
			if (!blockMatch) {
				description = unquoteYamlScalar(raw);
				inMetadata = false;
				continue;
			}

			const blockLines = [];
			i += 1;
			while (i < close && (/^\s{2,}/.test(lines[i]) || lines[i].trim() === "")) {
				blockLines.push(lines[i].replace(/^\s{2}/, ""));
				i += 1;
			}
			i -= 1;

			// 为避免迁移时改变已发布 registry 的 discovery 文本，>| 与 | 均沿用既有折叠语义。
			description = foldDescription(blockLines);
			inMetadata = false;
			continue;
		}

		if (/^metadata:\s*$/.test(line)) {
			inMetadata = true;
			continue;
		}

		if (inMetadata) {
			const versionMatch = line.match(/^\s+version:\s*"?([^"\s]+)"?\s*$/);
			if (versionMatch) {
				version = versionMatch[1];
				continue;
			}
			if (line.trim() !== "" && !/^\s+/.test(line)) inMetadata = false;
		}
	}

	if (!name?.trim()) fail(`Skill 缺少 name: ${path}`);
	if (!description?.trim()) fail(`Skill 缺少 description: ${path}`);
	if (!version?.trim()) fail(`Skill 缺少 metadata.version: ${path}`);
	if (!/^\d+\.\d+\.\d+$/.test(version)) {
		fail(`Skill metadata.version 非法: ${path} = ${version}`);
	}

	return { name, description, version };
}

export function readSkillSources(repoRoot) {
	const entries = [];
	const sources = new Map();
	const seen = new Map();

	for (const rootInfo of roots) {
		const rootPath = checkedPath(repoRoot, rootInfo.relative, "directory");
		const directories = readdirSync(rootPath, { withFileTypes: true })
			.filter((entry) => {
				if (entry.isSymbolicLink()) fail(`拒绝链接路径 ${rootInfo.relative}/${entry.name}`);
				return entry.isDirectory();
			})
			.sort((a, b) => compareAscii(a.name, b.name));

		for (const directory of directories) {
			const id = directory.name;
			if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) {
				fail(`Skill 目录名非法: ${rootInfo.relative}/${id}`);
			}
			if (seen.has(id)) {
				fail(`Duplicate skill id ${id} found in ${seen.get(id)} and ${rootInfo.plugin}.`);
			}

			const entry = `${rootInfo.relative}/${id}/SKILL.md`;
			const source = readSource(repoRoot, entry);
			const frontmatter = parseFrontmatter(entry, source);
			if (!skillName.test(frontmatter.name)) fail(`Skill name 非法: ${entry}`);
			dependencies(source, entry);
			sources.set(entry, source);

			seen.set(id, rootInfo.plugin);
			entries.push({
				id,
				plugin: rootInfo.plugin,
				name: frontmatter.name,
				description: frontmatter.description,
				version: frontmatter.version,
				entry,
			});
		}
	}

	entries.sort((a, b) => compareAscii(a.id, b.id));
	return { roots: roots.map(({ relative }) => relative), skills: entries, sources };
}

const skillName = /^[a-z0-9][a-z0-9-]*$/;

// 仅解析项目约定的 metadata.dependencies 子集。
export function dependencies(text, entry) {
	if (!text) throw new Error(`缺少技能入口 ${entry}`);
	const lines = text.replace(/^\uFEFF/, "").split(/\r\n?|\n/);
	const end = lines.indexOf("---", 1);
	if (lines[0] !== "---" || end < 0) throw new Error(`无效的 YAML 头部 ${entry}`);
	const invalid = () => new Error(`不支持的 metadata.dependencies 声明 ${entry}`);
	if (lines.slice(1, end).some((line) => line.includes("\t"))) throw invalid();
	let inMetadata = false;
	let seenMetadata = false;
	let result;
	for (let i = 1; i < end; i++) {
		const line = lines[i].trimEnd();
		if (!line || line.trimStart().startsWith("#")) continue;
		if (!line.startsWith(" ")) {
			const key = line.match(/^([\w.-]+):(?: |$)/)?.[1];
			if (!key || key === "dependencies" || key === "depends") throw invalid();
			inMetadata = key === "metadata";
			if (inMetadata) {
				if (seenMetadata || line !== "metadata:") throw invalid();
				seenMetadata = true;
			}
			continue;
		}
		if (!inMetadata) continue;
		// 折叠依赖的内容在下方消费。其他行必须是缩进两个空格的同级字段。
		const field = line.match(/^  ([\w.-]+):(?: +(.+))?$/);
		if (!field || field[1] === "depends") throw invalid();
		if (field[1] !== "dependencies") continue;
		const raw = field[2];
		if (result || !raw) throw invalid();
		let value;
		if (raw === ">-" || raw === ">") {
			const parts = [];
			while (i + 1 < end && (/^    \S/.test(lines[i + 1]) || !lines[i + 1].trim())) parts.push(lines[++i].trim());
			value = parts.join(" ");
		} else {
			const quoted = raw.match(/^(["'])(.*)\1$/);
			if (!quoted) throw invalid();
			value = quoted[2];
		}
		result = value.trim().split(/\s+/);
		for (const token of result) {
			if (skillName.test(token)) continue;
			if (!/^https?:\/\/[^\s<>"`\\]+$/.test(token) || !URL.canParse(token)) throw invalid();
		}
	}
	return result ?? [];
}

if (import.meta.main) {
	try {
		if (process.argv.length !== 3 || process.argv[2] !== "--check") fail("仅支持 --check");
		const { skills } = readSkillSources(resolve(import.meta.dirname, "../../../../.."));
		console.log(`[OK] 已核验 ${skills.length} 个技能入口`);
	} catch (error) {
		console.error("[ERROR] " + error.message);
		process.exitCode = 1;
	}
}
