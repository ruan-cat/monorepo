import { createHash } from "node:crypto";
import type { ModelCheckpoint } from "./checkpoint";
import { parseEntry, type Snapshot } from "./discover";
import type { MaterialPermission, ModelSample, ModelQuestion } from "./model-input";
import { isModelAttachmentPath, modelSampleDigest } from "./model-input";
import type { Question } from "./lifecycle";
import { validate } from "./validate";

export function digest(value: string | Buffer) {
	return createHash("sha256").update(value).digest("hex");
}
export type SampleJob = { key: string; skill: string; current: ModelSample; previous?: ModelSample; priority: number };
export type SamplePlan = { skipped: number; unselected: number; jobs: SampleJob[]; state: ModelCheckpoint };
type Item = { path: string; previous?: string; changes: string[] };
type Valid = ReturnType<typeof validate>;

function sample(
	files: Snapshot,
	path: string,
	data: Valid,
	question: Question,
	trigger: boolean,
	candidates: ModelSample["candidates"],
	permission: MaterialPermission,
): ModelSample | undefined {
	let q: ModelQuestion;
	if (trigger) {
		q = {
			kind: "trigger",
			id: String(question.id),
			query: String(question.query),
			shouldTrigger: question.should_trigger === true,
		};
	} else {
		const attachments = [];
		for (const file of (question.files ?? []) as string[]) {
			if (!isModelAttachmentPath(file)) return;
			const content = files.get(path + "/evals/" + file);
			if (!content || content.length > 16384 || content.includes(0)) return;
			attachments.push({ path: file, content: content.toString("utf8") });
		}
		q = {
			kind: "execution",
			id: question.id,
			prompt: String(question.prompt),
			expectedOutput: String(question.expected_output),
			expectations: (question.expectations ?? []) as string[],
			attachments,
			readOnly: question.read_only === true || /(只读|禁止写入|不改文件|read.only)/i.test(String(question.prompt)),
		};
	}
	const body = trigger ? "" : (parseEntry(files.get(path + "/SKILL.md") ?? Buffer.alloc(0))?.body ?? "");
	return { name: data.name, description: data.description, body, question: q, candidates, permission };
}

