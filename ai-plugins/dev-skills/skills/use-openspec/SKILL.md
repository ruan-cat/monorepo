---
name: use-openspec
description: >-
  本仓库对 OpenSpec 的补充规则。官方工作流交给已安装的 openspec 路由
  （Codex 用 $openspec，其他代理用 /openspec）。本技能只负责中文任务写法、
  变更拆分与命名、文件级任务、试点批次、动态补全，以及删除项目里 OpenSpec 局部技能前先询问。
  不要用它替代官方路由去创建 proposal、执行 apply 或归档。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "1.7.0"
---

# use-openspec

官方 OpenSpec 2.3 负责工作流。本技能只补本仓库还要遵守的写法。

工作流入口是官方路由：Codex 用 `$openspec`，其他代理用 `/openspec`。默认入口是 `openspec-propose`。核心技能是 `openspec-explore`、`openspec-propose`、`openspec-apply-change`、`openspec-update-change`、`openspec-sync-specs`、`openspec-archive-change`。空骨架和一次写完规划的可选技能不是默认入口。

- 「只审一下这个 change 的任务清单是否符合仓库约定。」检查中文、单文件粒度和试点批次，给出需修正的条目，停在只读审查。
- 「实现时发现漏了旧数据的回归验证，请把它补到现有 change。」先按下方规则更新工件并严格校验，再按已获授权的范围继续执行。
- 「为导出功能创建 proposal」或「归档这个 change」。由官方路由执行工作流，在相关工件中应用本仓补充规则。

## 项目里的局部副本

进入一个仓库时，如果 `.agents/skills` 里还有官方 OpenSpec 技能目录，先列出相对路径。用户明确同意之前不删除，也不改 `AGENTS.md`。没有这类目录就不要问。

`.claude/skills` 或 `.agent/skills` 若只是指向 `.agents/skills` 的链接，不另算一份。链接指向仓库之外时，不顺着链接删除。

不修改 `~/.agents/skills`。官方路由 `openspec` 留在全局，本技能不占用这个名字。

## 变更拆分与命名

新建前按交付目标判断。一个目标能在同一套验收条件下完成，就用一个 change，命名为 `YY-MMDD-语义名`，例如 `26-1216-export-csv`。简单流程有 4–20 步，或同类操作重复 4–300 次，都可在同一份 `tasks.md` 中分批执行。步数和试点批次都不决定变更数。

复杂工作包含相互关联、可分别验收的阶段时，按依赖顺序拆分。从 `01` 起连续编号，同组沿用首个变更的创建日期，跨日也不变。例如 2026 年 12 月 16 日先建 `01-26-1216-define-export-schema`，次日再建 `02-26-1216-implement-csv-export`。语义名用小写英文短横线分词，说明交付内容。沿用已有 change 的原名。

## 任务写法

`tasks.md` 使用简体中文。单文件条目、试点和检查示例见 [任务编写指南](references/tasks-writing-guide.md)。

1. 每条任务写成 `- [ ] [操作类型] 路径 - 具体改动`。
2. 任务总数达到 5 时，先列 1–3 条可代表主要改法且能单独验证的试点任务。入口文件和全局配置留在主体任务。
3. 执行中发现遗漏，先判断目标边界。目标变更时停下来确认。范围内的遗漏先写回当前 change 的 `tasks.md`，同文件同动作已有条目时补强原条目。用户可观察行为有变化时，同时更新该 change 的 `specs/**/spec.md`。技术路线、架构决策或实现约束有变化时，同时更新 `design.md`。两种都变时两处都更新。格式和分支细则见 [Delta specs](references/delta-specs-format.md)。
4. 补写后运行 `openspec validate <change-name> --strict`。按任务要求核对实现及其验证证据。严格校验失败或缺少任务验证时，相关任务保持未勾选，并报告失败项。

## 归档位置

完成的 change 存放在 `openspec/changes/archive/YY-MMDD-<name>/`。官方归档命令若生成长日期目录，先核对实际落点和目标冲突，再将日期前缀缩为两位年份和四位月日（如 `2026-1-5` 转为 `26-0105`），同步引用并复查归档内容。目标已存在时停止，不合并目录。不要写成仓库根下的 `openspec/archive/`。

## 参考

项目配置、schema 优先级及归档前后 lifecycle 的差异见 [项目配置与自定义 Schema](references/configuration.md)。
