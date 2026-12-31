import { lstatSync, readFileSync } from "node:fs";
import { check, git, linear, ancestor } from "./task-git.mjs";
import { remainingBase } from "./task-replay.mjs";
import { verifyDelivery } from "./task-delivery.mjs";

// Keep paths, modes and full blob IDs. Patch IDs alone ignore whitespace and cannot detect a later revert.
function delta(root, sha) {
	const raw = git(root, "diff-tree", "--raw", "--no-renames", "--no-abbrev", "-r", "-z", sha + "^", sha);
	const fields = raw.split("\0");
	const files = new Map();
	for (let i = 0; i < fields.length - 1; i += 2) {
		const [, mode, , blob] = fields[i].split(" ");
		const path = fields[i + 1];
		check(path && !path.includes("\ufffd"), "无法无损识别路径");
		files.set(path, { mode, blob });
	}
	return { raw, files };
}

function note(value) {
	return typeof value === "string" && value.trim() && value.length <= 500 && !/[\x00-\x1f]/.test(value);
}

function readReview(file) {
	const stat = lstatSync(file);
	check(stat.isFile() && stat.size <= 128 * 1024, "请使用不超过 128 KiB 的普通审阅文件");
	try {
		return JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
	} catch {
		throw Error("审阅文件必须为 UTF-8 JSON");
	}
}

