// Only explicit remote operations may contact origin. Never persist a URL. The caller manages local tracking after readback.
import { createHash } from "node:crypto";
import { isAbsolute } from "node:path";
import { spawnSync } from "node:child_process";
import { linear } from "./task-git.mjs";

export function taskBranch(task, label) {
	if (label === undefined) return "task-" + task;
	if (typeof label !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(label) || label.length > 32)
		throw Error("业务短名限 1–32 个小写英文字母、数字和单连字符");
	return "task-" + label + "-" + task.slice(0, 8);
}

function remote(root, ...args) {
	const result = spawnSync("git", args, {
		cwd: root,
		encoding: "utf8",
		windowsHide: true,
		timeout: 60000,
		env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_NO_REPLACE_OBJECTS: "1" },
	});
	// Git diagnostics can contain authenticated URLs.
	if (result.status !== 0) {
		const error = Error("origin " + args[0] + " 未通过，请核对远端和权限，勿盲目重试");
		// Only a per-ref rejection is conclusive. A timeout can arrive after the server deleted the ref.
		error.rejected =
			args[0] === "push" &&
			result.stdout?.split(/\r?\n/).some((line) => line.startsWith("!\t" + args.at(-1) + "\t[remote rejected]"));
		throw error;
	}
	return result.stdout.trim();
}

function head(root, branch) {
	const ref = "refs/heads/" + branch;
	const row = remote(root, "ls-remote", "--heads", "origin", ref);
	if (!row) return "";
	const [sha, name] = row.split("\t");
	if (name !== ref || !/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(sha)) throw Error("远端引用异常");
	return sha;
}
function checkName(name) {
	if (!/^task-[a-z0-9]+(?:-[a-z0-9]+)*-[a-f0-9]{8}$/.test(name) || name.length > 46)
		throw Error("请提供可读任务分支名");
}
export function verifyRemote(root, remote) {
	if (remote.originId && remote.originId !== identity(root)) throw Error("origin 已变化");
	checkName(remote.name);
	if (head(root, remote.name) !== remote.tip) throw Error("远端任务已变化，请核对另一台电脑的进度");
}
export function resume(root, name) {
	checkName(name);
	const tip = head(root, name);
	if (!tip) throw Error("未找到远端任务");
	remote(
		root,
		"fetch",
		"--no-tags",
		"--no-recurse-submodules",
		"--no-write-fetch-head",
		"origin",
		"refs/heads/" + name,
	);
	remote(root, "cat-file", "-e", tip + "^{commit}");
	if (head(root, name) !== tip) throw Error("接力期间远端变化");
	return { name, tip };
}
function origin(root) {
	const urls = remote(root, "remote", "get-url", "--push", "--all", "origin").split("\n");
	if (urls.length !== 1 || urls[0] !== remote(root, "remote", "get-url", "origin"))
		throw Error("origin 读写地址不唯一或不一致");
	return urls[0];
}
function identity(root) {
	return createHash("sha256").update(origin(root)).digest("hex");
}

