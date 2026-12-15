import type { DependencyEdge } from "./dependencies.ts";
import type { compare } from "./history.ts";

type Source = DependencyEdge & { snapshot: "baseline" | "current" };

/** 两版关系只用于选取复核对象。保留引用当时的原始路径，断链由当前快照单独判定。 */
export function dependencyImpacts(
	history: Pick<ReturnType<typeof compare>, "previous" | "changes">,
	oldRoots: readonly string[],
	before: readonly DependencyEdge[],
	current: readonly DependencyEdge[],
) {
	const renamed = new Map([...history.previous].map(([path, old]) => [old, path]));
	const reverse = new Map<string, { caller: string; source: Source }[]>();
	for (const [snapshot, edges] of [
		["baseline", before],
		["current", current],
	] as const) {
		for (const edge of edges) {
			const caller = snapshot === "current" ? edge.from : renamed.get(edge.from);
			const provider = snapshot === "current" ? edge.to : (renamed.get(edge.to) ?? edge.to);
			if (!caller || caller === provider) continue;
			const callers = reverse.get(provider) ?? [];
			callers.push({ caller, source: { ...edge, snapshot } });
			reverse.set(provider, callers);
		}
	}

	// 按插入顺序逐层访问，只保留最短触发链。两个直接改动的技能之间也可能有调用关系。
	const depth = new Map<string, number>();
	for (const [path, changes] of history.changes) if (changes.length) depth.set(path, 0);
	for (const path of oldRoots) if (!renamed.has(path)) depth.set(path, 0);
	const affected = new Map<string, Map<string, Source>>();
	for (const [provider, level] of depth) {
		for (const { caller, source } of reverse.get(provider) ?? []) {
			const prior = depth.get(caller);
			if (prior === undefined) depth.set(caller, level + 1);
			else if (level > 0 && prior <= level) continue;
			const sources = affected.get(caller) ?? new Map<string, Source>();
			const { path, line, kind, target, from, to } = source;
			sources.set(JSON.stringify([path, line, kind, target, from, to]), source);
			affected.set(caller, sources);
		}
	}
	return [...affected.keys()].sort().map((path) => {
		const sources = affected.get(path)!;
		return { path, sources: [...sources.keys()].sort().map((key) => sources.get(key)!) };
	});
}
