import { posix } from "node:path";
import { isScalar, LineCounter, parseDocument } from "yaml";
import { distributionRoot, parseEntry, record, registryPath, safePath, skillPath, type Snapshot } from "./discover.ts";
import type { Finding } from "./lifecycle.ts";
import { moduleReferences } from "./references.ts";
import { parseQuestions } from "./validate.ts";

export interface DependencyEdge {
	from: string;
	to: string;
	kind: "required" | "module";
	path: string;
	line: number;
	target: string;
}

export interface DependencyAnalysis {
	edges: DependencyEdge[];
	findings: Map<string, Finding[]>;
	registryFindings: Finding[];
	registered: Map<string, string>;
}

// 清单只能证明已发现入口的归属，不用里面的路径读取任何额外内容。
function checkRegistry(files: Snapshot, names: Map<string, string>, result: DependencyAnalysis) {
	const bytes = files.get(registryPath);
	const catalog = bytes && parseQuestions(bytes);
	const invalid = (target?: string) =>
		result.registryFindings.push({
			code: "invalid-registry",
			severity: "incomplete",
			path: registryPath,
			kind: "registry",
			target,
			reason: "核对当前快照的分发清单、技能名称和入口路径。",
		});
	if (
		!record(catalog) ||
		catalog.schemaVersion !== "1" ||
		!Array.isArray(catalog.roots) ||
		!Array.isArray(catalog.skills)
	) {
		invalid();
		return;
	}
	const roots = new Set(catalog.roots);
	if (
		!roots.size ||
		roots.size !== catalog.roots.length ||
		[...roots].some((path) => typeof path !== "string" || !safePath(path) || !/^ai-plugins\/[^/]+\/skills$/.test(path))
	) {
		invalid();
		return;
	}
	const mismatches = new Set<string>();
	for (const item of catalog.skills) {
		if (!record(item) || typeof item.entry !== "string") {
			invalid();
			continue;
		}
		const root = posix.dirname(item.entry);
		if (
			!roots.has(posix.dirname(root)) ||
			!safePath(item.entry) ||
			item.entry !== skillPath(root, "SKILL.md") ||
			item.name !== posix.basename(root) ||
			names.get(root) !== item.name ||
			result.registered.has(root)
		) {
			mismatches.add(item.entry);
		} else result.registered.set(root, item.name);
	}
	for (const root of names.keys()) {
		if (root.startsWith("ai-plugins/") && !result.registered.has(root)) mismatches.add(skillPath(root, "SKILL.md"));
	}
	for (const target of [...mismatches].sort()) invalid(target);
}

function declarations(bytes: Buffer, value: string): Map<string, number> {
	const text = new TextDecoder().decode(bytes).replaceAll("\r\n", "\n");
	const yaml = text.slice(4, text.indexOf("\n---", 4));
	const lineCounter = new LineCounter();
	const field = parseDocument(yaml, { lineCounter }).getIn(["metadata", "dependencies"], true);
	const offset = isScalar(field) ? (field.range?.[0] ?? 0) : 0;
	const required = new Map<string, number>();
	let cursor = offset;
	for (const token of value.split(/\s+/)) {
		if (!token) continue;
		const index = yaml.indexOf(token, cursor);
		if (index >= 0) cursor = index + token.length;
		// 外部 URL 不参与技能名解析，也不发起请求。
		if (/^https?:\/\//i.test(token) || required.has(token)) continue;
		required.set(token, lineCounter.linePos(index < 0 ? offset : index).line + 1);
	}
	return required;
}

/** 每个版本独立分析。历史边可用于追溯调用方，不能证明当前目标仍存在。 */
export function analyzeDependencies(
	files: Snapshot,
	roots: readonly string[],
	single?: string,
	scope: "open" | "distribution" | "incomplete" = "open",
): DependencyAnalysis {
	const result: DependencyAnalysis = { edges: [], findings: new Map(), registryFindings: [], registered: new Map() };
	const names = new Map<string, string>();
	const entries = new Map<string, Record<string, unknown>>();
	for (const root of roots) {
		const bytes = files.get(skillPath(root, "SKILL.md"));
		const header = bytes && parseEntry(bytes)?.header;
		if (!header || typeof header.name !== "string") continue;
		names.set(root, header.name);
		entries.set(root, header);
	}
	if (!single && files.has(registryPath)) checkRegistry(files, names, result);
	if (!single && scope === "distribution") {
		for (const [root, name] of names) {
			if (distributionRoot(root)) result.registered.set(root, name);
		}
	}

	for (const root of roots) {
		const path = skillPath(root, "SKILL.md");
		const metadata = entries.get(root)?.metadata;
		const value = record(metadata) ? metadata.dependencies : undefined;
		const required = typeof value === "string" ? declarations(files.get(path)!, value) : new Map<string, number>();
		const findings: Finding[] = [];
		if (value !== undefined && typeof value !== "string") {
			findings.push({
				code: "invalid-dependencies",
				severity: "review",
				kind: "required",
				path,
				reason: "核对 metadata.dependencies 是否为按空白分隔的字符串。",
			});
		}
		const distributed = root.startsWith("ai-plugins/");
		const closed = scope !== "incomplete" && result.registered.has(root);
		const providers = closed ? result.registered : names;
		for (const [target, line] of required) {
			const matches = [...providers].filter(
				([to, name]) => name === target && (!distributed || to.startsWith("ai-plugins/")),
			);
			const source = { kind: "required" as const, path, line, target };
			if (!single && matches.length === 1) {
				result.edges.push({ ...source, from: root, to: matches[0][0] });
			} else {
				findings.push({
					...source,
					code: closed ? (matches.length ? "ambiguous-dependency" : "missing-dependency") : "unverified-dependency",
					severity: closed ? "error" : "review",
					reason: closed ? "核对分发技能名称是否存在且唯一。" : "在整仓快照或实际安装目录中核对依赖技能。",
				});
			}
		}
		const modules = moduleReferences(
			files,
			root,
			providers,
			required,
			single ? "single" : closed ? "distribution" : "open",
		);
		result.edges.push(...modules.edges);
		findings.push(...modules.findings);
		if (findings.length) result.findings.set(root, findings);
	}
	return result;
}
