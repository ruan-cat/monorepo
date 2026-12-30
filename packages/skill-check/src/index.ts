import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, realpathSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { version as packageVersion } from "../package.json";
import { analyzeDependencies } from "./dependencies";
import {
	discover,
	distributionRoot,
	distributionRoots,
	safePath,
	readWorktree,
	registryPath,
	sameContent,
	type Snapshot,
} from "./discover";
import { compare, readBaseline } from "./history";
import { dependencyImpacts } from "./impact";
import { validate } from "./validate";
import type { Finding } from "./lifecycle";

export const version: string = packageVersion;
export type { Finding, Question } from "./lifecycle";
export type { Snapshot };
export interface CheckOptions {
	root: string;
	base?: string;
	distribution?: boolean;
}
function inspectScope(files: Snapshot, single?: string, distribution = false) {
	const { roots, findings } = discover(files, single, distribution);
	if (!distribution || single) return { roots, findings, analysis: analyzeDependencies(files, roots, single) };

	const missing = new Set(distributionRoots);
	const candidates = new Set(roots);
	for (const path of files.keys()) {
		const root = distributionRoot(path);
		if (!root) continue;
		const candidate = path.split("/").slice(0, 4).join("/");
		if (!safePath(path) || !candidates.has(candidate)) {
			findings.push({ code: "invalid-distribution-path", path, severity: "incomplete" });
		} else missing.delete(root);
	}
	for (const path of missing) findings.push({ code: "missing-distribution-root", path, severity: "incomplete" });
	const scope = findings.some(({ severity }) => severity === "incomplete") ? "incomplete" : "distribution";
	const analysis = analyzeDependencies(files, roots, single, scope);
	const seen = new Set<string>();
	for (const [path, name] of analysis.registered) {
		if (seen.has(name)) findings.push({ code: "duplicate-distribution-name", path, target: name, severity: "error" });
		seen.add(name);
	}
	return { roots, findings, analysis };
}

/** 静态快照只输出摘要，原始材料留在调用者提供的 Map 中。 */
export function checkSnapshot(
	files: Snapshot,
	old?: Snapshot,
	single?: string,
	unavailable?: string,
	incremental = false,
	distribution = false,
) {
	const { roots, findings, analysis: current } = inspectScope(files, single, distribution);
	const baseline = old ? inspectScope(old, single, distribution) : undefined;
	const oldRoots = baseline?.roots ?? [];
	const before = baseline?.analysis;
	if (distribution && !single && old) {
		for (const root of oldRoots) {
			if (!distributionRoot(root)) continue;
			const path = `${root}/SKILL.md`;
			if (!old.get(path)) findings.push({ code: "baseline-missing-or-unreadable-entry", path, severity: "incomplete" });
		}
	}
	for (const finding of baseline?.findings ?? []) {
		if (finding.severity === "incomplete") findings.push({ ...finding, code: `baseline-${finding.code}` });
	}
	const history = old ? compare(files, old, roots, oldRoots) : undefined;
	if (history) findings.push(...history.findings);
	if (unavailable) findings.push({ code: unavailable, severity: "incomplete" });
	findings.push(...current.registryFindings);
	for (const finding of before?.registryFindings ?? []) {
		findings.push({ ...finding, code: "baseline-invalid-registry", reason: "核对基线中的分发清单与对应技能入口。" });
	}
	if (!distribution && !single && old?.has(registryPath) && !files.has(registryPath)) {
		findings.push({
			code: "registry-missing",
			path: registryPath,
			kind: "registry",
			severity: "review",
			reason: "确认是否移除分发清单，重新核对归属和依赖。",
		});
	}
	const impacts = history && before ? dependencyImpacts(history, oldRoots, before.edges, current.edges) : [];
	const affected = new Set(impacts.map(({ path }) => path));
	const registryOnly =
		!single &&
		old &&
		!sameContent(files, registryPath, old) &&
		history?.previous.size === oldRoots.length &&
		![...history.changes.values()].some((changes) => changes.length);
	const skills = roots.map((path) => {
		const changes = history ? (history.changes.get(path) ?? []) : ["new"];
		const previous = history?.previous.get(path);
		// 只扩大静态复核范围。模型抽样仍只看技能自身的 changes。
		const skipped =
			incremental &&
			!!history &&
			!changes.length &&
			!registryOnly &&
			!(distribution && old && old.has(registryPath) !== files.has(registryPath)) &&
			!affected.has(path) &&
			current.registered.get(path) === before?.registered.get(path) &&
			isDeepStrictEqual(current.findings.get(path), before?.findings.get(path));
		if (skipped) return { path, previous, changes, skipped };
		findings.push(...(current.findings.get(path) ?? []));
		const checked = validate(files, path, previous ? old : undefined, previous);
		for (const finding of checked.findings) findings.push({ ...finding, path: finding.path ?? path });
		const changed = (...kinds: string[]) => kinds.some((k) => changes.includes(k));
		if (changed("description")) findings.push({ code: "review-trigger", severity: "review", path });
		if (changed("implementation", "assets", "description") && !changed("evals", "triggers"))
			findings.push({ code: "review-coverage", severity: "review", path });
		if (changed("assets")) findings.push({ code: "review-runtime", severity: "review", path });
		return {
			path,
			previous,
			changes,
			skipped,
			version: checked.version,
			evals: checked.evals.length,
			triggers: checked.triggers.length,
			totalEvals: checked.totalEvals,
			totalTriggers: checked.totalTriggers,
		};
	});
	const level = (severity: Finding["severity"]) => findings.some((f) => f.severity === severity);
	return {
		version,
		behavior: "not_run" as const,
		history: old ? "compared" : "structure-only",
		skills,
		impacts,
		findings,
		exitCode: level("incomplete") ? 2 : level("error") ? 1 : 0,
	};
}

export async function checkSkills({ root, base, distribution = false }: CheckOptions) {
	try {
		if (!root || lstatSync(root).isSymbolicLink() || !lstatSync(root).isDirectory())
			return checkSnapshot(new Map(), undefined, undefined, "invalid-root");
		const dir = realpathSync(root);
		let repo = dir,
			single: string | undefined;
		if (existsSync(join(dir, "SKILL.md"))) {
			try {
				repo = realpathSync(
					execFileSync("git", ["--no-optional-locks", "rev-parse", "--show-toplevel"], {
						cwd: dir,
						windowsHide: true,
						timeout: 10000,
						env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k))),
						encoding: "utf8",
						stdio: ["ignore", "pipe", "ignore"],
					}).trimEnd(),
				);
			} catch {
				repo = dir;
			}
			single = relative(repo, dir).split(sep).join("/") || ".";
		}
		if (distribution && single)
			return checkSnapshot(new Map(), undefined, undefined, "distribution-requires-repository");
		const current = await readWorktree(repo, single, distribution);
		const before = await readBaseline(repo, base, single, distribution);
		const expected = !base && ["baseline-not-a-repository", "baseline-unborn"].includes(before.reason ?? "");
		return checkSnapshot(current, before.files, single, expected ? undefined : before.reason, false, distribution);
	} catch {
		return checkSnapshot(new Map(), undefined, undefined, "unreadable-input");
	}
}
