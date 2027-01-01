"use strict";
// Retire only an unused, pre-owner task whose checkout has been independently
// linked to a different branch. Never reassign a task or write Git refs.
const fs = require("node:fs");
const path = require("node:path");
const { homedir } = require("node:os");
const { project } = require("./task-view.cjs");
const same = (a, b) =>
	typeof a === "string" && typeof b === "string" && path.isAbsolute(a) && path.isAbsolute(b) && !path.relative(a, b);
const exists = (p) => !!fs.lstatSync(p, { throwIfNoEntry: false });
function ensure(ok, reason) {
	if (!ok) throw new Error(reason);
}
function safe(p, dir = false) {
	const s = fs.lstatSync(p);
	ensure(
		(dir ? s.isDirectory() : s.isFile() && s.nlink === 1) && !s.isSymbolicLink() && same(p, fs.realpathSync.native(p)),
		"路径或文件身份异常",
	);
	return s;
}
function read(p) {
	ensure(safe(p).size < 262144, "登记大小异常");
	return fs.readFileSync(p, "utf8");
}
function inspect(main, row, labels) {
	const common = main.common,
		admin = row.gitDir,
		task = row.task;
	ensure(
		/^[0-9a-f]{16}$/.test(task) && !row.ambiguous && !row.parentTask && row.branch && !row.locked && !row.pruning,
		"工作树身份不唯一或已锁定",
	);
	const file = path.join(common, "task-worktree-" + task + ".json");
	const raw = read(file),
		d = JSON.parse(raw);
	ensure(
		Object.keys(d).sort().join() === "base,branch,gitDir,path,root,target,task" &&
			d.task === task &&
			d.branch === "task-" + task &&
			same(d.root, main.path) &&
			same(d.gitDir, admin) &&
			d.target === main.branch &&
			main.branch &&
			row.branch !== d.branch &&
			row.branch !== d.target &&
			!row.branch.startsWith("task-") &&
			/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(d.base),
		"仅处理从未交付的旧空任务",
	);
	ensure(
		same(common, path.join(main.path, ".git")) &&
			same(row.common, common) &&
			same(path.dirname(admin), path.join(common, "worktrees")) &&
			same(d.path, main.path + "-" + d.branch) &&
			path.basename(admin) === path.basename(d.path) &&
			!exists(d.path),
		"原目录仍存在或目录身份不符",
	);
	for (const p of [main.path, common, row.path, admin]) safe(p, true);
	const marker = path.join(row.path, ".git"),
		ptr = read(marker).trimEnd();
	ensure(
		ptr.startsWith("gitdir: ") &&
			same(path.resolve(row.path, ptr.slice(8)), admin) &&
			same(path.resolve(admin, read(path.join(admin, "gitdir")).trimEnd()), marker) &&
			same(path.resolve(admin, read(path.join(admin, "commondir")).trimEnd()), common) &&
			read(path.join(admin, "HEAD")).trimEnd() === "ref: refs/heads/" + row.branch,
		"Git 双向指针或分支不符",
	);
	for (const dir of [admin, common]) {
		for (const name of [
			"locked",
			"task-owner.json",
			"HEAD.lock",
			"index.lock",
			"packed-refs.lock",
			"rebase-apply",
			"rebase-merge",
			"MERGE_HEAD",
			"CHERRY_PICK_HEAD",
			"REVERT_HEAD",
			"sequencer",
			"BISECT_START",
		])
			ensure(!exists(path.join(dir, name)), "任务在用或存在归属标记");
	}
	for (const name of ["worktree-closed-" + task + ".json", "worktree-archive-" + task + ".json"])
		ensure(!exists(path.join(common, name)), "已有收尾记录");
	for (const name of fs.readdirSync(common)) {
		if (!/^task-worktree-[a-f0-9]{16}\.json$/.test(name) || name === path.basename(file)) continue;
		const other = JSON.parse(read(path.join(common, name)));
		ensure(
			!same(other.gitDir, admin) &&
				!same(other.path, row.path) &&
				![row.branch, d.branch].some((b) => [other.branch, other.target, other.remote?.name].includes(b)) &&
				!same(other.integration?.gitDir, admin) &&
				!same(other.integration?.path, row.path) &&
				!same(other.path, d.path),
			"存在关联任务",
		);
	}
	const links = JSON.parse(read(labels)).filter((h) => same(h?.gitDir, admin));
	ensure(
		links.length === 1 &&
			links[0].branch === row.branch &&
			links[0].thread === row.originalThread &&
			/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(row.originalThread),
		"缺少唯一的本机关联",
	);
	safe(path.join(admin, "logs"), true);
	const log = read(path.join(admin, "logs", "HEAD"))
		.split(/\r?\n/)
		.filter((x) => x.includes("\tcheckout: moving from "));
	ensure(
		log.length === 1 &&
			log[0].startsWith(d.base + " ") &&
			log[0].endsWith("\tcheckout: moving from " + d.branch + " to " + row.branch),
		"切换历史不明确",
	);
	const backup = path.join(common, "worktree-retired-" + task, "original.json");
	ensure(!exists(path.dirname(backup)), "已有备份，保留现场");
	return { backup, raw, d };
}
async function verify(main, row, run, labels) {
	const { backup, raw, d } = inspect(main, row, labels);
	const readRefs = () =>
		run(
			main.path,
			"for-each-ref",
			"--format=%(refname)%09%(objectname)%09%(upstream)",
			"refs/heads/" + d.branch,
			"refs/heads/" + row.branch,
			"refs/heads/" + d.target,
			"refs/remotes/**/" + d.branch,
		);
	const refs = await readRefs();
	const entries = new Map(
		refs
			.trimEnd()
			.split("\n")
			.map((line) => {
				const [name, sha, upstream] = line.split("\t");
				return [name, { sha, upstream }];
			}),
	);
	const original = entries.get("refs/heads/" + d.branch);
	ensure(
		entries.size === 3 &&
			original?.sha === d.base &&
			!original.upstream &&
			entries.get("refs/heads/" + d.target)?.sha === main.tip &&
			entries.get("refs/heads/" + row.branch)?.sha === row.tip,
		"旧分支有提交、远端关联或引用变化",
	);
	if (d.base !== main.tip)
		ensure(
			(await run(main.path, "--no-replace-objects", "rev-list", "--count", d.base, "--not", main.tip)).trim() === "0",
			"目标未包含原基线",
		);
	const again = project(await run(main.path, "worktree", "list", "--porcelain", "-z"));
	const matches = again.filter((w) => same(w.gitDir, row.gitDir) || same(w.path, row.path) || w.branch === row.branch);
	const w = matches[0];
	ensure(
		matches.length === 1 &&
			!again.some((w) => w.branch === d.branch || same(w.path, d.path)) &&
			w.task === row.task &&
			w.branch === row.branch &&
			w.tip === row.tip &&
			same(w.path, row.path) &&
			same(w.gitDir, row.gitDir) &&
			w.originalThread === row.originalThread &&
			same(main.path, again[0].path) &&
			main.branch === again[0].branch &&
			main.tip === again[0].tip,
		"工作树已变化",
	);
	ensure((await readRefs()) === refs, "核对期间引用已变化");
	ensure(inspect(again[0], w, labels).raw === raw, "登记已变化");
	return { backup, raw, d };
}

