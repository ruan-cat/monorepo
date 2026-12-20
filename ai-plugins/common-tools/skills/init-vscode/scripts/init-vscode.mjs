import { randomUUID } from "node:crypto";
import { linkSync, lstatSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { createScanner, getNodeValue, parseTree, printParseErrorCode, SyntaxKind } from "./jsonc-parser.mjs";

const oldExtension = "Gruntfuggly.todo-tree";
const oldId = oldExtension.toLowerCase();
const legacyPrefix = "todo-tree.";
const currentPrefix = "better-todo-tree.";
const nestingKey = "explorer.fileNesting.patterns";
const watchKey = "typescript.tsserver.watchOptions";
const memoryKey = "typescript.tsserver.maxTsServerMemory";
const policyKeys = new Set([
	"files.eol",
	"vue.server.includeLanguages",
	"search.indexing.maxFileSize",
	"typescript.disableAutomaticTypeAcquisition",
	"typescript.tsdk",
]);
const labels = [".vscode/settings.json", ".vscode/extensions.json"];
const oxfmtBinary = "./node_modules/oxfmt/bin/oxfmt";
const oxfmtSaveDefaults = {
	"editor.defaultFormatter": "oxc.oxc-vscode",
	"editor.formatOnSave": true,
	"editor.formatOnSaveMode": "file",
	"oxc.enable.oxfmt": true,
	"oxc.enable.oxlint": false,
	"prettier.enable": false,
};
const rumdlSaveDefaults = {
	"rumdl.enable": true,
	"rumdl.lint.run": "onSave",
	"rumdl.fixOnSave": false,
};
const oxfmtLanguages = ["markdown", "skill"];

class Blocked extends Error {}

function parseDocument(source, name) {
	const errors = [];
	const root = parseTree(source.replace(/^\uFEFF/, " "), errors, {
		allowTrailingComma: true,
	});
	if (errors.length || root?.type !== "object") {
		const error = errors[0];
		throw new Blocked(
			error
				? `${name}: JSONC ${printParseErrorCode(error.error)} (offset ${error.offset})`
				: `${name}: 须包含 JSONC 对象。`,
		);
	}
	function checkKeys(node) {
		if (node.type === "object") {
			const keys = new Set();
			for (const [key, value] of node.children.map((property) => property.children)) {
				if (keys.has(key.value)) throw new Blocked(`${name}: 重复键（offset ${key.offset}）。`);
				keys.add(key.value);
				checkKeys(value);
			}
		}
		if (node.type === "array") node.children.forEach(checkKeys);
	}
	checkKeys(root);
	return root;
}

function childAt(root, path) {
	let node = root;
	for (const key of path) {
		node = node?.children?.find((property) => property.type === "property" && property.children[0].value === key)
			?.children[1];
	}
	return node;
}

function edit(source, offset, length, content) {
	return source.slice(0, offset) + content + source.slice(offset + length);
}

function tokenOffsets(source, start, end, visit) {
	const scanner = createScanner(source.slice(start, end));
	for (let token = scanner.scan(); token !== SyntaxKind.EOF; token = scanner.scan()) {
		visit(token, start + scanner.getTokenOffset(), scanner.getTokenLength());
	}
}

function removeChild(source, parent, index) {
	const node = parent.children[index];
	const end = node.offset + node.length;
	const next = parent.children[index + 1];
	const previous = parent.children[index - 1];
	const ranges = [];
	let followingComma;
	tokenOffsets(source, end, next?.offset ?? parent.offset + parent.length - 1, (kind, offset) => {
		if (kind === SyntaxKind.CommaToken) followingComma = offset;
	});
	if (followingComma !== undefined) {
		ranges.push([followingComma, 1]);
	} else if (previous) {
		tokenOffsets(source, previous.offset + previous.length, node.offset, (kind, offset) => {
			if (kind === SyntaxKind.CommaToken) ranges.push([offset, 1]);
		});
	}
	let endOfRange = node.offset;
	tokenOffsets(source, node.offset, end, (kind, offset, length) => {
		if (kind === SyntaxKind.LineCommentTrivia || kind === SyntaxKind.BlockCommentTrivia) {
			ranges.push([endOfRange, offset - endOfRange]);
			endOfRange = offset + length;
			if (kind === SyntaxKind.LineCommentTrivia) {
				// Keep the line break that terminates an embedded line comment.
				endOfRange += source.slice(endOfRange).match(/^(?:\r\n|\n|\r)/)?.[0].length ?? 0;
			}
		}
	});
	ranges.push([endOfRange, end - endOfRange]);
	for (const [offset, length] of ranges.sort(([a], [b]) => b - a)) {
		source = edit(source, offset, length, "");
	}
	return source;
}

function addChildren(source, parent, items) {
	if (items.length === 0) return source;
	const eol = source.includes("\r\n") ? "\r\n" : "\n";
	const indent = source.match(/(?:^|\n)([\t ]+)["\w\[{]/)?.[1] ?? "  ";
	const parentIndent = source.slice(source.lastIndexOf("\n", parent.offset - 1) + 1, parent.offset).match(/^[\t ]*/)[0];
	const childIndent = parentIndent + indent;
	const values = items.map((value) => value.replaceAll("\n", eol + childIndent));
	const last = parent.children.at(-1);
	const close = parent.offset + parent.length - 1;
	const lineStart = source.lastIndexOf("\n", close - 1) + 1;
	const ownLine = lineStart > parent.offset && /^[\t ]*$/.test(source.slice(lineStart, close));
	const offset = ownLine ? lineStart : close;
	let comma;
	if (last) {
		tokenOffsets(source, last.offset + last.length, close, (kind, offset) => {
			if (kind === SyntaxKind.CommaToken) comma = offset;
		});
	}
	source = edit(
		source,
		offset,
		0,
		(ownLine ? "" : eol) + childIndent + values.join("," + eol + childIndent) + eol + (ownLine ? "" : parentIndent),
	);
	if (last && comma === undefined) source = edit(source, last.offset + last.length, 0, ",");
	return source;
}

function format(value, source) {
	const indent = source.match(/(?:^|\n)([\t ]+)["\w\[{]/)?.[1] ?? "  ";
	return Array.isArray(value) && value.every((item) => typeof item === "string")
		? JSON.stringify(value)
		: JSON.stringify(value, null, indent);
}

function setProperty(source, parent, key, value) {
	const current = childAt(parent, [key]);
	if (!current) {
		return addChildren(source, parent, [JSON.stringify(key) + ": " + format(value, source)]);
	}
	if (isDeepStrictEqual(getNodeValue(current), value)) return source;
	const currentLine = source.lastIndexOf("\n", current.offset - 1) + 1;
	const indent = source.slice(currentLine, current.offset).match(/^[\t ]*/)[0];
	const eol = source.includes("\r\n") ? "\r\n" : "\n";
	const comments = [];
	tokenOffsets(source, current.offset, current.offset + current.length, (kind, offset, length) => {
		if (kind === SyntaxKind.LineCommentTrivia || kind === SyntaxKind.BlockCommentTrivia) {
			comments.push(source.slice(offset, offset + length));
		}
	});
	const next = format(value, source).replaceAll("\n", eol + indent);
	return edit(source, current.offset, current.length, [...comments, next].join(eol + indent));
}

function mergeArray(
	source,
	getParent,
	path,
	defaults,
	{ exclude = () => false, id = (value) => JSON.stringify(value) } = {},
) {
	let parent = childAt(getParent(source), path);
	if (!parent) {
		return setProperty(
			source,
			getParent(source),
			path[0],
			defaults.filter((item) => !exclude(item)),
		);
	}
	const ids = new Set();
	const removals = [];
	for (const [index, node] of parent.children.entries()) {
		const value = getNodeValue(node);
		const key = id(value);
		if (exclude(value) || ids.has(key)) removals.push(index);
		else ids.add(key);
	}
	for (const index of removals.reverse()) {
		parent = childAt(getParent(source), path);
		source = removeChild(source, parent, index);
	}
	const additions = [];
	for (const value of defaults) {
		const key = id(value);
		if (exclude(value) || ids.has(key)) continue;
		ids.add(key);
		additions.push(format(value, source));
	}
	return addChildren(source, childAt(getParent(source), path), additions);
}

function fillSettings(source, defaults, name, warnings) {
	const getRoot = (source) => parseDocument(source, name);
	const nesting = childAt(getRoot(source), [nestingKey]);
	if (nesting?.type === "object") {
		const previousIndex = nesting.children.findIndex(
			({ children: [key, value] }) => key.value === "CLAUDE.md" && value.value === "GEMINI.md,AGENTS.md",
		);
		if (previousIndex !== -1) source = removeChild(source, nesting, previousIndex);
		const agents = childAt(nesting, ["AGENTS.md"]);
		if (agents && agents.value !== childAt(defaults, [nestingKey, "AGENTS.md"]).value) {
			warnings.push("保留用户自定义的 AGENTS.md 文件嵌套规则。");
		}
	}

	const vue = childAt(getRoot(source), ["vue.server.includeLanguages"]);
	if (vue?.type === "array") {
		// Keep disabled language entries and comments while enforcing the active policy.
		source = mergeArray(source, getRoot, ["vue.server.includeLanguages"], ["vue"], {
			exclude: (item) => item !== "vue",
		});
	}

	function mergeObject(template, path = []) {
		for (const {
			children: [keyNode, defaultNode],
		} of template.children) {
			const key = keyNode.value;
			const root = getRoot(source);
			const parent = childAt(root, path);
			const existing = childAt(parent, [key]);
			const value = getNodeValue(defaultNode);
			// 旧模板只有 lychee.toml。追加格式化配置时保留用户的顺序、通配符和原有间距。
			if (path[0] === nestingKey && key === "package.json" && existing?.type === "string") {
				const children = existing.value.split(",").map((item) => item.trim());
				const missing = value.split(",").filter((item) => !children.includes(item));
				if (missing.length) {
					const prefix = existing.value.trim() ? existing.value.replace(/,\s*$/, "") + "," : "";
					source = setProperty(source, parent, key, prefix + missing.join(","));
				}
				continue;
			}
			const setting = path[0] ?? key;
			const enforce =
				(path.length === 0 && policyKeys.has(key)) ||
				path[0] === watchKey ||
				(key === watchKey && existing?.type !== "object") ||
				(key === memoryKey && !(typeof existing?.value === "number" && existing.value >= value));
			if (!existing || enforce) {
				source = setProperty(source, parent, key, value);
			} else if (existing.type === "object" && defaultNode.type === "object") {
				mergeObject(defaultNode, [...path, key]);
			} else if (existing.type === "array" && defaultNode.type === "array") {
				source = mergeArray(source, getRoot, [...path, key], value);
			} else if (
				defaultNode.type === "object" &&
				[nestingKey, "files.exclude", "files.watcherExclude", "search.exclude"].includes(setting)
			) {
				throw new Blocked(`${name}: ${setting} 须为对象，请先检查该设置。`);
			}
		}
	}
	mergeObject(defaults);
	return source;
}

function readPackageJson(root) {
	const snapshot = readSnapshot(join(root, "package.json"));
	if (!snapshot) return undefined;
	try {
		return JSON.parse(snapshot.source);
	} catch {
		return undefined;
	}
}

function detectVitePlus(root) {
	const pkg = readPackageJson(root);
	if (pkg) {
		for (const bag of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
			if (pkg[bag]?.["vite-plus"] || pkg[bag]?.["@voidzero-dev/vite-plus"]) return true;
		}
		const scripts = Object.values(pkg.scripts ?? {}).join("\n");
		if (/\bvp(?:\.cmd)?\s+fmt\b/.test(scripts) || /\bvite-plus\b/.test(scripts)) return true;
	}
	return Boolean(
		lstat(join(root, "node_modules/vite-plus")) ||
		lstat(join(root, "node_modules/.bin/vp")) ||
		lstat(join(root, "node_modules/.bin/vp.cmd")),
	);
}

function usesWorkspaceVariable(value) {
	return (
		typeof value === "string" &&
		/^\$\{workspace(?:Folder|Root)\}\/node_modules\/(?:oxfmt\/bin\/oxfmt|\.bin\/oxfmt(?:\.cmd)?)$/.test(
			value.replaceAll("\\", "/"),
		)
	);
}

function fillMissing(source, name, key, value) {
	const root = parseDocument(source, name);
	return childAt(root, [key]) ? source : setProperty(source, root, key, value);
}

const knownSaveActions = ["source.fixAll.eslint", "source.organizeImports"];
const knownSaveActionSet = new Set(["source.fixAll.rumdl", ...knownSaveActions]);
const codeActionEnums = new Set(["explicit", "always", "never", true, false]);

function parseUserSettings(source) {
	const errors = [];
	const root = parseTree(source.replace(/^\uFEFF/, " "), errors, {
		allowTrailingComma: true,
	});
	if (errors.length || root?.type !== "object") throw new Error();
	let actions;
	for (const property of root.children ?? []) {
		const key = property.children?.[0];
		if (key?.value !== "editor.codeActionsOnSave") continue;
		if (actions) throw new Error();
		actions = property.children[1];
	}
	if (actions) {
		if (actions.type !== "object") throw new Error();
		const keys = new Set();
		for (const property of actions.children ?? []) {
			const key = property.children?.[0]?.value;
			if (keys.has(key)) throw new Error();
			keys.add(key);
		}
	}
	return actions ? { "editor.codeActionsOnSave": getNodeValue(actions) } : {};
}

function readUserSettings(explicit, warnings) {
	if (!explicit) {
		warnings.push("未指定 --user-settings，保存动作继承待核对。");
		return { pending: true, value: undefined };
	}
	let snapshot;
	try {
		snapshot = readSnapshot(resolve(explicit));
	} catch {
		warnings.push("指定的用户级设置无法安全读取，保存动作继承待核对。");
		return { pending: true, value: undefined };
	}
	if (!snapshot) {
		warnings.push("指定的用户级设置不存在，保存动作继承待核对。");
		return { pending: true, value: undefined };
	}
	try {
		return { pending: false, value: parseUserSettings(snapshot.source) };
	} catch {
		warnings.push("指定的用户级设置无法解析，保存动作继承待核对。");
		return { pending: true, value: undefined };
	}
}

function actionMap(settings) {
	const actions = settings?.["editor.codeActionsOnSave"];
	return actions && typeof actions === "object" && !Array.isArray(actions) ? actions : {};
}

function publicEnum(value) {
	if (value === undefined || value === null) return null;
	return codeActionEnums.has(value) ? value : "pending";
}

function publicLabel(value) {
	if (value === "pending") return "待核";
	return value ?? "缺项";
}

function inspectFinish({ after, user, usesOxfmt, usesRumdl, nestingOnly, warnings }) {
	if (!usesOxfmt || nestingOnly) return undefined;
	const workspaceActions = actionMap(after);
	const inheritedActions = user.pending ? {} : actionMap(user.value);
	const actionKeys = [...new Set([...Object.keys(workspaceActions), ...Object.keys(inheritedActions)])];
	const extraActions = knownSaveActions.filter(
		(key) => Object.hasOwn(workspaceActions, key) || Object.hasOwn(inheritedActions, key),
	);
	const unknownActionCount = actionKeys.filter((key) => !knownSaveActionSet.has(key)).length;
	if (extraActions.length) {
		warnings.push(`保留额外保存动作：${extraActions.join("、")}。`);
	}
	if (unknownActionCount) {
		warnings.push(`另有 ${unknownActionCount} 个未知保存动作已保留，键名不输出。`);
	}
	if (Object.hasOwn(after, "eslint.enable") || Object.hasOwn(workspaceActions, "source.fixAll.eslint")) {
		warnings.push("保留工作区已有的 ESLint 设置，普通 apply 不删除业务 lint。");
	}
	if (
		Object.hasOwn(workspaceActions, "source.organizeImports") ||
		Object.hasOwn(inheritedActions, "source.organizeImports")
	) {
		warnings.push("保留用户导入偏好，不改全局 organizeImports。");
	}
	const workspaceRumdl = publicEnum(workspaceActions["source.fixAll.rumdl"]);
	const inheritedRumdl = user.pending ? "pending" : publicEnum(inheritedActions["source.fixAll.rumdl"]);
	if (usesRumdl) {
		const rumdlPending = workspaceRumdl === "pending" || inheritedRumdl === "pending";
		warnings.push(
			rumdlPending
				? `source.fixAll.rumdl 继承待核对：工作区 ${publicLabel(workspaceRumdl)}，用户级 ${publicLabel(inheritedRumdl)}，统一目标 explicit。`
				: `已核对 source.fixAll.rumdl 继承：工作区 ${publicLabel(workspaceRumdl)}，用户级 ${publicLabel(inheritedRumdl)}，统一目标 explicit。`,
		);
		if (
			Object.hasOwn(workspaceActions, "source.fixAll.rumdl") &&
			workspaceActions["source.fixAll.rumdl"] !== "explicit"
		) {
			warnings.push("工作区已有自定义 source.fixAll.rumdl，普通 apply 保持该值。");
		}
	}
	const organizeImports = Object.hasOwn(workspaceActions, "source.organizeImports")
		? publicEnum(workspaceActions["source.organizeImports"])
		: Object.hasOwn(inheritedActions, "source.organizeImports")
			? publicEnum(inheritedActions["source.organizeImports"])
			: null;
	return {
		rumdlSaveTarget: usesRumdl ? "explicit" : null,
		workspaceRumdl,
		inheritedRumdl,
		extraActions,
		unknownActionCount,
		preserved: {
			eslintEnable: Object.hasOwn(after, "eslint.enable")
				? after["eslint.enable"] === true || after["eslint.enable"] === false
					? after["eslint.enable"]
					: "pending"
				: null,
			organizeImports,
		},
		globalUntouched: true,
		userSettings: user.pending ? "pending" : "read",
	};
}

function applyOxfmtBranch(source, name, { usesOxfmt, usesRumdl, vitePlus, warnings }) {
	if (!usesOxfmt) return source;
	for (const [key, value] of Object.entries(oxfmtSaveDefaults)) {
		source = fillMissing(source, name, key, value);
	}
	for (const language of oxfmtLanguages) {
		const key = `[${language}]`;
		const root = parseDocument(source, name);
		const existing = childAt(root, [key]);
		if (!existing) {
			source = setProperty(source, root, key, { "editor.defaultFormatter": "oxc.oxc-vscode" });
			continue;
		}
		if (existing.type !== "object") {
			warnings.push(`${key}: 已有非对象值，保留用户自定义。`);
			continue;
		}
		if (!childAt(existing, ["editor.defaultFormatter"])) {
			source = setProperty(source, existing, "editor.defaultFormatter", "oxc.oxc-vscode");
		}
	}
	if (usesRumdl) {
		for (const [key, value] of Object.entries(rumdlSaveDefaults)) {
			source = fillMissing(source, name, key, value);
		}
		const root = parseDocument(source, name);
		const actions = childAt(root, ["editor.codeActionsOnSave"]);
		if (!actions) {
			source = setProperty(source, root, "editor.codeActionsOnSave", { "source.fixAll.rumdl": "explicit" });
		} else if (actions.type === "object" && !childAt(actions, ["source.fixAll.rumdl"])) {
			source = setProperty(source, actions, "source.fixAll.rumdl", "explicit");
		} else if (actions.type !== "object") {
			warnings.push("editor.codeActionsOnSave: 已有非对象值，保留用户自定义。");
		}
	}
	if (vitePlus) {
		const root = parseDocument(source, name);
		const existing = childAt(root, ["oxc.path.oxfmt"]);
		if (!existing) {
			source = setProperty(source, root, "oxc.path.oxfmt", oxfmtBinary);
			warnings.push("检测到 Vite+，已将 oxc.path.oxfmt 指向项目 ./node_modules/oxfmt/bin/oxfmt。");
		} else if (usesWorkspaceVariable(getNodeValue(existing))) {
			source = setProperty(source, root, "oxc.path.oxfmt", oxfmtBinary);
			warnings.push("oxc.path.oxfmt 的工作区变量写法会回退，已改为项目相对路径 ./node_modules/oxfmt/bin/oxfmt。");
		}
	}
	return source;
}

function inspectMigration(settings, extensions, directory, keepLegacy, warnings) {
	const entries = settings.children.map(({ children: [key, value] }) => [key.value, value]);
	const legacy = entries.filter(([key]) => key.startsWith(legacyPrefix));
	const current = entries.filter(([key]) => key.startsWith(currentPrefix));
	const oldRecommended = childAt(extensions, ["recommendations"])?.children?.some(
		(node) => typeof node.value === "string" && node.value.toLowerCase() === oldId,
	);
	const migrations = [];
	const manual = [];
	for (const [key, value] of [...legacy, ...current]) {
		if (key.endsWith(".subTagRegex") && !keepLegacy) {
			try {
				if (value.type !== "string") throw new Error();
				new RegExp(value.value);
			} catch {
				throw new Blocked(`${key}: subTagRegex 无效，修复后再迁移。`);
			}
		}
		if (key.endsWith(".customHighlight")) warnings.push(`${key}: 自定义高亮需要 GUI 验收。`);
		if (key.endsWith(".regex") && typeof value.value === "string" && /\\[nr]|[\n\r]/.test(value.value)) {
			warnings.push(`${key}: 多行正则需要运行时验收。`);
		}
		if (/ripgrep/i.test(key)) {
			const configured = typeof value.value === "string" && value.value.length > 0;
			if (configured) {
				const internal = /resources[\\/]app[\\/]node_modules|@vscode[\\/]ripgrep/i.test(value.value);
				manual.push(`${key}: ${internal ? "VS Code 私有 ripgrep 路径" : "自定义 ripgrep 路径"}，请人工核对 resolver。`);
			}
			if (configured) continue;
		}
		if (!key.startsWith(legacyPrefix) || keepLegacy) continue;
		const replacement = currentPrefix + key.slice(legacyPrefix.length);
		const existing = childAt(settings, [replacement]);
		if (existing && !isDeepStrictEqual(getNodeValue(existing), getNodeValue(value))) {
			manual.push(`${key}: 与 ${replacement} 冲突，需要人工决定取值。`);
		} else {
			migrations.push({ key, replacement, duplicate: Boolean(existing) });
		}
	}
	if (oldRecommended || legacy.length || current.length) {
		for (const file of ["keybindings.json", "tasks.json", "launch.json"]) {
			const path = join(directory, file);
			const snapshot = readSnapshot(path);
			if (!snapshot) continue;
			const errors = [];
			const root = parseTree(snapshot.source.replace(/^\uFEFF/, " "), errors, {
				allowTrailingComma: true,
			});
			if (errors.length) {
				warnings.push(`.vscode/${file}: JSONC 无法解析，需要人工核对旧命令引用。`);
			} else if (referencesLegacyCommand(root)) {
				warnings.push(`.vscode/${file}: 检测到活动旧命令引用，需要人工核对命令或 alias。`);
			}
		}
		warnings.push("VS Code 扩展安装、Extension Host 日志、已跟踪 UTF-16 文件及 GUI 行为需要人工验收。");
	}
	if (keepLegacy) warnings.push("保留旧扩展配置。若新旧扩展同时推荐，需要验收兼容性，替换尚未完成。");
	return { migrations, manual, oldRecommended };
}

function referencesLegacyCommand(node) {
	if (node?.type === "property") {
		const [key, value] = node.children;
		if (key.value === "command" && value.type === "string" && value.value.startsWith(legacyPrefix)) return true;
	}
	return node?.children?.some(referencesLegacyCommand) ?? false;
}

function lstat(path) {
	try {
		return lstatSync(path, { bigint: true });
	} catch (error) {
		if (error.code === "ENOENT") return undefined;
		throw error;
	}
}

function directoryStat(path) {
	const state = lstat(path);
	if (state && !state.isDirectory()) throw new Blocked(`${path}: 须为普通目录，拒绝符号链接。`);
	return state;
}

function checkTargetPath(path) {
	const parent = dirname(path);
	if (parent !== path) checkTargetPath(parent);
	if (!directoryStat(path)) throw new Blocked(`${path}: 目标目录不存在。`);
}

function sameIdentity(left, right) {
	return left?.ino === right?.ino && left?.dev === right?.dev;
}

function sameSnapshot(left, right) {
	return (
		sameIdentity(left?.state, right?.state) &&
		left?.state.mtimeNs === right?.state.mtimeNs &&
		left?.state.ctimeNs === right?.state.ctimeNs &&
		left?.source === right?.source
	);
}

function readSnapshot(path) {
	const state = lstat(path);
	if (!state) return undefined;
	if (!state.isFile() || state.nlink !== 1n) throw new Blocked(`${path}: 须为普通文件，拒绝符号链接或硬链接。`);
	const bytes = readFileSync(path);
	const source = bytes.toString("utf8");
	if (!Buffer.from(source).equals(bytes)) throw new Blocked(`${path}: 须为 UTF-8 文件。`);
	const after = lstat(path);
	if (!sameIdentity(state, after) || state.ctimeNs !== after?.ctimeNs || state.mtimeNs !== after?.mtimeNs) {
		throw new Blocked(`${path}: 读取期间发生并发修改。`);
	}
	return { state, source };
}

function applyChanges(directory, state, files, changed) {
	const stage = [];
	let opened = state;
	function checkDirectory() {
		checkTargetPath(dirname(directory));
		if (!sameIdentity(directoryStat(directory), opened)) throw new Blocked(".vscode 目录发生并发修改。");
	}
	function checkFiles() {
		checkDirectory();
		for (const file of files) {
			if (!sameSnapshot(file.snapshot, readSnapshot(file.path))) {
				throw new Blocked(`${file.label}: 预检后发生并发修改，请重新执行。`);
			}
		}
	}

	try {
		checkFiles();
		if (!opened) {
			mkdirSync(directory);
			opened = directoryStat(directory);
		}
		for (const file of files.filter(({ snapshot, result }) => snapshot?.source !== result)) {
			checkDirectory();
			const temp = join(directory, `.init-vscode-${randomUUID()}.tmp`);
			writeFileSync(temp, file.result, {
				flag: "wx",
				mode: file.snapshot ? Number(file.snapshot.state.mode & 0o777n) : 0o666,
			});
			stage.push({ file, temp });
		}
		checkFiles();
		for (const { file, temp } of stage) {
			checkDirectory();
			if (!sameSnapshot(file.snapshot, readSnapshot(file.path))) {
				throw new Blocked(`${file.label}: 写入前发生并发修改，请重新执行。`);
			}
			if (file.snapshot) renameSync(temp, file.path);
			else linkSync(temp, file.path);
			changed.push(file.label);
		}
	} finally {
		if (sameIdentity(directoryStat(directory), opened)) {
			for (const { temp } of stage) {
				if (lstat(temp)) unlinkSync(temp);
			}
		}
	}
}

function run() {
	const [command, targetFlag, target, ...options] = process.argv.slice(2);
	const result = {
		command,
		status: "clean",
		changed: [],
		warnings: [],
		guiRuntime: "pending",
	};
	try {
		const usage =
			"用法: node init-vscode.mjs check|plan|apply|verify --target DIR [--keep-legacy] [--nesting-only] [--user-settings FILE]";
		let keepLegacy = false;
		let nestingOnly = false;
		let userSettingsPath;
		const seen = new Set();
		for (let index = 0; index < options.length; index++) {
			const option = options[index];
			if (seen.has(option)) throw new Error(usage);
			if (option === "--keep-legacy") {
				seen.add(option);
				keepLegacy = true;
			} else if (option === "--nesting-only") {
				seen.add(option);
				nestingOnly = true;
			} else if (option === "--user-settings") {
				seen.add(option);
				userSettingsPath = options[++index];
				if (!userSettingsPath || userSettingsPath.startsWith("--")) throw new Error(usage);
			} else {
				throw new Error(usage);
			}
		}
		if (
			!["check", "plan", "apply", "verify"].includes(command) ||
			targetFlag !== "--target" ||
			!target ||
			target.startsWith("--")
		) {
			throw new Error(usage);
		}
		const root = resolve(target);
		checkTargetPath(root);
		const directory = join(root, ".vscode");
		const state = directoryStat(directory);
		const files = labels.map((label) => {
			const name = label.slice(".vscode/".length);
			const path = join(directory, name);
			const snapshot = readSnapshot(path);
			const template = readFileSync(new URL(`../templates/${name}`, import.meta.url), "utf8");
			return {
				label,
				path,
				snapshot,
				template,
				defaults: parseDocument(template, `templates/${name}`),
			};
		});
		const [settings, extensions] = files;
		const extensionRoot = (source) => parseDocument(source, extensions.label);
		const existingExtensions = extensionRoot(extensions.snapshot?.source ?? "{}");
		for (const key of ["recommendations", "unwantedRecommendations"]) {
			const node = childAt(existingExtensions, [key]);
			if (node && (node.type !== "array" || node.children.some((item) => item.type !== "string"))) {
				throw new Blocked(`${extensions.label}: ${key} 须为字符串数组。`);
			}
		}
		const settingsRoot = (source) => parseDocument(source, settings.label);
		const existingSettings = settingsRoot(settings.snapshot?.source ?? "{}");
		const current = getNodeValue(existingSettings);
		const usesOxfmt =
			current["editor.defaultFormatter"] === "oxc.oxc-vscode" ||
			[".oxfmtrc.json", ".oxfmtrc.jsonc"].some((file) => lstat(join(root, file))?.isFile());
		const usesRumdl = current["rumdl.enable"] ?? lstat(join(root, ".rumdl.toml"))?.isFile();
		const vitePlus = detectVitePlus(root);
		const oxfmtBinaryStat = lstat(join(root, "node_modules/oxfmt/bin/oxfmt"));
		const hasOxfmtBinary = Boolean(oxfmtBinaryStat?.isFile());
		const { migrations, manual, oldRecommended } = inspectMigration(
			existingSettings,
			existingExtensions,
			directory,
			keepLegacy,
			result.warnings,
		);
		result.manual = manual;
		if (manual.length && !keepLegacy) throw new Blocked("活动扩展配置存在需要人工处理的问题。");
		result.migration = {
			status: keepLegacy ? "kept" : oldRecommended || migrations.length ? "replacement migration" : "none",
			settings: migrations.map(({ key, replacement }) => ({
				from: key,
				to: replacement,
			})),
			from: oldExtension,
			to: "FanaticPythoner.better-todo-tree",
		};

		settings.result = settings.snapshot
			? fillSettings(settings.snapshot.source, settings.defaults, settings.label, result.warnings)
			: settings.template;
		const user =
			usesOxfmt && !nestingOnly
				? readUserSettings(userSettingsPath, result.warnings)
				: { pending: true, value: undefined };
		if (!nestingOnly) {
			settings.result = applyOxfmtBranch(settings.result, settings.label, {
				usesOxfmt,
				usesRumdl,
				vitePlus,
				warnings: result.warnings,
			});
		}
		if (vitePlus && usesOxfmt) {
			result.warnings.push(
				hasOxfmtBinary
					? "Vite+ 已发现项目真实二进制 node_modules/oxfmt/bin/oxfmt，保存入口仍须用 Oxc 日志和显式保存读盘验收。"
					: "Vite+ 未发现项目 node_modules/oxfmt/bin/oxfmt，不能把 vp fmt 与独立 oxfmt 同版本当成同一入口。",
			);
		}
		for (const { key, replacement, duplicate } of migrations) {
			const parsed = settingsRoot(settings.result);
			const index = parsed.children.findIndex(({ children: [name] }) => name.value === key);
			const propertyKey = parsed.children[index].children[0];
			settings.result = duplicate
				? removeChild(settings.result, parsed, index)
				: edit(settings.result, propertyKey.offset, propertyKey.length, JSON.stringify(replacement));
		}
		extensions.result = extensions.snapshot?.source ?? extensions.template;
		for (const key of ["recommendations", "unwantedRecommendations"]) {
			const omitLegacy = key === "recommendations" && !keepLegacy;
			let defaults = getNodeValue(childAt(extensions.defaults, [key]));
			if (key === "recommendations") {
				if (usesOxfmt) defaults = defaults.filter((id) => id !== "esbenp.prettier-vscode");
				if (current["eslint.enable"] === false) defaults = defaults.filter((id) => id !== "dbaeumer.vscode-eslint");
				if (usesOxfmt) defaults.push("oxc.oxc-vscode");
				if (usesRumdl) defaults.push("rvben.rumdl");
			}
			if (key === "unwantedRecommendations" && keepLegacy) {
				defaults = defaults.filter((value) => value.toLowerCase() !== oldId);
				if (defaults.length === 0 && extensions.snapshot) continue;
				if (!extensions.snapshot && defaults.length === 0) {
					const parsed = extensionRoot(extensions.result);
					const index = parsed.children.findIndex(({ children: [name] }) => name.value === key);
					extensions.result = removeChild(extensions.result, parsed, index);
					continue;
				}
			}
			extensions.result = mergeArray(extensions.result, extensionRoot, [key], defaults, {
				exclude: (value) =>
					(omitLegacy && value.toLowerCase() === oldId) ||
					(!extensions.snapshot && key === "recommendations" && !defaults.includes(value)),
				id: (value) => value.toLowerCase(),
			});
		}

		// 预览只列变化的键与扩展 ID，不输出用户配置值。
		const before = getNodeValue(existingSettings);
		const after = getNodeValue(settingsRoot(settings.result));
		const extBefore = getNodeValue(existingExtensions);
		const extAfter = getNodeValue(extensionRoot(extensions.result));
		result.preview = {
			addedSettings: Object.keys(after).filter((key) => !Object.hasOwn(before, key)),
			updatedSettings: Object.keys(after).filter(
				(key) => Object.hasOwn(before, key) && !isDeepStrictEqual(before[key], after[key]),
			),
			removedSettings: Object.keys(before).filter((key) => !Object.hasOwn(after, key)),
		};
		for (const key of ["recommendations", "unwantedRecommendations"]) {
			const previous = extBefore[key] ?? [];
			const next = extAfter[key] ?? [];
			result.preview[key] = {
				added: next.filter((id) => !previous.includes(id)),
				removed: previous.filter((id) => !next.includes(id)),
			};
		}
		result.finish = inspectFinish({
			after,
			user,
			usesOxfmt,
			usesRumdl,
			nestingOnly,
			warnings: result.warnings,
		});
		const delta = files.filter(({ snapshot, result }) => snapshot?.source !== result).map(({ label }) => label);
		if (delta.length && command === "apply") {
			applyChanges(directory, state, files, result.changed);
			result.status = "applied";
		} else if (delta.length) {
			result.changed = delta;
			result.status = command === "verify" ? "drift" : "planned";
		}
		result.warnings.push(
			usesOxfmt
				? "核对分语言默认格式化器、保存动作与 Oxfmt 排除规则。Vite+ 须发现真实 oxfmt 二进制，并以日志和显式保存验收。已有扩展推荐仅按明确授权移除。"
				: "项目 Prettier JSONC override 与可选插件配置需要按项目情况人工核对。",
		);
	} catch (error) {
		result.status = error instanceof Blocked ? "blocked" : "error";
		result.message = error.message;
		if (result.changed.length > 0) result.warnings.push("写入过程中断，请核对已写入文件，再重新执行。");
	}
	console.log(JSON.stringify(result, null, 2));
	if (["blocked", "drift", "error"].includes(result.status)) process.exitCode = 1;
}

run();
