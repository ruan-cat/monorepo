import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, realpathSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { version } from "../package.json";
import { discover, readWorktree, type Snapshot } from "./discover";
import { compare, readBaseline } from "./history";
import { validate } from "./validate";
import type { Finding } from "./lifecycle";

export { version };
export type { Finding, Question } from "./lifecycle";
export type { Snapshot };
export interface CheckOptions {
	root: string;
	base?: string;
}
function discoverRoots(files: Snapshot, single?: string) {
	return discover(files, single);
}

/** 静态快照只输出摘要，原始材料留在调用者提供的 Map 中。 */
export function checkSnapshot(
	files: Snapshot,
	old?: Snapshot,
	single?: string,
	unavailable?: string,
	incremental = false,
) {
	const { roots, findings } = discoverRoots(files, single);
	const history = old ? compare(files, old, roots, discoverRoots(old, single).roots) : undefined;
	if (history) findings.push(...history.findings);
	if (unavailable) findings.push({ code: unavailable, severity: "incomplete" });
	const skills = roots.map((path) => {
		const changes = history ? (history.changes.get(path) ?? []) : ["new"];
		const previous = history?.previous.get(path);
		const skipped = incremental && !!history && !changes.length;
		if (skipped) return { path, previous, changes, skipped };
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
		findings,
		exitCode: level("incomplete") ? 2 : level("error") ? 1 : 0,
	};
}

export async function checkSkills({ root, base }: CheckOptions) {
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
		const current = await readWorktree(repo, single);
		const before = await readBaseline(repo, base, single);
		const expected = !base && ["baseline-not-a-repository", "baseline-unborn"].includes(before.reason ?? "");
		return checkSnapshot(current, before.files, single, expected ? undefined : before.reason);
	} catch {
		return checkSnapshot(new Map(), undefined, undefined, "unreadable-input");
	}
}
