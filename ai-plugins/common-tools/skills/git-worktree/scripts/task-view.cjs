"use strict";
// Read-only projection shared by the CLI and VS Code. Display hints never confer ownership.
const fs = require("node:fs");
const path = require("node:path");
const { homedir } = require("node:os");
const key = (p) => (process.platform === "win32" ? path.resolve(p).toLowerCase() : path.resolve(p));
function metadata(folder) {
	try {
		const marker = path.join(folder, ".git");
		const stat = fs.lstatSync(marker);
		if (stat.isDirectory()) return { common: marker, gitDir: marker };
		if (!stat.isFile() || stat.size > 8192) return {};
		const pointer = fs.readFileSync(marker, "utf8").trimEnd();
		if (!pointer.startsWith("gitdir: ")) return {};
		const gitDir = path.resolve(folder, pointer.slice(8));
		if (path.basename(path.dirname(gitDir)) !== "worktrees") return {};
		return { common: path.dirname(path.dirname(gitDir)), gitDir };
	} catch {
		return {};
	}
}
function read(file) {
	try {
		const s = fs.lstatSync(file);
		if (s.isFile() && s.size < 262144) return JSON.parse(fs.readFileSync(file, "utf8"));
	} catch {}
	return null;
}
function project(raw) {
	const rows = raw
		.split("\0\0")
		.filter(Boolean)
		.map((block) => {
			const fields = block.split("\0");
			const folder = path.resolve(fields[0].slice(9));
			const { gitDir, common } = metadata(folder);
			return {
				path: folder,
				branch: fields.find((x) => x.startsWith("branch refs/heads/"))?.slice(18) ?? null,
				tip: fields.find((x) => x.startsWith("HEAD "))?.slice(5),
				pruning: fields.some((x) => x.startsWith("prunable")),
				locked: fields.some((x) => x.startsWith("locked")),
				gitDir,
				common,
				state: gitDir ? "EXTERNAL" : "CHECK",
			};
		});
	if (!rows.length) return rows;
	const main = rows[0];
	main.state = "PRIMARY";
	const hints = read(path.join(homedir(), ".agents", "worktree-labels.json"));
	let files = [];
	try {
		files = fs.readdirSync(main.common).filter((f) => /^task-worktree-[a-f0-9]{16}\.json$/.test(f));
	} catch {}
	for (const row of rows.slice(1)) {
		if (!row.gitDir) {
			row.issue = "目录异常";
			row.diagnosis = "无法读取工作树的 Git 管理目录。";
			continue;
		}
		const hint =
			Array.isArray(hints) &&
			hints.find((h) => typeof h?.gitDir === "string" && key(h.gitDir) === key(row.gitDir) && h.branch === row.branch);
		if (hint) {
			Object.assign(row, { title: hint.title, relatedThread: hint.thread, originalThread: hint.thread, revision: 0 });
			const links = read(path.join(row.gitDir, "task-dialogue.json"));
			if (links && links.source === hint.thread && links.branch === row.branch && Array.isArray(links.history)) {
				Object.assign(row, { relatedThread: links.owner, history: links.history, revision: links.revision });
			}
		}
	}
	for (const file of files) {
		const d = read(path.join(main.common, file));
		if (!d || typeof d.gitDir !== "string" || file !== "task-worktree-" + d.task + ".json") continue;
		const session = d.integration;
		let replayDrift = false;
		if (session && !session.removed) {
			const expected = path.join(path.dirname(main.path), path.basename(main.path) + "-replay-" + d.task);
			const child = rows.slice(1).find((r) => key(r.path) === key(expected));
			const marker = child?.gitDir && read(path.join(child.gitDir, "task-owner.json"));
			replayDrift =
				!child ||
				child.branch !== null ||
				session.path !== expected ||
				typeof session.gitDir !== "string" ||
				!child.gitDir ||
				key(child.gitDir) !== key(session.gitDir) ||
				key(child.common) !== key(main.common) ||
				marker?.task !== d.task ||
				marker.role !== "replay" ||
				!!(d.delivered && child.tip !== d.replay?.tip);
			if (child)
				Object.assign(child, {
					parentTask: d.task,
					owner: d.owner,
					title: d.title,
					role: "replay",
					state: replayDrift ? "CHECK" : "REPLAY",
					...(replayDrift ? { issue: "重放异常", diagnosis: "临时重放检出的位置、提交或归属不符。" } : {}),
				});
		}
		const row = rows.slice(1).find((r) => r.gitDir && key(r.gitDir) === key(d.gitDir));
		if (!row) continue;
		if (row.task) {
			row.state = "CHECK";
			row.ambiguous = true;
			delete row.legacyCandidate;
			row.issue = "重复登记";
			row.diagnosis = "多条任务记录指向同一个工作树，无法确认归属。";
			continue;
		}
		const ownerError = d.createdAt && read(path.join(row.gitDir, "task-owner.json"))?.task !== d.task;
		const pathError = typeof d.path !== "string" || !d.path || key(d.path) !== key(row.path);
		const branchError = row.branch !== d.branch;
		const drift = !!(ownerError || pathError || branchError || replayDrift || (session && session.source !== row.tip));
		const reasons = [];
		let issue;
		function explain(label, message) {
			issue ??= label;
			reasons.push(message);
		}
		if (ownerError) explain("归属异常", "工作树的任务编号缺失或与登记不一致，无法确认归属。");
		if (replayDrift) explain("重放异常", "临时重放检出缺失或位置、归属、提交不符。");
		if (session && session.source !== row.tip) explain("来源已变", "整合期间原任务提交发生变化。");
		if (d.archivePending) explain("归档未完", "上次归档尚未完成，保留现场以便续办。");
		if (d.pending) explain("操作未完", "上次任务操作尚未完成，需核实进度后续办。");
		if (pathError)
			explain(branchError ? "登记过期" : "目录已变", "目录已变：" + (d.path || "未记录") + " → " + row.path);
		if (branchError) explain("分支已变", "分支已变：" + (d.branch || "未记录") + " → " + (row.branch || "分离 HEAD"));
		if (d.delivered && d.delivered !== row.tip)
			explain(
				"交付后变更",
				"当前提交与交付记录不同：" + String(d.delivered).slice(0, 10) + " → " + String(row.tip).slice(0, 10),
			);
		Object.assign(row, {
			task: d.task,
			issue,
			diagnosis: reasons.join("。"),
			legacyCandidate: !!(
				pathError &&
				branchError &&
				!ownerError &&
				!session &&
				!d.createdAt &&
				!d.owner &&
				!d.pending &&
				!d.archivePending &&
				!d.delivered &&
				!d.remote
			),
			title: d.title || row.title || d.label,
			owner: d.owner,
			createdBy: d.createdBy,
			previousOwner: d.previousOwner,
			...(d.owner ? { revision: d.revision ?? 0, history: d.history ?? [], reviewers: d.reviewers ?? [] } : {}),
			kind: d.kind,
			reason: d.reason,
			resumeWhen: d.resumeWhen,
			updatedAt: d.updatedAt,
			phase: d.phase,
			drift,
			state:
				drift || d.pending || d.archivePending || (d.delivered && d.delivered !== row.tip)
					? "CHECK"
					: d.delivered
						? "CLEANUP_PENDING"
						: d.phase === "paused"
							? "PAUSED"
							: session
								? "REPLAY_PENDING"
								: d.remote
									? "PUBLISHED"
									: "ACTIVE",
		});
	}
	// A retired registration is an audit trail, never an active task or cleanup grant.
	for (const row of rows.slice(1)) {
		if (row.state !== "EXTERNAL" || row.task || !row.gitDir || !main.common) continue;
		const match = /-task-([a-f0-9]{16})$/.exec(path.basename(row.gitDir));
		if (!match) continue;
		const dir = path.join(main.common, "worktree-retired-" + match[1]);
		try {
			if (!fs.lstatSync(dir).isDirectory()) continue;
			const link = read(path.join(dir, "link.json"));
			const old = read(path.join(dir, "original.json"));
			if (
				link?.displayOnly === true &&
				old?.task === match[1] &&
				link.task === old.task &&
				key(old.gitDir) === key(row.gitDir) &&
				link.branch === row.branch &&
				key(link.gitDir) === key(row.gitDir) &&
				key(link.path) === key(row.path)
			) {
				row.retiredTask = match[1];
				row.diagnosis = "已解除旧空任务的登记，保留原对话关联。原分支：" + old.branch + "。原目录：" + old.path;
			}
		} catch {}
	}
	return rows;
}
module.exports = { project };
