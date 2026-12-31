import { existsSync, lstatSync, realpathSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { check, run, git, head, idle, clean, ancestor, linear } from "./task-git.mjs";
import view from "./task-view.cjs";

const series = (root, start, end) =>
	git(root, "rev-list", "--reverse", start + ".." + end)
		.split("\n")
		.filter(Boolean);
const replayPath = (data) => join(dirname(data.root), basename(data.root) + "-replay-" + data.task);
const entries = (raw) => raw.split("\0").filter(Boolean);
const digest = (report) => createHash("sha256").update(JSON.stringify(report)).digest("hex");

// A release may have fast-forwarded its empty task before the first commit.
// A newer merge-base alone cannot distinguish this from partial delivery.
export function releaseBase(root, data, source, before) {
	const fork = git(root, "merge-base", before, source);
	if (fork === data.base) return data.base;
	const reason = "目标已部分包含任务，需核实范围";
	check(!data.integration && data.creationBase === data.base && fork !== source && fork !== before, reason);
	linear(root, data.base, fork);
	const log = git(root, "reflog", "show", "--format=%H%x09%gs", "refs/heads/" + data.branch)
		.split("\n")
		.reverse();
	check(log[0] === data.base + "\tbranch: Created from " + data.base, reason);
	const targets = new Set(git(root, "reflog", "show", "--format=%H", "refs/heads/" + data.target).split("\n"));
	let previous = data.base;
	for (const entry of log.slice(1)) {
		const [sha, action] = entry.split("\t");
		if (previous === fork) {
			check(action.startsWith("commit: ") && git(root, "rev-parse", sha + "^") === fork, reason);
			ancestor(root, sha, source);
			return fork;
		}
		check(action === "merge " + sha + ": Fast-forward" && targets.has(sha), reason);
		ancestor(root, previous, sha);
		previous = sha;
	}
	throw Error(reason);
}

// Only exact ancestry can retire a prefix. Keep the creation base intact for retries.
export function remainingBase(root, base, source, before) {
	linear(root, base, source);
	const fork = git(root, "merge-base", "--all", before, source);
	check(fork && !fork.includes("\n"), "无法确定唯一的已交付前缀");
	ancestor(root, base, fork);
	if (fork !== base) linear(root, fork, before);
	return fork;
}

function originalsOf(root, data, source, before) {
	const fork = remainingBase(root, data.base, source, before);
	const originals = series(root, fork, source);
	check(originals.length > 0, "没有任务提交");
	return originals;
}

export function sourceSeries(root, data, source, before) {
	const originals = originalsOf(root, data, source, before);
	checkSourceRefs(root, data, originals[0]);
	return originals;
}

export function checkSourceRefs(root, data, first, delivery, local = true) {
	const allowed = ["refs/heads/" + data.branch, "refs/remotes/origin/" + data.branch];
	if (!local) allowed.shift();
	const received = new Map();
	if (delivery) {
		received.set("refs/remotes/" + delivery.remote + "/" + delivery.branch, delivery.targetTip);
		if (delivery.release) received.set("refs/tags/" + delivery.release, delivery.releaseTip);
	}
	const refs = git(
		root,
		"for-each-ref",
		"--contains",
		first,
		"--format=%(refname)",
		"refs/heads",
		"refs/remotes",
		"refs/tags",
	).split("\n");
	check(
		refs.every(
			(ref) =>
				allowed.includes(ref) ||
				(received.has(ref) && git(root, "rev-parse", "--verify", ref + "^{commit}") === received.get(ref)),
		) && allowed.every((ref) => refs.includes(ref)),
		"任务有其他引用或上游缺失",
	);
}

// Automatic delivery keeps the stronger per-commit proof. No checkout is created on a preflight conflict.
export function replaySeries(root, data, source, before, existing, open, context) {
	const originals = sourceSeries(root, data, source, before);
	return compareReplay(root, data, originals, source, before, existing, open, context);
}

// The source refs have already been removed. Recheck the objects without opening a replay checkout.
export function verifyRemovedReplay(data, source) {
	const { root, replay } = data;
	const originals = originalsOf(root, data, source, replay.before);
	check(originals.length === replay.count, "登记的重放数量不符");
	compareReplay(root, data, originals, source, replay.before, replay.tip);
}

function compareReplay(root, data, originals, source, before, existing, open, context) {
	const expected = originals.map((sha) => {
		const result = run(root, ["merge-tree", "--write-tree", before, sha], [0, 1]);
		if (result.status === 1 && !existing) {
			// A later commit can add or resolve conflicts. Show the final scope without a checkout.
			Object.assign(context, {
				next: "prepare-replay",
				before,
				sourceTip: source,
				conflictCommit: sha,
				conflicts: combined(root, before, source).conflicts,
			});
		}
		check(result.status === 0, "提交 " + sha + " 与目标有冲突，核实后用 prepare-replay 处理，保留原任务");
		return result.stdout.split("\n")[0];
	});
	let end = existing;
	if (!existing) {
		const dir = open();
		git(dir, "-c", "rerere.enabled=false", "cherry-pick", "--no-edit", ...originals);
		end = head(dir);
		verifyReplay(data, source, end);
	}
	linear(root, before, end);
	const copies = series(root, before, end);
	check(copies.length === originals.length, "重放提交数量不符");
	const meta = (sha) => git(root, "show", "-s", "--format=%an%x00%ae%x00%at%x00%B", sha);
	for (const [i, sha] of copies.entries()) {
		check(
			git(root, "rev-parse", sha + "^{tree}") === expected[i] && meta(sha) === meta(originals[i]),
			"重放文件树、作者或说明变化",
		);
	}
	return { before, tip: end, count: copies.length };
}

export function openReplay(data, source, before, context, persist, conflicts = []) {
	const path = replayPath(data);
	check(!data.integration && !existsSync(path), "已有整合目录，请先用 status 核对");
	git(data.root, "worktree", "add", "--detach", path, before);
	context.replayPath = path;
	const gitDir = git(path, "rev-parse", "--absolute-git-dir");
	data.integration = { path, gitDir, source, before, conflicts };
	writeFileSync(join(gitDir, "task-owner.json"), JSON.stringify({ task: data.task, role: "replay" }), {
		flag: "wx",
		mode: 0o600,
	});
	persist();
	verifyReplay(data, source, before);
	return path;
}

// No caller-supplied directory is writable or removable. Re-read Git and the private ownership marker.
export function verifyReplay(data, source, candidate, removing = false) {
	const { path, gitDir, source: original } = data.integration;
	check(path === replayPath(data) && source === original && realpathSync(path) === path, "整合目录或源提交变化");
	const row = view.project(git(data.root, "worktree", "list", "--porcelain", "-z")).find((w) => w.path === path);
	check(
		row?.parentTask === data.task && row.state === "REPLAY" && !row.locked && row.tip === candidate,
		"整合登记、锁或候选 SHA 变化",
	);
	check(
		!lstatSync(path).isSymbolicLink() &&
			realpathSync(gitDir) === resolve(gitDir) &&
			git(path, "rev-parse", "--absolute-git-dir") === gitDir &&
			run(path, ["symbolic-ref", "-q", "HEAD"], [0, 1]).status === 1 &&
			head(path) === candidate,
		"整合检出身份不符",
	);
	idle(path);
	clean(path, removing);
	check(!existsSync(join(gitDir, "commit-message.txt")), "整合提交说明仍在，核实归属后再继续");
}

function combined(root, before, source) {
	const result = run(
		root,
		["merge-tree", "--write-tree", "--name-only", "-z", "--no-messages", before, source],
		[0, 1],
	);
	const [tree, ...conflicts] = entries(result.stdout);
	check(result.status === 0 || conflicts.length, "无法逐项核实合成冲突");
	return { tree, conflicts };
}

export function prepareReplay(data, source, before, open) {
	const { conflicts } = combined(data.root, before, source);
	const dir = open(conflicts);
	const result = run(
		dir,
		["-c", "rerere.enabled=false", "-c", "merge.ff=true", "merge", "--squash", "--no-autostash", source],
		[0, 1],
	);
	const actual = entries(git(dir, "diff", "--name-only", "--diff-filter=U", "-z"));
	check(
		result.status === Number(!!conflicts.length) &&
			JSON.stringify(actual.sort()) === JSON.stringify(conflicts.sort()) &&
			head(dir) === before,
		"实际合成与预检不同，请核对整合目录",
	);
	return { conflicts, messageFile: join(data.integration.gitDir, "commit-message.txt") };
}

// Compare the complete candidate with Git's combined tree, not with the source alone.
// Conflicts (including binary ones) always require review even if Git selected the same blob.
export function reviewReplay(data, source, candidate) {
	return replayReport(data, source, candidate, !data.delivered);
}

function replayReport(data, source, candidate, requireUnpublished) {
	const {
		root,
		base,
		integration: { before },
	} = data;
	linear(root, before, candidate);
	const commits = series(root, before, candidate);
	check(commits.length, "缺少整合提交");
	if (requireUnpublished)
		check(!git(root, "for-each-ref", "--contains", commits[0], "--format=%(refname)"), "候选已有其他引用");
	const { tree: combinedTree, conflicts } = combined(root, before, source);
	const diff = (a, b) => entries(git(root, "diff", "--no-renames", "--name-only", "-z", a, b));
	const sourcePaths = diff(remainingBase(root, base, source, before), source);
	const candidatePaths = diff(before, candidate);
	check(candidatePaths.length, "整合没有有效差异");
	const changed = new Set(candidatePaths);
	const missing = diff(before, combinedTree).filter((p) => !changed.has(p) && !conflicts.includes(p));
	check(!missing.length, "遗漏自动合成的改动 " + JSON.stringify(missing));
	const transient = entries(
		git(root, "log", "--format=", "--name-only", "-z", "--no-renames", before + ".." + candidate),
	).filter((p) => !changed.has(p));
	check(!transient.length, "整合含仅中途出现的路径 " + JSON.stringify([...new Set(transient)]));
	git(root, "log", "--check", "--format=", before + ".." + candidate);
	const requiredPaths = [...new Set([...conflicts, ...diff(combinedTree, candidate)])].sort();
	const tree = git(root, "rev-parse", candidate + "^{tree}");
	return {
		sourceTip: source,
		before,
		tip: candidate,
		tree,
		count: commits.length,
		sourcePaths,
		candidatePaths,
		conflicts,
		requiredPaths,
	};
}

export function validateReview(data, report, accepted, validation, releaseChanges = []) {
	check(data.integration.review?.digest === digest(report), "请先对当前候选执行 review-replay 并复验");
	const requiredPaths = [...new Set([...report.requiredPaths, ...releaseChanges])].sort();
	check(
		Array.isArray(accepted) && JSON.stringify([...accepted].sort()) === JSON.stringify(requiredPaths),
		"须逐项核实 requiredPaths，每个路径提供一次 --accept " + JSON.stringify(requiredPaths),
	);
	check(
		typeof validation === "string" && validation.trim() && validation.length <= 500 && !/[\x00-\x1f]/.test(validation),
		"请用 --validation 记录调整理由和实际验收结果",
	);
	const { before, tip, sourceTip, tree, count, conflicts } = report;
	return { mode: "reviewed", before, tip, sourceTip, tree, count, conflicts, requiredPaths, validation };
}

// The reviewed candidate is an intermediate commit, not the later release HEAD.
// Rebuild the original report only after checking the published chain. Never re-record it here.
export function reviewedRelease(data, source, candidate, released, end, accepted, validation) {
	const { root, integration } = data;
	const review = integration?.review;
	check(
		review &&
			integration.source === source &&
			!integration.refresh &&
			review.tip === candidate &&
			/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(candidate),
		"请用 --candidate 指定原 review-replay 已审阅的完整 SHA，并逐项传入 --accept 和 --validation",
	);
	check(candidate !== released, "人工候选之后缺少发布提交");
	linear(root, candidate, released);
	linear(root, released, end);
	const report = replayReport(data, source, candidate, false);
	check(
		review.tree === report.tree && JSON.stringify(integration.conflicts) === JSON.stringify(report.conflicts),
		"候选树或冲突记录已变化",
	);
	// The stored digest covers only the reviewed candidate. Require fresh acceptance for
	// any of its files touched again by the release, without changing the old report.
	const reviewed = new Set([...report.candidatePaths, ...report.conflicts]);
	const releaseChanges = entries(git(root, "diff", "--no-renames", "--name-only", "-z", candidate, released)).filter(
		(path) => reviewed.has(path),
	);
	const proof = validateReview(data, report, accepted, validation, releaseChanges);
	// An appended release may update the same files, but cannot silently drop a reviewed change.
	const changes = (to) => {
		const fields = entries(git(root, "diff", "--name-status", "--no-renames", "-z", report.before, to));
		const paths = new Map();
		for (let i = 0; i < fields.length; i += 2) paths.set(fields[i + 1], fields[i]);
		return paths;
	};
	const original = changes(candidate);
	for (const target of new Set([released, end])) {
		const final = changes(target);
		for (const [path, status] of original)
			check(final.get(path) === status, "发布或后续提交撤销或改变了已审阅路径的操作 " + path);
	}
	return {
		...proof,
		mode: "reviewed-release",
		replayTip: candidate,
		reviewTree: report.tree,
		reviewDigest: review.digest,
		releaseChanges,
		tip: released,
		tree: git(root, "rev-parse", released + "^{tree}"),
	};
}

export function recordReview(data, report) {
	data.integration.conflicts = report.conflicts;
	data.integration.review = { tip: report.tip, tree: report.tree, digest: digest(report) };
}

// Only the unshared detached candidate moves. Existing published commits and the main checkout stay pinned.
export function refreshReplay(data, before, candidate, persist) {
	const session = data.integration;
	const old =
		session.refresh &&
		session.refresh.candidate !== candidate &&
		run(data.root, ["merge-base", "--is-ancestor", session.refresh.to, candidate], [0, 1]).status === 0
			? session.refresh.to
			: session.before;
	check(before !== old, "目标未前进，无需刷新");
	ancestor(data.root, old, before);
	linear(data.root, old, candidate);
	const first = series(data.root, old, candidate)[0];
	check(first && !git(data.root, "for-each-ref", "--contains", first, "--format=%(refname)"), "候选为空或已有其他引用");
	const { path } = session;
	delete session.review;
	session.refresh = { to: before, candidate };
	persist();
	const result = run(
		path,
		[
			"-c",
			"rebase.updateRefs=false",
			"-c",
			"rebase.autoSquash=false",
			"-c",
			"rerere.enabled=false",
			"rebase",
			"--no-autostash",
			"--no-fork-point",
			"--reapply-cherry-picks",
			"--empty=stop",
			"--onto",
			before,
			old,
		],
		[0, 1],
	);
	check(result.status === 0, "候选刷新暂停，核对临时目录。解决后继续变基并重新审阅，撤销后按原候选重新刷新");
	linear(data.root, before, head(path));
	session.before = before;
	session.conflicts = combined(data.root, before, session.source).conflicts;
	delete session.refresh;
	persist();
	return { candidate: head(path), conflicts: session.conflicts };
}

export async function removeReplay(data, source, candidate) {
	const { path } = data.integration;
	verifyReplay(data, source, candidate, true);
	const { loadProcessSnapshot } = await import("../../cleanup-agent-resources/scripts/process-snapshot.mjs");
	const { partitionOccupants } = await import("../../cleanup-agent-resources/scripts/worktree-plan.mjs");
	const snapshot = await loadProcessSnapshot();
	check(snapshot.observation === "known", "无法核实整合目录占用");
	const { occupied, stopPids } = partitionOccupants({ ...snapshot, worktreePath: path, selfPids: [process.pid] });
	check(!occupied.length && !stopPids.length, "整合目录仍有占用");
	verifyReplay(data, source, candidate, true);
	git(data.root, "worktree", "remove", "--", path);
	check(
		!existsSync(path) &&
			!view.project(git(data.root, "worktree", "list", "--porcelain", "-z")).some((r) => r.path === path),
		"整合目录仍存在",
	);
}
