import { posix } from "node:path";
import { load } from "js-yaml";
import { isEqual } from "lodash";
import { minimatch } from "minimatch";
import { commonScopes } from "./common-scopes.ts";
import { readScopeSnapshot, relativeScopePath, type ScopeFile } from "./get-default-scope.ts";
import { mergeScopeChoices, readWorkspaceScopes, type ScopesTypeItem } from "./utils.ts";

export interface SkillScopeOptions {
	root?: string;
	registry?: string;
	distributedRoots: string[];
	localRoots: string[];
	testRoots: string[];
	/** 随登记表生成的项目相对路径，不放宽其他业务文件。 */
	relatedFiles?: string[];
	aggregates: { skills: string; plugins: string };
}

export type ResolvedSkillScopeOptions = SkillScopeOptions;

export interface ScopeQueryInput {
	files?: string[];
	staged?: boolean;
}

export interface ScopeQueryResult {
	schemaVersion: 1;
	allowed: string[];
	recommended: string[];
	matchedFiles: Array<
		ScopeFile & {
			source: "skill" | "test" | "registry" | "package" | "glob" | "plugin-release";
			scopes: string[];
		}
	>;
	unmatchedFiles: string[];
	ambiguous: string[];
	diagnostics: string[];
	sources: Record<string, string[]>;
}

function readRegistry(path: string, distributedRoots: string[], text: string | undefined) {
	if (text === undefined) throw new Error(`当前快照缺少 Registry：${path}`);
	const registry = JSON.parse(text);
	if (registry?.schemaVersion !== "1" || !Array.isArray(registry.skills) || !Array.isArray(registry.roots)) {
		throw new Error("Registry 需要 schemaVersion 1、roots 和 skills");
	}
	const roots = new Set(registry.roots.map(relativeScopePath));
	if (roots.size !== distributedRoots.length || distributedRoots.some((dir) => !roots.has(dir))) {
		throw new Error("Registry.roots 与配置的分发根不一致");
	}
	const registered = new Map<string, string>();
	for (const item of registry.skills) {
		const entry = relativeScopePath(item?.entry);
		if (
			typeof item.name !== "string" ||
			!item.name ||
			registered.has(entry) ||
			posix.basename(entry) !== "SKILL.md" ||
			!roots.has(posix.dirname(posix.dirname(entry)))
		) {
			throw new Error(`无效或重复的 Registry 条目：${entry}`);
		}
		registered.set(entry, item.name);
	}
	return registered;
}

const frontmatter = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/u;

function skillName(entry: string, text: string) {
	const yaml = frontmatter.exec(text);
	const metadata = yaml && (load(yaml[1], { filename: entry }) as { name?: string });
	if (typeof metadata?.name !== "string" || !metadata.name || /[\s(),!:/\\]/u.test(metadata.name)) {
		throw new Error(`技能声明缺少有效的 name：${entry}`);
	}
	return metadata.name;
}

function versionOnly(before?: string, after?: string) {
	function parse(text?: string) {
		const header = text && frontmatter.exec(text);
		if (!header) return;
		const fields = load(header[1]) as { metadata?: { version?: string } };
		const version = fields?.metadata?.version;
		if (typeof version !== "string" || !/^\d+\.\d+\.\d+([+-][\w.-]+)?$/.test(version)) return;
		delete fields.metadata!.version;
		return { version, fields, body: text!.slice(header[0].length) };
	}
	const old = parse(before);
	const next = parse(after);
	return old && next && old.version !== next.version && old.body === next.body && isEqual(old.fields, next.fields);
}

/** 显式文件没有 Git 状态码。只有新旧入口除 name 外完全一致且一一对应时才配对。 */
function pairExplicitEntries({ files, documents, previous, moved }: ReturnType<typeof readScopeSnapshot>) {
	const selected = new Map(files.map((file) => [file.path, file]));
	const groups = new Map<string, { added: ScopeFile[]; removed: ScopeFile[] }>();
	for (const file of files) {
		const before = previous.get(file.path);
		const after = documents.get(file.path);
		if (!file.path.endsWith("/SKILL.md") || !!before === !!after) continue;
		const key = (before ?? after)!.replace(/^name:[^\n]+/m, "name:");
		const group = groups.get(key) ?? { added: [], removed: [] };
		(before ? group.removed : group.added).push(file);
		groups.set(key, group);
	}
	for (const { added, removed } of groups.values()) {
		if (added.length !== 1 || removed.length !== 1 || !moved(removed[0].path, added[0].path)) continue;
		const from = posix.dirname(removed[0].path) + "/";
		const to = posix.dirname(added[0].path) + "/";
		// 入口唯一对应后，仅合并清单内具有相同相对后缀且能核实移动的双边路径。
		for (const file of selected.values()) {
			if (!file.path.startsWith(to)) continue;
			const previousPath = from + file.path.slice(to.length);
			if (!selected.has(previousPath) || !moved(previousPath, file.path)) continue;
			file.previousPath = previousPath;
			selected.delete(previousPath);
		}
	}
	return [...selected.values()];
}