const labels = path.join(homedir(), ".agents", "worktree-labels.json");
function archived(main, rows, task, tip) {
	const dir = path.join(main.common, "worktree-retired-" + task);
	safe(dir, true);
	const backup = path.join(dir, "original.json");
	const receipt = JSON.parse(read(path.join(dir, "link.json")));
	const d = JSON.parse(read(backup));
	const matching = rows.filter((row) => row.retiredTask === task);
	const row = matching[0];
	ensure(
		matching.length === 1 &&
			row.state === "EXTERNAL" &&
			!row.task &&
			!row.parentTask &&
			row.tip === tip &&
			receipt.tip === tip &&
			receipt.task === task &&
			receipt.displayOnly === true &&
			d.task === task &&
			same(d.root, main.path) &&
			same(d.gitDir, row.gitDir) &&
			d.branch === "task-" + task &&
			same(d.path, main.path + "-" + d.branch) &&
			same(receipt.path, row.path) &&
			same(receipt.gitDir, row.gitDir) &&
			receipt.branch === row.branch,
		"旧登记回执与当前检出不符",
	);
	return { status: "ALREADY_RECONCILED", task, tip, backup, branch: row.branch, path: row.path, displayOnly: true };
}

// All callers, including the editor, pass only an exact task/tip. Re-discover
// inside the shared lock and never accept a caller-supplied path to a record.
async function reconcile(root, { task, tip, apply = false }, run, enabled = () => true) {
	ensure(/^[0-9a-f]{16}$/.test(task) && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(tip), "任务号或完整提交无效");
	const common = path.join(root, ".git");
	safe(root, true);
	safe(common, true);
	const lock = path.join(common, "rebase2main.lock");
	const file = path.join(common, "task-worktree-" + task + ".json");
	let held;
	try {
		ensure(!exists(lock), "仓库正在处理其他任务");
		if (apply) {
			ensure(enabled(), "本次未启用自动修正");
			fs.mkdirSync(lock);
			held = fs.lstatSync(lock, { bigint: true });
		}
		const rows = project(await run(root, "worktree", "list", "--porcelain", "-z"));
		const main = rows[0];
		ensure(main && same(main.path, root) && same(main.common, common), "请从主检出核实登记");
		if (!exists(file)) return archived(main, rows, task, tip);
		const matches = rows.slice(1).filter((r) => r.task === task);
		const row = matches[0];
		ensure(matches.length === 1 && row.legacyCandidate && !row.ambiguous, row?.diagnosis || "未找到唯一的已停用旧任务");
		ensure(row.tip === tip, "实际检出提交已变化");
		const { backup, raw, d } = await verify(main, row, run, labels);
		const result = {
			task,
			tip,
			branch: row.branch,
			path: row.path,
			originalBranch: d.branch,
			originalPath: d.path,
			backup,
			displayOnly: true,
		};
		if (!apply) return { ...result, status: "PREVIEW", readOnly: true };
		const current = fs.lstatSync(lock, { bigint: true });
		ensure(
			current.ino === held.ino && current.dev === held.dev && current.isDirectory() && enabled(),
			"锁或授权状态变化",
		);
		const dir = path.dirname(backup);
		fs.mkdirSync(dir, { mode: 0o700 });
		const receipt = {
			task,
			tip,
			at: new Date().toISOString(),
			gitDir: row.gitDir,
			path: row.path,
			branch: row.branch,
			displayOnly: true,
		};
		fs.writeFileSync(path.join(dir, "link.json"), JSON.stringify(receipt) + "\n", { flag: "wx", mode: 0o600 });
		// Commit point. An interrupted write leaves the original authoritative.
		ensure(read(file) === raw && !exists(backup), "登记或备份已变化");
		fs.renameSync(file, backup);
		ensure(!exists(file) && read(backup) === raw, "备份核对失败，检查原始记录");
		archived(main, project(await run(root, "worktree", "list", "--porcelain", "-z")), task, tip);
		return { ...result, status: "RECONCILED" };
	} finally {
		if (held) {
			const s = fs.lstatSync(lock, { bigint: true, throwIfNoEntry: false });
			if (s && s.ino === held.ino && s.dev === held.dev && s.isDirectory()) fs.rmdirSync(lock);
		}
	}
}
module.exports = { project, reconcile };