// A human attests to intent, Git checks coverage and the exact reviewed snapshots.
// Neither disposition authorizes a merge or deletion of a branch.
export function inspectRetention(data, tip, targetTip, reviewFile) {
	const { root, task, target, base } = data;
	check(
		!data.delivered && !data.pending && !data.archivePending && !data.integration && !data.replay,
		"已有整合或归档记录，请先查看 status",
	);
	linear(root, base, tip);
	check(tip !== base, "空任务没有可审阅的交付");
	const refs = { task, tip, target, targetTip };
	const proof = typeof reviewFile === "string" ? readReview(reviewFile) : reviewFile;
	if (proof?.mode === "pr") {
		check(
			["pr", "work", "long"].includes(data.kind) &&
				data.remote?.name === data.branch &&
				data.remote.tip === tip &&
				data.remote.originId &&
				!data.remote.temporary &&
				!data.publishPending,
			"需要本任务已发布的同名分支和完整回执",
		);
		check(
			Object.entries(refs).every(([key, val]) => proof[key] === val) && note(proof.validation),
			"审阅的任务、源 SHA、本地目标或验收依据不符",
		);
		check(git(root, "merge-base", targetTip, tip) !== tip, "本地目标已包含原提交，先核实既有交付");
		const { commits, delivery } = verifyDelivery(data, tip, proof.delivery);
		return {
			...refs,
			base,
			assessment: "PR_VERIFIED",
			evidenceVerified: true,
			sourceContained: false,
			review: { ...refs, mode: "pr", validation: proof.validation, delivery, commits },
		};
	}
	const fork = remainingBase(root, base, tip, targetTip);
	check(fork !== tip, "目标已包含原提交，先核实既有交付");
	if (fork !== base) {
		check(!reviewFile, "已有部分交付，不能按整项归档，先核实剩余提交");
		return {
			...refs,
			base,
			fork,
			assessment: "PARTIAL",
			evidenceVerified: false,
			sourceContained: false,
			remaining: git(root, "rev-list", "--reverse", fork + ".." + tip).split("\n"),
		};
	}
	const patches = new Map(
		git(root, "cherry", targetTip, tip, base)
			.split("\n")
			.map((s) => [s.slice(2), s[0]]),
	);
	const commits = git(root, "rev-list", "--reverse", base + ".." + tip)
		.split("\n")
		.map((source) => ({ source, patch: patches.get(source), ...delta(root, source) }));
	const paths = [...new Set(commits.flatMap((c) => [...c.files.keys()]))].sort();
	const different = new Set(git(root, "diff", "--no-renames", "--name-only", "-z", tip, targetTip).split("\0"));
	const changedPaths = paths.filter((p) => different.has(p));
	const assessment = !commits.every((c) => c.patch === "-")
		? "NEEDS_REVIEW"
		: changedPaths.length
			? "TARGET_CHANGED"
			: "PATCH_CANDIDATE";
	const report = {
		...refs,
		base,
		assessment,
		changedPaths,
		sourceContained: false,
		commits: commits.map(({ source, patch, files }) => ({ source, patch, paths: [...files.keys()] })),
	};
	if (!reviewFile)
		return {
			...report,
			evidenceVerified: false,
			reviewTemplate: {
				...refs,
				mode: "",
				validation: "",
				commits: commits.map(({ source }) => ({ source, replacements: [], reason: "" })),
				files: paths.map((source) => ({ source, result: source })),
			},
		};

	// An archived task can be rechecked after its temporary review file has gone.
	check(
		Object.entries(refs).every(([key, val]) => proof?.[key] === val),
		"审阅的任务、源 SHA 或目标已变化",
	);
	const equivalent = proof.mode === "equivalent";
	check(equivalent || proof.mode === "superseded", "需要明确的等价交付或方案取代判定");
	check(note(proof.validation), "缺少实际验收和决定依据");
	check(Array.isArray(proof.commits) && commits.length === proof.commits.length, "必须逐笔核对全部提交");
	check(paths.length && Array.isArray(proof.files) && proof.files.length === paths.length, "必须逐个核对所有路径");
	if (equivalent) check(!changedPaths.length, "目标最终内容与原任务不同，请检查是否撤回");
	const results = new Map();
	for (const [i, path] of paths.entries()) {
		const row = proof.files[i];
		check(row?.source === path && typeof row.result === "string" && row.result, "缺少路径去向 " + path);
		if (equivalent) check(row.result === path, "等价交付不允许路径变化");
		results.set(path, row.result);
	}

	const cited = new Map();
	const current = new Map();
	if (!equivalent) {
		for (const line of git(root, "ls-tree", "-r", "-z", targetTip).split("\0").filter(Boolean)) {
			const tab = line.indexOf("\t");
			const [mode, type, blob] = line.slice(0, tab).split(" ");
			if (type === "blob") current.set(line.slice(tab + 1), { mode, blob });
		}
	}
	let previous = base;
	for (const [i, commit] of commits.entries()) {
		const row = proof.commits[i];
		check(
			row?.source === commit.source &&
				note(row.reason) &&
				Array.isArray(row.replacements) &&
				row.replacements.length > 0,
			"缺少原提交的逐笔依据 " + commit.source,
		);
		if (equivalent) check(row.replacements.length === 1 && commit.raw, "等价交付须一一对应非空提交");
		const covered = new Set();
		const matched = new Set();
		for (const sha of row.replacements) {
			check(
				typeof sha === "string" && sha.length === tip.length && /^[a-f0-9]+$/.test(sha) && sha !== base,
				"需要目标分支内的完整提交 SHA",
			);
			if (!cited.has(sha)) {
				ancestor(root, base, sha);
				ancestor(root, sha, targetTip);
				check(git(root, "rev-list", "--parents", "-1", sha).split(" ").length === 2, "引用不能为合并节点");
				cited.set(sha, delta(root, sha));
			}
			const replacement = cited.get(sha);
			if (equivalent) {
				check(sha !== previous && replacement.raw === commit.raw, "对应提交的逐路径对象或模式不一致");
				ancestor(root, previous, sha);
				previous = sha;
			}
			let relevant = false;
			for (const path of commit.files.keys()) {
				const result = results.get(path);
				if (replacement.files.has(path) || replacement.files.has(result)) relevant = true;
				if (replacement.files.has(path)) covered.add(path);
				const file = replacement.files.get(result);
				const actual = current.get(result);
				if (file && actual && file.mode === actual.mode && file.blob === actual.blob) matched.add(path);
			}
			check(relevant, "所引提交与本笔成果无关 " + sha);
		}
		check(covered.size === commit.files.size && covered.size > 0, "接续提交未覆盖原路径 " + commit.source);
		if (!equivalent) check(matched.size === commit.files.size, "缺少本笔对应的当前成果证据 " + commit.source);
	}
	return { ...report, evidenceVerified: true, review: proof };
}
