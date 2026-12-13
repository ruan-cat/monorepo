import { execFileSync } from "node:child_process";
import {
	mkdtempSync,
	writeFileSync,
	readFileSync,
	rmSync,
	mkdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, test, expect } from "vitest";
const script = resolve(
	import.meta.dirname,
	"../../ai-plugins/common-tools/skills/rebase2main/scripts/sync-main.mjs",
);

describe("共享目录快进", () => {
	test.each([
		"dirty",
		"staged",
		"locked",
		"remote",
		"diverged",
		"branch",
		"afterPush",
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
				const sha = git("rev-parse", "HEAD");
				writeFileSync(file, "other agent");
				if (scenario === "staged") git("add", "personal.txt");
				if (scenario === "locked")
					mkdirSync(join(cwd, ".git", "rebase2main.lock"));
				if (scenario === "remote") git("push", "origin", "dev:main");
				if (scenario === "branch") git("checkout", "-b", "other");
				if (scenario === "afterPush") {
					const hook = join(remote, "hooks", "post-receive");
					writeFileSync(
						hook,
						"#!/bin/sh\nunset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE\ngit -C .. add personal.txt\n",
						{
							mode: 0o755,
						},
					);
				}
				const args = [script, "dev", sha, base, "--apply"];
				const apply = () =>
					execFileSync(process.execPath, args, {
						cwd,
						encoding: "utf8",
						stdio: ["ignore", "pipe", "pipe"],
					});
				if (scenario === "dirty") expect(apply()).toContain("已核对 main");
				else expect(apply).toThrow();
				expect(git("rev-parse", "main")).toBe(
					scenario === "dirty" ? sha : base,
				);
				expect(
					git("ls-remote", "origin", "refs/heads/main").split(/\s/)[0],
				).toBe(
					["dirty", "remote", "afterPush"].includes(scenario) ? sha : base,
				);
				expect(git("branch", "--show-current")).toBe(
					scenario === "branch" ? "other" : "dev",
				);
				expect(git("diff", "--cached", "--name-only")).toBe(
					["staged", "afterPush"].includes(scenario) ? "personal.txt" : "",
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
