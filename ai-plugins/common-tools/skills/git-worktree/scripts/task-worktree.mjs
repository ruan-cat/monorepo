import { check, run, git, head, current, idle, clean, ancestor, linear } from "./task-git.mjs";
import {
	releaseBase,
	sourceSeries,
	checkSourceRefs,
	replaySeries,
	openReplay,
	prepareReplay,
	verifyReplay,
	reviewReplay,
	recordReview,
	refreshReplay,
	removeReplay,
	validateReview,
	reviewedRelease,
} from "./task-replay.mjs";
import { randomBytes } from "node:crypto";
import {
	existsSync,
	readdirSync,
	lstatSync,
	mkdirSync,
	readFileSync,
	realpathSync,
	renameSync,
	rmdirSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { setTimeout as sleep } from "node:timers/promises";

import {
	taskBranch,
	resume,
	publish,
	verifyRemote,
	requireTarget,
	pushTarget,
	retire,
	protectDefault,
	checkPullRequests,
} from "./task-remote.mjs";

import view from "./task-view.cjs";
import registration from "./task-reconcile.cjs";
import { inspectRetention } from "./task-retention.mjs";
import { recheckDelivery } from "./task-delivery.mjs";
import { checkDependents, dependencies } from "./task-dependencies.mjs";
import { checkReviewedPaths, removeReviewedBranches } from "./task-reviewed-cleanup.mjs";
import { lifecycle, closure, readClosure, transferFollowUp, verifyFinishedDelivery } from "./task-lifecycle.mjs";
import { verifyRecovery, changeOwner } from "./handoff.mjs";
const context = {};
function verifyBranch(root, branch, tip, remote) {
	const ref = "refs/heads/" + branch;
	check(git(root, "rev-parse", "--verify", ref) === tip, "任务 SHA 已变化");
	const upstream = git(root, "for-each-ref", "--format=%(upstream)", ref);
	const config = (key) => run(root, ["config", "--get-all", "branch." + branch + "." + key], [0, 1]).stdout;
	const destination = config("remote"),
		merge = config("merge");
	if (upstream || destination || merge) {
		check(
			remote?.name === branch &&
				remote.originId &&
				upstream === "refs/remotes/origin/" + branch &&
				destination === "origin\n" &&
				merge === ref + "\n",
			"上游不属于已登记的 origin 同名任务，保留",
		);
	}
	const refs = git(root, "for-each-ref", "--format=%(refname)", "refs/remotes/*/" + branch);
	check(!refs || (remote?.name === branch && refs === "refs/remotes/origin/" + branch), "已有其他远端跟踪分支");
	return upstream;
}
function changes(root, base, tip) {
	return git(
		root,
		"log",
		"--reverse",
		"--format=format:commit",
		"--raw",
		"--no-abbrev",
		"--no-renames",
		"-z",
		base + ".." + tip,
	);
}
function save(file, data) {
	data.updatedAt = new Date().toISOString();
	const tmp = file + "." + randomBytes(8).toString("hex") + ".new";
	writeFileSync(tmp, JSON.stringify(data), { flag: "wx", mode: 0o600 });
	try {
		renameSync(tmp, file);
	} catch (error) {
		unlinkSync(tmp);
		throw error;
	}
}
// Only inspect our records. Never infer ownership from a directory name or age.
function inventory(root, common, registered) {
	const trees = new Map();
	for (const block of registered.split("\0\0")) {
		const fields = block.split("\0");
		const name = fields.find((v) => v.startsWith("branch refs/heads/"))?.slice("branch refs/heads/".length);
		if (name)
			trees.set(name, {
				path: resolve(fields[0].slice(9)),
				tip: fields.find((v) => v.startsWith("HEAD "))?.slice(5),
			});
	}
	const tasks = [];
	for (const file of readdirSync(common)) {
		const match = /^task-worktree-([a-f0-9]{16})\.json$/.exec(file);
		if (!match) continue;
		const task = match[1],
			record = join(common, file);
		try {
			check(lstatSync(record).isFile(), "记录异常");
			const data = JSON.parse(readFileSync(record, "utf8"));
			const branch = taskBranch(task, data.label);
			const path = join(dirname(root), basename(root) + "-" + branch);
			check(data.task === task && data.root === root && data.branch === branch && data.path === path, "归属异常");
			const tree = trees.get(branch);
			const state =
				tree?.path !== path || !existsSync(path) || data.pending || (data.delivered && data.delivered !== tree.tip)
					? "CHECK"
					: data.delivered
						? "CLEANUP_PENDING"
						: data.remote
							? "PUBLISHED"
							: "ACTIVE";
			tasks.push({
				task,
				branch,
				path,
				target: data.target,
				tip: tree?.tip,
				base: data.base,
				creationBase: data.creationBase ?? data.base,
				state,
				artifactScopes: Object.keys(data.artifacts ?? {}),
				remote: data.remote?.name,
				reviewedCleanupTip: data.archivePending?.removeReviewed ? data.archivePending.tip : undefined,
				reviewedTargetTip: data.archivePending?.removeReviewed ? data.archivePending.review?.targetTip : undefined,
				delivery: data.archivePending?.review?.delivery,
				publishedTip: data.remote?.tip,
				originId: data.remote?.originId,
				createdBy: data.createdBy,
				owner: data.owner,
				history: data.history,
				reason: data.reason,
				resumeWhen: data.resumeWhen,
				publishPending: data.publishPending,
				replay: data.replay,
				integration: data.integration,
			});
		} catch (error) {
			if (error.code !== "ENOENT")
				tasks.push({
					task,
					state: "CHECK",
					issue: "登记异常",
					diagnosis: "任务登记缺损或与仓库、预期路径或分支不符。",
				});
		}
	}
	return tasks;
}
// Verify only Git facts. A missing registration never establishes ownership or cleanup permission.
function inspectLegacy(root, common, { path, branch, target, tip }) {
	const rows = view.project(git(root, "worktree", "list", "--porcelain", "-z"));
	const row = rows.slice(1).find((item) => item.path === resolve(path));
	check(row?.state === "EXTERNAL" && !row.locked && !row.task, "仅检查未登记且未锁定的附属检出");
	check(realpathSync(row.common) === common && realpathSync(row.path) === realpathSync(path), "检出路径不匹配");
	check(!existsSync(join(row.gitDir, "task-owner.json")), "存在任务归属标记，请核对原始记录");
	check(branch !== target && row.branch === branch && current(row.path) === branch, "任务分支不匹配");
	check(row.tip === tip && head(row.path) === tip, "任务提交已变化");
	check(current(root) === target, "主检出不是交付目标");
	idle(root);
	idle(row.path);
	const targetTip = head(root);
	ancestor(root, tip, targetTip);
	const entries = git(
		row.path,
		"--no-optional-locks",
		"status",
		"--porcelain",
		"-z",
		"-uall",
		"--ignored=matching",
		"--ignore-submodules=none",
	)
		.split("\0")
		.filter(Boolean);
	check(
		entries.every((entry) => entry.startsWith("!! ")),
		"存在未交付文件",
	);
	check(head(root) === targetTip && head(row.path) === tip, "检查期间提交已变动");
	return {
		status: "REVIEW",
		path: row.path,
		branch,
		tip,
		target,
		targetTip,
		ignored: entries.map((entry) => entry.slice(3)),
		required: ["prior-authorization", "task-ownership", "no-occupants", "no-unique-data"],
	};
}
async function main() {
	const [action, ...args] = process.argv.slice(2);
	if (action === "--help" && !args.length)
		return {
			status: "HELP",
			usage: [
				"status [--thread <id>] [--remote] (read only, local tracking by default)",
				"artifacts --task <id> --tip <sha> [--candidate <replaySHA>] [--before <absentPath> ... | --record <leaf> ...] (default preview)",
				"update --follow-up --task <task> --tip <sourceSHA> --transfer <id> (closed receipt only)",
				"recover --follow-up --task <task> --tip <sourceSHA> <same recovery evidence> (closed receipt only)",
				"deliver|finish|wrap [--keep-reason <why the remote is retained>]",
				"reconcile --task <id> --tip <actual checkout SHA> [--apply] (preview by default)",
				"inspect-legacy --path <path> --branch <branch> --target <target> --tip <sha> (read only)",
				"start [--target <branch>] --label <slug> [--title <name>] [--kind work|experiment|pr|long] [--from <remoteTaskBranch>]",
				"update --task <task> --tip <sha> [--title <name>] [--kind <type>] [--phase active|paused --reason <why> --resumeWhen <condition>] [--transfer <thread>]",
				"recover --task <task> --tip <sha> --previous <id> --revision <n> --ended archived|interrupted --runtime idle|notLoaded --observed <ISO> --confirmed [--interruptedTurn <id>]",
				"relink --path <legacy worktree> --tip <sha> <same recovery evidence, display only>",
				"update --task <task> --tip <sha> --reviewer <thread>",
				"inspect-retained --task <task> --tip <sha> [--review-file <json>] (read only, mode pr checks live delivery)",
				"wrap --task <task> --tip <sha> [--evidence <committed-file> | --review-file <json>]",
				"wrap --task <task> --tip <sha> [--review-file <json>] --remove-reviewed-local | --remove-reviewed-branches (latter includes origin, explicit authorization)",
				"publish --task <task> --tip <reviewedSHA> [--temporary] [--label <legacySlug>]",
				"deliver --target <branch> --task <task> --tip <reviewedSHA> [--direct] [--cleanup-remote] [--defer-cleanup]",
				"deliver and *-replay accept --include-local <remoteSHA>..<localSHA> for a reviewed linear target range",
				"prepare-replay --target <branch> --task <task> --tip <sourceSHA>",
				"prepare-release --target <branch> --task <task> --tip <sourceSHA> (detached only)",
				"review-replay|refresh-replay --task <task> --tip <sourceSHA> --candidate <detachedSHA>",
				"cancel-replay --task <task> --tip <sourceSHA> (empty replay only)",
				"deliver --direct --target <branch> --task <task> --tip <sourceSHA> --candidate <detachedSHA> [--accept <path> ...] --validation <summary> [--defer-cleanup|--cleanup-remote]",
				"integrate --task <task> --tip <reviewedSHA>",
				"finish --task <task> --tip <sourceSHA> [--released <releaseSHA>] [--cleanup-remote]",
				"finish --task <task> --tip <sourceSHA> --released <releaseSHA> --candidate <reviewedSHA> [--accept <path> ...] --validation <summary> [--cleanup-remote]",
			],
		};
	const { values } = parseArgs({
		args,
		options: {
			...Object.fromEntries(
				[
					"title",
					"owner",
					"kind",
					"reason",
					"resumeWhen",
					"phase",
					"transfer",
					"reviewer",
					"previous",
					"revision",
					"observed",
					"runtime",
					"ended",
					"interruptedTurn",
					"path",
					"evidence",
					"review-file",
					"thread",
					"keep-reason",
				].map((k) => [k, { type: "string" }]),
			),
			...(action === "reconcile" ? { apply: { type: "boolean" } } : {}),
			...(action === "inspect-legacy" ? { branch: { type: "string" } } : {}),
			...(action === "artifacts"
				? { before: { type: "string", multiple: true }, record: { type: "string", multiple: true } }
				: {}),
			direct: { type: "boolean" },
			remote: { type: "boolean" },
			"follow-up": { type: "boolean" },
			"include-local": { type: "string" },
			candidate: { type: "string" },
			released: { type: "string" },
			accept: { type: "string", multiple: true },
			validation: { type: "string" },
			"cleanup-remote": { type: "boolean" },
			"remove-reviewed-branches": { type: "boolean" },
			"remove-reviewed-local": { type: "boolean" },
			"defer-cleanup": { type: "boolean" },
			confirmed: { type: "boolean" },
			temporary: { type: "boolean" },
			label: { type: "string" },
			from: { type: "string" },
			target: { type: "string" },
			task: { type: "string" },
			tip: { type: "string" },
		},
	});
	const legacy = action === "inspect-legacy";
	const artifacts = action === "artifacts";
	const start = action === "start";
	const recover = action === "recover",
		relink = action === "relink";
	if (!recover && !relink)
		check(
			!["previous", "revision", "observed", "runtime", "ended", "confirmed", "interruptedTurn"].some(
				(k) => k in values,
			),
			"接力证据只供 recover 或 relink 使用",
		);
	check((relink || legacy) === "path" in values, "仅 relink 或 inspect-legacy 指定检出路径");
	check(
		!("reviewer" in values) || (action === "update" && !values.transfer && !!values.reviewer),
		"仅负责人用 update 登记审核线程",
	);
	const statusOnly = action === "status" && Object.keys(values).every((k) => k === "thread" || k === "remote");
	check(statusOnly || !("thread" in values || "remote" in values), "仅 status 可按线程或实时远端盘点");
	const delivering = action === "deliver";
	const release = action === "prepare-release";
	const prepare = action === "prepare-replay" || release;
	const released = values.released;
	check(
		released === undefined || (action === "finish" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(released)),
		"仅 finish 可指定已验收的发布完整 SHA",
	);
	const reviewing = action === "review-replay";
	const refresh = action === "refresh-replay";
	const cancel = action === "cancel-replay";
	const includeLocal = values["include-local"];
	if (includeLocal !== undefined)
		check(
			(delivering || prepare || reviewing || refresh || cancel) &&
				/^(?:[a-f0-9]{40}\.{2}[a-f0-9]{40}|[a-f0-9]{64}\.{2}[a-f0-9]{64})$/.test(includeLocal),
			"仅交付或重放可用 --include-local <远端完整SHA>..<本地目标完整SHA>",
		);
	const manual = delivering && values.direct && "candidate" in values;
	const manualRelease = !!released && "candidate" in values;
	check(
		reviewing || refresh || manual || manualRelease || (artifacts && "candidate" in values)
			? /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(values.candidate)
			: !("candidate" in values),
		"仅审阅、刷新、直接交付或发布复验时指定完整候选 SHA",
	);
	check(manual || manualRelease || (!("accept" in values) && !("validation" in values)), "仅人工整合交付指定验收证据");
	const cleanupRemote = values["cleanup-remote"];
	const defer = values["defer-cleanup"];
	check(!(values.direct || defer) || delivering, "仅 deliver 可指定直接交付或延后清理");
	check(!cleanupRemote || ((delivering || action === "finish") && !defer), "仅在实际收尾时指定远端清理");
	const update = action === "update",
		wrap = action === "wrap";
	const inspect = action === "inspect-retained";
	const followUp = values["follow-up"];
	const keepReason = values["keep-reason"];
	check(
		!followUp ||
			((recover || (update && values.transfer)) &&
				!values.phase &&
				!values.reason &&
				!values.resumeWhen &&
				!values.title &&
				!values.kind),
		"仅用 update --transfer 或 recover 移交已收尾任务的复查责任",
	);
	check(
		keepReason === undefined || ((delivering || wrap || action === "finish") && !cleanupRemote && !defer),
		"仅实际收尾并保留远端时记录原因",
	);
	const reviewFile = values["review-file"];
	const localOnly = values["remove-reviewed-local"];
	check(!localOnly || !values["remove-reviewed-branches"], "请选择一种审阅回收范围");
	const removeReviewed = values["remove-reviewed-branches"] || localOnly;
	check(
		!removeReviewed || (wrap && (localOnly || !keepReason) && !("evidence" in values)),
		"审阅回收范围不符，保留原因只能用于保留远端",
	);
	check(
		reviewFile === undefined || ((inspect || wrap) && reviewFile.trim() && !("evidence" in values)),
		"审阅文件仅用于 inspect-retained 或独立的 wrap 归档",
	);
	const owner = process.env.CODEX_THREAD_ID || values.owner;
	check(!values.owner || owner === values.owner, "不能冒用其他线程");
	for (const v of [owner, values.transfer, values.reviewer, values.thread])
		if (v !== undefined) check(/^[a-zA-Z0-9_.:-]{1,100}$/.test(v), "线程编号无效");
	for (const v of [values.title, values.reason, values.resumeWhen, values.evidence, keepReason])
		if (v !== undefined) check(v.trim() && v.length <= 240 && !/[\x00-\x1f]/.test(v), "任务说明无效");
	check(values.kind === undefined || ["work", "experiment", "pr", "long"].includes(values.kind), "任务类型无效");
	check(start || update || (!values.title && !values.kind), "仅创建或更新时指定标题和类型");
	check(
		update || (!values.phase && !values.reason && !values.resumeWhen && !values.transfer),
		"仅 update 可交接或暂停",
	);
	check(wrap || !values.evidence, "仅 wrap 可指定实验证据");
	check(!values.phase || ["active", "paused"].includes(values.phase), "不支持该状态");
	check(values.phase !== "paused" || (values.reason && values.resumeWhen), "暂停需原因与恢复条件");
	check(!values.temporary || action === "publish", "仅首次 publish 可声明临时分支");
	check(
		statusOnly ||
			(action === "reconcile" &&
				Object.keys(values).every((k) => ["task", "tip", "apply"].includes(k)) &&
				args.filter((x) => /^--task(?:=|$)/.test(x)).length === 1 &&
				args.filter((x) => /^--tip(?:=|$)/.test(x)).length === 1 &&
				/^[a-f0-9]{16}$/.test(values.task) &&
				/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(values.tip)) ||
			(legacy &&
				Object.keys(values).length === 4 &&
				values.path &&
				values.branch &&
				values.target &&
				/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(values.tip)) ||
			(relink &&
				values.path &&
				!values.task &&
				!values.target &&
				!values.from &&
				!values.label &&
				/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(values.tip)) ||
			(start
				? !values.task && !values.tip
				: (prepare ||
						artifacts ||
						reviewing ||
						refresh ||
						cancel ||
						inspect ||
						["publish", "deliver", "integrate", "finish", "update", "recover", "wrap"].includes(action)) &&
					values.from === undefined &&
					(action === "publish" || values.label === undefined) &&
					(delivering || prepare ? !!values.target : !values.target) &&
					/^[0-9a-f]{16}$/.test(values.task) &&
					/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(values.tip)),
		"start --target <当前分支> --label <业务短名> 或 deliver --target <交付目标> 或 publish|integrate|finish --task <编号> --tip <已审阅完整SHA>",
	);
	for (const key of [
		"GIT_DIR",
		"GIT_WORK_TREE",
		"GIT_INDEX_FILE",
		"GIT_COMMON_DIR",
		"GIT_OBJECT_DIRECTORY",
		"GIT_NAMESPACE",
	])
		check(!process.env[key], "请从普通终端执行 " + key);
	const root = realpathSync(git(process.cwd(), "rev-parse", "--show-toplevel"));
	const common = realpathSync(resolve(root, git(root, "rev-parse", "--git-common-dir")));
	if (statusOnly) {
		const registered = git(root, "worktree", "list", "--porcelain", "-z");
		const primary = realpathSync(registered.split("\0")[0].slice(9));
		const worktrees = view.project(registered);
		const tasks = inventory(primary, common, registered);
		for (const item of tasks) item.dependents = dependencies(tasks, item);
		for (const item of tasks) {
			const actual = worktrees.find((w) => w.task === item.task);
			if (item.integration && !item.integration.removed) {
				const child = worktrees.find((w) => w.parentTask === item.task);
				item.integration.currentTip = child?.tip;
				item.integration.targetMoved =
					worktrees[0].branch !== item.target || worktrees[0].tip !== item.integration.before;
			}
			if (actual)
				Object.assign(item, {
					actualBranch: actual.branch,
					actualPath: actual.path,
					actualTip: actual.tip,
					...(actual.issue ? { issue: actual.issue, diagnosis: actual.diagnosis } : {}),
					...(actual.legacyCandidate && actual.originalThread && !actual.ambiguous ? { next: "reconcile" } : {}),
					title: actual.title,
					owner: actual.owner,
					revision: actual.revision,
					createdBy: actual.createdBy,
					kind: actual.kind,
					phase: actual.phase,
				});
			if (!actual || actual.state === "CHECK" || actual.ambiguous) {
				item.state = "CHECK";
				if (!item.issue) {
					item.issue = "检出缺失";
					item.diagnosis = "未找到与登记管理目录匹配的工作树。";
				}
			} else if (actual.state === "PAUSED") item.state = "PAUSED";
			else if (actual.state === "REPLAY_PENDING") item.state = "REPLAY_PENDING";
		}
		return { status: "STATUS", root: primary, worktrees, ...lifecycle(primary, common, tasks, values) };
	}
	check(realpathSync(git(root, "rev-parse", "--absolute-git-dir")) === common, "请从主检出运行");

	if (action === "reconcile") {
		Object.assign(context, { task: values.task, tip: values.tip });
		return registration.reconcile(root, values, git);
	}
	if (legacy) return inspectLegacy(root, common, values);
	const task = start || relink ? randomBytes(8).toString("hex") : values.task;
	const activeFile = join(common, "task-worktree-" + task + ".json");
	const closedFile = join(common, "worktree-closed-" + task + ".json");
	const archiveFile = join(common, "worktree-archive-" + task + ".json");
	const archived = (inspect || removeReviewed) && !existsSync(activeFile) && existsSync(archiveFile);
	const file = followUp ? (existsSync(closedFile) ? closedFile : archiveFile) : archived ? archiveFile : activeFile;
	if (!start && !relink) check(lstatSync(file).isFile(), "任务记录异常");
	const label = start || relink ? values.label : JSON.parse(readFileSync(file, "utf8")).label;
	const branch = taskBranch(task, label);
	const path = join(dirname(root), basename(root) + "-" + branch);
	Object.assign(context, { task, branch, path, label });
	if (inspect) {
		// No lock, ownership transfer or mutation. Only an explicit PR proof requests live hosted checks.
		const data = archived ? readClosure(archiveFile, root, task) : JSON.parse(readFileSync(file, "utf8"));
		const pending = data.archivePending?.removeReviewed && data.archivePending;
		if (archived || pending) {
			const priorReview = pending ? pending.review : data.review;
			check(
				!existsSync(closedFile) &&
					data.task === task &&
					data.root === root &&
					data.branch === branch &&
					data.path === path &&
					priorReview &&
					(pending || data).tip === values.tip &&
					data.state !== "COMPLETED" &&
					current(root) === data.target,
				"缺少匹配的待核对归档",
			);
			const attached = !!pending && existsSync(path);
			checkReviewedPaths(data, attached);
			if (attached) check(head(path) === values.tip, "任务提交已变化");
			const before = head(root);
			const result = inspectRetention({ ...data, archivePending: undefined }, values.tip, before, reviewFile);
			check(
				head(root) === before && current(root) === data.target && (!attached || head(path) === values.tip),
				"核对期间目标变化",
			);
			return { ...context, status: "REVIEW", ...result, archived, priorReview, owner: data.owner, readOnly: true };
		}
		const row = view.project(git(root, "worktree", "list", "--porcelain", "-z")).find((w) => w.task === task);
		check(
			data.task === task &&
				data.root === root &&
				data.branch === branch &&
				data.path === path &&
				row?.path === path &&
				row.branch === branch &&
				row.tip === values.tip &&
				!row.locked &&
				!row.ambiguous &&
				row.state !== "CHECK" &&
				current(root) === data.target,
			"目标、任务登记或源 SHA 变化",
		);
		const before = head(root);
		const result = inspectRetention(data, values.tip, before, reviewFile);
		check(head(root) === before && head(path) === values.tip && current(root) === data.target, "核对期间提交变化");
		return { ...context, status: "REVIEW", ...result, owner: data.owner, readOnly: true };
	}
	const lock = join(common, "rebase2main.lock");
	// Creation has unique names and does not require the shared delivery lock.
	if (start) {
		const target = values.target ?? current(root),
			initial = head(root);
		check(current(root) === target && git(root, "symbolic-ref", "HEAD") === "refs/heads/" + target, "当前分支不是目标");
		idle(root);
		const status = git(root, "--no-optional-locks", "status", "--porcelain", "-z", "-uall");
		const registered = git(root, "worktree", "list", "--porcelain", "-z");
		check(
			!existsSync(path) && !existsSync(file) && !registered.includes("branch refs/heads/" + branch + "\0"),
			"任务已存在",
		);
		const pending = inventory(root, common, registered).filter(
			(item) => item.state === "CHECK" || item.state === "CLEANUP_PENDING",
		);
		const remote = values.from === undefined ? undefined : resume(root, values.from);
		const checkout = remote?.tip ?? initial;
		const base = remote ? git(root, "merge-base", initial, checkout) : initial;
		if (remote) {
			check(label && remote.name !== target && checkout !== base, "接力需短名和尚未合入的任务");
			linear(root, base, checkout);
		}
		git(root, "worktree", "add", "--no-track", "-b", branch, path, checkout);
		const data = {
			...context,
			owner,
			createdBy: owner,
			history: [],
			revision: 0,
			title: values.title || label || branch,
			kind: values.kind || "work",
			phase: "active",
			createdAt: new Date().toISOString(),
			root,
			target,
			base,
			creationBase: base,
			remote,
			gitDir: git(path, "rev-parse", "--absolute-git-dir"),
		};
		writeFileSync(join(data.gitDir, "task-owner.json"), JSON.stringify({ task }), { flag: "wx", mode: 0o600 });
		save(file, data);
		check(head(path) === checkout && current(path) === branch, "新检出状态异常");
		return {
			...data,
			tip: checkout,
			messageFile: join(data.gitDir, "commit-message.txt"),
			status: "STARTED",
			...(data.kind === "work" && owner
				? { artifactSetup: ["artifacts", "--task", task, "--tip", checkout, "--before", "<absentPath>"] }
				: {}),
			pending,
			primaryDirty: !!status,
		};
	}
	const deadline = Date.now() + 5 * 60_000;
	for (;;) {
		try {
			mkdirSync(lock);
			break;
		} catch (e) {
			if (e.code !== "EEXIST" || Date.now() >= deadline) throw Error("整合锁不可用，请稍后重新核验，不抢锁");
			await sleep(160 + Math.floor(Math.random() * 320));
		}
	}
	try {
		if (followUp) {
			check(!existsSync(activeFile) && existsSync(closedFile) !== existsSync(archiveFile), "需要唯一已收尾回执");
			const record = readClosure(file, root, task);
			const follow = transferFollowUp(record, values, owner, recover);
			save(file, { ...record, followUp: follow });
			return {
				status: "FOLLOW_UP_UPDATED",
				task,
				followUpOwner: follow.owner,
				followUpRevision: follow.revision,
				closedBy: record.closedBy,
				displayOnly: true,
			};
		}
		if (relink) {
			const rows = view.project(git(root, "worktree", "list", "--porcelain", "-z"));
			const row = rows.slice(1).find((r) => r.path === resolve(values.path));
			check(
				row?.relatedThread &&
					!row.owner &&
					!row.ambiguous &&
					!row.locked &&
					row.tip === values.tip &&
					row.branch &&
					realpathSync(row.path) === row.path &&
					realpathSync(row.gitDir) === row.gitDir &&
					dirname(row.gitDir) === join(common, "worktrees") &&
					current(row.path) === row.branch &&
					head(row.path) === row.tip,
				"只允许更新已核实的历史关联",
			);
			idle(row.path);
			const next = verifyRecovery(values, row.relatedThread, row.revision);
			const record = {
				...changeOwner(
					{ owner: row.relatedThread, history: row.history, revision: row.revision },
					next,
					values.ended,
					values.observed,
					values.interruptedTurn,
				),
				branch: row.branch,
				source: row.originalThread,
			};
			save(join(row.gitDir, "task-dialogue.json"), record);
			return { status: "RELINKED", relatedThread: next, revision: record.revision, displayOnly: true };
		}
		check(lstatSync(file).isFile(), "任务记录异常");
		const resumeCleanup = (record, verified) =>
			removeReviewedBranches(record, {
				context,
				owner,
				tip: values.tip,
				reviewFile,
				receipt: archiveFile,
				localOnly,
				retentionReason: keepReason,
				save,
				verifyBranch,
				verified,
			});
		if (archived) {
			check(!existsSync(activeFile) && !existsSync(closedFile), "存在其他任务登记或回执");
			return resumeCleanup(readClosure(archiveFile, root, task));
		}
		const data = JSON.parse(readFileSync(file, "utf8"));
		const interrupted = removeReviewed && data.archivePending;
		check(
			data.task === task &&
				data.branch === branch &&
				data.path === path &&
				data.root === root &&
				data.target !== branch &&
				!data.pending &&
				(!data.archivePending ||
					(interrupted?.removeReviewed &&
						interrupted.tip === values.tip &&
						interrupted.review &&
						owner &&
						data.owner === owner)),
			"任务不匹配或上次变基未通过复验",
		);
		// The active record journals the reviewed snapshot until the archive receipt is durable.
		// If the process stopped after worktree removal, only settle that same task and snapshot.
		const settleReview = (proof) => {
			checkReviewedPaths(data);
			check(!existsSync(closedFile), "已存在完成回执");
			if (!existsSync(archiveFile)) {
				const record = closure(data, values.tip, proof.targetTip, undefined, true, proof, false);
				save(archiveFile, {
					...data,
					...record,
					phase: "archived",
					review: proof,
					sourceContained: false,
					keepReason: undefined,
					state: "CLEANUP_PENDING",
					cleanupStage: "verify",
				});
			}
			const record = readClosure(archiveFile, root, task);
			check(
				record.cleanupStage === "verify" &&
					record.owner === owner &&
					record.tip === values.tip &&
					record.gitDir === data.gitDir &&
					JSON.stringify(record.remote) === JSON.stringify(data.remote) &&
					JSON.stringify(record.review) === JSON.stringify(proof),
				"收尾回执与任务不匹配",
			);
			unlinkSync(activeFile);
			return resumeCleanup(record, interrupted ? undefined : proof);
		};
		if (interrupted) {
			check(!!interrupted.localOnly === !!localOnly, "请按中断前的范围续办");
			delete data.archivePending;
			if (!existsSync(path)) return settleReview(interrupted.review);
		}
		const reviewInput = reviewFile ?? interrupted?.review;
		check(!removeReviewed || reviewInput, "首次清理审阅分支必须指定 --review-file");
		if (action === "finish" && data.delivered && !existsSync(path)) {
			check(!released && !keepReason && !lstatSync(archiveFile, { throwIfNoEntry: false }), "收尾范围或归档状态不符");
			const tip = values.tip;
			const end = verifyFinishedDelivery(data, owner, tip, cleanupRemote);
			const accepted = data.replay?.tip ?? tip;
			const record = closure(data, tip, end, accepted, false, undefined, true);
			if (lstatSync(closedFile, { throwIfNoEntry: false })) {
				// The previous process may have stopped between saving the receipt and unlinking the registration.
				const prior = readClosure(closedFile, root, task);
				check(
					prior.state === "COMPLETED" &&
						prior.closedBy === owner &&
						prior.tip === tip &&
						prior.target === data.target &&
						prior.deliveredTip === accepted &&
						prior.disposition === record.disposition &&
						(!prior.replay || JSON.stringify(prior.replay) === JSON.stringify(record.replay)) &&
						prior.worktreeRemoved &&
						prior.localBranchRemoved &&
						prior.remoteBranchRemoved &&
						JSON.stringify(prior.remote) === JSON.stringify(record.remote),
					"已存在的完成回执与原任务不符",
				);
				ancestor(root, accepted, prior.targetTip);
				ancestor(root, prior.targetTip, end);
			} else save(closedFile, record);
			unlinkSync(file);
			return {
				...context,
				status: "COMPLETED",
				completionReceipt: closedFile,
				resumed: true,
				tip: accepted,
				...(data.replay ? { sourceTip: tip, replay: data.replay } : {}),
				worktreeRemoved: true,
				localBranchRemoved: true,
				remoteBranchRemoved: true,
			};
		}
		if (data.createdAt)
			check(JSON.parse(readFileSync(join(data.gitDir, "task-owner.json"), "utf8")).task === task, "任务身份不符");
		if (data.integration) {
			context.replayPath = data.integration.path;
			check(
				(action === "finish" && (data.delivered || released)) ||
					artifacts ||
					(!data.delivered &&
						(reviewing ||
							refresh ||
							manual ||
							cancel ||
							(update && !values.transfer && !values.reviewer && !values.kind))),
				"已有整合现场，只能在原任务审阅、刷新、交付或验收后 finish",
			);
		} else check(!reviewing && !refresh && !manual && !cancel && !released, "没有登记的整合现场");
		if (recover) {
			check(
				data.createdAt && data.owner && !data.delivered && !data.remoteBranchRemoved,
				"不能接管无归属或已交付的任务",
			);
			check(
				realpathSync(path) === path &&
					git(path, "rev-parse", "--absolute-git-dir") === data.gitDir &&
					current(path) === branch &&
					head(path) === values.tip,
				"原检出、分支或提交已变化",
			);
			const row = view.project(git(root, "worktree", "list", "--porcelain", "-z")).find((r) => r.task === task);
			check(
				row && !row.locked && !row.ambiguous && row.state !== "CHECK" && row.tip === values.tip,
				"任务锁定或登记漂移",
			);
			idle(path);
			const to = verifyRecovery(values, data.owner, data.revision);
			const next = { ...data, ...changeOwner(data, to, values.ended, values.observed, values.interruptedTurn) };
			save(file, next);
			return {
				...context,
				status: "RECOVERED",
				owner: to,
				previousOwner: data.owner,
				revision: next.revision,
				phase: data.phase,
				tip: values.tip,
			};
		}
		check(!data.owner || data.owner === owner, "非负责线程，保留现场");
		if (update) {
			check(owner && data.owner === owner && !data.delivered, "仅负责线程可以更新未交付任务");
			check(
				realpathSync(path) === path &&
					git(path, "rev-parse", "--absolute-git-dir") === data.gitDir &&
					current(path) === branch &&
					head(path) === values.tip,
				"检出变化，先核对",
			);
			idle(path);
			const next = {
				...data,
				title: values.title ?? data.title,
				kind: values.kind ?? data.kind,
				phase: values.phase ?? data.phase,
				...changeOwner(data, values.transfer ?? owner, "transferred"),
				reviewers: values.reviewer ? [...new Set([...(data.reviewers ?? []), values.reviewer])] : data.reviewers,
				reason: values.phase === "active" ? undefined : (values.reason ?? data.reason),
				resumeWhen: values.phase === "active" ? undefined : (values.resumeWhen ?? data.resumeWhen),
			};
			save(file, next);
			return {
				...context,
				status: "UPDATED",
				title: next.title,
				kind: next.kind,
				phase: next.phase,
				owner: next.owner,
				revision: next.revision,
			};
		}
		check(data.phase !== "paused", "暂停中，需由负责线程恢复");
		if (wrap) check(owner && owner === data.owner, "未登记负责人，不自动回收");
		const target = data.target;
		const primary = () => {
			idle(root);
			check(git(root, "symbolic-ref", "HEAD") === "refs/heads/" + target, "目标分支变化");
			return head(root);
		};
		const verify = (tip) => {
			check(
				!lstatSync(path).isSymbolicLink() &&
					realpathSync(path) === path &&
					git(path, "rev-parse", "--absolute-git-dir") === data.gitDir &&
					git(path, "symbolic-ref", "HEAD") === "refs/heads/" + branch &&
					head(path) === tip,
				"检出归属或提交变化",
			);
			check(
				!git(root, "worktree", "list", "--porcelain", "-z")
					.split("\0\0")
					.find((entry) => entry.includes("branch refs/heads/" + branch + "\0locked")),
				"检出锁定",
			);
			idle(path);
			verifyBranch(root, branch, tip, data.remote);
			if (action !== "publish" && !artifacts) clean(path);
		};
		const before = primary();
		// Replay on the local tip, but only advance origin from the exact reviewed remote tip.
		const remoteBefore = includeLocal?.split("..")[0] ?? before;
		if (includeLocal) {
			check(includeLocal === remoteBefore + ".." + before, "本地目标已变化，请重新核对推送范围");
			requireTarget(root, target, remoteBefore);
			linear(root, remoteBefore, before);
			context.remoteBefore = remoteBefore;
		}
		let tip = values.tip;
		verify(tip);
		if (artifacts) {
			const { registerArtifacts } = await import("./task-artifacts.mjs");
			return { ...context, ...registerArtifacts(data, owner, values, () => save(file, data)) };
		}
		if (keepReason) check(data.remote, "该任务没有要保留的远端");
		const archive = wrap && !!(values.evidence || reviewInput);
		if (wrap && values.evidence) {
			check(
				data.kind === "experiment" && !data.remote && !data.delivered && tip !== data.base,
				"仅本地未交付的实验可归档",
			);
			check(git(root, "cat-file", "-t", tip + ":" + values.evidence) === "blob", "证据必须是已提交文件");
		}
		check(tip !== data.base || (wrap && !data.remote && !archive), "没有任务提交");
		linear(root, data.base, tip);
		ancestor(root, data.base, before);
		if (action === "publish") {
			check(
				!data.delivered && (values.label === undefined || (!data.label && !data.remote)),
				"只能为未发布的旧任务补短名",
			);
			const name = data.remote?.name ?? (data.label ? branch : taskBranch(task, values.label ?? "handoff"));
			let remote;
			try {
				remote = publish(root, data, name, tip, values.temporary);
			} catch (error) {
				// Keep the reviewed inputs, never the Git diagnostic or authenticated URL.
				save(file, { ...data, publishPending: { tip, name, at: new Date().toISOString() } });
				throw error;
			}
			// Persist the verified publication before touching local config so a retry can repair missing tracking.
			save(file, { ...data, remote, publishPending: undefined });
			let upstream;
			if (name === branch) {
				const tracking = "refs/remotes/origin/" + branch;
				if (!verifyBranch(root, branch, tip, remote)) {
					check(git(root, "rev-parse", "--verify", tracking) === tip, "已推送，跟踪引用不一致，保留现场");
					git(root, "branch", "--set-upstream-to=" + tracking, "--", branch);
				}
				check(
					verifyBranch(root, branch, tip, remote) === tracking && git(root, "rev-parse", "--verify", tracking) === tip,
					"已推送，上游回读失败",
				);
				upstream = "origin/" + branch;
			}
			// Publication is already verified. A local inspection failure must not invite another push.
			const cleanupReview = [];
			if (existsSync(join(data.gitDir, "commit-message.txt"))) cleanupReview.push("message-file");
			try {
				const { hasUnregisteredIgnored } = await import("./task-artifacts.mjs");
				if (hasUnregisteredIgnored(data)) cleanupReview.push("unregistered-ignored");
			} catch {
				cleanupReview.push("artifact-check-incomplete");
			}
			return {
				...context,
				status: "PUBLISHED",
				cleanupReview,
				remote: "origin/" + name,
				tip,
				temporary: remote.temporary,
				upstream,
			};
		}
		if (data.remote) {
			check(data.remote.tip === tip, "请先发布本次最新提交");
			verifyRemote(root, data.remote);
			const tracking = "refs/remotes/origin/" + data.remote.name;
			if (run(root, ["show-ref", "--verify", "--quiet", tracking], [0, 1]).status === 0)
				check(git(root, "rev-parse", tracking) === tip, "本地记录显示远端已变化");
		}
		let replay = data.replay;
		const ownCheckpoint = (proof) => {
			const direct = delivering || (prepare && !release) || reviewing || refresh || cancel;
			const continuing = action === "finish" && data.delivered === tip && data.requirePush && data.directBefore;
			if (continuing) {
				check(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(data.directBefore), "缺少原直接交付基线");
				if (replay) check(replay.before === data.directBefore, "直接交付重放基线变化");
				else linear(root, data.directBefore, tip);
			}
			check(
				data.kind === "work" ||
					(proof?.mode === "pr" && ["pr", "long"].includes(data.kind)) ||
					(data.kind === "long" && !proof && !released && (direct || continuing || temporaryCleanup)),
				"任务类型或交付记录不适用，长期任务需独占直接交付或核实 PR 证据",
			);
			check(
				data.createdAt &&
					owner &&
					data.createdBy === owner &&
					data.owner === owner &&
					!data.history?.length &&
					!data.reviewers?.length &&
					data.remote?.name === branch &&
					data.remote.originId &&
					verifyBranch(root, branch, tip, data.remote) &&
					git(root, "rev-parse", "refs/remotes/origin/" + branch) === tip,
				"非本线程独占的同名进度分支，保留并核对协作范围",
			);
			verifyRemote(root, data.remote);
			checkPullRequests(root, branch);
		};
		const persist = () => save(file, data);
		// A later finish retry must not restore automatic deletion after an explicit retention request.
		if (keepReason && (data.remote.temporary || data.kind === "long") && data.keepRemoteReason !== keepReason) {
			data.keepRemoteReason = keepReason;
			persist();
		}
		check(!(data.kind === "long" && cleanupRemote && data.keepRemoteReason), "长期任务已有明确保留记录");
		const retainedReason = cleanupRemote ? undefined : (keepReason ?? data.keepRemoteReason);
		const removeRemote = cleanupRemote || (data.remote?.temporary && !retainedReason);
		const temporaryCleanup = removeRemote && !cleanupRemote && (wrap || action === "finish");
		let review;
		if (reviewInput) {
			check(
				!data.delivered && data.remote && !data.remote.temporary && data.phase === "active",
				"仅归档未合入且保留同名远端的普通任务",
			);
			review = inspectRetention(data, tip, before, reviewInput).review;
			check(review, "审阅记录未核实");
		}
		const open = (conflicts) => openReplay(data, tip, before, context, persist, conflicts);
		if (prepare || reviewing || refresh || manual || cancel) {
			check(!data.delivered && !replay && data.remote, "需要未交付的已推送任务");
			check(!values.target || values.target === target, "交付目标不符");
			ownCheckpoint();
			if (!includeLocal) requireTarget(root, target, before);
			check(before !== data.base, "目标未分叉，无需人工整合");
			if (release) data.base = releaseBase(root, data, tip, before);
			sourceSeries(root, data, tip, before);
			if (cancel) {
				const session = data.integration;
				verifyReplay(data, tip, session.before, true);
				const history = git(session.path, "reflog", "show", "--format=%H", "HEAD").split("\n");
				check(!session.refresh && history.every((sha) => sha === session.before), "整合含独有历史，保留现场");
				await removeReplay(data, tip, session.before);
				delete data.integration;
				persist();
				return { ...context, status: "REPLAY_CANCELLED", tip };
			}
			const ready = { status: "REPLAY_READY", before, sourceTip: tip, target };
			if (release) {
				const proof = replaySeries(root, data, tip, before, undefined, open, context);
				return { ...context, ...ready, status: "RELEASE_READY", replay: proof };
			}
			if (prepare) {
				const result = prepareReplay(data, tip, before, open);
				return { ...context, ...ready, ...result };
			}
			verifyReplay(data, tip, values.candidate);
			if (refresh) {
				const result = refreshReplay(data, before, values.candidate, persist);
				return { ...context, ...ready, ...result };
			}
			if (
				reviewing &&
				data.integration.refresh?.to === before &&
				data.integration.refresh.candidate !== values.candidate
			) {
				linear(root, before, values.candidate);
				data.integration.before = before;
				delete data.integration.refresh;
			}
			if (data.integration.before !== before) {
				context.next = "refresh-replay";
				throw Error("目标已前进，刷新本任务候选并重新验收");
			}
			const report = reviewReplay(data, tip, values.candidate);
			if (reviewing) {
				recordReview(data, report);
				persist();
				return { ...context, status: "REPLAY_REVIEW", ...report };
			}
			replay = validateReview(data, report, values.accept ?? [], values.validation);
			context.sourceTip = tip;
			context.replay = replay;
		} else if (
			!released &&
			(cleanupRemote ||
				(values.direct && data.remote) ||
				(data.kind === "long" && data.remote && (delivering || temporaryCleanup)))
		)
			ownCheckpoint();
		// A locked release appends its own commits to the exact replay. Bind both endpoints,
		// and never accept a detached checkout or an equivalent patch as proof of publication.
		if (released && data.delivered) {
			check(["release", "reviewed-release"].includes(replay?.mode) && replay.tip === released, "已验收的发布提交变化");
			check(!manualRelease || replay.mode === "reviewed-release", "自动重放不接受人工验收参数");
		}
		if (released && !data.delivered) {
			const session = data.integration;
			check(!replay && !session.refresh && !session.removed, "整合现场不适用发布收尾");
			check(!manualRelease || session.review, "缺少原候选的审阅记录");
			ownCheckpoint();
			verifyReplay(data, tip, released, !data.artifacts?.replay);
			requireTarget(root, target, before);
			const count = sourceSeries(root, data, tip, session.before).length;
			if (session.review) {
				replay = reviewedRelease(data, tip, values.candidate, released, before, values.accept ?? [], values.validation);
			} else {
				linear(root, session.before, released);
				linear(root, released, before);
				const copies = git(root, "rev-list", "--reverse", session.before + ".." + released).split("\n");
				check(copies.length > count, "缺少逐笔重放后的发布提交");
				const proof = replaySeries(root, data, tip, session.before, copies[count - 1]);
				replay = { ...proof, mode: "release", replayTip: proof.tip, tip: released };
			}
			Object.assign(data, { delivered: tip, replay, requirePush: true });
			persist();
		} else if (data.replay) {
			check(
				action === "finish" &&
					data.delivered === tip &&
					data.requirePush &&
					/^[0-9a-f]{40,64}$/.test(replay.before) &&
					/^[0-9a-f]{40,64}$/.test(replay.tip),
				"已重放，使用原任务 SHA 执行 finish",
			);
			ownCheckpoint();
			if (replay.mode === "reviewed-release") {
				check(data.integration?.before === replay.before, "人工发布基线变化");
				sourceSeries(root, data, tip, replay.before);
				const proof = reviewedRelease(
					data,
					tip,
					manualRelease ? values.candidate : replay.replayTip,
					replay.tip,
					before,
					manualRelease ? (values.accept ?? []) : replay.requiredPaths,
					manualRelease ? values.validation : replay.validation,
				);
				check(JSON.stringify(proof) === JSON.stringify(replay), "人工发布验收回执不匹配");
			} else if (replay.mode === "reviewed") {
				check(data.integration?.before === replay.before && data.integration.source === tip, "验收基线变化");
				sourceSeries(root, data, tip, replay.before);
				const report = reviewReplay(data, tip, replay.tip);
				const proof = validateReview(data, report, replay.requiredPaths, replay.validation);
				check(JSON.stringify(proof) === JSON.stringify(replay), "人工整合回执不匹配");
			} else if (replay.mode === "release") {
				check(data.integration?.before === replay.before && data.integration.source === tip, "发布基线变化");
				replaySeries(root, data, tip, replay.before, replay.replayTip);
				linear(root, replay.replayTip, replay.tip);
			} else replaySeries(root, data, tip, replay.before, replay.tip);
		}
		const finish = async (end) => {
			const accepted = replay?.tip ?? tip;
			check(!existsSync(closedFile) && !existsSync(archiveFile), "已有收尾回执，先核对现场");
			let receipt;
			check(!data.delivered || data.delivered === tip, "与已整合提交不符");
			if (!archive) ancestor(root, accepted, end);
			if (!archive || removeReviewed) checkDependents(common, data);
			if (!archive && data.artifacts) {
				const { retireArtifacts } = await import("./task-artifacts.mjs");
				const recheck = () => {
					verify(tip);
					check(primary() === end, "目标变化，保留产物");
					if (data.remote || data.requirePush) requireTarget(root, target, end);
				};
				data.clearedArtifacts = await retireArtifacts(data, owner, tip, accepted, recheck, persist);
				context.clearedArtifacts = data.clearedArtifacts;
				persist();
			}
			clean(path, true);
			check(!existsSync(join(data.gitDir, "commit-message.txt")), "本次提交说明仍在，核对归属后再收尾");
			const { runWorktreeCleanup } = await import("../../cleanup-agent-resources/scripts/worktree-cleanup.mjs");
			const { report } = await runWorktreeCleanup({
				repo: root,
				cwd: root,
				worktree: path,
			});
			const entry = report.worktrees.find((w) => w.branch === branch && resolve(w.path) === path);
			// Generic cleanup must refuse managed tasks. Only the owner, after verifying delivery,
			// may consume a preview where this exact task marker is the sole blocker.
			const managedOnly =
				entry?.decision === "blocked" &&
				entry.managedTask === task &&
				entry.blockers.length === 1 &&
				entry.blockers[0] === "managed-task";
			check(
				report.processObservation === "known" &&
					(managedOnly || (entry?.decision === "would-remove" && !entry.blockers.length)) &&
					!entry.stopPids.length &&
					!entry.occupied.length,
				"占用或清理预检未通过，保留检出",
			);
			verify(tip);
			clean(path, true);
			if (!archive) ancestor(root, accepted, primary());
			else {
				if (review) {
					ownCheckpoint(review);
					if (removeReviewed) {
						protectDefault(root, branch);
						checkReviewedPaths(data, true);
						checkDependents(common, data);
					}
					if (review.mode === "pr") recheckDelivery(data, tip, review.delivery);
					else requireTarget(root, target, end);
					if (review.mode === "pr") checkSourceRefs(root, data, review.commits[0].source, review.delivery);
					else sourceSeries(root, data, tip, end);
					check(
						primary() === end && !existsSync(join(common, "worktree-archive-" + task + ".json")),
						"目标变化或归档回执已存在",
					);
					verify(tip);
					clean(path, true);
				} else primary();
				save(file, { ...data, archivePending: { tip, evidence: values.evidence, review, removeReviewed, localOnly } });
			}
			if (replay) {
				ownCheckpoint();
				requireTarget(root, target, end);
				if (["reviewed", "release", "reviewed-release"].includes(replay.mode)) {
					receipt = join(common, "worktree-replay-" + task + ".json");
					save(receipt, { task, branch, target, base: data.base, owner, replay });
				}
				if (data.integration && !data.integration.removed) {
					await removeReplay(data, tip, accepted);
					data.integration.removed = true;
					persist();
					delete context.replayPath;
					verify(tip);
					clean(path, true);
					ancestor(root, accepted, primary());
					ownCheckpoint();
					requireTarget(root, target, end);
				}
			}
			if (!replay && data.remote?.temporary && retainedReason) requireTarget(root, target, end);
			if (!replay && removeRemote) {
				checkDependents(common, data);
				// Only detach our verified temporary tracking pair. Shared branches keep their upstream until local deletion.
				const detach = verifyBranch(root, branch, tip, data.remote);
				retire(root, data, tip, tip, cleanupRemote);
				context.remoteBranchRemoved = true;
				if (detach && verifyBranch(root, branch, tip, data.remote))
					git(root, "branch", "--unset-upstream", "--", branch);
				// A later local cleanup retry must not target a newly recreated remote branch.
				save(file, {
					...data,
					delivered: tip,
					requirePush: true,
					remote: undefined,
					removedRemote: data.remote,
					remoteBranchRemoved: true,
				});
				verify(tip);
				clean(path, true);
				ancestor(root, tip, primary());
			}
			// If Git refuses removal and the original checkout is still intact, allow a fresh review.
			try {
				git(root, "worktree", "remove", "--", path);
			} catch (error) {
				if (archive && existsSync(path)) {
					verify(tip);
					save(file, data);
				}
				throw error;
			}
			const list = git(root, "worktree", "list", "--porcelain", "-z").split("\0");
			check(
				!existsSync(path) &&
					!list.includes("branch refs/heads/" + branch) &&
					!list.some((row) => row.startsWith("worktree ") && resolve(row.slice(9)) === path),
				"检出仍存在",
			);
			if (archive) {
				if (removeReviewed) return settleReview(review);
				verifyBranch(root, branch, tip, data.remote);
				const receipt = archiveFile;
				const record = closure(data, tip, end, accepted, true, review, false, keepReason);
				save(receipt, {
					...data,
					...record,
					evidence: values.evidence,
					review,
					phase: "archived",
				});
				unlinkSync(file);
				return {
					...context,
					status: "ARCHIVED",
					tip,
					receipt,
					keepReason: record.keepReason,
					followUpOwner: record.followUp.owner,
					...(review
						? {
								disposition: review.mode,
								delivery: review.delivery,
								sourceContained: false,
								targetTip: end,
								remoteBranchRemoved: false,
								remote: "origin/" + data.remote.name,
							}
						: {}),
					worktreeRemoved: true,
					localBranchRemoved: false,
				};
			}
			ancestor(root, accepted, primary());
			verifyBranch(root, branch, tip, data.remote);
			checkDependents(common, data);
			git(root, "branch", "-d", "--", branch);
			run(root, ["show-ref", "--verify", "--quiet", "refs/heads/" + branch], [1]);
			if (replay && removeRemote) {
				checkDependents(common, data);
				context.worktreeRemoved = true;
				context.localBranchRemoved = true;
				retire(root, data, tip, accepted, cleanupRemote);
				context.remoteBranchRemoved = true;
			}
			const removed = context.remoteBranchRemoved ?? data.remoteBranchRemoved ?? false;
			const record = closure(data, tip, end, accepted, false, undefined, removed, retainedReason);
			save(closedFile, record);
			unlinkSync(file);
			return {
				...context,
				status: "COMPLETED",
				completionReceipt: closedFile,
				...(record.keepReason
					? {
							retainedRemote: {
								name: record.remote.name,
								tip: record.remote.tip,
								reason: record.keepReason,
								followUpOwner: record.followUp.owner,
							},
						}
					: {}),
				receipt,
				tip: accepted,
				...(replay ? { sourceTip: tip, replay } : {}),
				worktreeRemoved: true,
				localBranchRemoved: true,
				remoteBranchRemoved: removed,
			};
		};
		if (action === "finish" || wrap) {
			if (
				wrap &&
				!archive &&
				tip !== data.base &&
				run(root, ["merge-base", "--is-ancestor", tip, before], [0, 1]).status === 1
			) {
				return {
					...context,
					status: "RETAINED",
					reason: "目标未包含该提交，保留现场并核实是否等价、被取代或仍有遗漏",
					next: "inspect-retained",
					target,
					targetTip: before,
					sourceContained: false,
					worktreeRemoved: false,
					localBranchRemoved: false,
					remoteBranchRemoved: false,
					tip,
				};
			}
			if (data.requirePush) requireTarget(root, target, before);
			return await finish(before);
		}
		if (delivering) {
			check(values.target === target, "交付目标不符");
			if (!includeLocal) requireTarget(root, target, before);
		}
		check(!data.delivered, "已经整合，请核对后执行 finish");
		check(
			run(root, ["merge-base", "--is-ancestor", tip, before], [0, 1]).status === 1,
			"已经包含任务，核对后执行 finish",
		);
		const fork = git(root, "merge-base", before, tip);
		const rebased = fork !== before;
		if (!rebased && data.kind === "long" && data.remote && delivering) sourceSeries(root, data, tip, before);
		if (rebased && data.remote && values.direct) {
			if (!manual) {
				replay = replaySeries(root, data, tip, before, undefined, open, context);
				await removeReplay(data, tip, replay.tip);
				delete data.integration;
				delete context.replayPath;
				persist();
			}
			context.sourceTip = tip;
			context.replay = replay;
		} else if (rebased) {
			check(!data.remote, "已推送任务与目标分叉。获准直接交付的自有进度分支用 deliver --direct，其他情况核实共享边界");
			check(fork === data.base, "部分提交已经共享，停止变基");
			check(
				!git(
					root,
					"for-each-ref",
					"--contains",
					git(root, "rev-list", "--reverse", fork + ".." + tip).split("\n")[0],
					"--format=%(refname)",
					"refs/remotes",
					"refs/tags",
					"refs/heads",
				)
					.split("\n")
					.some((ref) => ref && ref !== "refs/heads/" + branch),
				"任务已有其他引用",
			);
			const original = changes(root, fork, tip);
			save(file, { ...data, pending: { before, tip } });
			git(
				path,
				"-c",
				"rebase.updateRefs=false",
				"-c",
				"rebase.autoSquash=false",
				"-c",
				"rerere.enabled=false",
				"rebase",
				"--no-autostash",
				"--no-fork-point",
				before,
			);
			tip = head(path);
			context.tip = tip;
			verify(tip);
			linear(root, before, tip);
			check(tip !== before && changes(root, before, tip) === original, "变基后逐笔差异变化，须人工复验");
			data.creationBase ??= data.base;
			data.base = before;
			save(file, data);
		}
		const accepted = replay?.tip ?? tip;
		linear(root, before, accepted);
		git(root, "diff", "--check", before, accepted);
		const prior = git(root, "status", "--porcelain", "-z", "-uall");
		const staged = git(root, "diff", "--cached", "--raw", "--no-abbrev", "-z");
		const touched = git(root, "diff", "--no-renames", "--name-only", "-z", before, accepted)
			.split("\0")
			.filter(Boolean);
		const local = git(root, "status", "--porcelain", "-z", "--no-renames", "--ignored=matching", "-uall")
			.split("\0")
			.filter(Boolean)
			.map((row) => row.slice(3).replace(/\/$/, ""));
		check(
			!touched.some((f) => local.some((p) => p === f || p.startsWith(f + "/") || f.startsWith(p + "/"))),
			"目标文件存在重叠改动",
		);
		verify(tip);
		if (replay) {
			if (manual) verifyReplay(data, tip, accepted);
			ownCheckpoint();
		}
		if (replay || includeLocal) requireTarget(root, target, remoteBefore);
		check(primary() === before, "目标已变化");
		git(root, "merge", "--ff-only", "--no-autostash", "--no-overwrite-ignore", accepted);
		check(
			primary() === accepted &&
				git(root, "diff", "--cached", "--raw", "--no-abbrev", "-z") === staged &&
				git(root, "status", "--porcelain", "-z", "-uall") === prior,
			"合后目标或原有差异变化，请核实，勿重试",
		);
		linear(root, remoteBefore, accepted);
		if (data.kind === "long" && data.remote && delivering) data.directBefore = before;
		Object.assign(data, { delivered: tip, replay, requirePush: delivering });
		persist();
		if (delivering) {
			Object.assign(context, {
				target,
				before,
				tip: accepted,
				rebased,
				linearHistory: true,
				localIntegrated: true,
			});
			pushTarget(root, target, remoteBefore, accepted);
			context.targetPushed = true;
			if (defer) return { ...context, status: "PUSHED", tip: accepted, sourceTip: tip };
			return await finish(accepted);
		}
		return {
			...context,
			status: "INTEGRATED",
			target,
			before,
			tip,
			rebased,
			linearHistory: true,
		};
	} finally {
		rmdirSync(lock);
	}
}
try {
	console.log(JSON.stringify(await main()));
} catch (e) {
	console.log(JSON.stringify({ ...context, status: "BLOCKED", reason: e.message }));
	process.exitCode = 1;
}
