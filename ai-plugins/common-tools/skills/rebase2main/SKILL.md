---
name: rebase2main
description: >-
  将当前开发分支（通常是 dev）的提交通过 git rebase 同步到 main 分支，推送到远端，
  然后切回原分支。未暂存的修改先做一次专用 stash，完成后再弹回原分支。
  暂存区非空、stash 里已有 git-commit 的 gcq 队列、或已有未弹回的 rebase2main 条目时停止。
  当用户提及「同步到 main」「rebase 到 main」「更新 main」
  「推送到主分支」「把 dev 合到 main」等关键词时使用此技能。
  即使用户没有明确说 rebase，只要意图是把开发分支内容同步到 main，就应触发此技能。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "0.2.1"
---

# Rebase to Main

将当前开发分支的提交以 rebase 方式同步到 main 分支，推送远端，再切回原分支。未暂存的修改不是停止条件：先放进一次专用 stash，同步结束后只把这一次 stash 弹回原分支。暂存区和别人的提交队列要让路。

## 工作流程

1. **记录当前分支，并更新远端引用**

   ```bash
   git branch --show-current
   git fetch -p
   ```

   将分支名保存为 `<原分支>`，后续用于切回和 rebase。`git fetch -p` 不要求工作区干净。如果当前已在 main 分支，提示用户并终止，不要 stash。

2. **进行中的合并或变基就停**

   下面任一引用存在时，不要 stash，不要切分支，把现场告诉用户：

   ```bash
   git rev-parse -q --verify MERGE_HEAD
   git rev-parse -q --verify REBASE_HEAD
   git rev-parse -q --verify CHERRY_PICK_HEAD
   git rev-parse -q --verify REVERT_HEAD
   ```

   `git rev-parse -q --verify` 找不到引用时退出码为 1，这是正常的，不代表失败。

3. **和别的技能抢工作副本时停**

   下面任一成立，不要 stash，不要切分支，把命令输出告诉用户后停：

   ```bash
   git stash list --format=%s
   git diff --cached --name-only
   ```

   - 主题里有 `gcq|`：那是 `git-commit` 的提交队列。不要 pop，不要 drop。
   - 主题里已有 `rebase2main|`：上一次还没弹回。不要再开一条。
   - `git diff --cached --name-only` 有输出：暂存区是 `git-commit` 的输入。不要 `git restore --staged`，那会改掉即将提交的内容。

   只有未暂存修改、未跟踪文件，或工作区干净时，才继续下一步。

4. **工作区不干净就做一次专用 stash**

   ```bash
   git status --porcelain
   ```

   输出为空就跳过本节，后面不要 pop。

   输出不为空时，生成一次性 `<token>`（8 位十六进制）。PowerShell 里这样执行：

   ```powershell
   git stash push --include-untracked -m "rebase2main|<token>"
   git rev-parse "stash@{0}"
   ```

   记下这次 stash 的完整 hash。立刻用 `git stash list --format="%H %s"` 核对栈顶主题包含 `rebase2main|<token>`，并且 hash 与记下的一致。

   这一步只收未忽略的未提交内容。不要加 `--all`。不要 `git stash clear`，不要 drop 任何已经存在的 stash。

5. **切换到 main 分支**

   ```bash
   git checkout main
   ```

6. **把 main 接到原分支**

   ```bash
   git rebase <原分支>
   ```

   此时人在 main 上。main 是 `<原分支>` 的祖先时，Git 会把 main 更新到同一提交。

7. **推送 main 到远端**

   ```bash
   git push origin main
   ```

   使用普通 push。不要使用 `--force`，也不要使用 `--force-with-lease`。push 失败就告知原因。本地 main 可能已经移动；不要为了推送成功去改写远端历史。

8. **切回原分支**

   ```bash
   git checkout <原分支>
   ```

9. **只弹回这次 stash**

   第 4 步没有创建 stash 就跳过。

   先执行 `git stash list --format="%gd %H %s"`，找到主题含 `rebase2main|<token>` 且 hash 等于第 4 步记下的那一条。核对通过后再弹出：

   ```powershell
   git stash pop "stash@{n}"
   ```

   PowerShell 里 `stash@{n}` 必须加引号。弹出后确认第 4 步之前的未提交路径还在 `git status` 里。不要 drop。

## 失败时把工作区还回来

`checkout`、`rebase`、`push`、切回，任意一步失败，都按这个顺序收场，然后停：

1. 若 rebase 正在进行：`git rebase --abort`
2. `git checkout <原分支>`
3. 若第 4 步创建过本次 stash：按第 9 步用 hash 核对后再 `git stash pop`
4. pop 发生冲突：停在冲突现场，说明哪些路径冲突。不要 `git stash drop`，不要重置这些文件
5. 切不回 `<原分支>`：立刻停。把 stash hash、`<token>` 和 `git status` 原文告诉用户。不要 drop，不要继续重试切分支

rebase 冲突或 push 被拒绝，都不是丢弃未提交内容的理由。

## 注意事项

- 不使用 `--force` 推送
- 不要用 `git rebase --autostash`。它会把未提交内容应用到 main 上，而不是还给原分支
- 通过让路检查之后，这次 stash 会带走未忽略的未暂存修改和未跟踪文件。弹回之前不要在 main 上提交
- 同步到 main 的是已经形成的提交。stash 里的内容不会进入 main
- rebase 出现冲突时先 `git rebase --abort`，把工作区还回原分支，再告诉用户。不要把用户留在 main 的冲突现场
- 根目录脚本 `pnpm git:dev-2-main` 没有这套 stash。工作区里只有未暂存修改时走本技能，不要改走该脚本

## 和其他技能的边界

本技能会把共享工作副本的 `HEAD` 切到 `main`，再切回来。只在用户要同步 `main` 时使用。

- `git-commit` 用 `gcq|` 保护暂存区。看到 `gcq|` 或暂存区非空，本技能停。不要 pop、drop 别人的 `gcq|`。`main` 和原分支指向同一提交时，只比较 `HEAD` 哈希看不出分支已经被切走。
- `pr-ruancat-repo` 的 local-commit 要求停在原分支，并且不 stash 别人的未提交改动。那个流程里不要调用本技能。
- `use-cloud-harness` 在云端对齐时，工作区不干净就停，禁止 stash、rebase、checkout。不要用本技能绕过那条纪律。
- 发版文档里的 `pnpm git:dev-2-main` 是干净工作区入口。它会先推当前分支和 tag，并把 `main` 接到写死的 `dev`。工作区干净、人在 `dev`、而且要按发版文档走时，用脚本。用户点名本技能时，走本技能。
- 别的任务「不要覆盖未提交改动」仍然有效。本技能的 stash 必须弹回原分支，不能把这些内容留在 `main` 上提交。
