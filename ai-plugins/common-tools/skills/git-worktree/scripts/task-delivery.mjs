import { mkdtempSync, rmSync } from "node:fs";
import { join, delimiter } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { ancestor, check, git, linear, run } from "./task-git.mjs";

// Read only. The owner checks the live source ref separately, including retries after deletion.
function repository(root, name, originId) {
	check(typeof name === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name), "远端名称无效");
	const url = git(root, "remote", "get-url", "--all", name);
	const match =
		/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w-]+\/[\w.-]+?)(?:\.git)?$/i.exec(url);
	check(match && ![".", ".."].includes(match[1].split("/")[1]), "需要唯一的 GitHub 仓库地址");
	if (name === "origin")
		check(
			url === git(root, "remote", "get-url", "--push", "--all", name) &&
				createHash("sha256").update(url).digest("hex") === originId,
			"origin 身份已变化",
		);
	return match[1].toLowerCase();
}

function api(root, endpoint) {
	const result = spawnSync("gh", ["api", "--hostname", "github.com", endpoint], {
		cwd: root,
		encoding: "utf8",
		windowsHide: true,
		timeout: 30000,
		env: { ...process.env, GH_PROMPT_DISABLED: "1" },
	});
	check(result.status === 0, "无法核实 GitHub PR");
	try {
		return JSON.parse(result.stdout);
	} catch {
		throw Error("GitHub PR 响应无效");
	}
}

export function recheckDelivery(data, tip, delivery) {
	const { root, branch, base, remote } = data;
	const { remote: name, branch: target, targetTip, pr, merge, release, releaseTip } = delivery;
	const sha = (id) => typeof id === "string" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(id) && id.length === tip.length;
	check([tip, base, targetTip, merge].every(sha) && Number.isSafeInteger(pr) && pr > 0, "PR 编号或完整 SHA 无效");
	check(remote?.name === branch && remote.tip === tip && remote.originId, "源任务与发布记录不符");
	check(typeof target === "string" && target, "缺少目标分支");
	const ref = "refs/heads/" + target;
	git(root, "check-ref-format", ref);
	const refs = [ref];
	const tag = "refs/tags/" + release;
	if (release !== undefined || releaseTip !== undefined) {
		check(typeof release === "string" && release && sha(releaseTip), "发布标签和提交须成对提供");
		git(root, "check-ref-format", tag);
		refs.push(tag, tag + "^{}");
	}
	const source = repository(root, "origin", remote.originId);
	const receiver = repository(root, name, remote.originId);
	check(delivery.receiver === undefined || delivery.receiver === receiver, "接收仓身份变化");
	const endpoint = "repos/" + receiver + "/pulls";
	const pull = api(root, endpoint + "/" + pr);
	check(
		pull?.number === pr &&
			pull.merged === true &&
			pull.merge_commit_sha === merge &&
			pull.head?.repo?.full_name?.toLowerCase() === source &&
			pull.head.ref === branch &&
			pull.head.sha === tip &&
			pull.base?.repo?.full_name?.toLowerCase() === receiver &&
			pull.base.ref === target,
		"PR 未合入或来源、目标、合入提交不匹配",
	);
	const head = encodeURIComponent(source.split("/")[0] + ":" + branch);
	const open = api(root, endpoint + "?state=open&head=" + head + "&per_page=1");
	check(Array.isArray(open) && !open.length, "上游有开放 PR 或无法确认");
	const result = spawnSync("git", ["ls-remote", name, ...refs], {
		cwd: root,
		encoding: "utf8",
		windowsHide: true,
		timeout: 30000,
		env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
	});
	check(result.status === 0, "无法核实远端目标");
	const live = new Map();
	for (const row of result.stdout.trim().split(/\r?\n/)) {
		const [id, key] = row.split("\t");
		check(sha(id) && refs.includes(key) && !live.has(key), "远端目标引用异常");
		live.set(key, id);
	}
	check(live.get(ref) === targetTip, "目标分支变化");
	if (release) check(live.has(tag) && (live.get(tag + "^{}") ?? live.get(tag)) === releaseTip, "发布标签变化");
	return receiver;
}

function composed(root, fork, before, tip, merge) {
	const objects = git(root, "rev-parse", "--path-format=absolute", "--git-path", "objects");
	const scratch = mkdtempSync(join(tmpdir(), "task-delivery-objects-"));
	try {
		const result = spawnSync("git", ["merge-tree", "--write-tree", "--merge-base=" + fork, before, tip], {
			cwd: root,
			encoding: "utf8",
			windowsHide: true,
			timeout: 60000,
			env: {
				...process.env,
				GIT_TERMINAL_PROMPT: "0",
				GIT_NO_REPLACE_OBJECTS: "1",
				GIT_NO_LAZY_FETCH: "1",
				GIT_OBJECT_DIRECTORY: scratch,
				GIT_ALTERNATE_OBJECT_DIRECTORIES: [objects, process.env.GIT_ALTERNATE_OBJECT_DIRECTORIES]
					.filter(Boolean)
					.join(delimiter),
			},
		});
		return result.status === 0 && result.stdout.trim() === git(root, "rev-parse", merge + "^{tree}");
	} finally {
		rmSync(scratch, { recursive: true, force: true });
	}
}