function closest<T>(path: string, directories: Map<string, T>) {
	let dir = posix.dirname(path);
	while (dir !== ".") {
		if (directories.has(dir)) return directories.get(dir);
		dir = posix.dirname(dir);
	}
}

function asChoice(value: string) {
	return { name: value, value };
}

/** 一次分析同时产出交互选项、可序列化证据以及本地 commitlint 规则使用的归属。 */
export function analyzeSkillScopes(
	options: ResolvedSkillScopeOptions,
	user: ScopesTypeItem[],
	input: ScopeQueryInput = {},
) {
	options = {
		...options,
		registry: options.registry === undefined ? undefined : relativeScopePath(options.registry),
		distributedRoots: options.distributedRoots.map(relativeScopePath),
		localRoots: options.localRoots.map(relativeScopePath),
		testRoots: options.testRoots.map(relativeScopePath),
	};
	const { registry, distributedRoots } = options;
	const discover = registry === undefined && distributedRoots.length > 0;
	const { skills, plugins } = options.aggregates;
	if (!skills || !plugins || skills === plugins) throw new Error("技能与插件聚合范围必须分别配置");
	const snapshot = readScopeSnapshot(options, input);
	const { documents, previous } = snapshot;
	const files = input.files ? pairExplicitEntries(snapshot) : snapshot.files;
	const related = new Set((options.relatedFiles ?? []).map(relativeScopePath));
	if (registry !== undefined) related.add(registry);
	const registered =
		registry === undefined
			? new Map<string, string>()
			: readRegistry(registry, distributedRoots, documents.get(registry));
	const packages = readWorkspaceScopes(documents);
	const diagnostics: string[] = [];
	const directories = new Map<string, string>();
	const distributedEntries = new Map<string, string>();
	const groups = {
		distributed: [] as ScopesTypeItem[],
		registry: [] as ScopesTypeItem[],
		local: [] as ScopesTypeItem[],
		unregistered: [] as ScopesTypeItem[],
		head: [] as ScopesTypeItem[],
	};
	for (const [entry, text] of documents) {
		if (posix.basename(entry) !== "SKILL.md") continue;
		const dir = posix.dirname(entry);
		const directory = posix.basename(dir);
		const local = options.localRoots.includes(posix.dirname(dir));
		const registeredName = registered.get(entry);
		const distributed = discover && distributedRoots.includes(posix.dirname(dir));
		if (!distributed && !local && !registeredName && !input.staged) {
			const owners = [dir, ...options.testRoots.map((root) => root + "/" + directory)];
			if (!files.some((file) => owners.some((owner) => file.path.startsWith(owner + "/")))) continue;
		}
		const name = skillName(entry, text);
		// 与 skill-check 的当前入口约束一致，删除的旧声明仍从 HEAD 按历史原名核实。
		if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || name !== directory) {
			throw new Error(`${entry} 的 name 必须由小写字母、数字及单个短横线分段组成，并与目录 ${directory} 一致`);
		}
		if (distributed) {
			const existing = distributedEntries.get(name);
			if (existing) throw new Error(`重复的分发技能 ${name}：${existing}、${entry}`);
			distributedEntries.set(name, entry);
			groups.distributed.push(asChoice(name));
		} else if (local) {
			groups.local.push(asChoice(name));
		} else if (registeredName === name) {
			groups.registry.push(asChoice(name));
		} else {
			diagnostics.push(`Registry 尚未登记 ${name}：${entry}`);
			groups.unregistered.push(asChoice(name));
		}
		directories.set(dir, name);
	}
	for (const [entry, name] of registered) {
		if (!documents.has(entry)) diagnostics.push(`Registry 的 ${name} 在当前快照中缺少入口：${entry}`);
	}
	for (const [entry, text] of previous) {
		if (documents.has(entry)) continue;
		const name = skillName(entry, text);
		groups.head.push(asChoice(name));
		directories.set(posix.dirname(entry), name);
	}
	const tests = new Map<string, string>();
	for (const name of directories.values()) {
		for (const root of options.testRoots) tests.set(root + "/" + name, name);
	}
	const { choices, allowed, sources } = mergeScopeChoices({
		user,
		package: [...packages.values()],
		common: commonScopes.map(({ code, desc, value }) => ({ name: `${code} | ${desc}`, value })),
		...groups,
		aggregate: [skills, plugins].map(asChoice),
	});
	const result: ScopeQueryResult = {
		schemaVersion: 1,
		allowed,
		recommended: [],
		matchedFiles: [],
		unmatchedFiles: [],
		ambiguous: [],
		diagnostics,
		sources,
	};
	const recommended = new Set<string>();
	const subjects = new Set<string>();
	const pluginDirs = options.distributedRoots.map((dir) =>
		posix.dirname(dir) === "." ? "" : posix.dirname(dir) + "/",
	);
	const pluginOwner = (path: string) =>
		pluginDirs.find(
			(prefix) =>
				path.startsWith(prefix) &&
				/^(?:\.(?:claude|cursor|codex)-plugin\/plugin\.json|CHANGELOG\.md)$/.test(path.slice(prefix.length)),
		);
	const pluginArtifact = (path: string) =>
		pluginOwner(path) !== undefined ||
		/^(?:\.(?:claude|cursor)-plugin|\.agents\/plugins)\/marketplace\.json$/.test(path);
	const packageArtifact = (path: string) =>
		["package.json", "CHANGELOG.md", "pnpm-lock.yaml"].includes(path) ||
		/^\.changeset\/[^/]+\.md$/.test(path) ||
		(packages.has(posix.dirname(path)) && ["package.json", "CHANGELOG.md"].includes(posix.basename(path)));

	for (const file of files) {
		const { path, previousPath } = file;
		function match(source: ScopeQueryResult["matchedFiles"][number]["source"], scopes: string[]) {
			result.matchedFiles.push({ ...file, source, scopes });
			for (const scope of scopes) recommended.add(scope);
		}
		const skill = closest(path, directories);
		const test = closest(path, tests);
		const old = previousPath && (closest(previousPath, directories) ?? closest(previousPath, tests));
		const name = skill ?? test ?? old;
		if (name) {
			match(test && !skill ? "test" : "skill", [name]);
			subjects.add(name);
		} else if (related.has(path)) {
			match("registry", []);
		} else if (pluginArtifact(path)) {
			match("plugin-release", [plugins]);
		} else if ([...options.distributedRoots, ...options.localRoots].some((dir) => path.startsWith(dir + "/"))) {
			diagnostics.push(`缺少可核实的技能声明：${path}`);
			result.unmatchedFiles.push(path);
		} else {
			const pkg = closest(path, packages);
			const globs = commonScopes.filter((item) => item.glob?.some((pattern) => minimatch(path, pattern)));
			if (pkg) match("package", [pkg.value!]);
			else if (globs.length)
				match(
					"glob",
					globs.map((item) => item.value),
				);
			else result.unmatchedFiles.push(path);
		}
	}
	result.recommended = [...recommended];
	const mixed =
		result.unmatchedFiles.length > 0 ||
		result.matchedFiles.some((item) => !["skill", "test", "registry", "plugin-release"].includes(item.source));
	if (subjects.size > 1 || (subjects.size && mixed)) result.ambiguous.push("涉及多个变更主体，请按内容复核分组");
	const paths = files.flatMap((file) => (file.previousPath ? [file.previousPath, file.path] : [file.path]));
	const released = new Set(paths.map(pluginOwner).filter((prefix) => prefix !== undefined));
	const pluginRelease =
		released.size > 0 &&
		paths.every(
			(path) =>
				pluginArtifact(path) ||
				related.has(path) ||
				(options.distributedRoots.some((dir, index) => released.has(pluginDirs[index]) && path.startsWith(dir + "/")) &&
					path.endsWith("/SKILL.md") &&
					versionOnly(previous.get(path), documents.get(path))),
		);
	return {
		result,
		choices,
		subjects,
		mixed,
		empty: files.length === 0,
		pluginRelease,
		packageRelease: paths.every(packageArtifact) && paths.some((path) => posix.basename(path) === "package.json"),
	};
}
