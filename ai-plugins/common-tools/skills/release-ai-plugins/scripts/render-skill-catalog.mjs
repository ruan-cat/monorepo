import { dependencies } from "./read-skill-sources.mjs";

const roots = [
	"ai-plugins/common-tools/skills",
	"ai-plugins/dev-skills/skills",
	"ai-plugins/low-frequency-skill/skills",
];
const skillName = /^[a-z0-9][a-z0-9-]*$/;
const command = "node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs";

/** 渲染前核对内存中的技能记录和入口路径。 */
export function validateCatalogRegistry(registry) {
	if (
		registry?.schemaVersion !== "1" ||
		!Array.isArray(registry.skills) ||
		JSON.stringify(registry.roots) !== JSON.stringify(roots)
	) {
		throw new Error("技能集合的 schemaVersion、roots 或 skills 无效");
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

/** sources 是以 技能的 entry 为键、入口全文为值的 Map。 */
export function renderSkillCatalog(registry, sources) {
	validateCatalogRegistry(registry);
	const lines = [
		"---",
		"title: 正式分发技能目录",
		"owner: release-ai-plugins",
		"source: ai-plugins/{common-tools,dev-skills,low-frequency-skill}/skills/*/SKILL.md",
		"dependencies: SKILL.md metadata.dependencies",
		`generate: ${command} --apply`,
		`check: ${command} --check`,
		"---",
		"",
		"# 正式分发技能目录",
		"",
		"本页由 `release-ai-plugins` 根据三个正式插件组的技能入口 `SKILL.md` 及其必要依赖生成，请勿手改。",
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
