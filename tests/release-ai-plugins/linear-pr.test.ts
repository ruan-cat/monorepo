import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "vitest";

const template = readFileSync(
	resolve(import.meta.dirname, "../../ai-plugins/common-tools/skills/pr-ruancat-repo/references/batch-pr-script.ts"),
	"utf8",
);

test("批量模板不强删、强推或隐式合并、删除来源分支", () => {
	expect(template).not.toMatch(
		/branch -D|--delete-branch|push origin --delete|--force-with-lease|git pull |reset --hard/,
	);
});

// 运行真实 TypeScript 模板，所有 Git 和 GitHub 调用仅记录参数并返回合成结果。
test.each(["linear", "before", "after", "queued", "dry", "missing", "changed", "fork"])(
	"批量 PR 历史核对 %s",
	(mode) => {
		const cwd = mkdtempSync(join(tmpdir(), "linear-pr-"));
		try {
			writeFileSync(join(cwd, "batch.mts"), template);
			writeFileSync(
				join(cwd, "pr-config.json"),
				JSON.stringify({
					repos: [
						{
							repo: "example/repo",
							localPath: cwd,
							sourceBranch: "topic",
							reviewedPR: mode === "missing" ? undefined : { number: 1, head: "b".repeat(40), base: "a".repeat(40) },
						},
					],
					prTitle: "test",
					sourceBranch: "topic",
				}),
			);
			writeFileSync(
				join(cwd, "fake.mjs"),
				`
import cp from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
const mode=process.env.SCENARIO, base="a".repeat(40), head="b".repeat(40), tip="c".repeat(40);
let merged=false;
cp.execSync=(cmd)=>{if(cmd.startsWith("gh auth"))return ""; if(cmd.includes("rev-parse"))return base; throw Error(cmd)};
cp.execFileSync=(bin,a)=>{
  console.log("CALL",bin,...a);
  if (bin==="gh") {
    if(a[1]==="view")return JSON.stringify({isCrossRepository:mode==="fork",state:merged?"MERGED":"OPEN",baseRefName:"dev",headRefName:"topic",baseRefOid:base,headRefOid:mode==="changed"?"d".repeat(40):head,mergeCommit:{oid:tip}});
    if(a[0]==="api"){merged=true;return JSON.stringify({merged:mode!=="queued"})}
  }
  if(bin==="git"){
    if(a[0]==="ls-remote")return merged?tip:base;
    if(a[0]==="rev-list")return mode===(merged?"after":"before")?"1":"0";
    if(["fetch","merge-base","log"].includes(a[0]))return "";
  }
  throw Error(bin+" "+a.join(" "));
};
syncBuiltinESMExports();
`,
			);
			const result = spawnSync(
				process.execPath,
				["--import", "./fake.mjs", "batch.mts", "merge", ...(mode === "dry" ? ["--dry-run"] : [])],
				{ cwd, encoding: "utf8", env: { ...process.env, SCENARIO: mode } },
			);
			const out = result.stdout + result.stderr;
			expect(result.status, out).toBe(["linear", "dry"].includes(mode) ? 0 : 1);
			if (["dry", "before", "missing", "changed", "fork"].includes(mode))
				expect(out).not.toMatch(/CALL gh (api|pr merge)/);
			else
				expect(out).toContain(
					"CALL gh api --method PUT repos/example/repo/pulls/1/merge -f merge_method=rebase -f sha=" + "b".repeat(40),
				);
			if (mode === "dry") {
				expect(out).not.toMatch(/CALL git fetch|全部仓库合并成功/);
				expect(out).toContain("仅预览，已合并 0，跳过 1，失败 0");
			}
			if (mode === "linear" || mode === "after") expect(out.match(/CALL git rev-list/g)).toHaveLength(2);
			expect(out).not.toMatch(/CALL git (?:branch|pull|push|checkout)|--delete-branch/);
		} finally {
			rmSync(cwd, { recursive: true, force: true });
		}
	},
);
