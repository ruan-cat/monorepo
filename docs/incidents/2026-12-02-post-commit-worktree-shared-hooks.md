# 2026-12-02 post-commit 与 worktree 共享钩子

## 现象

本仓库提交后，同一文件里还没暂存的修改会被 post-commit 清掉。linked worktree 里执行 simple-git-hooks 或 `pnpm install` 时，钩子会写进所有 worktree 共用的主仓，最后一次安装覆盖全部工作区。

## 根因

- `simple-git-hooks.mjs` 的 post-commit 对本次提交的每个文件执行无条件 `git restore --worktree`。它只跳过不在本次提交里的文件，不保护同一文件的未暂存内容。
- 注释把这个行为写成不影响未暂存修改。`init-prettier-git-hooks` 模板里的可选命令也写成数据安全，并默认保留带 `init-prettier:keep` 的 post-commit。
- `simple-git-hooks` 2.13 及以后读取 worktree 的 `.git` 指针和 `commondir`，安装目标是公共 git 目录。旧档案里的 `ENOTDIR` 不是当前库的行为。
- `git restore --worktree` 在 Git 认为文件干净时，不会把盘上的 CRLF 改成 index 里的 LF。

## 关键误导点

事故档案引用的 `39c0c4b` 和 `2be8934` 不在本仓库。`git restore` 也不会直接改另一个 worktree 的文件。大规模 worktree 的放大器是共享钩子被后一次安装覆盖。

## 有效纠偏

post-commit 先用 `git diff --ignore-cr-at-eol --quiet`。只有退出码 0 才把 index blob 写回并 refresh。linked worktree 默认不安装；`allowBuilds.simple-git-hooks` 设为 false，避免依赖 postinstall 绕过安装入口。技能模板删除无条件 restore 示例。

## 验证

判别脚本现位于 `init-prettier-git-hooks` 技能目录。在目标项目根执行 `node <技能目录>/scripts/verify-post-commit-hook.mjs --check-live`，退出码 0。旧命令会丢掉未暂存行；新命令保留该行，并把仅 CRLF 差异写回 LF。临时 worktree 直接调用库会把共享钩子改成 worktree 配置；技能安装脚本在 worktree 打印主工作区提示后不改写。

## 后续约束

1. 不要把无条件 `git restore --worktree` 写回钩子或技能模板。
2. 不要在每个 linked worktree 里安装钩子。没有主工作区时，只允许一个安装任务设置 `INSTALL_SIMPLE_GIT_HOOKS=1`。
3. 行尾判断和写文件之间仍有极短竞态。这是已知风险，不靠跨 worktree 锁解决。
4. 安装和判别使用 `init-prettier-git-hooks` 自带脚本。不要在目标仓库根 `scripts/` 再放同名副本。
