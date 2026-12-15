import { posix } from "node:path";
import { parse, type AnyNode } from "acorn";
import type { DependencyEdge } from "./dependencies.ts";
import { blockedPath, safePath, skillFiles, skillPath, type Snapshot } from "./discover.ts";
import type { Finding } from "./lifecycle.ts";

function imports(bytes: Buffer) {
	const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
	const nodes: AnyNode[] = [parse(text, { ecmaVersion: "latest", sourceType: "module", locations: true })];
	const references: { line: number; target?: string }[] = [];
	for (const node of nodes) {
		if (
			node.type === "ImportExpression" ||
			node.type === "ImportDeclaration" ||
			node.type === "ExportNamedDeclaration" ||
			node.type === "ExportAllDeclaration"
		) {
			const line = node.loc!.start.line;
			if (node.source?.type === "Literal" && typeof node.source.value === "string") {
				references.push({ line, target: node.source.value });
			} else if (node.type === "ImportExpression") references.push({ line });
		}
		for (const value of Object.values(node)) {
			if (Array.isArray(value)) {
				for (const child of value) if (child?.type) nodes.push(child);
			} else if (value?.type) nodes.push(value);
		}
	}
	return references.sort((a, b) => a.line - b.line);
}

// 以平铺后的技能父目录为边界。先按模块 URL 处理查询与转义，再还原到同一快照内。
function installedPath(directory: string, file: string, target: string) {
	if (!/^\.\.?\//.test(target)) return;
	const raw = target.split(/[?#]/)[0];
	if (/%(?:2f|5c)/i.test(raw)) return;
	try {
		const path = posix.join(directory, posix.dirname(file), decodeURIComponent(raw));
		if (safePath(path)) return path;
	} catch {
		return;
	}
}

const ignored =
	/(?:^|\/)(?:examples?|templates?|fixtures?|__fixtures__|tests?|__tests__|dist|generated)(?:\/|$)|\.(?:min|bundle|test|spec)\.m?js$/i;

export function moduleReferences(
	files: Snapshot,
	root: string,
	names: ReadonlyMap<string, string>,
	required: ReadonlyMap<string, number>,
	scope: "single" | "distribution" | "open",
) {
	const findings: Finding[] = [];
	const edges: DependencyEdge[] = [];
	const directory = root === "." ? "__single__" : posix.basename(root);
	for (const [file, bytes] of [...skillFiles(files, root)].sort(([a], [b]) => a.localeCompare(b))) {
		if (!/^(?:scripts|src)\/.*\.m?js$/.test(file) || ignored.test(file)) continue;
		if (posix.basename(root) === "ruancat-skill-creator" && file === "scripts/skill-check.mjs") continue;
		const source = { kind: "module" as const, path: skillPath(root, file) };
		let references;
		try {
			references = bytes && imports(bytes);
		} catch {
			// 链接、无效 UTF-8 或不支持的语法都不能用执行脚本的方式兜底。
		}
		if (!references) {
			findings.push({
				...source,
				code: "unparsed-module",
				severity: "review",
				reason: "检查脚本是否为可读的 UTF-8 JS 模块，并用隔离的安装契约测试确认引用。",
			});
			continue;
		}
		for (const { line, target } of references) {
			const location = { ...source, line, target };
			if (target === undefined) {
				findings.push({
					...location,
					code: "dynamic-import",
					severity: "review",
					reason: "导入路径由运行时表达式决定，请在隔离的安装布局中验证实际参数和目标。",
				});
				continue;
			}
			if (!/^(?:\.\.?[\\/]|[\\/]|file:|[a-z]:[\\/])/i.test(target)) continue;
			const installed = installedPath(directory, file, target);
			if (!installed) {
				findings.push({ ...location, code: "unsafe-module", severity: "error" });
				continue;
			}
			const [folder, ...rest] = installed.split("/");
			let to = folder === directory ? root : posix.join(posix.dirname(root), folder);
			if (scope === "distribution" && to !== root) {
				// 安装后各插件的技能位于同一层，同插件下的同名目录没有优先权。
				const matches = [...names].filter(([, name]) => name === folder);
				if (matches.length > 1) {
					findings.push({ ...location, code: "ambiguous-dependency", severity: "error" });
					continue;
				}
				if (matches.length === 1) to = matches[0][0];
			}
			const path = skillPath(to, rest.join("/"));
			if ((scope !== "single" || to === root) && (blockedPath(files, path) || files.get(path) === null)) {
				findings.push({ ...location, code: "unsafe-module", severity: "error" });
				continue;
			}
			if (to === root) continue;
			const name = names.get(to);
			if (name) {
				edges.push({ ...source, line, target, from: root, to });
				if (!required.has(name)) {
					findings.push({ ...location, code: "undeclared-dependency", severity: "error", target: name });
				}
			}
			if (!name && scope !== "distribution") {
				findings.push({
					...location,
					code: "unverified-module",
					severity: "review",
					reason: "当前范围不包含目标技能，请在整仓快照或安装布局中检查模块。",
				});
			} else if (!name || !files.has(path)) {
				findings.push({ ...location, code: "missing-module", severity: "error" });
			}
		}
	}
	return { edges, findings };
}
