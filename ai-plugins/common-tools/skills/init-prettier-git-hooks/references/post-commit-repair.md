# 任意仓库的 post-commit 修复

这份文件是技能的跨仓库执行合同。目标仓库是当前工作目录对应的 Git 项目。

安装和判别只用本技能目录里的两份脚本：

- `scripts/install-simple-git-hooks.mjs`
- `scripts/verify-post-commit-hook.mjs`

在目标项目根目录执行。不要把它们复制到目标项目的 `scripts/`。这两份脚本是每个仓库都要做的同一件判别，不是迁移 CLI。

## 先读目标仓库

只读这些位置：

- 根目录 `simple-git-hooks.mjs`，以及 `.simple-git-hooks.*`、`simple-git-hooks.*`
- 根 `package.json` 的 `simple-git-hooks` 字段、`scripts.prepare`、`scripts.postinstall`
- 根 `.git` 是目录还是 `gitdir:` 指针文件

没有 simple-git-hooks 配置时，不要为了本文件新建 post-commit。继续技能原有的 Prettier 流程。

## 判定 post-commit

| 目标仓库里的 post-commit                                               | 动作                                               |
| ---------------------------------------------------------------------- | -------------------------------------------------- |
| 没有，或只有注释                                                       | 保持关闭。不要启用                                 |
| 含 `git restore --worktree`，且不含 `--ignore-cr-at-eol`               | 危险命令。即使旁边有 `init-prettier:keep` 也要替换 |
| 同时含 `--ignore-cr-at-eol`、`git cat-file blob`、`skip(含未提交改动)` | 已经是本技能的安全命令。不要改这条字符串           |
| 其他自定义命令                                                         | 停止并请用户决定。不要猜它是否安全                 |

危险命令的常见形态是 `xargs git restore --worktree` 或 `xargs -0 git restore --worktree`。它会在提交后盖掉同一文件尚未暂存的内容。

## 替换文本

危险命令替换成 `templates/simple-git-hooks.mjs` 里那条被注释的 post-commit。取消注释后，字符串必须同时包含 `--ignore-cr-at-eol`、`git cat-file blob` 和 `skip(含未提交改动)`。

不要改成 `git restore --worktree`。Git 认为文件干净时，restore 不会把盘上的 CRLF 写回 LF。

`pre-commit`、`commit-msg` 和其他带 `init-prettier:keep` 的钩子保持原样。禁止整文件覆盖。

## 安装入口

`simple-git-hooks` 2.13 及以后会把 linked worktree 的 `.git` 指针解析到公共 git 目录。每个 worktree 执行安装，最后一次安装会覆盖所有 worktree 的钩子。

在 linked worktree 里不要运行 `pnpm exec simple-git-hooks`。没有主工作区时，只允许一个安装任务设置 `INSTALL_SIMPLE_GIT_HOOKS=1`。

目标仓库的 `prepare` 或 `postinstall` 如果直接调用 `simple-git-hooks`，改成调用本技能的 `scripts/install-simple-git-hooks.mjs`。技能源码在当前仓库内时，使用仓库内技能目录的相对路径。技能已安装时，使用安装目录里的同一相对路径。不要在目标项目根下再写一份安装脚本。

pnpm 12 的目标仓库要把 `allowBuilds.simple-git-hooks` 设为 `false`，否则依赖 postinstall 会绕过上面的入口，在 linked worktree 里改写共享钩子。

安装脚本在 linked worktree 默认跳过，并打印：

```text
[simple-git-hooks] 当前目录是 linked worktree，.git 是指针文件。在这里安装会把钩子写进所有 worktree 共享的主仓 hooks。请到主工作区运行 pnpm exec simple-git-hooks。没有主工作区时，只允许一个安装任务设置 INSTALL_SIMPLE_GIT_HOOKS=1。本次已跳过。
```

`INSTALL_SIMPLE_GIT_HOOKS=1` 时允许继续安装。

## 判别

在目标项目根目录执行：

```text
node <本技能目录>/scripts/verify-post-commit-hook.mjs --check-live
```

退出码 0 才算这个仓库的钩子修复完成。脚本会在临时 git 仓库里证明：无条件 restore 会丢掉未暂存行；安全命令会保留该行，并把仅行尾差异写回 LF；linked worktree 调用安装脚本时不改写共享钩子。`--check-live` 再核对当前项目已安装的 `.git/hooks/post-commit` 与 `simple-git-hooks.mjs` 一致。

只改配置、没跑这支脚本，不算完成。通过后在主工作区执行 `node <本技能目录>/scripts/install-simple-git-hooks.mjs`，让钩子按新配置生效。