// Explicit status --remote only. Do not fetch, prune, retry publication or change tracking refs.
export function remoteSnapshot(root) {
	const originId = identity(root);
	const heads = new Map();
	for (const line of remote(root, "ls-remote", "--heads", "origin").split("\n").filter(Boolean)) {
		const row = /^([a-f0-9]{40}|[a-f0-9]{64})\trefs\/heads\/(.+)$/.exec(line);
		if (!row) throw Error("远端分支清单异常");
		heads.set(row[2], row[1]);
	}
	if (originId !== identity(root)) throw Error("盘点期间 origin 已变化");
	return { originId, heads };
}
export function requireTarget(root, target, expected) {
	origin(root);
	if (head(root, target) !== expected) throw Error("远端目标与核验的基线不一致，请复查两端 SHA 和待推送区间");
}
export function pushTarget(root, target, before, tip) {
	requireTarget(root, target, before);
	remote(root, "merge-base", "--is-ancestor", before, tip);
	remote(root, "push", "--no-follow-tags", "--recurse-submodules=no", "origin", tip + ":refs/heads/" + target);
	requireTarget(root, target, tip);
}
export function checkPullRequests(root, name) {
	const url = origin(root);
	if (isAbsolute(url)) return; // Local bare repositories have no hosted PRs.
	const match = /^(?:https:\/\/github\.com\/|git@github\.com:)([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(url);
	if (!match) throw Error("无法核实托管平台 PR，保留分支");
	for (const side of ["--head", "--base"]) {
		const prs = spawnSync(
			"gh",
			[
				"pr",
				"list",
				"--repo",
				"github.com/" + match[1],
				"--state",
				"open",
				side,
				name,
				"--limit",
				"1",
				"--json",
				"number",
			],
			{
				cwd: root,
				encoding: "utf8",
				windowsHide: true,
				timeout: 30000,
				env: { ...process.env, GH_PROMPT_DISABLED: "1" },
			},
		);
		if (prs.status !== 0 || prs.stdout.trim() !== "[]") throw Error("存在开放 PR 或无法确认，保留任务分支");
	}
}
export function protectDefault(root, name) {
	const primary = remote(root, "ls-remote", "--symref", "origin", "HEAD");
	if (!primary.startsWith("ref: refs/heads/") || primary.startsWith("ref: refs/heads/" + name + "\t"))
		throw Error("不能删除默认分支或默认分支未知");
}
export function retire(root, data, tip, delivered = tip, authorized = false) {
	const { name, temporary, originId } = data.remote;
	checkName(name);
	if (
		(!temporary && !authorized) ||
		name !== data.branch ||
		name === data.target ||
		tip !== data.remote.tip ||
		originId !== identity(root)
	)
		throw Error("临时分支归属或远端变化");
	const target = head(root, data.target);
	if (!target) throw Error("远端目标不存在");
	remote(root, "merge-base", "--is-ancestor", delivered, target);
	protectDefault(root, name);
	checkPullRequests(root, name);
	requireTarget(root, data.target, target);
	verifyRemote(root, data.remote);
	deleteTaskRef(root, name, tip);
	if (head(root, name)) throw Error("远端临时分支仍存在");
	requireTarget(root, data.target, target);
}

// Shared by ancestor-based delivery and reviewed retirement, after their distinct evidence checks.
function deleteTaskRef(root, name, tip) {
	const ref = "refs/heads/" + name;
	// Exact lease guards the delete against an intervening push; never rewrite commits.
	remote(root, "push", "--porcelain", "--no-follow-tags", "--force-with-lease=" + ref + ":" + tip, "origin", ":" + ref);
}

export function retireReviewed(root, record, checkpoint, verifyTarget = requireTarget) {
	const { branch, target, targetTip, remote: published } = record;
	if (published.name !== branch || published.tip !== record.tip || !published.originId || branch === target)
		throw Error("审阅任务与远端分支不匹配");
	protectDefault(root, branch);
	checkPullRequests(root, branch);
	verifyRemote(root, published);
	verifyTarget(root, target, targetTip);
	checkpoint("sent");
	try {
		deleteTaskRef(root, branch, published.tip);
	} catch (error) {
		if (error.rejected) checkpoint("remote");
		throw error;
	}
	checkpoint("removed");
}
export function publish(root, data, name, tip, temporary = false) {
	checkName(name);
	if (name === data.target) throw Error("任务分支不能是整合目标");
	const originId = identity(root);
	if (data.remote?.originId && data.remote.originId !== originId) throw Error("origin 已变化");
	if (temporary && (data.remote || name !== data.branch)) throw Error("不能把已有或接力分支改为临时分支");
	const previous = head(root, name);
	if (data.remote ? previous !== tip && previous !== data.remote.tip : previous !== "")
		throw Error("远端任务已变化，请先核对两端进度");
	if (data.remote) remote(root, "merge-base", "--is-ancestor", data.remote.tip, tip);
	// Do not expose any other local-only commits from the original base.
	const target = head(root, data.target);
	if (!target) {
		// The previous publication already exposed the base, but never trust a pending push or a resumed checkout.
		if (!data.remote || data.remote.originId !== originId || data.remote.name !== name || previous !== data.remote.tip)
			throw Error("远端目标分支不存在，缺少可复核的同源发布回执");
		linear(root, data.base, previous);
		linear(root, previous, tip);
		verifyRemote(root, data.remote);
	} else if (target !== data.base) {
		remote(
			root,
			"fetch",
			"--no-tags",
			"--no-write-fetch-head",
			"--no-recurse-submodules",
			"origin",
			"refs/heads/" + data.target,
		);
		remote(root, "merge-base", "--is-ancestor", data.base, target);
	}
	if (previous !== tip)
		remote(
			root,
			"push",
			"--no-follow-tags",
			"--recurse-submodules=no",
			...(temporary ? ["--force-with-lease=refs/heads/" + name + ":"] : []),
			"origin",
			tip + ":refs/heads/" + name,
		);
	if (head(root, name) !== tip) throw Error("推送后远端 SHA 不匹配，停止交付");
	return { name, tip, originId, temporary: data.remote?.temporary ?? temporary };
}
