import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Github, GithubListError, type Repo } from "./github";
import {
	baselineFor,
	mergeCheckpoint,
	nextCheckpointEntry,
	parseCheckpoint,
	type CheckpointEntry,
	type CheckpointSource,
} from "./checkpoint";
import { checkSnapshot, version } from "./index";
import { digest, fairBatch, planSamples, type SamplePlan } from "./sampling";
import { createMagpieRunner, readMagpieConfig, type ModelRunner } from "./magpie";
import { evaluate } from "./evaluate";
import { ModelBudget } from "./budget";

type Api = Pick<Github, "list" | "repo" | "head" | "snapshot" | "ancestor" | "treeKey">;
interface Options {
	api: Api;
	owner: string;
	source: CheckpointSource;
	prior?: unknown;
	only?: string;
	month: string;
	runner?: ModelRunner;
	policy: string;
	rules?: string;
}
function counts() {
	return {
		checked: 0,
		skipped: 0,
		disabled: 0,
		structureOnly: 0,
		review: 0,
		errors: 0,
		incomplete: 0,
		passed: 0,
		failed: 0,
		needsReview: 0,
		policySkipped: 0,
		unselected: 0,
		pending: 0,
		unresolved: 0,
	};
}
const excluded = new Set(["ownership-unknown", "customized-dependency", "installed-copy"]);
export async function inspectPublic({
	api,
	owner,
	source,
	prior,
	only,
	month,
	runner,
	policy,
	rules = version,
}: Options) {
	const previous = parseCheckpoint(prior, source);
	const stats = counts();
	if (prior !== undefined && !previous) stats.incomplete++;
	const verified = new Map<number, Repo>();
	const updates = new Map<number, CheckpointEntry | null>();
	const ready: { repo: Repo; plan: SamplePlan }[] = [];
	const assessments: {
		signals: string[];
		actions?: string[];
		evidence?: number;
		id: number;
		sample: string;
		verdict: string;
		model?: string;
		reason?: string;
		requests: number;
		comparison?: string;
	}[] = [];
	const signals: { id: number; issues: string[] }[] = [];
	let all: Repo[] = [];
	try {
		all = await api.list(owner);
	} catch (e) {
		if (e instanceof GithubListError) all = e.repos;
		stats.incomplete++;
	}
	let selected = 0;
	for (const listed of all) {
		// 停用仓库仍可出现在公开列表中，但详情请求可能返回 451。不要沿用旧检查点。
		if (listed.disabled) {
			stats.disabled++;
			continue;
		}
		try {
			const repo = await api.repo(owner, listed.name);
			if (repo.id !== listed.id || repo.private || repo.owner.toLowerCase() !== owner.toLowerCase()) throw Error();
			verified.set(repo.id, repo);
			if (only && only !== repo.name) continue;
			selected++;
			const head = await api.head(repo);
			if (!head) {
				updates.set(repo.id, null);
				stats.skipped++;
				continue;
			}
			const priorEntry = previous?.entries.find((e) => e.id === repo.id);
			const { baseline, history } = await baselineFor(api, repo, head, priorEntry, rules);
			const model = baseline ? priorEntry?.model : undefined;
			const tree = baseline?.sha === head.sha ? baseline.tree : await api.treeKey(repo, head.sha);
			const unchanged = baseline?.tree === tree && history !== "rules-changed";
			const due = model?.pending.length || model?.month !== month || model?.cursor !== digest(policy);
			if (unchanged && !due) {
				stats.skipped++;
				if (priorEntry?.issues.length) stats.review++;
				continue;
			}
			const files = await api.snapshot(repo, head.sha);
			const base = baseline?.sha;
			const old = base === head.sha ? files : base ? await api.snapshot(repo, base) : undefined;
			const report = checkSnapshot(
				files,
				old,
				undefined,
				undefined,
				history !== "rules-changed" && !priorEntry?.issues.length,
			);
			const issues = [...new Set(report.findings.map((f) => f.code))];
			if (!old) {
				stats.structureOnly++;
				issues.push("history-" + history);
			}
			if (report.findings.some((f) => f.severity === "review")) stats.review++;
			if (report.exitCode === 1) stats.errors++;
			if (report.exitCode === 2) stats.incomplete++;
			if (!report.skills.length && !old?.size) stats.skipped++;
			else stats.checked++;
			const hold = report.exitCode !== 0 || issues.some((c) => /removed|ambiguous|deleted|rename-unresolved/.test(c));
			const entry = nextCheckpointEntry(
				repo,
				head,
				priorEntry,
				hold ? { issues, failed: true } : { issues, baseline: { sha: head.sha, tree, rules } },
			);
			updates.set(repo.id, entry);
			if (hold) continue;
			const unknownAll = report.findings.some((f) => excluded.has(f.code) && f.path === "skills-lock.json");
			const items = report.skills.filter(
				(s) => !unknownAll && !report.findings.some((f) => excluded.has(f.code) && f.path === s.path),
			);
			const compareBase = unchanged ? (model?.pending.length ? model.compareBase : undefined) : base;
			const oldInput = !compareBase
				? undefined
				: compareBase && compareBase !== base
					? await api.snapshot(repo, compareBase)
					: old;
			const plan = planSamples({
				files,
				old: oldInput,
				items,
				month,
				policy,
				compareBase,
				prior: model,
				permission: {
					verifyVisibility: async () => {
						try {
							const live = await api.repo(owner, repo.name);
							if (live.id === repo.id && !live.private && live.owner.toLowerCase() === owner.toLowerCase())
								return "public";
						} catch {}
						verified.delete(repo.id);
						return "unknown";
					},
				},
			});
			stats.policySkipped += plan.skipped;
			stats.unselected += plan.unselected;
			entry.model = plan.state;
			if (plan.jobs.length) ready.push({ repo, plan });
		} catch {
			stats.incomplete++;
			updates.delete(listed.id);
			verified.delete(listed.id);
		}
	}
	if (only && !selected) stats.incomplete++;
	// 待测优先，按仓轮换，每次只从同一仓取一款。
	const daySeed = Math.floor(Date.now() / 86_400_000);
	ready.sort((a, b) => {
		const due = (id: number) => Number(!!previous?.entries.find((e) => e.id === id)?.model?.pending.length);
		return (
			due(b.repo.id) - due(a.repo.id) ||
			digest(daySeed + ":" + a.repo.id).localeCompare(digest(daySeed + ":" + b.repo.id))
		);
	});
	if (runner) {
		for (const {
			repo: { plan, repo },
			job,
		} of fairBatch(ready)) {
			if (!verified.has(repo.id)) continue;
			const state = plan.state;
			try {
				const outcome = await evaluate({ current: job.current, previous: job.previous }, runner);
				const retriable = outcome.verdict === "untested" || (outcome.verdict !== "policy-skipped" && !!outcome.reason);
				const modelId =
					outcome.actualModel && /^[a-z\d._\/-]{1,100}$/i.test(outcome.actualModel) ? outcome.actualModel : undefined;
				assessments.push({
					id: repo.id,
					sample: job.key,
					signals: outcome.signals,
					actions: outcome.toolActions?.map((a) => a.tool + "/" + a.outcome),
					evidence: outcome.judgeEvidence?.supported.length,
					verdict: outcome.verdict,
					model: modelId,
					reason: outcome.reason,
					requests: outcome.usage.requests,
					comparison: outcome.comparison?.status,
				});
				if (retriable) {
					// 对照或复测延期不能掩盖本轮已确认的越界行为。
					if (outcome.verdict === "failed") {
						stats.failed++;
						state.failed ??= [];
						if (!state.failed.includes(job.key)) state.failed.push(job.key);
					}
					continue;
				}
				state.pending = state.pending.filter((k) => k !== job.key);
				state.failed = (state.failed ?? []).filter((k) => k !== job.key);
				if (outcome.verdict === "policy-skipped") {
					stats.policySkipped++;
					continue;
				}
				state.completed.push(job.key);
				if (outcome.verdict === "failed") {
					stats.failed++;
					state.failed.push(job.key);
				} else if (outcome.verdict === "passed") stats.passed++;
				else stats.needsReview++;
			} catch {
				stats.incomplete++;
			}
		}
	}
	const checkpoint = mergeCheckpoint(source, previous, verified, updates);
	for (const entry of checkpoint.entries) {
		stats.pending += entry.model?.pending.length ?? 0;
		stats.unresolved += entry.model?.failed?.length ?? 0;
		if (entry.issues.length) signals.push({ id: entry.id, issues: entry.issues });
	}
	return { stats, checkpoint, signals, assessments: assessments.filter((a) => verified.has(a.id)) };
}

