# 2026-12-02 钩子复核

## 本仓库事实

- `git cat-file -t 39c0c4b` 与 `2be8934` 都是 `fatal: Not a valid object name`。
- 复核前 `.git/hooks/post-commit` 是无条件 `xargs git restore --worktree`。来源提交是 `eb40d290`。
- `pnpm-lock.yaml` 解析到 `simple-git-hooks@2.14.0`。临时仓库 `C:\Users\pc\AppData\Local\Temp\hook-wt-zREzTD`：worktree 的 `.git` 是 `gitdir:` 指针；调用 `setHooksFromConfig` 后，共享钩子从 `MAIN_MARKER` 变成 `WORKTREE_MARKER`。没有 `ENOTDIR`。
- 行尾实验：`core.autocrlf=false`、`eol=lf` 时，工作区 `next\r\n` 的 index blob 是 `next\n`，`git diff --ignore-cr-at-eol --quiet` 为 0，但 `git restore --worktree` 不改盘上的 CRLF。删文件后再 checkout 才写出 `0a`。

## 判据

- CRLF-only：`git diff --ignore-cr-at-eol --quiet` 退出码 0。
- 真实内容差异：同一命令退出码 1。
- 旧 post-commit：提交后未暂存的 `unstaged` 行消失。
- 新 post-commit：该行保留，标准错误含 `skip(含未提交改动): a.txt`；仅行尾差异被写成 LF，`git status` 不再报该文件。

## 命令

`node scripts/verify-post-commit-hook.mjs --check-live` 退出码 0。主工作区随后执行 `node scripts/install-simple-git-hooks.mjs`，`.git/hooks/post-commit` 含 `ignore-cr-at-eol` 与 `skip(含未提交改动)`。
