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
		if (!row.gitDir) continue;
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
				});
		}
		const row = rows.slice(1).find((r) => r.gitDir && key(r.gitDir) === key(d.gitDir));
		if (!row) continue;
		if (row.task) {
			row.state = "CHECK";
			row.ambiguous = true;
			continue;
		}
		const drift =
			(d.createdAt && read(path.join(row.gitDir, "task-owner.json"))?.task !== d.task) ||
			typeof d.path !== "string" ||
			key(d.path) !== key(row.path) ||
			row.branch !== d.branch ||
			replayDrift ||
			!!(session && session.source !== row.tip);
		Object.assign(row, {
			task: d.task,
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
	return rows;
}
module.exports = { project };