function changes(root, a, b) {
	const raw = git(
		root,
		"diff-tree",
		"--raw",
		"--no-renames",
		"--ignore-submodules=none",
		"--no-abbrev",
		"-r",
		"-z",
		a,
		b,
	);
	check(!raw.includes("\ufffd"), "无法无损识别路径");
	const fields = raw.split("\0");
	const paths = new Map();
	for (let i = 0; i < fields.length - 1; i += 2) {
		const [oldMode, mode, oldBlob, blob] = fields[i].split(" ");
		paths.set(fields[i + 1], { oldMode: oldMode.slice(1), mode, oldBlob, blob });
	}
	return { raw, paths };
}

function verifyEvolution(root, delivery, source, applied) {
	const { merge, targetTip, releaseTip, evolution = [] } = delivery;
	check(Array.isArray(evolution), "需要逐路径演进记录");
	const remaining = new Set();
	for (const row of evolution) {
		check(typeof row?.reason === "string" && row.reason.trim() && row.reason.length <= 500, "缺少演进理由");
		const key = JSON.stringify([row.path, row.blob]);
		check(!remaining.has(key), "重复的演进记录");
		remaining.add(key);
	}
	for (const end of new Set([targetTip, releaseTip].filter(Boolean))) {
		if (end === merge) continue;
		for (const [path, file] of changes(root, merge, end).paths) {
			if (!applied.has(path) && !source.has(path)) continue;
			check(
				/^100(644|755)$/.test(file.mode) &&
					file.mode === file.oldMode &&
					file.blob !== source.get(path)?.oldBlob &&
					file.blob !== applied.get(path)?.oldBlob,
				"最终文件疑似撤销、删除或模式变化 " + path,
			);
			check(
				evolution.some((row) => row.path === path && row.blob === file.blob),
				"最终路径缺少演进证据 " + path,
			);
			remaining.delete(JSON.stringify([path, file.blob]));
		}
	}
	check(!remaining.size, "演进记录与最终文件不符");
}

export function verifyDeliveryHistory(data, tip, delivery) {
	const { root, base } = data;
	const { merge, targetTip, releaseTip } = delivery;
	for (const id of [base, tip, merge, targetTip, ...(releaseTip === undefined ? [] : [releaseTip])])
		check(typeof id === "string" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(id), "缺少完整 SHA");
	linear(root, base, tip);
	ancestor(root, merge, targetTip);
	if (releaseTip) ancestor(root, merge, releaseTip);
	const [, parent, second, extra] = git(root, "rev-list", "--parents", "-1", merge).split(" ");
	check(parent && !extra && (!second || second === tip), "PR 合入父提交不符");
	let fork = base;
	const shared = run(root, ["merge-base", "--all", tip, parent], [0, 1]).stdout.trim();
	if (shared) {
		check(!shared.includes("\n"), "分叉基线不唯一");
		if (run(root, ["merge-base", "--is-ancestor", base, parent], [0, 1]).status === 0) {
			ancestor(root, base, shared);
			fork = shared;
		}
	}
	const commits = git(root, "rev-list", "--reverse", fork + ".." + tip)
		.split("\n")
		.map((source) => ({ source }));
	const expected = changes(root, fork, tip);
	check(expected.raw, "任务净差异为空");
	let before = parent;
	let applied = changes(root, before, merge);
	if (applied.raw !== expected.raw && !composed(root, fork, before, tip, merge)) {
		check(!second && commits.length > 1, "PR 净差异不一致");
		before = run(root, ["rev-parse", "--verify", "--quiet", merge + "~" + commits.length], [0, 1]).stdout.trim();
		check(before, "PR 净差异不一致，无法确认重放区间");
		linear(root, before, merge);
		if (fork !== base) ancestor(root, fork, before);
		applied = changes(root, before, merge);
		check(applied.raw === expected.raw || composed(root, fork, before, tip, merge), "PR 重放净差异不一致");
	}
	check(applied.raw, "PR 净差异为空");
	verifyEvolution(root, delivery, expected.paths, applied.paths);
	return { commits, fork, before };
}

export function verifyDelivery(data, tip, delivery) {
	const receiver = recheckDelivery(data, tip, delivery);
	const { commits } = verifyDeliveryHistory(data, tip, delivery);
	const { remote, branch, pr, merge, targetTip, release, releaseTip, evolution } = delivery;
	return {
		commits,
		delivery: {
			remote,
			receiver,
			branch,
			targetTip,
			pr,
			merge,
			...(release ? { release, releaseTip } : {}),
			...(evolution ? { evolution } : {}),
		},
		mode: "pr",
		targetTip,
	};
}