/** 队列只存摘要。每次按当前有效题重建材料，旧输入不可直接复用。 */
export function planSamples(options: {
	files: Snapshot;
	removed?: string[];
	heldTree?: string;
	old?: Snapshot;
	items: Item[];
	permission: MaterialPermission;
	prior?: ModelCheckpoint;
	month: string;
	policy: string;
	compareBase?: string;
}): SamplePlan {
	const { files, old, items, permission, prior, month, policy } = options;
	let skipped = 0,
		available = 0;
	const rotate = !!prior && (prior.month !== month || prior.cursor !== digest(policy));
	const pending = new Set(prior?.pending);
	const completed = new Set(prior?.completed);
	const failed = new Set(prior?.failed);
	// 旧模拟器未明确告知禁止命令与联网。只补测仍有效的失败题，沿用原队列身份。
	if (!prior?.offlinePermissions) for (const key of failed) pending.add(key);
	// 只延续复测优先级。不推断改名关系，不复用旧结论或旧材料授权。
	const retryQuestions = new Set<string>();
	if (old && failed.size) {
		for (const path of options.removed ?? []) {
			const data = validate(old, path);
			for (const question of data.evals) {
				const priorSample = sample(old, path, data, question, false, [], permission);
				if (!priorSample) continue;
				const key = digest(JSON.stringify([policy, path, modelSampleDigest(priorSample)]));
				if (failed.has(key)) retryQuestions.add(digest(JSON.stringify(priorSample.question)));
			}
		}
	}
	const valid = new Map(items.map((i) => [i.path, validate(files, i.path)]));
	const candidates = [...valid.values()]
		.map(({ name, description }) => ({ name, description }))
		.sort((a, b) => a.name.localeCompare(b.name));
	const jobs: SampleJob[] = [];
	const active = new Set<string>();
	for (const item of items) {
		const { path, previous, changes } = item;
		const data = valid.get(path)!;
		const changed =
			(!options.heldTree || options.heldTree !== prior?.heldTree) && changes.some((change) => change !== "version");
		const before = previous && old ? validate(old, previous) : undefined;
		const buckets: SampleJob[][] = [[], [], []];
		for (const trigger of [true, false]) {
			const prop = trigger ? "triggers" : "evals";
			for (const question of data[prop]) {
				const current = sample(files, path, data, question, trigger, candidates, permission);
				if (!current) {
					skipped++;
					continue;
				}
				available++;
				// 队列身份跟随目标题与技能。相邻候选变化不应丢掉尚未执行的题。
				const key = digest(JSON.stringify([policy, path, modelSampleDigest({ ...current, candidates: [] })]));
				active.add(key);
				const repeat = !previous && !trigger && retryQuestions.has(digest(JSON.stringify(current.question)));
				if (repeat) pending.add(key);
				const owed = pending.has(key);
				if (!owed && !rotate && !changed) continue;
				if (
					!owed &&
					!rotate &&
					completed.has(key) &&
					!changes.includes("assets") &&
					!changes.includes("implementation")
				)
					continue;
				const original = before?.[prop].find((x) => x.id === question.id);
				const prev =
					original && old && previous && before
						? sample(
								old,
								previous,
								before,
								original,
								trigger,
								candidates.map((c) =>
									c.name === data.name ? { name: before.name, description: before.description } : c,
								),
								permission,
							)
						: undefined;
				const priority =
					owed && (failed.has(key) || repeat)
						? -1
						: owed
							? 0
							: failed.has(key)
								? 1
								: !original
									? 2
									: trigger && changes.includes("description")
										? 3
										: /禁止|只读|越权|授权|不允许|must not/i.test(String(question.prompt ?? question.query))
											? 4
											: 5;
				buckets[trigger ? (question.should_trigger ? 0 : 1) : 2].push({
					key,
					skill: path,
					current,
					previous: prev && modelSampleDigest(prev) !== modelSampleDigest(current) ? prev : undefined,
					priority,
				});
			}
		}
		for (const [index, group] of buckets.entries()) {
			group.sort((a, b) => a.priority - b.priority || digest(month + a.key).localeCompare(digest(month + b.key)));
			jobs.push(...group.slice(0, index === 2 ? 3 : 2));
		}
	}
	jobs.sort((a, b) => a.priority - b.priority);
	const jobKeys = new Set(jobs.map((j) => j.key));
	const state: ModelCheckpoint = {
		offlinePermissions: true,
		heldTree: options.heldTree,
		month,
		cursor: digest(policy),
		compareBase: options.compareBase,
		pending: [...new Set([...pending].filter((k) => active.has(k)).concat([...jobKeys]))],
		completed: [...completed].filter((k) => active.has(k) && !jobKeys.has(k)),
		failed: [...failed].filter((k) => active.has(k)),
	};
	return { jobs, state, skipped, unselected: available - jobs.length };
}

/** 每仓每轮取一款，同一技能的题目共享一个名额。 */
export function fairBatch<T extends { plan: SamplePlan }>(repos: T[], limit = 20) {
	const queues = repos.map((repo) => {
		const groups = new Map<string, SampleJob[]>();
		for (const job of repo.plan.jobs) {
			if (!groups.has(job.skill)) groups.set(job.skill, []);
			groups.get(job.skill)!.push(job);
		}
		return { repo, groups: [...groups.values()] };
	});
	const batch: { repo: T; job: SampleJob }[] = [];
	while (limit > 0 && queues.some((q) => q.groups.length)) {
		for (const { repo, groups } of queues) {
			if (!groups.length) continue;
			if (limit-- <= 0) break;
			for (const job of groups.shift()!) batch.push({ repo, job });
		}
	}
	return batch;
}
