# OpenSpec 任务源与动态补全

本文件用于处理 OpenSpec change、唯一任务源和执行中发现的遗漏任务。

## 唯一主任务源

OpenSpec 长任务的唯一主任务源是：

```txt
openspec/changes/<change-name>/tasks.md
```

禁止把以下内容作为主任务源：

- `task_plan.md`
- `.agent/tasks.json`
- Ralph task list
- Superpowers implementation plan
- 聊天中的临时 checklist
- 子代理报告

聊天 checklist 和子代理报告只能作为线索，必须由主代理去重、合并、排序后写回 `tasks.md`。

## `tasks.md` 任务粒度

每个 task 应尽量包含：

- task id。
- 目标。
- 修改范围。
- 验收标准。
- 验证命令。
- 依赖关系。
- 状态。

每次只能处理一个 task 或一个明确 checkpoint。

## 动态任务补全

按 [工件复核](handoff.md#工件复核) 对照用户目标和独立反例。除补漏外，在授权内主动删减冗余、纠正错误任务与验收，记录依据，保留原承诺与失败证据。同步相关工件并严格校验后再实施。

发现缺口时，先判断是否属于当前 `openspec/changes/<change-name>` 范围：

- 属于当前 change：先补写 `tasks.md`，再继续执行。
- 不属于当前 change：写入 no-go，或建议新建 OpenSpec change。
- 改变用户可观察行为：先同步 `specs/`，再补写 `tasks.md`。
- 改变技术路线：先同步 `design.md`，再补写 `tasks.md`。

必须在以下时机重新读取 `tasks.md`、`agent-progress.md`、`agent-findings.md`：

- 每次启动。
- 上下文压缩后恢复。
- 开始新的 OpenSpec task 前。
- 完成 checkpoint 后。
- 连续失败 2 次后。
- 准备勾选 `[x]` 前。

## 动态补全记录要求

`agent-progress.md` 必须记录：

- 为什么补任务。
- 补到了 `tasks.md` 的哪个位置。
- 本轮运行了哪些验证。
- 验证通过、失败或替代验证的结果。

`agent-findings.md` 必须记录：

- 风险。
- 阻断。
- 失败路径。
- 不得误判的证据边界。

只有同时满足以下条件，才能把补全后相关 task 勾选为 `[x]`：

- 实现完成。
- 验收标准满足。
- 验证通过，或替代验证已明确记录。
- OpenSpec strict validate 通过。
- 没有未解决的 CRITICAL 残留。

## 过程文档与证据落点

OpenSpec change 根目录不是报告目录。若执行中需要保存过程报告、进度文档、调研文档、验证证据或审计记录，必须先确认落点：

- 落点必须由当前 change 的 `tasks.md` 或项目 OpenSpec 规范明确指定。
- 文件必须位于指定子目录中，不能直接散放在 change 根目录。
- Markdown 文件名使用 `YY-MMDD-*.md`，便于按时间检索和归档。
- `agent-progress.md` 与 `agent-findings.md` 只写摘要、checkpoint、核心风险和证据索引；不要承载完整长报告。
- 若 `tasks.md` 没有定义过程文档落点，先补写任务或请项目规范明确，再创建文档。

允许的根级 markdown 只包括 OpenSpec 核心工件、do-long-task 固定产物，以及项目规范明确允许的根级文件。不得因为“只是过程记录”就在根目录新建额外 markdown。

## OpenSpec 的定位

OpenSpec 负责 change 的规格、设计、任务拆分、验收验证和归档，是长任务的文件记忆来源。

以用户决定和现行契约为准，按以下顺序核对各份材料。顺序不裁决冲突，进度与风险记录只提供证据线索。

1. `proposal.md`
2. `design.md`
3. `specs/`
4. `tasks.md`
5. `agent-progress.md`
6. `agent-findings.md`

如果 `agent-progress.md` 或 `agent-findings.md` 不存在，必须先确定唯一 change 根目录，再创建到该目录。恢复任务时，先读取规范位置的 `agent-progress.md` 最近 checkpoint，再读取 `tasks.md`。

## 固定产物归属与迁移

`agent-progress.md` 和 `agent-findings.md` 是具体 OpenSpec change 的附属文件，不是仓库级长任务总账。

规范归属只有两种：

- active change：`openspec/changes/<change-name>/`
- archived change：`openspec/changes/archive/**/<change-name>/`

启动、恢复、上下文压缩后、创建固定产物前和完成前，先搜索工作区内现有的 `agent-progress.md` / `agent-findings.md`。命中后逐个判定：

- 位于 active/archive 具体 change 根目录：有效。
- 位于仓库根目录、`openspec/changes/` 顶层、`openspec/changes/archive/` 顶层、普通报告目录、skill 目录或普通临时目录：无效。

发现无效位置时：

1. 先警告用户，列出无效路径、目标 change、归属依据和迁移策略。
2. 若能唯一确定当前 active change，迁移或合并到该 change 根目录的同名文件。
3. 若能唯一确定内容属于已归档 change，迁移或合并到 archive 下的具体 change 根目录。
4. 目标文件已存在时，不覆盖；追加 `## Migrated from <relative-path> on <YYYY-MM-DD>` 小节保存原文、来源和迁移原因。
5. 迁移后回读目标文件确认内容存在，再删除源文件。
6. 若无法唯一确定归属或存在多个候选，暂停询问用户；不要猜测，也不要把多个长任务继续累积到同一个文件。

## 多任务源风险

各工具可能各有任务源：

- OpenSpec 有 `tasks.md`。
- PageAI Ralph 有 `.agent/tasks.json` 和 `.agent/tasks/TASK-{ID}.json`。
- Superpowers 有 implementation plan。
- Claude Code `/goal` 与 Codex `/goal` 自身也可能形成 checkpoint。

关键决策：只保留 OpenSpec `tasks.md` 作为主任务源，不同时维护另一套任务系统。