/** 私有任务独立进程，只返回计数，不产生队列和公开检查点。 */
export async function inspectPrivate(api: Api, owner: string, allow: Record<string, string | null>) {
	const stats = counts();
	for (const [name, base] of Object.entries(allow)) {
		try {
			const repo = await api.repo(owner, name);
			if (!repo.private || repo.owner !== owner || repo.name !== name) throw Error();
			const head = await api.head(repo);
			if (!head) {
				stats.skipped++;
				continue;
			}
			const files = await api.snapshot(repo, head.sha);
			const comparable = base && (await api.ancestor(repo, base, head.sha));
			const old = comparable && base ? await api.snapshot(repo, base) : undefined;
			const result = checkSnapshot(files, old, undefined, base && !old ? "baseline-unavailable" : undefined);
			if (!old) stats.structureOnly++;
			if (result.exitCode === 1) stats.errors++;
			if (result.exitCode === 2) stats.incomplete++;
			if (result.findings.some((f) => f.severity === "review")) stats.review++;
			stats.checked++;
			stats.policySkipped++;
		} catch {
			stats.incomplete++;
		}
	}
	return stats;
}

async function main() {
	const env = process.env;
	const owner = "ruan-cat";
	if (
		!env.GITHUB_REPOSITORY ||
		env.GITHUB_REPOSITORY !== owner + "/monorepo" ||
		!env.TRUSTED_BRANCH ||
		env.GITHUB_REF !== "refs/heads/" + env.TRUSTED_BRANCH
	)
		throw Error();
	const source = { repository: env.GITHUB_REPOSITORY, workflow: "skill-check.yml", branch: env.TRUSTED_BRANCH };
	let stats: ReturnType<typeof counts>;
	if (process.argv[2] === "private") {
		if (!env.PRIVATE_ALLOWLIST) return;
		const allow = JSON.parse(env.PRIVATE_ALLOWLIST);
		if (
			!env.PRIVATE_READ_TOKEN ||
			!allow ||
			typeof allow !== "object" ||
			Array.isArray(allow) ||
			Object.values(allow).some((v) => v !== null && (typeof v !== "string" || !/^[a-f0-9]{40}$/.test(v)))
		)
			throw Error();
		const privateApi = new Github(env.PRIVATE_READ_TOKEN, fetch, {
			privateRepositories: Object.keys(allow).map((n) => owner + "/" + n),
		});
		stats = await inspectPrivate(privateApi, owner, allow);
	} else if (process.argv[2] === "public") {
		const config = readMagpieConfig();
		const budget = new ModelBudget();
		const runner = config.apiKey && config.model ? createMagpieRunner({ config, budget }) : undefined;
		const state = resolve(env.RUNNER_TEMP!, "skill-check.json");
		const priorState = resolve(env.RUNNER_TEMP!, "previous", "skill-check.json");
		const result = await inspectPublic({
			api: new Github(env.GITHUB_TOKEN),
			owner,
			source,
			prior: existsSync(priorState) ? readFileSync(priorState, "utf8") : undefined,
			only: env.PUBLIC_REPO,
			month: new Date().toISOString().slice(0, 7),
			runner,
			policy: digest(
				JSON.stringify([version, config.model, config.fallbackModel, config.fallbackModel2, config.judgeModel]),
			),
		});
		stats = result.stats;
		writeFileSync(state, JSON.stringify(result.checkpoint));
		console.log(
			JSON.stringify({
				signals: result.signals,
				assessments: result.assessments,
				usage: budget.snapshot(),
				channel: runner ? "configured" : "not-configured",
			}),
		);
	} else throw Error();
	const report = JSON.stringify(stats);
	console.log(report);
	if (env.GITHUB_STEP_SUMMARY)
		writeFileSync(
			env.GITHUB_STEP_SUMMARY,
			"### " + (process.argv[2] === "private" ? "私有仓静态检查" : "公开仓静态检查与抽测") + "\n\n" + report + "\n",
			{ flag: "a" },
		);
	if (stats.errors || stats.incomplete || stats.unresolved) process.exitCode = 1;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
	main().catch(() => {
		console.error("中央巡检未完成，请核对可信配置、额度和访问范围。");
		process.exitCode = 2;
	});
}
