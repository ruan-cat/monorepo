import { lstatSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { check, git, run, idle, current, head, linear } from "./task-git.mjs";
import { checkPullRequests, protectDefault, remoteSnapshot, retireReviewed } from "./task-remote.mjs";
import { inspectRetention } from "./task-retention.mjs";
import { sourceSeries, checkSourceRefs } from "./task-replay.mjs";
import view from "./task-view.cjs";
import { recheckDelivery } from "./task-delivery.mjs";
import { checkDependents } from "./task-dependencies.mjs";

const present = (path) => !!lstatSync(path, { throwIfNoEntry: false });
const hasRef = (root, ref) => run(root, ["show-ref", "--verify", "--quiet", ref], [0, 1]).status === 0;

// No deletion of a checkout from a receipt. This also rejects a moved task branch or a new replay.
export function checkReviewedPaths(data, attached = false) {
	const { root, task, path, branch } = data;
	const replay = join(dirname(root), basename(root) + "-replay-" + task);
	const rows = view.project(git(root, "worktree", "list", "--porcelain", "-z"));
	check(
		!present(replay) &&
			!rows.some(
				(w) =>
					w.path === replay || w.parentTask === task || (w.branch === null && w.tip === (data.tip ?? data.remote?.tip)),
			),
		"存在关联重放或同提交检出",
	);
	const matches = rows.filter((w) => w.branch === branch || w.path === path || w.task === task);
	if (attached) {
		const row = matches[0];
		check(
			matches.length === 1 &&
				row.task === task &&
				row.path === path &&
				row.branch === branch &&
				!row.ambiguous &&
				!row.locked &&
				!row.drift,
			"任务检出或登记变化",
		);
	} else {
		check(!present(path) && !present(data.gitDir) && !matches.length, "原检出、登记或分支仍有占用");
	}
}

// A reviewed task deliberately has no ancestry proof. Never call ordinary finish with the target
// standing in for the task. Keep the original evidence and the actual progress in one receipt.
export function removeReviewedBranches(
	record,
	{ context, owner, tip, reviewFile, receipt, save, verifyBranch, verified, localOnly, retentionReason },
) {
	const { root, branch, target, remote, review } = record;
	const tracking = "refs/remotes/origin/" + branch;
	const local = () => hasRef(root, "refs/heads/" + branch);
	check(
		record.path === context.path &&
			record.branch === context.branch &&
			record.task === context.task &&
			record.phase === "archived" &&
			record.worktreeRemoved &&
			record.tip === tip &&
			record.createdAt &&
			owner &&
			[record.createdBy, record.owner, record.closedBy, record.followUp?.owner].every((v) => v === owner) &&
			record.followUp.revision === 0 &&
			!record.history?.length &&
			!record.reviewers?.length &&
			(record.kind === "work" || (review?.mode === "pr" && ["pr", "long"].includes(record.kind))) &&
			remote?.name === branch &&
			remote.tip === tip &&
			remote.temporary === false &&
			remote.originId &&
			branch !== target &&
			review &&
			review.mode === record.disposition &&
			review.task === record.task &&
			review.target === target &&
			review.tip === tip &&
			review.targetTip === record.targetTip &&
			["equivalent", "superseded", "pr"].includes(review.mode),
		"仅原负责人可收尾具备完整审阅记录的独占任务",
	);
	const stage = record.cleanupStage;
	check(
		(record.state === "ARCHIVED" && stage === "remote" && record.localBranchRemoved && !record.remoteBranchRemoved) ||
			(record.state === "ARCHIVED" && !stage && !record.localBranchRemoved && !record.remoteBranchRemoved) ||
			(record.state === "CLEANUP_PENDING" &&
				["verify", "local", "remote", "sent", "removed"].includes(stage) &&
				record.localBranchRemoved === ["remote", "sent", "removed"].includes(stage) &&
				record.remoteBranchRemoved === (stage === "removed")),
		"任务已收尾或回执阶段不一致，禁止再次删除",
	);
	Object.assign(context, {
		receipt,
		tip,
		sourceContained: false,
		disposition: review.mode,
		worktreeRemoved: true,
		localBranchRemoved: record.localBranchRemoved,
		remoteBranchRemoved: record.remoteBranchRemoved,
		followUpOwner: owner,
		next: "inspect-retained",
	});
	const end = head(root);
	check(current(root) === target, "主检出目标变化");
	linear(root, record.targetTip, end);
	// Reuse only the proof already verified under this same lock. A later invocation
	// must validate the saved evidence again, and a new target requires fresh review.
	if (verified) check(end === verified.targetTip, "目标已变化，请重新审阅");
	const proof = verified ?? inspectRetention(record, tip, end, reviewFile ?? review).review;
	check(proof?.mode === review.mode, "归档判定变化，保留原分支");
	const pr = proof.mode === "pr";
	if (pr) {
		for (const key of ["remote", "receiver", "branch", "pr", "merge", "release", "releaseTip"])
			check(proof.delivery[key] === review.delivery[key], "不得更换已审阅的交付身份");
		context.delivery = proof.delivery;
	}
	const checkLocal = () => {
		idle(root);
		check(current(root) === target && head(root) === end, "本地目标已变化，请重新审阅");
		checkReviewedPaths(record);
	};
	const snapshot = () => {
		const live = remoteSnapshot(root);
		check(live.originId === remote.originId && (pr || live.heads.get(target) === end), "origin 或已审阅目标已变化");
		return live.heads.get(branch);
	};
	const checkpoint = (step) => {
		if (step === "sent") {
			checkLocal();
			checkDependents(dirname(receipt), record);
			check(!local(), "本地任务分支已重建，保留远端");
		}
		const progress = {
			cleanupStage: step,
			localBranchRemoved: step !== "local",
			remoteBranchRemoved: step === "removed",
		};
		Object.assign(record, progress, {
			targetTip: end,
			review: proof,
			state: "CLEANUP_PENDING",
			sourceContained: false,
			keepReason: undefined,
		});
		save(receipt, record);
		Object.assign(context, progress, { next: "review-cleanup" });
	};

	checkLocal();
	const observed = snapshot();
	if (stage === "sent" || stage === "removed") {
		// An identical branch could have been recreated after a lost response. Never replay the push.
		check(!observed && !local(), "删除结果不明或引用重现，仅核实现场，禁止重复删除");
	} else {
		check(observed === tip, "远端任务已变化，保留现场");
		if (local()) {
			// A crash between branch -d and the next receipt write is indistinguishable
			// from a same-tip recreation. Never send a second deletion for that local ref.
			check(!stage || stage === "verify", "本地分支删除结果不明或已重建，保留现场");
			if (pr) checkSourceRefs(root, record, proof.commits[0].source, proof.delivery);
			else sourceSeries(root, record, tip, end);
			protectDefault(root, branch);
			checkPullRequests(root, branch);
			check(snapshot() === tip, "远端任务变化");
			checkLocal();
			check(
				verifyBranch(root, branch, tip, remote) === tracking &&
					git(root, "rev-parse", tracking) === tip &&
					run(root, ["symbolic-ref", "-q", tracking], [0, 1]).status === 1 &&
					run(root, ["symbolic-ref", "-q", "refs/heads/" + branch], [0, 1]).status === 1,
				"须保留已登记的同名上游及原提交",
			);
			if (pr) recheckDelivery(record, tip, proof.delivery);
			checkDependents(dirname(receipt), record);
			checkpoint("local");
			git(root, "branch", "-d", "--", branch);
			check(!local(), "本地分支仍存在");
		} else check(stage === "local" || stage === "remote", "本地引用与归档记录不符");
		if (localOnly) {
			checkLocal();
			check(!local() && snapshot() === tip, "本地或远端引用变化，保留现场");
			const keepReason = retentionReason ?? record.keepReason ?? "已按授权回收本地，保留远端";
			const progress = { localBranchRemoved: true, remoteBranchRemoved: false, cleanupStage: "remote", keepReason };
			save(receipt, { ...record, ...progress, state: "ARCHIVED", review: proof, targetTip: end });
			return { ...context, ...progress, status: "ARCHIVED", next: undefined };
		}
		checkpoint("remote");
		check(git(root, "rev-parse", "--verify", tracking) === tip, "远端跟踪分支变化");
		checkSourceRefs(root, record, proof.commits[0].source, pr ? proof.delivery : undefined, false);
		retireReviewed(root, record, checkpoint, pr ? () => recheckDelivery(record, tip, proof.delivery) : undefined);
	}
	checkLocal();
	check(!local() && !snapshot(), "任务引用仍在或已重建");
	const closed = {
		...record,
		state: "COMPLETED",
		cleanupStage: undefined,
		keepReason: undefined,
		sourceContained: false,
		localBranchRemoved: true,
		remoteBranchRemoved: true,
		targetTip: end,
		review: proof,
		completedAt: new Date().toISOString(),
	};
	save(receipt, closed);
	return {
		...context,
		status: "COMPLETED",
		completionReceipt: receipt,
		targetTip: end,
		localBranchRemoved: true,
		remoteBranchRemoved: true,
		cleanupStage: undefined,
		next: undefined,
	};
}
