import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
	existsSync,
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

import { taskBranch, resume, publish, verifyRemote, requireTarget, pushTarget, retire } from "./task-remote.mjs";

const context = {};
function check(ok, message) {
	if (!ok) throw Error(message);
}
function run(cwd, args, allowed = [0]) {
	const r = spawnSync("git", args, {
		cwd,
		encoding: "utf8",
		windowsHide: true,
		maxBuffer: 16 * 1024 * 1024,
		env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_NO_REPLACE_OBJECTS: "1" },
	});
	check(
		allowed.includes(r.status),
		"git " + args[0] + " 失败，保留现场。" + (r.stderr || r.error || "").toString().slice(0, 480),
	);
	return r;
}
const git = (cwd, ...args) => run(cwd, args).stdout.trimEnd();
const head = (cwd) => git(cwd, "rev-parse", "--verify", "HEAD");
const current = (cwd) => git(cwd, "symbolic-ref", "--short", "HEAD");
function idle(cwd) {
	const dir = git(cwd, "rev-parse", "--absolute-git-dir");
	for (const marker of [
		"MERGE_HEAD",
		"rebase-merge",
		"rebase-apply",
		"CHERRY_PICK_HEAD",
		"REVERT_HEAD",
		"sequencer",
		"BISECT_START",
		"index.lock",
	])
		check(!existsSync(join(dir, marker)), "Git 操作尚未结束 " + marker);
}
function clean(cwd, ignored = false) {
	check(
		!git(cwd, "status", "--porcelain", "-z", "-uall", ...(ignored ? ["--ignored=matching"] : [])),
		ignored ? "有未交付或忽略文件，保留检出" : "任务目录有未提交修改",
	);
}
function ancestor(root, a, b) {
	run(root, ["merge-base", "--is-ancestor", a, b]);
}
function linear(root, a, b) {
	ancestor(root, a, b);
	check(!git(root, "rev-list", "--merges", a + ".." + b), "新增区间含合并提交");
}
function verifyBranch(root, branch, tip, remote) {
	const ref = "refs/heads/" + branch;
	check(git(root, "rev-parse", "--verify", ref) === tip, "任务 SHA 已变化");
	check(!git(root, "for-each-ref", "--format=%(upstream)", ref), "已有上游，保留");
	const refs = git(root, "for-each-ref", "--format=%(refname)", "refs/remotes/*/" + branch);
	check(!refs || (remote?.name === branch && refs === "refs/remotes/origin/" + branch), "已有其他远端跟踪分支");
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
	const tmp = file + ".new";
	writeFileSync(tmp, JSON.stringify(data), { flag: "wx", mode: 0o600 });
	renameSync(tmp, file);
}
async function main() {
	const [action, ...args] = process.argv.slice(2);
	if (action === "--help" && !args.length)
		return {
			status: "HELP",
			usage: [
				"start --target <branch> --label <slug> [--from <remoteTaskBranch>]",
				"publish --task <task> --tip <reviewedSHA> [--temporary] [--label <legacySlug>]",
				"deliver --target <branch> --task <task> --tip <reviewedSHA>",
				"integrate --task <task> --tip <reviewedSHA>",
				"finish --task <task> --tip <finalSHA>",
			],
		};
	const { values } = parseArgs({
		args,
		options: {
			temporary: { type: "boolean" },
			label: { type: "string" },
			from: { type: "string" },
			target: { type: "string" },
			task: { type: "string" },
			tip: { type: "string" },
		},
	});
	const start = action === "start";
	const delivering = action === "deliver";
	check(!values.temporary || action === "publish", "仅首次 publish 可声明临时分支");
	check(
		start
			? values.target && !values.task && !values.tip
			: ["publish", "deliver", "integrate", "finish"].includes(action) &&
					values.from === undefined &&
					(action === "publish" || values.label === undefined) &&
					(delivering ? !!values.target : !values.target) &&
					/^[0-9a-f]{16}$/.test(values.task) &&
					/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(values.tip),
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
	check(realpathSync(git(root, "rev-parse", "--absolute-git-dir")) === common, "请从主检出运行");
	const task = start ? randomBytes(8).toString("hex") : values.task;
	const file = join(common, "task-worktree-" + task + ".json");
	if (!start) check(lstatSync(file).isFile(), "任务记录异常");
	const label = start ? values.label : JSON.parse(readFileSync(file, "utf8")).label;
	const branch = taskBranch(task, label);
	const path = join(dirname(root), basename(root) + "-" + branch);
	Object.assign(context, { task, branch, path, label });
	const lock = join(common, "rebase2main.lock");
	// Creation has unique names and does not require the shared delivery lock.
	if (start) {
		const target = values.target,
			initial = head(root);
		check(current(root) === target && git(root, "symbolic-ref", "HEAD") === "refs/heads/" + target, "当前分支不是目标");
		idle(root);
		const status = git(root, "status", "--porcelain", "-z", "-uall");
		const registered = git(root, "worktree", "list", "--porcelain", "-z");
		check(
			!existsSync(path) && !existsSync(file) && !registered.includes("branch refs/heads/" + branch + "\0"),
			"任务已存在",
		);
		const remote = values.from === undefined ? undefined : resume(root, values.from);
		const checkout = remote?.tip ?? initial;
		const base = remote ? git(root, "merge-base", initial, checkout) : initial;
		if (remote) {
			check(label && remote.name !== target && checkout !== base, "接力需短名和尚未合入的任务");
			linear(root, base, checkout);
		}
		git(root, "worktree", "add", "--no-track", "-b", branch, path, checkout);
		const data = { ...context, root, target, base, remote, gitDir: git(path, "rev-parse", "--absolute-git-dir") };
		save(file, data);
		check(head(path) === checkout && current(path) === branch, "新检出状态异常");
		return {
			...data,
			tip: checkout,
			messageFile: join(data.gitDir, "commit-message.txt"),
			status: "STARTED",
			primaryDirty: !!status,
		};
	}
	const deadline = Date.now() + 15000;
	for (;;) {
		try {
			mkdirSync(lock);
			break;
		} catch (e) {
			if (e.code !== "EEXIST" || Date.now() >= deadline) throw Error("整合锁不可用，请稍后重新核验，不抢锁");
			await sleep(200);
		}
	}
	try {
		check(lstatSync(file).isFile(), "任务记录异常");
		const data = JSON.parse(readFileSync(file, "utf8"));
		check(
			data.task === task &&
				data.branch === branch &&
				data.path === path &&
				data.root === root &&
				data.target !== branch &&
				!data.pending,
			"任务不匹配或上次变基未通过复验",
		);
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
			if (action !== "publish") clean(path);
		};
		const before = primary();
		let tip = values.tip;
		verify(tip);
		check(tip !== data.base, "没有任务提交");
		linear(root, data.base, tip);
		ancestor(root, data.base, before);
		if (action === "publish") {
			check(
				!data.delivered && (values.label === undefined || (!data.label && !data.remote)),
				"只能为未发布的旧任务补短名",
			);
			const name = data.remote?.name ?? (data.label ? branch : taskBranch(task, values.label ?? "handoff"));
			const remote = publish(root, data, name, tip, values.temporary);
			save(file, { ...data, remote });
			return { ...context, status: "PUBLISHED", remote: "origin/" + name, tip, temporary: remote.temporary };
		}
		if (data.remote) {
			check(data.remote.tip === tip, "请先发布本次最新提交");
			verifyRemote(root, data.remote);
			const tracking = "refs/remotes/origin/" + data.remote.name;
			if (run(root, ["show-ref", "--verify", "--quiet", tracking], [0, 1]).status === 0)
				check(git(root, "rev-parse", tracking) === tip, "本地记录显示远端已变化");
		}
		const finish = async (end) => {
			check(!data.delivered || data.delivered === tip, "与已整合提交不符");
			ancestor(root, tip, end);
			clean(path, true);
			check(!existsSync(join(data.gitDir, "commit-message.txt")), "本次提交说明仍在，核对归属后再收尾");
			const { runWorktreeCleanup } = await import("../../cleanup-agent-resources/scripts/worktree-cleanup.mjs");
			const { report } = await runWorktreeCleanup({ repo: root, cwd: root, worktree: path });
			const entry = report.worktrees.find((w) => w.branch === branch && resolve(w.path) === path);
			check(
				report.processObservation === "known" &&
					entry?.decision === "would-remove" &&
					!entry.stopPids.length &&
					!entry.occupied.length,
				"占用或清理预检未通过，保留检出",
			);
			verify(tip);
			clean(path, true);
			ancestor(root, tip, primary());
			if (data.remote?.temporary) {
				retire(root, data, tip);
				context.remoteBranchRemoved = true;
				// A later local cleanup retry must not target a newly recreated remote branch.
				save(file, { ...data, delivered: tip, requirePush: true, remote: undefined, remoteBranchRemoved: true });
				verify(tip);
				clean(path, true);
				ancestor(root, tip, primary());
			}
			git(root, "worktree", "remove", "--", path);
			const list = git(root, "worktree", "list", "--porcelain", "-z").split("\0");
			check(
				!existsSync(path) &&
					!list.includes("branch refs/heads/" + branch) &&
					!list.some((row) => row.startsWith("worktree ") && resolve(row.slice(9)) === path),
				"检出仍存在",
			);
			ancestor(root, tip, primary());
			verifyBranch(root, branch, tip, data.remote);
			git(root, "branch", "-d", "--", branch);
			run(root, ["show-ref", "--verify", "--quiet", "refs/heads/" + branch], [1]);
			unlinkSync(file);
			return {
				...context,
				status: "COMPLETED",
				tip,
				worktreeRemoved: true,
				localBranchRemoved: true,
				remoteBranchRemoved: context.remoteBranchRemoved ?? data.remoteBranchRemoved ?? false,
			};
		};
		if (action === "finish") {
			if (data.requirePush) requireTarget(root, target, tip);
			return await finish(before);
		}
		if (delivering) {
			check(values.target === target, "交付目标不符");
			requireTarget(root, target, before);
		}
		check(!data.delivered, "已经整合，请核对后执行 finish");
		check(
			run(root, ["merge-base", "--is-ancestor", tip, before], [0, 1]).status === 1,
			"已经包含任务，核对后执行 finish",
		);
		const fork = git(root, "merge-base", before, tip);
		const rebased = fork !== before;
		if (rebased) {
			check(!data.remote, "已共享任务与目标分叉，保留现场并走 Rebase and merge PR，不改写远端");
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
			data.base = before;
			save(file, data);
		}
		linear(root, before, tip);
		git(root, "diff", "--check", before, tip);
		const prior = git(root, "status", "--porcelain", "-z", "-uall");
		const staged = git(root, "diff", "--cached", "--raw", "--no-abbrev", "-z");
		const touched = git(root, "diff", "--no-renames", "--name-only", "-z", before, tip).split("\0").filter(Boolean);
		const local = git(root, "status", "--porcelain", "-z", "--no-renames", "--ignored=matching", "-uall")
			.split("\0")
			.filter(Boolean)
			.map((row) => row.slice(3).replace(/\/$/, ""));
		check(
			!touched.some((f) => local.some((p) => p === f || p.startsWith(f + "/") || f.startsWith(p + "/"))),
			"目标文件存在重叠改动",
		);
		verify(tip);
		check(primary() === before, "目标已变化");
		git(root, "merge", "--ff-only", "--no-autostash", "--no-overwrite-ignore", tip);
		check(
			primary() === tip &&
				git(root, "diff", "--cached", "--raw", "--no-abbrev", "-z") === staged &&
				git(root, "status", "--porcelain", "-z", "-uall") === prior,
			"合后目标或原有差异变化，请核实，勿重试",
		);
		linear(root, before, tip);
		save(file, { ...data, delivered: tip, requirePush: delivering });
		if (delivering) {
			Object.assign(context, { target, before, tip, rebased, linearHistory: true, localIntegrated: true });
			pushTarget(root, target, before, tip);
			context.targetPushed = true;
			return await finish(tip);
		}
		return { ...context, status: "INTEGRATED", target, before, tip, rebased, linearHistory: true };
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
