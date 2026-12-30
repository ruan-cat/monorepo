import { parseDocument } from "yaml";
import type { SkillFile } from "../repositories/github-skills-query.ts";
import { SkillRouterError } from "../runtime/errors.ts";

export interface SkillRegistryEntry {
	id: string;
	plugin: string;
	name: string;
	description: string;
	version: string;
	entry: string;
}

export const REQUIRED_REGISTRY_ROOTS = [
	"ai-plugins/common-tools/skills",
	"ai-plugins/dev-skills/skills",
	"ai-plugins/low-frequency-skill/skills",
] as const;

const text = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

/** Convert only the top-level entry header. Never expose sibling file contents. */
export function parseSkillMetadata(file: SkillFile): SkillRegistryEntry {
	const match = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(file.content);
	const invalid = () => new SkillRouterError("REGISTRY_ENTRY_INVALID", "Invalid Skill frontmatter.");
	if (!match) throw invalid();
	let header: unknown;
	try {
		// The published catalog historically folded both literal and folded description blocks.
		const source = match[1].replace(/^description:[ \t]*\|(?=[+-]?\s*$)/m, "description: >");
		const doc = parseDocument(source, { strict: true, uniqueKeys: true });
		if (doc.errors.length || doc.warnings.length) throw invalid();
		header = doc.toJS({ maxAliasCount: 0 });
	} catch {
		throw invalid();
	}
	const { name, description, metadata } = (header ?? {}) as Record<string, unknown>;
	const version = (metadata as Record<string, unknown> | null)?.version;
	if (name !== file.id || !text(description) || !text(version) || !/^\d+\.\d+\.\d+$/.test(version)) throw invalid();
	return { id: file.id, plugin: file.plugin, entry: file.entry, name, description: description.trim(), version };
}
