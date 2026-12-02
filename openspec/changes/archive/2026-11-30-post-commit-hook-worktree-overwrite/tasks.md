# 任务清单：post-commit 钩子事故复盘与进一步加固（2026-11-30）

> 接手对象：独立 agent。前置：先读同目录 `proposal.md`（Why）与 `design.md`（事故剖析、
> 证据链、遗留缺口 G1–G6）。本清单的「即时修复」已由提交 `39c0c4b/2be8934/251f7af/c689eab`
> 完成，**不在本清单重做**；本清单只做事故复盘固化与 G1–G6 的加固。
> 每条任务都给出可验证的完成判据（命令 / 可观察行为 / 交付物）。全部未勾选，逐项推进。
>
> 2026-12-02 复核后，第 4–5 节的「已修复」前提在本仓库不成立。下面的完成判据改成以本仓库证据为准。
> 过程记录只写 `evidence/YYYY-MM-DD-*.md`，不在 change 根目录另放报告。

## 1. 复盘取证（先固化事实，再动手）

- [x] 1.1 按本仓库复核证据链，并写入 `evidence/2026-12-02-hook-recheck.md`。验证：笔记写明 `39c0c4b` / `2be8934` 不在本仓库、现行钩子仍是无条件 `git restore --worktree`、临时仓库证明 worktree 安装会覆盖共享钩子。
- [x] 1.2 确认幽灵/真实改动二分判据可复现。验证：构造一个 CRLF-only 差异文件，`git diff --ignore-cr-at-eol --quiet -- <file>` 退出码为 0；再对一个含真实内容差异的文件运行同一命令退出码为 1，两次结果均记录。
- [x] 1.3 复现当前库在 worktree 的真实行为。验证：临时 `git worktree add` 的 `.git` 是 `gitdir:` 指针文件；在该工作区调用 `simple-git-hooks` 后，主仓 `.git/hooks/post-commit` 变成 worktree 配置，而不是 `ENOTDIR`。

## 2. 缺口 G1：为钩子语义加自动化守护

- [x] 2.1 编写一个可执行的钩子语义测试（脚本或 vitest），断言「含真实未提交改动的文件在提交后**不被** restore」。验证：运行该测试，构造一个 ACMR 且工作区带真实改动的文件，提交后断言工作区内容仍等于改动后内容（非 HEAD），测试退出码为 0。
- [x] 2.2 同一测试断言「EOL 幽灵文件在提交后**被** restore 清假脏」。验证：构造仅行尾 CRLF 差异的文件，提交后断言工作区已回到 LF、且 `git status` 对该文件不再报 modified，测试退出码为 0。
- [x] 2.3 把钩子测试接入独立脚本。运行命令：`node scripts/verify-post-commit-hook.mjs`。验证：该命令一次跑通 2.1 与 2.2，退出码为 0。不把该脚本接进 `pnpm test`，因为根 `test` 会打开 Vitest UI。

## 3. 缺口 G2/G3：worktree 与 regenerate 时序防护

- [x] 3.1 安装入口在 linked worktree 默认跳过，并打印「请到主工作区运行 npx simple-git-hooks」。验证：临时 worktree 运行 `node scripts/install-simple-git-hooks.mjs` 时标准错误出现该文案，且共享钩子不被改写。`pnpm-workspace.yaml` 的 `allowBuilds.simple-git-hooks` 改为 `false`，避免依赖 postinstall 绕过这个入口。
- [x] 3.2 增加一致性校验：确认 `.git/hooks/post-commit` 与 `simple-git-hooks.mjs` 的 `post-commit` 同步。验证：一致时退出码 0；临时仓库里改写 `.git/hooks/post-commit` 后退出码非 0 并打印差异。不改本仓库正在使用的钩子来做破坏实验。

## 4. 缺口 G4/G5：告警可见性与 restore 安全

- [x] 4.1 评估并落地 `skip(含未提交改动)` 警告的可见性方案（醒目提示或日志落盘二选一）。验证：构造一次含真实改动的提交，能在终端或日志文件中明确读到该 skip 警告及对应文件路径。
- [x] 4.2 评估幽灵 restore 的非原子/并发风险并给出结论（加锁、restore 前快照，或判定当前风险可接受）。验证：产出书面结论并说明理由；若采纳快照/加锁，则构造并发写入场景验证 restore 不丢数据。

## 5. 归档与收尾

- [x] 5.1 确认上述任务全部完成且验证通过后，按 `openspec-archive-change` 技能归档本 change。验证：归档后 `openspec/changes/archive/` 下出现 `2026-11-30-post-commit-hook-worktree-overwrite/`，且 `openspec list` 不再列出本 change 为在途。
- [x] 5.2 产出复盘小结（事故根因、已修复项、加固结果、残留风险）。验证：小结文件存在，且明确区分「已闭环」与「仍为已知风险」两类条目。

## 6. 约束（贯穿全程）

- [x] 6.1 不改产品包代码、不改既有 spec（本 change `skip_specs: true`）。允许改动只包括根钩子配置、`package.json` 的钩子脚本、`pnpm-workspace.yaml` 的 `allowBuilds`、`scripts/install-simple-git-hooks.mjs`、`scripts/verify-post-commit-hook.mjs`、`AGENTS.md` 钩子红线、`init-prettier-git-hooks` 及其 registry/changelog、`record-bug-fix-memory` 案例，以及本 change 目录。验证：`git status` 没有上述范围以外的新增改动。
- [x] 6.2 不新建第二份 simple-git-hooks 配置来源、不新增并行工作流。验证：仓库内 simple-git-hooks 配置仍只有根 `simple-git-hooks.mjs` 一处来源。
- [x] 6.3 改 `simple-git-hooks.mjs` 后必须在**主工作区**跑一次 `node scripts/install-simple-git-hooks.mjs` 使 `.git/hooks/*` 再生。验证：再生后 `.git/hooks/post-commit` 含 `ignore-cr-at-eol` 与 `skip(含未提交改动)`，且不再含无条件 `xargs git restore --worktree`。

## 7. 技能返风险

- [x] 7.1 修正 `ai-plugins/common-tools/skills/init-prettier-git-hooks`：模板不得再把无条件 `git restore --worktree` 写成数据安全；默认仍关闭 post-commit；可选命令必须先过 `--ignore-cr-at-eol`。`init-prettier:keep` 不得保留这条无条件命令。验证：模板与 `SKILL.md` 可被 grep 到 worktree 共享钩子和 `ignore-cr-at-eol`，且模板源码不再出现未注释的无条件 restore。
- [x] 7.2 同步该技能 `metadata.version` 到 `4.3.0`、`ai-plugins/skill-registry.json` 与 `ai-plugins/common-tools/CHANGELOG.md` 的 Unreleased。不在本次升插件市场版本。验证：三处版本或 changelog 条目一致。
