import { isDeepStrictEqual } from "node:util";

export type Question = Record<string, unknown> & { id: number | string };
export interface Finding {
	code: string;
	severity: "error" | "review" | "incomplete";
	id?: Question["id"];
	path?: string;
	line?: number;
	kind?: "required" | "module" | "registry";
	target?: string;
	reason?: string;
}

/** 旧字段不可变，状态只能追加。只接受向后引用，因此替代链不可能成环。 */
export function lifecycle(items: Question[], before: Question[] = []) {
	const findings: Finding[] = [];
	const active: Question[] = [];
	const positions = new Map<Question["id"], number>();
	for (const [i, row] of items.entries()) {
		if (positions.has(row.id)) findings.push({ code: "duplicate-id", severity: "error", id: row.id });
		positions.set(row.id, i);
	}
	for (const [i, old] of before.entries()) {
		const now = items[i];
		if (!now || Object.keys(old).some((k) => !Object.hasOwn(now, k) || !isDeepStrictEqual(now[k], old[k]))) {
			findings.push({ code: "history-changed", severity: "error", id: old.id });
		}
	}
	for (const [i, item] of items.entries()) {
		const { id, lifecycle: state } = item;
		if (state === undefined) {
			active.push(item);
			continue;
		}
		const data = state as Record<string, unknown> | null;
		const target = data?.superseded_by as Question["id"];
		const valid =
			typeof data?.reason === "string" &&
			data.reason.trim() &&
			((data.status === "retired" && !Object.hasOwn(data, "superseded_by")) ||
				(data.status === "superseded" && typeof target === typeof id && (positions.get(target) ?? -1) > i));
		if (!valid) {
			findings.push({ code: "invalid-lifecycle", severity: "error", id });
			active.push(item);
		} else if (!before[i]?.lifecycle) findings.push({ code: "review-lifecycle", severity: "review", id });
	}
	return { active, total: items.length, findings };
}
