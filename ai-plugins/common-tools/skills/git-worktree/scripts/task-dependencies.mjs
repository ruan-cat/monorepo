import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { check } from "./task-git.mjs";

// Index before thread filtering: a paused task or another owner can still need this branch.
export function dependencies(tasks, source) {
	if (!source.branch) return [];
	return tasks
		.filter(
			(other) =>
				other.task !== source.task &&
				(other.target === source.branch ||
					(other.remote?.name ?? other.remote) === source.branch ||
					other.publishPending?.name === source.branch),
		)
		.map((other) => other.task);
}

export function checkDependents(common, source) {
	const others = [];
	for (const name of readdirSync(common)) {
		const match = /^task-worktree-([a-f0-9]{16})\.json$/.exec(name);
		if (!match || match[1] === source.task) continue;
		const file = join(common, name);
		check(lstatSync(file).isFile(), "关联任务登记异常 " + match[1]);
		let row;
		try {
			row = JSON.parse(readFileSync(file, "utf8"));
		} catch {
			throw Error("无法核实关联任务 " + match[1]);
		}
		check(row?.task === match[1] && row.root === source.root && row.target, "关联任务归属异常 " + match[1]);
		others.push(row);
	}
	const users = dependencies(others, source);
	check(!users.length, "分支仍被任务使用，先核实依赖 " + users.join(", "));
}
