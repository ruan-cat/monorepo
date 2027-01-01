import { existsSync } from "node:fs";
import { join } from "node:path";
import { check, git, run, clean } from "./task-git.mjs";
import { verifyReplay } from "./task-replay.mjs";
import { reserve, capture, preview, removeRecorded } from "../../cleanup-agent-resources/scripts/owned-artifacts.mjs";

function exclusive(data, owner) {
	check(
		owner &&
			owner === data.owner &&
			owner === data.createdBy &&
			data.kind === "work" &&
			!data.history?.length &&
			!data.reviewers?.length,
		"仅原负责人管理独占普通任务的临时产物",
	);
}

function inspect(data, role, plan) {
	const { path, gitDir } = role === "task" ? data : data.integration;
	check(
		plan.task === data.task && plan.owner === data.owner && plan.gitDir === gitDir && plan.path === path,
		"临时产物归属变化",
	);
	const paths = preview(path, plan);
	for (const { name } of plan.reservations) {
		check(!git(path, "--literal-pathspecs", "ls-files", "-z", "--", name), "临时范围出现受管文件");
		if (paths.includes(name))
			check(run(path, ["check-ignore", "-q", "--", name], [0, 1]).status === 0, "产物不再被忽略");
	}
	return paths;
}

function statusEntries(path) {
	return git(path, "--no-optional-locks", "status", "--porcelain", "-z", "-uall", "--ignored=matching")
		.split("\0")
		.filter(Boolean);
}

export function hasUnregisteredIgnored(data) {
	const plan = data.artifacts?.task;
	const paths = plan ? inspect(data, "task", plan) : [];
	return statusEntries(data.path).some(
		(row) => row.startsWith("!! ") && !paths.includes(row.slice(3).replace(/\/$/, "")),
	);
}

export function registerArtifacts(data, owner, values, persist) {
	exclusive(data, owner);
	const role = values.candidate ? "replay" : "task";
	if (values.candidate) verifyReplay(data, values.tip, values.candidate);
	const { path, gitDir } = role === "task" ? data : data.integration;
	const stored = data.artifacts?.[role];
	const { before, record } = values;
	check(!before || !record, "准备和登记分开执行");
	if (!before && !record) return { status: "ARTIFACT_PREVIEW", role, paths: stored ? inspect(data, role, stored) : [] };
	check(!data.clearedArtifacts && !data.remoteBranchRemoved && !data.archivePending, "已进入回收，不能补登记");
	let plan;
	if (before) {
		check(!stored, "已有产物登记，不允许覆盖");
		plan = { task: data.task, owner, path, gitDir, reservations: reserve(path, before), entries: [] };
	} else {
		check(stored && !stored.entries.length, "先登记不存在的范围，已记录的产物不能覆盖");
		plan = { ...stored, entries: capture(path, stored.reservations, record) };
	}
	const paths = inspect(data, role, plan);
	data.artifacts = { ...data.artifacts, [role]: plan };
	persist();
	return { status: before ? "ARTIFACT_RESERVED" : "ARTIFACT_RECORDED", role, paths };
}

export async function retireArtifacts(data, owner, source, accepted, verify, persist) {
	exclusive(data, owner);
	const { loadProcessSnapshot } = await import("../../cleanup-agent-resources/scripts/process-snapshot.mjs");
	const { partitionOccupants } = await import("../../cleanup-agent-resources/scripts/worktree-plan.mjs");
	const snapshots = Object.entries(data.artifacts);
	const validate = () => {
		verify();
		if (data.integration && !data.integration.removed) verifyReplay(data, source, accepted);
		for (const [role, plan] of snapshots) {
			if (role === "replay" && data.integration?.removed) {
				check(plan.entries.every((e) => e.done) && !existsSync(plan.path), "重放检出状态变化");
				continue;
			}
			const paths = inspect(data, role, plan);
			const entries = statusEntries(plan.path);
			check(
				entries.every((row) => row.startsWith("!! ") && paths.includes(row.slice(3).replace(/\/$/, ""))),
				"存在未登记的忽略内容或草稿",
			);
		}
	};
	validate();
	const snapshot = await loadProcessSnapshot();
	check(snapshot.observation === "known", "无法核实临时产物占用");
	for (const tree of [data, data.integration].filter((t) => t && !t.removed)) {
		check(!existsSync(join(tree.gitDir, "commit-message.txt")), "提交说明仍在，保留检出");
		const { occupied, stopPids } = partitionOccupants({
			...snapshot,
			worktreePath: tree.path,
			selfPids: [process.pid],
		});
		check(!occupied.length && !stopPids.length, "检出仍有占用，保留产物");
		if (!snapshots.some(([, plan]) => plan.path === tree.path)) clean(tree.path, true);
	}
	validate();
	for (const [role, plan] of snapshots) {
		if (role === "replay" && data.integration?.removed) continue;
		removeRecorded(plan.path, plan, persist);
		clean(plan.path, true);
	}
	return snapshots.map(([role, plan]) => ({ role, cleared: plan.entries.map((e) => e.name) }));
}
