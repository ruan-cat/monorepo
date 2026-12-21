# 2026-11-24 共享工作副本的暂存区竞态

## 现象

多个 agent 共用同一个工作副本时，`git add` 到 `git commit` 之间暂存区会被并行提交清空，或把别人刚暂存的内容一起带走。提交失败后原命令重试，会在已经变掉的 `HEAD` 上再交一次。

这条约束曾写在根级 `AGENTS.md` 的「2026-07-02 git-commit 技能执行违规复盘」里，和 emoji、publish 版本文件、reset 补救混成同一段常驻正文。

## 根因

同一个工作副本只有一个 index、一个 `HEAD`。`git add` 和 `git commit` 不是原子操作。

## 关键误导点

提交失败后重试同一条 `git commit`。另一条误导是把竞态规则塞进 2026-07-02 复盘，让根级记忆同时承担事故正文和操作步骤。

## 有效修复

队列步骤只放在 git-commit 技能 `references/shared-worktree-race.md`。根级 `AGENTS.md` 只留一行索引。本案例不复制队列命令。

命中共享工作副本时，失败先看 `git status` 和 `HEAD`。禁止原命令重试，禁止强推。普通单代理提交不走这条队列。

## 验证

git-commit 技能 `references/shared-worktree-race.md` 的「已核对的 git 行为」是这条竞态的证据来源。本次只迁移记忆落点，不重跑 stash 实验。

迁移后用下面两条确认落点：

- `AGENTS.md` 不再有「经验教训：git-commit 技能执行规范」正文
- 根级索引指向本文件，队列步骤仍只在 `references/shared-worktree-race.md`

## 后续约束

- 和 2026-07-02 的 emoji、publish、reset 事故分开记。
- 不要为了避开竞态去改用户的工作副本策略。本流程就是给坚持单个工作副本并发用的。
- 改队列步骤时改 git-commit 技能里的那份参考，不要改回根级 `AGENTS.md`。
