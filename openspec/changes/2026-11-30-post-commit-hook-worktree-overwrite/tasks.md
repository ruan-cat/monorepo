# 任务清单：post-commit 钩子事故复盘与进一步加固（2026-11-30）

> 接手对象：独立 agent。前置：先读同目录 `proposal.md`（Why）与 `design.md`（事故剖析、
> 证据链、遗留缺口 G1–G6）。本清单的「即时修复」已由提交 `39c0c4b/2be8934/251f7af/c689eab`
> 完成，**不在本清单重做**；本清单只做事故复盘固化与 G1–G6 的加固。
> 每条任务都给出可验证的完成判据（命令 / 可观察行为 / 交付物）。全部未勾选，逐项推进。

## 1. 复盘取证（先固化事实，再动手）

- [ ] 1.1 复读事故证据链并产出「复核通过」记录。验证：逐条执行 `design.md` 第 4.2 节命令（主仓 `.git/hooks/post-commit` grep 命中 `ignore-cr-at-eol` 与 `skip(含未提交改动)`、根 `simple-git-hooks.mjs` 含 `-I{} sh -c` 判退出码、`AGENTS.md` 含「git 钩子行为红线」），结果全部一致并记入复盘笔记。
- [ ] 1.2 确认幽灵/真实改动二分判据可复现。验证：构造一个 CRLF-only 差异文件，`git diff --ignore-cr-at-eol --quiet -- <file>` 退出码为 0；再对一个含真实内容差异的文件运行同一命令退出码为 1，两次结果均记录。
- [ ] 1.3 复现 worktree `.git` 指针文件的 ENOTDIR 现象。验证：在任一 `git worktree add` 出的工作区执行 `npx simple-git-hooks`，观察到 `ENOTDIR: not a directory, mkdir '.git\hooks'`，并确认 `.git` 为指针文件（`cat <worktree>/.git` 输出 `gitdir: .../.git/worktrees/<name>`）。

## 2. 缺口 G1：为钩子语义加自动化守护

- [ ] 2.1 编写一个可执行的钩子语义测试（脚本或 vitest），断言「含真实未提交改动的文件在提交后**不被** restore」。验证：运行该测试，构造一个 ACMR 且工作区带真实改动的文件，提交后断言工作区内容仍等于改动后内容（非 HEAD），测试退出码为 0。
- [ ] 2.2 同一测试断言「EOL 幽灵文件在提交后**被** restore 清假脏」。验证：构造仅行尾 CRLF 差异的文件，提交后断言工作区已回到 LF、且 `git status` 对该文件不再报 modified，测试退出码为 0。
- [ ] 2.3 把钩子测试接入可重复运行的入口（如包级 `pnpm run test` 或独立脚本），并在 tasks 记录运行命令。验证：全新克隆/干净环境按记录命令可一次性跑通 2.1 与 2.2，退出码为 0。

## 3. 缺口 G2/G3：worktree 与 regenerate 时序防护

- [ ] 3.1 在 `simple-git-hooks.mjs` 或文档中加入「worktree 无法 regenerate、须回主工作区执行」的显式提示。验证：在 worktree 里触发相关路径时能看到该提示文案（或文档章节可被 grep 命中），且提示指向「主工作区跑 `npx simple-git-hooks`」。
- [ ] 3.2 增加一个一致性校验：确认 `.git/hooks/post-commit` 内容与 `simple-git-hooks.mjs` 源配置同步（防止合并前 regenerate 回写旧钩子）。验证：校验脚本在两者一致时退出码 0、人为改 `.git/hooks/post-commit` 后退出码非 0 并打印差异。

## 4. 缺口 G4/G5：告警可见性与 restore 安全

- [ ] 4.1 评估并落地 `skip(含未提交改动)` 警告的可见性方案（醒目提示或日志落盘二选一）。验证：构造一次含真实改动的提交，能在终端或日志文件中明确读到该 skip 警告及对应文件路径。
- [ ] 4.2 评估幽灵 restore 的非原子/并发风险并给出结论（加锁、restore 前快照，或判定当前风险可接受）。验证：产出书面结论并说明理由；若采纳快照/加锁，则构造并发写入场景验证 restore 不丢数据。

## 5. 归档与收尾

- [ ] 5.1 确认上述任务全部完成且验证通过后，按 `openspec-archive-change` 技能归档本 change。验证：归档后 `openspec/changes/archive/` 下出现 `2026-11-30-post-commit-hook-worktree-overwrite/`，且 `openspec list` 不再列出本 change 为在途。
- [ ] 5.2 产出复盘小结（事故根因、已修复项、加固结果、残留风险）。验证：小结文件存在，且明确区分「已闭环」与「仍为已知风险」两类条目。

## 6. 约束（贯穿全程）

- [ ] 6.1 全程不改任何产品代码、不改任何既有 spec（本 change `skip_specs: true`）。验证：`git status` 中除本 change 目录与允许文档外无其他新增改动。
- [ ] 6.2 不新建第二份 simple-git-hooks 配置来源、不新增并行工作流。验证：仓库内 simple-git-hooks 配置仍只有根 `simple-git-hooks.mjs` 一处来源。
- [ ] 6.3 改 `simple-git-hooks.mjs` 后必须在**主工作区**跑一次 `npx simple-git-hooks` 使 `.git/hooks/*` 再生。验证：再生后 grep `.git/hooks/post-commit` 与源配置语义一致。
