---
name: use-openspec
description: >-
  本仓库对 OpenSpec 的补充规则。官方工作流交给已安装的 openspec 路由
  （Codex 用 $openspec，其他代理用 /openspec）。本技能只负责中文任务写法、
  文件级任务、试点批次、动态补全，以及删除项目里 OpenSpec 局部技能前先询问。
  不要用它替代官方路由去创建 proposal、执行 apply 或归档。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "1.5.0"
---

# use-openspec

官方 OpenSpec 2.3 负责工作流。本技能只补本仓库还要遵守的写法。

工作流入口是官方路由：Codex 用 `$openspec`，其他代理用 `/openspec`。默认入口是 `openspec-propose`。核心技能是 `openspec-explore`、`openspec-propose`、`openspec-apply-change`、`openspec-update-change`、`openspec-sync-specs`、`openspec-archive-change`。空骨架和一次写完规划的可选技能不是默认入口。

## 项目里的局部副本

进入一个仓库时，如果 `.agents/skills` 里还有官方 OpenSpec 技能目录，先列出相对路径。用户明确同意之前不删除，也不改 `AGENTS.md`。没有这类目录就不要问。

`.claude/skills` 或 `.agent/skills` 若只是指向 `.agents/skills` 的链接，不另算一份。链接指向仓库之外时，不顺着链接删除。

不修改 `~/.agents/skills`。官方路由 `openspec` 留在全局，本技能不占用这个名字。

## 任务写法

`tasks.md` 的细则在 `references/tasks-writing-guide.md`。

1. 每条任务写成 `- [ ] [操作类型] 路径 - 具体改动`。
2. 任务总数达到 5 时，先列 1–3 条试点任务。
3. 执行中发现遗漏，先把遗漏写回当前 change 的 `tasks.md`，再继续。
4. 补写之后运行 `openspec validate <change-name> --strict`。未通过不得把相关任务勾成完成。

## 归档位置

完成的 change 在 `openspec/changes/archive/YYYY-MM-DD-<name>/`。不要写成仓库根下的 `openspec/archive/`。

## 参考

| 文件                                | 内容                                   |
| ----------------------------------- | -------------------------------------- |
| `references/tasks-writing-guide.md` | 文件级任务、试点批次、动态补全         |
| `references/delta-specs-format.md`  | Delta spec 的 ADDED、MODIFIED、REMOVED |
| `references/configuration.md`       | `config.yaml`、schema 位置、lifecycle  |
