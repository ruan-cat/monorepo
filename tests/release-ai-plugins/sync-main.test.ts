import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, test, expect } from "vitest";
const script = resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/rebase2main/scripts/sync-main.mjs");

describe("共享目录快进", () => {
	test("两个发布进程依次取得同一把锁，后到者等待后重新执行检查", async () => {
		const cwd = mkdtempSync(join(tmpdir(), "release-lock-"));
		try {
			execFileSync("git", ["init", "-q"], { cwd });
			const launch = (id: string) =>
				promisify(execFile)(
					process.execPath,
					[
						"--input-type=module",
						"-e",
						`
				import { pathToFileURL } from "node:url";
				import { appendFileSync } from "node:fs";
				import { setTimeout } from "node:timers/promises";
				const { withSyncLock } = await import(pathToFileURL(process.argv[2]));
				const mark = () => appendFileSync("events", process.argv[1]);
				await withSyncLock(async () => { mark(); await setTimeout(800); mark(); }, 8000);
			`,
						id,
						script,
					],
					{ cwd },
				);
			const results = await Promise.allSettled([launch("a"), launch("b")]);
			expect(results.map((r) => r.status)).toEqual(["fulfilled", "fulfilled"]);
			expect(readFileSync(join(cwd, "events"), "utf8")).toMatch(/^(aabb|bbaa)$/);
			expect(() => readFileSync(join(cwd, ".git/rebase2main.lock"))).toThrow(/ENOENT/);
		} finally {
			rmSync(cwd, { recursive: true, force: true });
		}
	}, 20000);
	test.each([
		"dirty",
		"staged",
		"locked",
		"remote",
		"diverged",
		"branch",
		"afterPush",
		"release",
		"mergedTip",
		"oldMerge",
	])(
		"%s",
		(scenario) => {
			const cwd = mkdtempSync(join(tmpdir(), "sync-main-"));
			const remote = join(cwd, "remote.git");
			const git = (...args: string[]) =>
				execFileSync("git", args, {
					cwd,
					encoding: "utf8",
					stdio: ["ignore", "pipe", "pipe"],
				}).trim();
			const file = join(cwd, "personal.txt");
			try {
				git("init", "-b", "main");
				git("config", "user.name", "test");
				git("config", "user.email", "test@example.invalid");
				git("config", "commit.gpgsign", "false");
				git("config", "core.hooksPath", ".git/hooks");
				git("commit", "--allow-empty", "-m", "base");
				if (scenario === "oldMerge") {
					git("checkout", "-b", "history");
					git("commit", "--allow-empty", "-m", "previous work");
					git("checkout", "main");
					git("merge", "--no-ff", "-m", "historic merge", "history");
				}
				let base = git("rev-parse", "HEAD");
				git("branch", "dev");
				if (scenario === "diverged") {
					git("commit", "--allow-empty", "-m", "other");
					base = git("rev-parse", "HEAD");
				}
				git("init", "--bare", remote);
				git("remote", "add", "origin", remote);
				git("push", "origin", "main");
				git("checkout", "dev");
				writeFileSync(file, "base");
				git("add", "personal.txt");
				git("commit", "-m", "release");
				if (scenario === "mergedTip") {
					git("checkout", "-b", "side");
					git("commit", "--allow-empty", "-m", "parallel");
					git("checkout", "dev");
					git("merge", "--no-ff", "-m", "merged", "side");
					git("commit", "--allow-empty", "-m", "linear tip hides merge");
					expect(git("rev-list", "--count", "--merges", base + "..HEAD")).toBe("1");
					git("merge-base", "--is-ancestor", base, "HEAD");
				}
				const sha = git("rev-parse", "HEAD");
				if (scenario === "release") {
					git("push", "origin", "dev");
					git("commit", "--allow-empty", "-m", "next release");
				}
				const tip = git("rev-parse", "HEAD");
				writeFileSync(file, "other agent");
				if (scenario === "staged" || scenario === "release") git("add", "personal.txt");
				if (scenario === "locked") mkdirSync(join(cwd, ".git", "rebase2main.lock"));
				if (scenario === "remote") git("push", "origin", "dev:main");
				if (scenario === "branch") git("checkout", "-b", "other");
				if (scenario === "afterPush") {
					const hook = join(remote, "hooks", "post-receive");
					writeFileSync(hook, "#!/bin/sh\nunset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE\ngit -C .. add personal.txt\n", {
						mode: 0o755,
					});
				}
				const args = [script, "dev", sha, base, "--apply"];
				const apply = () =>
					execFileSync(process.execPath, args, {
						cwd,
						encoding: "utf8",
						stdio: ["ignore", "pipe", "pipe"],
					});
				if (scenario === "release") {
					execFileSync(
						process.execPath,
						[
							"--input-type=module",
							"-e",
							"import {pathToFileURL} from 'node:url'; const {syncMain}=await import(pathToFileURL(process.argv[2])); syncMain(process.argv[3],process.argv[4],true,'dev',true,{release:true})",
							"release-test",
							script,
							sha,
							base,
						],
						{ cwd },
					);
					expect(git("rev-parse", "HEAD")).toBe(tip);
				} else if (scenario === "dirty" || scenario === "oldMerge") expect(apply()).toContain("已核对 main");
				else if (scenario === "mergedTip") expect(apply).toThrow(/新增区间含合并提交/);
				else expect(apply).toThrow();
				expect(git("rev-parse", "main")).toBe(["dirty", "release", "oldMerge"].includes(scenario) ? sha : base);
				expect(git("ls-remote", "origin", "refs/heads/main").split(/\s/)[0]).toBe(
					["dirty", "remote", "afterPush", "release", "oldMerge"].includes(scenario) ? sha : base,
				);
				expect(git("branch", "--show-current")).toBe(scenario === "branch" ? "other" : "dev");
				expect(git("diff", "--cached", "--name-only")).toBe(
					["staged", "afterPush", "release"].includes(scenario) ? "personal.txt" : "",
				);
				expect(readFileSync(file, "utf8")).toBe("other agent");
				expect(git("stash", "list")).toBe("");
			} finally {
				rmSync(cwd, { recursive: true, force: true });
			}
		},
		30000,
	);
});
