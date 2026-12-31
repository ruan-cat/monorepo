import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ancestor, check, current, git, head, idle, linear, run } from "./task-git.mjs";
import { remoteSnapshot, taskBranch } from "./task-remote.mjs";
import { checkReviewedPaths } from "./task-reviewed-cleanup.mjs";
import { verifyRemovedReplay } from "./task-replay.mjs";
import { changeOwner, verifyRecovery } from "./handoff.mjs";

// A closure receipt outlives the active registration. It never grants permission to delete a ref.
export function closure(data, tip, targetTip, accepted, archive, review, removed, keepReason) {
	const remote = data.remote ?? data.removedRemote;
	const retained = remote && !removed;
	return {
		task: data.task,
		root: data.root,
		label: data.label,
		branch: data.branch,
		title: data.title,
		target: data.target,
		tip,
		targetTip,
		deliveredTip: archive ? undefined : accepted,
		replay: !archive && data.replay && !data.replay.mode ? data.replay : undefined,
		disposition:
			review?.mode ?? (archive ? "experiment" : data.replay ? "replayed" : tip === data.base ? "empty" : "contained"),
		state: archive ? "ARCHIVED" : "COMPLETED",
		createdBy: data.createdBy,
		closedBy: data.owner,
		history: data.history ?? [],
		followUp: { owner: data.owner, revision: 0, history: [] },
		closedAt: new Date().toISOString(),
		worktreeRemoved: true,
		clearedArtifacts: data.clearedArtifacts,
		localBranchRemoved: !archive,
		remote,
		remoteBranchRemoved: removed,
		keepReason: retained ? (keepReason ?? (archive ? "保留已审阅的原始历史" : "仅回收本地，远端保留")) : undefined,
	};
}

export function readClosure(file, root, task) {
	const info = lstatSync(file);
	check(info.isFile() && info.size <= 512 * 1024, "回执文件异常");
	const data = JSON.parse(readFileSync(file, "utf8"));
	check(
		data.root === root &&
			data.task === task &&
			data.branch === taskBranch(task, data.label) &&
			(data.phase === "archived" || data.state === "COMPLETED"),
		"收尾回执归属异常",
	);
	return data;
}

// A lost finish response is not permission to delete anything a second time. This path
// can also settle older deliveries whose last durable write was the delivery itself.
export function verifyFinishedDelivery(data, owner, tip, cleanupRemote) {
	const { root, branch, target, replay } = data;
	const remote = data.remote ?? data.removedRemote;
	const sha = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
	check(
		data.createdAt &&
			owner &&
			data.owner === owner &&
			data.createdBy === owner &&
			!data.history?.length &&
			!data.reviewers?.length &&
			(data.kind === "work" || (data.kind === "long" && sha.test(data.directBefore) && !data.keepRemoteReason)) &&
			data.phase === "active" &&
			!data.integration &&
			!data.publishPending &&
			data.delivered === tip &&
			data.requirePush === true &&
			sha.test(data.base) &&
			tip !== data.base &&
			remote?.name === branch &&
			remote.tip === tip &&
			remote.originId &&
			(cleanupRemote || remote.temporary === true) &&
			(replay
				? data.remote && !data.removedRemote && !replay.mode && sha.test(replay.before) && sha.test(replay.tip)
				: data.removedRemote && data.remoteBranchRemoved && !data.remote),
		"仅原负责人可按原 SHA 和清理范围续办已推送的普通交付",
	);
	idle(root);
	check(current(root) === target, "主检出目标变化");
	const end = head(root);
	ancestor(root, replay?.tip ?? tip, end);
	if (data.kind === "long") {
		if (replay) check(data.directBefore === replay.before, "直接交付重放基线变化");
		else linear(root, data.directBefore, tip);
	}
	if (replay) verifyRemovedReplay(data, tip);
	else linear(root, data.base, tip);
	const live = remoteSnapshot(root);
	check(live.originId === remote.originId && live.heads.get(target) === end, "origin 或远端交付目标变化");
	check(!live.heads.has(branch), "远端任务分支仍存在或已重建，禁止重复删除");
	checkReviewedPaths(data);
	check(
		!git(root, "for-each-ref", "--format=%(refname)", "refs/heads/" + branch, "refs/remotes/*/" + branch),
		"本地任务分支或跟踪引用仍存在，保留现场",
	);
	check(current(root) === target && head(root) === end, "复核期间目标变化");
	return end;
}

