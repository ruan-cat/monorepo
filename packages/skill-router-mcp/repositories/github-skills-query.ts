import { SkillRouterError } from "../runtime/errors.ts";
import { REQUIRED_REGISTRY_ROOTS } from "../services/skill-registry.ts";

export type QueryRequest = (query: string, variables: Record<string, string>) => Promise<unknown>;
export interface SkillFile {
	id: string;
	plugin: string;
	entry: string;
	content: string;
}

export function assertSkillId(id: string) {
	if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || id.length > 128)
		throw new SkillRouterError("INVALID_PATH", "Invalid Skill identifier.");
}

const blob = "type mode object { ... on Blob { text isBinary isTruncated } }";
const rootTree = `object { ... on Tree { entries { name type object { ... on Tree { entries { name ${blob} } } } } } }`;
function buildQuery(single: boolean, pinned: boolean) {
	const fields = REQUIRED_REGISTRY_ROOTS.map((root, i) =>
		single
			? `r${i}:file(path:"${root}") {type} d${i}:file(path:$path${i}) { ${blob} }`
			: `d${i}:file(path:"${root}") { ${rootTree} }`,
	).join("\n");
	const commit = `... on Commit { oid ${fields} }`;
	const source = pinned ? `object(expression:$ref){${commit}}` : `ref(qualifiedName:$ref){target{${commit}}}`;
	const paths = single ? REQUIRED_REGISTRY_ROOTS.map((_, i) => `$path${i}:String!`).join(",") : "";
	return `query GetSkills($owner:String!,$repo:String!,$ref:String!,${paths}) { repository(owner:$owner,name:$repo){${source}} }`;
}

function invalid(): never {
	throw new SkillRouterError("REGISTRY_ENTRY_INVALID", "Incomplete or invalid Skill source.");
}
function record(value: unknown): Record<string, unknown> {
	if (!value || typeof value !== "object" || Array.isArray(value)) invalid();
	return value as Record<string, unknown>;
}
function children(entry: unknown) {
	const entries = record(record(entry).object).entries;
	if (!Array.isArray(entries)) invalid();
	return entries.map(record);
}

export async function querySkills(request: QueryRequest, ref: string, skillId?: string, pin?: string) {
	const single = skillId !== undefined;
	if (single) assertSkillId(skillId);
	if (pin !== undefined && !/^[a-f0-9]{7,40}$/.test(pin))
		throw new SkillRouterError("SOURCE_COMMIT_INVALID", "Expected a commit identifier.");
	const vars: Record<string, string> = { ref: pin ?? (ref.startsWith("refs/") ? ref : "refs/heads/" + ref) };
	if (single)
		REQUIRED_REGISTRY_ROOTS.forEach((root, i) => {
			vars["path" + i] = root + "/" + skillId + "/SKILL.md";
		});
	const data = record(await request(buildQuery(single, pin !== undefined), vars));
	const repository = record(data.repository);
	const commit = record(pin ? repository.object : record(repository.ref).target);
	const sha = commit.oid;
	if (typeof sha !== "string" || !/^[0-9a-f]{40}$/.test(sha) || (pin && !sha.startsWith(pin)))
		throw new SkillRouterError("SOURCE_COMMIT_INVALID", "Source commit could not be verified.");
	const files: SkillFile[] = [];
	const seen = new Set<string>();
	function add(root: string, id: string, value: unknown) {
		const item = record(value);
		if (seen.has(id) || item.type !== "blob" || (item.mode !== 33188 && item.mode !== 33261)) invalid();
		const obj = record(item.object);
		if (obj.isTruncated !== false || obj.isBinary !== false || typeof obj.text !== "string" || !obj.text) invalid();
		seen.add(id);
		files.push({ id, plugin: root.split("/")[1], entry: root + "/" + id + "/SKILL.md", content: obj.text });
	}
	REQUIRED_REGISTRY_ROOTS.forEach((root, i) => {
		const candidate = commit["d" + i];
		if (single) {
			if (record(commit["r" + i]).type !== "tree" || candidate === undefined) invalid();
			if (candidate !== null) add(root, skillId, candidate);
			return;
		}
		for (const dir of children(candidate)) {
			if (dir.type !== "tree") continue;
			if (typeof dir.name !== "string") invalid();
			assertSkillId(dir.name);
			add(
				root,
				dir.name,
				children(dir).find((e) => e.name === "SKILL.md"),
			);
		}
	});
	if (!files.length) {
		if (single) throw new SkillRouterError("SKILL_NOT_FOUND", "The requested Skill was not found.");
		invalid();
	}
	files.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
	return { sourceCommitSha: sha, files };
}
