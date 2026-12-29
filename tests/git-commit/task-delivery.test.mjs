import { test } from "node:test";
import assert from "node:assert/strict";
import childProcess, { execFileSync } from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
	verifyDelivery,
	verifyDeliveryHistory,
	recheckDelivery,
} from "../../ai-plugins/common-tools/skills/git-worktree/scripts/task-delivery.mjs";

const { spawnSync } = childProcess;
function lab(t, mode) {
	const root = mkdtempSync(join(tmpdir(), "task-delivery-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: "pipe" }).trim();
	const origin = "https://github.com/fork/project.git";
	const branch = "task-change-12345678";
	git("init", "-b", branch);
	git("config", "user.name", "test");
	git("config", "user.email", "test@example.invalid");
	git("remote", "add", "origin", origin);
	git("remote", "add", "upstream", "git@github.com:team/project.git");
	function edit(file, text = file) {
		writeFileSync(join(root, file), text);
		git("add", "--", file);
		git("commit", "-m", file);
		return git("rev-parse", "HEAD");
	}
	const base = edit("fork");
	const one = edit("a");
	const tip = edit("b");
	if (mode === "merge") git("switch", "-c", "main", base);
	else git("switch", "--orphan", "main");
	edit("other");
	if (mode === "merge") git("merge", "--no-ff", branch, "-m", "merged");
	else if (mode === "rebase") git("cherry-pick", one, tip);
	else {
		writeFileSync(join(root, "a"), mode === "incomplete" ? "different" : "a");
		git("add", "a");
		edit("b");
	}
	const merge = git("rev-parse", "HEAD");
	git("tag", "-a", "v1", "-m", "release");
	const targetTip = edit("later");
	const delivery = { remote: "upstream", branch: "main", targetTip, pr: 8, merge, release: "v1", releaseTip: merge };
	const remote = { name: branch, tip, originId: createHash("sha256").update(origin).digest("hex") };
	const data = { root, base, branch, remote };
	const pr = {
		number: 8,
		merged: true,
		merge_commit_sha: merge,
		head: { repo: { full_name: "fork/project" }, ref: branch, sha: tip },
		base: { repo: { full_name: "team/project" }, ref: "main" },
	};
	const open = [];
	t.mock.method(childProcess, "spawnSync", (cmd, args, opts) => {
		if (cmd === "gh") {
			assert.deepEqual(args.slice(0, 3), ["api", "--hostname", "github.com"]);
			const endpoint = args.at(-1);
			if (endpoint === "repos/team/project/pulls/8") return { status: 0, stdout: JSON.stringify(pr) };
			assert.equal(endpoint, "repos/team/project/pulls?state=open&head=fork%3A" + branch + "&per_page=1");
			return { status: 0, stdout: JSON.stringify(open) };
		}
		assert.equal(cmd, "git");
		if (args[0] === "ls-remote") {
			assert.ok(args.includes("upstream"));
			return spawnSync(
				cmd,
				args.map((arg) => (arg === "upstream" ? "." : arg)),
				opts,
			);
		}
		assert.ok(!["fetch", "push", "branch", "reset"].includes(args[0]));
		return spawnSync(cmd, args, opts);
	});
	syncBuiltinESMExports();
	t.after(() => {
		t.mock.restoreAll();
		syncBuiltinESMExports();
	});
	return { data, tip, one, pr, open, delivery, edit, git };
}

for (const mode of ["squash", "rebase", "merge"]) {
	test("验证跨仓 PR 交付及附注标签 " + mode, (t) => {
		const { data, tip, delivery, one, git } = lab(t, mode);
		const result = verifyDelivery(data, tip, delivery);
		assert.deepEqual(result.commits, [{ source: one }, { source: tip }]);
		assert.equal(git("status", "--porcelain"), "");
		git("tag", "-f", "v1", delivery.targetTip);
		assert.throws(() => recheckDelivery(data, tip, delivery), /标签/);
	});
}

test("仓库、原提交、实际合入点、开放 PR 与现行目标均须核实", (t) => {
	const { data, tip, delivery, pr, open, edit } = lab(t, "squash");
	const verify = () => verifyDelivery(data, tip, delivery);
	for (const [obj, key, value] of [
		[pr, "merged", false],
		[pr.head.repo, "full_name", "other/project"],
		[pr.base, "ref", "dev"],
		[pr.head, "sha", data.base],
		[pr, "merge_commit_sha", delivery.targetTip],
	]) {
		const original = obj[key];
		obj[key] = value;
		assert.throws(verify, /PR/);
		obj[key] = original;
	}
	open.push({ number: 9 });
	assert.throws(() => recheckDelivery(data, tip, delivery), /开放 PR/);
	open.pop();
	const next = edit("a", "reverted");
	assert.throws(verify, /目标/);
	delivery.targetTip = next;
	assert.throws(verify, /最终/);
});

test("相同路径但内容有异的 squash 不能证明交付", (t) => {
	const { data, tip, delivery } = lab(t, "incomplete");
	assert.throws(() => verifyDelivery(data, tip, delivery), /净差异/);
});

test("远端别名指向变化时旧回执不可复用", (t) => {
	const { data, tip, delivery, git } = lab(t, "squash");
	const proof = verifyDelivery(data, tip, delivery);
	assert.equal(proof.delivery.receiver, "team/project");
	git("remote", "set-url", "upstream", "git@github.com:other/project.git");
	assert.throws(() => recheckDelivery(data, tip, proof.delivery), /接收仓/);
});

test("排除上游共享的前缀，精确合成并行修改，后续演进必须逐项复核", (t) => {
	const { data, one, git, edit } = lab(t, "merge");
	git("switch", "-c", "source", one);
	const fork = edit("text", "1\n2\n3\n4\n5\n");
	const tip = edit("text", "first\n2\n3\n4\n5\n");
	git("switch", "-c", "receiver", fork);
	const before = edit("text", "1\n2\n3\n4\nlast\n");
	git("cherry-pick", tip);
	const merge = git("rev-parse", "HEAD");
	const delivery = { merge, targetTip: merge };
	const verify = () => verifyDeliveryHistory(data, tip, delivery);
	assert.deepEqual(verify(), { commits: [{ source: tip }], fork, before });
	delivery.targetTip = edit("text", "first\n2\n3\n4\nupdated\n");
	assert.throws(verify, /最终/);
	const row = { path: "text", blob: git("rev-parse", "HEAD:text"), reason: " " };
	delivery.evolution = [row];
	assert.throws(verify, /理由/);
	row.reason = "仅追加上游末行修订";
	verify();
	delivery.targetTip = edit("text", "1\n2\n3\n4\nlast\n");
	row.blob = git("rev-parse", "HEAD:text");
	assert.throws(verify, /撤销/);
});