export function transferFollowUp(record, values, owner, recover) {
	const from = record.followUp;
	check(
		record.tip === values.tip && from?.owner && owner && record.remote && !record.remoteBranchRemoved,
		"仅可移交有回执的保留远端的复查责任",
	);
	const to = recover ? verifyRecovery(values, from.owner, from.revision) : values.transfer;
	check(to && to !== from.owner && (recover || owner === from.owner), "仅复查负责人可主动交接");
	return changeOwner(from, to, recover ? values.ended : "transferred", values.observed, values.interruptedTurn);
}

function contains(root, ancestor, tip) {
	if (!ancestor || !tip) return null;
	if (ancestor === tip) return true;
	const status = run(root, ["merge-base", "--is-ancestor", ancestor, tip], [0, 1, 128]).status;
	return status === 128 ? null : status === 0;
}

function belongs(item, thread) {
	return (
		!thread ||
		[item.owner, item.closedBy, item.createdBy, item.followUpOwner].includes(thread) ||
		[...(item.history ?? []), ...(item.followUpHistory ?? [])].some((row) => row.id === thread)
	);
}

// The task state describes the checkout. Publication and delivery are independent facts.
export function lifecycle(root, common, tasks, { remote, thread }) {
	const local = new Map();
	const tracking = new Map();
	const refs = git(root, "for-each-ref", "--format=%(refname)%09%(objectname)", "refs/heads", "refs/remotes/origin");
	for (const entry of refs.split("\n").filter(Boolean)) {
		const [ref, sha] = entry.split("\t");
		if (ref.startsWith("refs/heads/")) local.set(ref.slice("refs/heads/".length), sha);
		else tracking.set(ref.slice("refs/remotes/origin/".length), sha);
	}
	const live = remote ? remoteSnapshot(root) : null;
	const heads = live?.heads ?? tracking;
	const claimed = new Set();
	const remoteState = (name, tip, originId, removed = false) => {
		if (!name) return "NONE";
		if (live && originId && live.originId !== originId) return "ORIGIN_CHANGED";
		if (!heads.has(name)) return live ? "ABSENT" : "UNTRACKED";
		if (removed) return live ? "REAPPEARED" : "TRACKING_DIFFERS";
		if (heads.get(name) !== tip) return live ? "CHANGED" : "TRACKING_DIFFERS";
		claimed.add(name);
		return live ? "PRESENT" : "TRACKED";
	};
	for (const item of tasks) {
		item.remoteState = remoteState(item.remote, item.publishedTip, item.originId);
		item.observedRemoteTip = heads.get(item.remote ?? item.publishPending?.name ?? item.branch) ?? null;
		const verifiedOrigin = live && item.originId && item.originId === live.originId;
		delete item.originId;
		if (item.reviewedCleanupTip) {
			const target = local.get(item.target);
			item.next =
				local.get(item.branch) !== item.reviewedCleanupTip ||
				!target ||
				(live && (item.remoteState !== "PRESENT" || (!item.delivery && heads.get(item.target) !== target)))
					? "review-drift"
					: target === item.reviewedTargetTip
						? "review-cleanup"
						: "inspect-retained";
			continue;
		}
		if (item.state === "CHECK") continue;
		const target = local.get(item.target);
		item.targetTip = target;
		item.sourceContained = contains(root, item.tip, target);
		item.publication =
			item.tip === item.base
				? "NO_COMMITS"
				: !item.remote
					? "LOCAL_ONLY"
					: item.publishedTip === item.tip
						? "PUBLISHED"
						: contains(root, item.publishedTip, item.tip)
							? "LOCAL_AHEAD"
							: "CHECK";
		if (item.state === "CLEANUP_PENDING") item.next = "finish";
		else if (item.state === "REPLAY_PENDING") {
			const candidate = item.integration?.review?.tip;
			const released = item.integration?.currentTip;
			// A hint only: never treat ancestry or a local ref as release acceptance.
			item.next =
				candidate &&
				released &&
				candidate !== released &&
				contains(root, candidate, released) &&
				contains(root, released, target) &&
				(!live || heads.get(item.target) === target)
					? "review-released"
					: "review-replay";
		} else if (item.sourceContained) item.next = "review-wrap";
		else if (item.publication === "PUBLISHED") item.next = "inspect-retained";
		if (["LOCAL_ONLY", "LOCAL_AHEAD"].includes(item.publication) && !item.sourceContained && !item.replay) {
			const ready =
				verifiedOrigin && !heads.has(item.target) && item.publication === "LOCAL_AHEAD"
					? contains(root, item.base, item.publishedTip)
					: contains(root, item.base, heads.get(item.target));
			const conflict = item.remote ? item.remoteState !== (live ? "PRESENT" : "TRACKED") : !!item.observedRemoteTip;
			item.publishCheck = conflict
				? "CHECK_REMOTE"
				: ready === false
					? "BASE_NOT_PUBLISHED"
					: ready === true
						? "RECHECK_PUBLISH"
						: "UNKNOWN";
			item.next = "review-publish";
		}
		if (item.state === "PAUSED") item.next = "review-resume";
		if (!target || item.publication === "CHECK" || (live && item.remote && item.remoteState !== "PRESENT"))
			item.next = "review-drift";
	}

	const closed = [];
	for (const name of readdirSync(common)) {
		const match = /^worktree-(closed|archive)-([a-f0-9]{16})\.json$/.exec(name);
		if (!match) continue;
		const task = match[2],
			receipt = join(common, name);
		try {
			const rec = readClosure(receipt, root, task);
			const recorded = rec.remote;
			const current = remoteState(recorded?.name, recorded?.tip, recorded?.originId, rec.remoteBranchRemoved);
			const row = {
				task,
				receipt,
				branch: rec.branch,
				title: rec.title,
				tip: rec.tip,
				target: rec.target,
				state: rec.state ?? "ARCHIVED",
				disposition: rec.disposition ?? "experiment",
				targetTip: rec.targetTip,
				deliveredTip: rec.deliveredTip,
				closedAt: rec.closedAt ?? rec.updatedAt,
				createdBy: rec.createdBy,
				closedBy: rec.closedBy ?? rec.owner,
				history: rec.history,
				followUpOwner: rec.followUp?.owner ?? rec.owner,
				followUpHistory: rec.followUp?.history,
				followUpRevision: rec.followUp?.revision,
				worktreeRemoved: rec.worktreeRemoved ?? true,
				clearedArtifacts: rec.clearedArtifacts,
				localBranchRemoved: rec.localBranchRemoved ?? false,
				localTip: local.get(rec.branch) ?? null,
				remote: recorded?.name,
				publishedTip: recorded?.tip,
				observedRemoteTip: heads.get(recorded?.name) ?? null,
				remoteBranchRemoved: rec.remoteBranchRemoved ?? false,
				remoteState: current === "PRESENT" ? "RETAINED" : current,
				keepReason: rec.keepReason,
			};
			if (rec.review && ["equivalent", "superseded", "pr"].includes(rec.disposition)) {
				if (rec.disposition === "pr") row.delivery = rec.review.delivery;
				row.sourceContained = false;
				row.cleanupStage = rec.cleanupStage;
				row.localState = !row.localTip
					? "ABSENT"
					: rec.localBranchRemoved
						? "REAPPEARED"
						: row.localTip === rec.tip
							? "PRESENT"
							: "CHANGED";
				if (
					["CHANGED", "REAPPEARED"].includes(row.localState) ||
					["CHANGED", "REAPPEARED", "ORIGIN_CHANGED"].includes(row.remoteState) ||
					(rec.cleanupStage && live && !row.delivery && heads.get(rec.target) !== local.get(rec.target)) ||
					(["verify", "local", "remote"].includes(rec.cleanupStage) && row.remoteState === "ABSENT") ||
					(rec.cleanupStage === "verify" && !row.localTip) ||
					(rec.cleanupStage === "local" && row.localTip) ||
					(rec.cleanupStage === "sent" && row.remoteState !== "ABSENT")
				)
					row.next = "review-drift";
				else if (row.state === "CLEANUP_PENDING")
					row.next = local.get(rec.target) === rec.targetTip ? "review-cleanup" : "inspect-retained";
				else if (row.state === "ARCHIVED" && (row.localTip || row.observedRemoteTip)) row.next = "inspect-retained";
			}
			if (belongs(row, thread)) closed.push(row);
		} catch {
			closed.push({ task, receipt, state: "CHECK" });
		}
	}
	// A legacy remote without a matching task and tip is a lead, never an ownership assertion.
	const unattributedRemotes = [...heads]
		.filter(([name]) => name.startsWith("task-") && !claimed.has(name))
		.map(([name, tip]) => ({ name, tip, owner: null }));
	return {
		tasks: tasks.filter((row) => belongs(row, thread) || row.state === "CHECK"),
		closed,
		remoteSource: live ? "origin" : "tracking",
		unattributedRemotes,
	};
}
