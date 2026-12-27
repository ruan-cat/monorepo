---
name: rebase2main
description: >-
  将已审阅的开发分支提交同步到 main。默认只快进，不切分支、不收走工作区。遇到竞态或分叉交回模型。
  暂存区非空、stash 里已有 git-commit 的 gcq 队列、或已有未弹回的 rebase2main 条目时停止。
  当用户提及「同步到 main」「rebase 到 main」「更新 main」
  「推送到主分支」「把 dev 合到 main」等关键词时使用此技能。
  即使用户没有明确说 rebase，只要意图是把开发分支内容同步到 main，就应触发此技能。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "0.6.0"
---

# Rebase to Main

共享目录运行 `sync-main.mjs` 时，个人未暂存或未跟踪文件**原地保留，可以预检**；已有暂存则停止。云端任务仓库对齐有自己的干净工作区要求，不能把那条规则套到这里。

仅 [完整技能发布](../release-ai-plugins/references/full-skill-release-workflow.md#共享目录和模型接管) 调用内部同步函数时，按已审阅的 dev 提交快进，允许普通暂存和本地后续提交。独立 CLI 保留上述检查。

## 可以直接这样说

- 「帮我检查当前分支能不能快进到 main，只做预检。」返回已审阅的源提交、main 基线和预检结论。
- 「把当前 dev 已审阅的提交同步到 origin/main，我授权普通推送，其他人的工作还在这个目录里。」走共享目录默认路径，保留未暂存和未跟踪内容。
- 「这个工作副本只有我用。我明确要用传统 rebase 同步到 main，可以普通推送，完成后把我的改动还给原分支。」按独占流程先检查占用，再同步和恢复。
- 「只提交我暂存的文件，主分支先别动。」用 `git-commit`。

## 先选路径

1. **只检查，或尚无执行授权**：走 [共享目录默认路径](#共享目录默认路径) 的预检，停在不带 `--apply` 的命令。使用技能或预检通过本身都不授予推送权限。
2. **已授权同步**：默认用同一组已审阅的源分支、源 SHA 和 main 基线先预检，再用 `--apply`。用下面命令取值后，按实际源分支审阅这组提交，确认 HEAD 指向源分支、远端为预期的 origin。用 `git log --oneline "$base..$sha"` 核对固定范围。中途有变化就停，交给 [模型接管](#模型接管)。
3. **明确选择传统 rebase，并确认独占**：仅在授权覆盖传统流程、结果可普通推送时走 [独占目录的传统手动流程](#独占目录的传统手动流程)。请求中提及 rebase 不自动选择传统流程。
4. **脚本报错、分叉或状态有变**：进入 [模型接管](#模型接管)。记下固定输入、最后成功步骤与脱敏后的错误。先回读远端，已到目标时停止重推，核对本地与发布状态。

## 共享目录默认路径

只检查本轮新增历史。即使可快进，`git rev-list --count --merges <main基线>..<源SHA>` 也必须成功且为 0。脚本在推送前、更新本地引用后都核验。若命中合并节点，保留现场，不能为整理历史重写已共享提交。仅在自有未共享任务分支可先 rebase 到最新目标，复验后重新审阅。

先核对仓库和推送授权。固定本次审阅的分支名、提交和 main 基线，不在执行时重新取值。核对 `git log --oneline main..dev` 和远端 origin。普通未暂存及未跟踪文件原地保留。已有暂存、提交队列、未完成 Git 操作或 main 被检出时停止。无需新建 worktree。

在目标仓库根执行，脚本路径指向本技能的 [sync-main.mjs](scripts/sync-main.mjs)。用实际分支替换 dev。预检和执行使用同一组输入。

```powershell
$scriptPath = Join-Path $HOME ".agents/skills/rebase2main/scripts/sync-main.mjs"
$source = "dev"
$sha = git rev-parse "refs/heads/$source"
$base = git rev-parse refs/heads/main
node $scriptPath $source $sha $base
# 仅预检通过且用户已授权推送时执行
node $scriptPath $source $sha $base --apply
```

仅快进时，普通推送固定 SHA，回读成功后用 Git 引用事务核对 HEAD 指向、按旧值推进本地 main。要求 Git 支持 `symref-verify`。与完整发布共用 Git 公共目录下的同步锁；该锁只能协调遵守它的脚本。禁止抢锁、强推或在失败后自动切换到下方流程。

### 核对结果

- 预检回报固定的三个输入、退出状态和阻塞原因（如有）。单独调用脚本时可从本地源提交同步，预检不核对远端源分支，也不持有执行锁。
- 快进执行后，用 `git ls-remote origin refs/heads/main` 和 `git rev-parse refs/heads/main` 核对双方均为已审阅的源 SHA。用 `git status --short --branch` 对照执行前状态，确认仍在源分支，未暂存和未跟踪路径仍在。源 SHA 已等于基线时，报告已在目标，无需推送。
- 任一侧引用或工作区状态与预期不符，报告实际值和最后成功步骤，按模型接管核对；传统流程还须按第 9 步核查本轮改动恢复情况。

## 模型接管

1. 停止写入，查 `git status --short --branch`、`git ls-remote origin refs/heads/main`、`git log --left-right --oneline main...dev` 和操作归属。远端已达到目标时不要重推。先核对本地旧值、其他代理及 Release，再单独处理本地引用。
2. 分叉时核对双方独有提交和冲突路径，给出保留双方修改的方案。能确认独占且授权覆盖时才手动合并冲突，检查实际 diff 和测试。需改写远端历史、涉及他人工作或无法判断取舍时停下询问。不能中止他人的 rebase、弹出他人的 stash 或删除他人的锁。
3. 下方仅适用于用户明确选择传统 rebase 且确认独占的情况。先确认结果允许普通 push。工作区共享时禁止执行。

## 独占目录的传统手动流程

同样执行上述线性检查。固定并核对原 main 基线，推送前检查基线到本地新 main 的祖先关系及新增合并节点数，失败即停。推送后回读远端 SHA 并检查 `git log --graph --oneline <基线>..<新SHA>`。禁止将旧历史已有的合并节点作为改写依据。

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

只有独占目录的传统手动流程会切换分支。只在用户要同步 main 时使用。

- `git-commit` 用 `gcq|` 保护暂存区。看到 `gcq|` 或暂存区非空，本技能停。不要 pop、drop 别人的 `gcq|`。`main` 和原分支指向同一提交时，只比较 `HEAD` 哈希看不出分支已经被切走。
- `pr-ruancat-repo` 的 local-commit 要求停在原分支，并且不 stash 别人的未提交改动。那个流程里不要调用本技能。
- `use-cloud-harness` 在云端对齐时，工作区不干净就停，禁止 stash、rebase、checkout。不要用本技能绕过那条纪律。
- 发版文档里的 `pnpm git:dev-2-main` 是干净工作区入口。它会先推当前分支和 tag，并把 `main` 接到写死的 `dev`。工作区干净、人在 `dev`、而且要按发版文档走时，用脚本。用户点名本技能时，走本技能。
- 别的任务「不要覆盖未提交改动」仍然有效。本技能的 stash 必须弹回原分支，不能把这些内容留在 `main` 上提交。
