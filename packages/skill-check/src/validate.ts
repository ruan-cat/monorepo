import { posix } from "node:path";
import { parseDocument } from "yaml";
import {
	blockedPath,
	lockEntry,
	parseEntry,
	record,
	safePath,
	sameContent,
	skillPath,
	type Snapshot,
} from "./discover.ts";
import { lifecycle, type Finding, type Question } from "./lifecycle.ts";

type Kind = "evals" | "triggers";
const text = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

export function parseQuestions(bytes: Buffer): unknown {
	try {
		const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
		const value: unknown = JSON.parse(raw);
		const document = parseDocument(raw, { schema: "json", uniqueKeys: true });
		if (!document.errors.length) return value;
	} catch {
		return;
	}
}

function questionList(bytes: Buffer | null | undefined, kind: Kind, name: string): unknown[] | undefined {
	if (!bytes) return;
	const data = parseQuestions(bytes);
	if (!record(data) || data.skill_name !== name) return;
	const items = data[kind === "evals" ? "evals" : "cases"];
	if (Array.isArray(items)) return items;
}

function validId(value: unknown, kind: Kind): value is Question["id"] {
	return kind === "evals" ? Number.isSafeInteger(value) : text(value);
}

function isQuestion(value: unknown, kind: Kind): value is Question {
	return record(value) && validId(value.id, kind);
}

function attachmentPath(root: string, value: unknown): string | undefined {
	if (!text(value) || value.startsWith("/") || value.split("/").includes("..")) return;
	const path = posix.normalize(value).replace(/\/$/, "");
	if (safePath(path)) return skillPath(root, `evals/${path}`);
}

function attachment(files: Snapshot, path: string | undefined): Buffer | undefined {
	if (path && !blockedPath(files, path)) return files.get(path) ?? undefined;
}

function validateQuestions(
	files: Snapshot,
	root: string,
	name: string,
	kind: Kind,
	findings: Finding[],
	old: Snapshot | undefined,
	previous: string,
) {
	const relative = `evals/${kind}.json`;
	const path = skillPath(root, relative);
	const oldPath = skillPath(previous, relative);
	const note = (code: string, severity: Finding["severity"], id?: Question["id"]) =>
		findings.push({ code, severity, path, ...(id === undefined ? {} : { id }) });
	const oldEntry = old?.get(skillPath(previous, "SKILL.md"));
	const historicalName = previous === "." && oldEntry ? parseEntry(oldEntry)?.header.name : posix.basename(previous);
	const original =
		typeof historicalName === "string" ? questionList(old?.get(oldPath), kind, historicalName) : undefined;
	const history = original?.every((item) => isQuestion(item, kind)) ? (original as Question[]) : undefined;
	if (old?.has(oldPath) && !history) note("baseline-question-set-invalid", "incomplete");
	if (kind === "evals" && old && history) {
		for (const item of history) {
			if (!Array.isArray(item.files)) {
				note("baseline-attachment-unavailable", "incomplete", item.id);
				continue;
			}
			for (const value of item.files) {
				const oldPath = attachmentPath(previous, value);
				const path = attachmentPath(root, value);
				const before = attachment(old, oldPath);
				if (!before) note("baseline-attachment-unavailable", "incomplete", item.id);
				else if (!path || !oldPath || !attachment(files, path) || !sameContent(files, path, old, oldPath)) {
					note("history-attachment-changed", "error", item.id);
				}
			}
		}
	}
	if (!files.has(path) && !blockedPath(files, path)) {
		if (old?.has(oldPath)) note("history-question-set-removed", "error");
		else note(`missing-${kind}`, "review");
		return { active: [], total: 0 };
	}
	const source = questionList(files.get(path), kind, name);
	if (!source || blockedPath(files, path)) {
		note(`invalid-${kind}-document`, "error");
		return { active: [], total: 0 };
	}
	const invalid = new Set<Question>();
	const questions = source.map((item, index): Question => {
		if (!isQuestion(item, kind)) {
			note("invalid-question-id", "error");
			// 保留数组位置，让生命周期检查仍能定位原题删除或替换。
			const placeholder = { id: kind === "evals" ? index + 0.5 : "" };
			invalid.add(placeholder);
			return placeholder;
		}
		const problem = (code: string) => {
			invalid.add(item);
			note(code, "error", item.id);
		};
		if (
			record(item.lifecycle) &&
			item.lifecycle.status === "superseded" &&
			!validId(item.lifecycle.superseded_by, kind)
		) {
			problem("invalid-lifecycle");
		}
		if (kind === "evals") {
			if (!text(item.name) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.name)) problem("invalid-question-name");
			if (!text(item.prompt)) problem("empty-prompt");
			if (!text(item.expected_output)) problem("empty-expected-output");
			if (!Array.isArray(item.expectations) || !item.expectations.length || !item.expectations.every(text)) {
				problem("invalid-expectations");
			}
			if (!Array.isArray(item.files)) problem("invalid-attachments");
			else
				for (const value of item.files) {
					const target = attachmentPath(root, value);
					if (!target) problem("invalid-attachment-path");
					else if (!attachment(files, target)) problem("invalid-attachment-file");
				}
		} else {
			if (!text(item.query)) problem("empty-query");
			if (typeof item.should_trigger !== "boolean") problem("invalid-trigger-label");
		}
		return item;
	});
	const state = lifecycle(questions, history);
	const invalidIds = new Set<Question["id"]>();
	for (const finding of state.findings) {
		if (!validId(finding.id, kind)) continue;
		if (finding.code === "duplicate-id" || finding.code === "invalid-lifecycle") invalidIds.add(finding.id);
		if (
			!findings.some(({ code, path: location, id }) => code === finding.code && location === path && id === finding.id)
		) {
			note(finding.code, finding.severity, finding.id);
		}
	}
	if (kind === "triggers") {
		const ids = new Map<string, string>();
		for (const { id } of questions) {
			if (typeof id !== "string" || !validId(id, kind)) continue;
			const current = ids.get(id.trim());
			if (current !== undefined && current !== id) {
				invalidIds.add(current);
				invalidIds.add(id);
				note("duplicate-id", "error", id);
			}
			ids.set(id.trim(), id);
		}
	}
	const groups = new Map<string, Question[]>();
	for (const item of state.active) {
		if (invalid.has(item) || invalidIds.has(item.id)) continue;
		const key = kind === "evals" ? (item.name as string) : (item.query as string).trim();
		const group = groups.get(key) ?? [];
		group.push(item);
		groups.set(key, group);
	}
	const active: Question[] = [];
	for (const group of groups.values()) {
		if (group.length === 1) active.push(group[0]);
		else
			for (const item of group)
				note(kind === "evals" ? "duplicate-active-name" : "duplicate-active-query", "error", item.id);
	}
	if (!active.length) note(`no-active-${kind}`, "error");
	if (kind === "triggers" && new Set(active.map((item) => item.should_trigger)).size !== 2) {
		note("missing-trigger-polarity", "error");
	}
	return { active, total: state.total };
}

