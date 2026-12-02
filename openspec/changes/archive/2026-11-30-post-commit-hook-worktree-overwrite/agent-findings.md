# Findings

## active

- 本仓库没有 39c0c4b / 2be8934。复核前 post-commit 仍是无条件 restore。证据：evidence/2026-12-02-hook-recheck.md。
- simple-git-hooks 2.14 在 linked worktree 安装会覆盖共享 hooks。禁止再按 ENOTDIR 失败关闭来设计。
- `git restore --worktree` 不改 Git 视为干净的 CRLF 工作区。行尾修复要写 index blob 再 refresh。
- 判断通过后到写文件之间的竞态接受为已知风险，不加锁。

## resolved

- 无条件 restore 已从本仓库钩子和技能模板的可启用命令中去掉。验证命令见 agent-progress.md。
