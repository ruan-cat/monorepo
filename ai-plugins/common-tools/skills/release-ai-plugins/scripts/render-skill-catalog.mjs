const roots = [
	"ai-plugins/common-tools/skills",
	"ai-plugins/dev-skills/skills",
	"ai-plugins/low-frequency-skill/skills",
];
const skillName = /^[a-z0-9][a-z0-9-]*$/;
const command = "node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs";

/** 先约束 Registry 中的路径，再由 CLI 核对实际文件和符号链接。 */
export function validateCatalogRegistry(registry) {
	if (
		registry?.schemaVersion !== "1" ||
		!Array.isArray(registry.skills) ||
		JSON.stringify(registry.roots) !== JSON.stringify(roots)
	) {
		throw new Error("ai-plugins/skill-registry.json 的 schemaVersion、roots 或 skills 无效");
	}
	const seen = new Set();
	for (const skill of registry.skills) {
		const { id, name, entry, plugin, description, version } = skill ?? {};
		const root = `ai-plugins/${plugin}/skills`;
		if (
			typeof id !== "string" ||
			!skillName.test(id) ||
			typeof plugin !== "string" ||
			!roots.includes(root) ||
			entry !== `${root}/${id}/SKILL.md`
		) {
			throw new Error(`非法技能入口 ${id} (${entry})`);
		}
		if (seen.has(id)) throw new Error(`重复技能 ID ${id}`);
		seen.add(id);
		if (
			typeof name !== "string" ||
			!skillName.test(name) ||
			typeof description !== "string" ||
			!description.trim() ||
			typeof version !== "string" ||
			!/^\d+\.\d+\.\d+$/.test(version)
		) {
			throw new Error(`技能名称、描述或版本无效 ${entry}`);
		}
	}
}

// 仅解析项目约定的 metadata.dependencies 子集，描述、版本等仍以已校验的 Registry 为准。
function dependencies(text, entry) {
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

function escapeDescription(description) {
	return description
		.replace(/\s+/g, " ")
		.trim()
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replace(/[\\`*_[\]|~"]/g, "\\$&");
}

function compareAscii(a, b) {
	return a === b ? 0 : a < b ? -1 : 1;
}

/** sources 是以 Registry 的 entry 为键、入口全文为值的 Map。 */
export function renderSkillCatalog(registry, sources) {
	validateCatalogRegistry(registry);
	const lines = [
		"---",
		"title: 正式分发技能目录",
		"owner: release-ai-plugins",
		"source: ai-plugins/skill-registry.json",
		"dependencies: SKILL.md metadata.dependencies",
		`generate: ${command} --apply`,
		`check: ${command} --check`,
		"---",
		"",
		"# 正式分发技能目录",
		"",
		"本页由 `release-ai-plugins` 根据 [Registry](../skill-registry.json) 和各技能入口的必要依赖生成，请勿手改。",
	];
	for (const root of roots) {
		const skills = registry.skills.filter((skill) => skill.entry.startsWith(root + "/"));
		if (!skills.length) continue;
		lines.push("", `## ${skills[0].plugin}`, "");
		skills.sort((a, b) => compareAscii(a.name, b.name) || compareAscii(a.id, b.id));
		for (const { entry, name, description, version } of skills) {
			const required = dependencies(sources.get(entry), entry)
				.map((token) => `\`${token}\``)
				.join("、");
			const href = entry.replace(/^ai-plugins\//, "../");
			lines.push(
				`- [\`${name}\`](${href}) · 版本 \`${version}\` · 必要依赖 ${required || "无"}`,
				"",
				`  用途 ${escapeDescription(description)}`,
				"",
			);
		}
		lines.pop();
	}
	return lines.join("\n") + "\n";
}

/** 精确比对行尾和文件末尾换行，首个差异的行号从 1 开始。 */
export function compareSkillCatalog(actual, expected) {
	if (actual === expected) return null;
	const before = actual.split("\n");
	const after = expected.split("\n");
	let i = 0;
	while (before[i] === after[i]) i++;
	return { line: i + 1, actual: before[i], expected: after[i] };
}