export function validate(files: Snapshot, root: string, old?: Snapshot, previous: string = root) {
	const path = skillPath(root, "SKILL.md");
	const findings: Finding[] = [];
	const entry = files.get(path);
	const header = entry && !blockedPath(files, path) ? parseEntry(entry)?.header : undefined;
	const directory = posix.basename(root);
	const name = text(header?.name) ? header.name : directory;
	const description = text(header?.description) ? header.description : "";
	const metadata = record(header?.metadata) ? header.metadata : undefined;
	const version = text(metadata?.version) ? metadata.version : undefined;
	if (!entry || blockedPath(files, path))
		findings.push({ code: "missing-or-unreadable-entry", severity: "error", path });
	else if (!header) findings.push({ code: "invalid-frontmatter", severity: "error", path });
	else {
		if (!text(header.name) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || (root !== "." && name !== directory)) {
			findings.push({ code: "invalid-skill-name", severity: "error", path });
		}
		if (!description) findings.push({ code: "invalid-description", severity: "error", path });
		if (lockEntry(files, root) === undefined) {
			if ((header.metadata !== undefined && !metadata) || (metadata?.version !== undefined && !version)) {
				findings.push({ code: "invalid-version", severity: "review", path });
			} else if (!version) findings.push({ code: "missing-version", severity: "review", path });
			else if (!/^\d+\.\d+\.\d+$/.test(version)) findings.push({ code: "invalid-version", severity: "review", path });
		}
	}
	const owner = root === "." ? name : directory;
	const evals = validateQuestions(files, root, owner, "evals", findings, old, previous);
	const triggers = validateQuestions(files, root, owner, "triggers", findings, old, previous);
	return {
		name,
		description,
		version,
		evals: evals.active,
		triggers: triggers.active,
		totalEvals: evals.total,
		totalTriggers: triggers.total,
		findings,
	};
}
