# 长任务执行入口

这是 `do-long-task` skill 的详细入口文件。它只承载总纲、路由和不可丢失的核心纪律；长篇细则按场景拆到 `references/`，需要时再读取，避免每次把全部规范塞进上下文。

## 交接准备

大工程、多阶段工件或明确跨线程、跨 Agent 交接时，先读 [交接与复核](references/handoff.md)。OpenSpec 按主入口联动官方 `openspec` 和 `use-openspec`，总 `handoff.md` 指向各组独立快照和风险。只准备时核验工件后停，不进入执行。接手时复核全部工件，唯一任务源也可能有误，按证据纠偏，不降低验收。

## 工件族

先判定，再读后面的 OpenSpec 纪律：

明确新建 OpenSpec 时直接按此工件族准备，由官方流程确定目录。只有范围确实不明时才询问。

- 同级 `spec.md` + `plan.md` + `handoff.md`，且该目录不是 OpenSpec change：简易任务包。只读 `references/simple-task-package.md`。任务源是 `plan.md`，状态只写 `handoff.md`。不要创建 `agent-progress.md` 或 `agent-findings.md`。
- `openspec/changes/<change>/tasks.md` 或 archive 中的具体 change：OpenSpec。使用下面的核心纪律。
- 用户点名哪个目录，就用哪个工件族。无法唯一确定时先问，不要猜。

## 核心纪律

以下纪律只适用于 OpenSpec。简易任务包不使用本节的文件名。

- 长任务靠文件恢复，不靠聊天记忆。
- OpenSpec 场景只以 `openspec/changes/<change-name>/tasks.md` 为唯一任务源。
- 不创建第二套任务列表，不把聊天 checklist、子代理报告或临时计划当主任务源。
- 每次只处理一个 task 或一个明确 checkpoint。
- 发现遗漏任务时，先判断是否属于当前 change；属于则先补写 `tasks.md`，再继续执行。
- 改变用户可见行为时先同步 `specs/`；改变技术路线时先同步 `design.md`。
- 项目规则读根目录 `AGENTS.md` 和 `openspec/config.yaml`。有 `use-openspec` 时读它的任务写法。不把仓库里的 `openspec-*` 副本当成工作流入口。
- OpenSpec 核心工件固定为 `proposal.md`、`design.md`、`tasks.md`、`specs/*/spec.md`；不得移动、重命名或日期化。
- `agent-progress.md` 与 `agent-findings.md` 固定在具体 active/archive change 根目录；不得移动、重命名、日期化，也不得落在仓库根目录、普通 reports 目录或多个长任务共用的位置。
- 新建或更新 `agent-progress.md` / `agent-findings.md` 前，先确定唯一 change 根目录并扫描错位文件；发现错位时先警告并迁移或合并到对应 active/archive change。
- 进度和验证结果写入根目录 `agent-progress.md`，只保留 checkpoint、当前状态、验证摘要和证据索引。
- 失败路径、风险、已排除方案和连续失败写入根目录 `agent-findings.md`，只保留核心痛点、禁止重复路径和索引。
- 过程报告、进度文档、调研文档若要保存在 change 内，必须先由 `tasks.md` 或项目 OpenSpec 规范定义子目录，并使用 `YY-MMDD-*.md` 命名；禁止在 change 根目录散放 markdown。
- 当 `agent-progress.md` 或 `agent-findings.md` 过长时，压缩为当前状态、核心痛点、待办和索引；详情放入已定义的日期化证据文件。
- 只有实现完成、验收满足、验证通过或替代验证已记录，且没有未解决 CRITICAL 问题时，才能勾选 `[x]`。
- 只有遇到权限问题、破坏性风险、需求冲突、产品决策问题，或连续 3 次同类失败时，才暂停请求用户介入。

## 读取路由

先读本文件，再按任务场景读取对应 reference。不要无脑读取全部 reference。

| 场景                                                               | 读取文件                                 |
| ------------------------------------------------------------------ | ---------------------------------------- |
| 简易任务包：同级 `spec.md`、`plan.md`、`handoff.md`                | `references/simple-task-package.md`      |
| 启动、恢复或推进 OpenSpec 长任务                                   | `references/execution-discipline.md`     |
| OpenSpec `tasks.md` 缺漏、动态补任务、设计/规格同步                | `references/openspec-task-source.md`     |
| 子代理参与探索、编辑、复核或提出补全候选                           | `references/subagent-collaboration.md`   |
| 验证失败、连续失败、完成勾选、BLOCKED 判断                         | `references/verification-and-failure.md` |
| 用户要求生成 Claude Code `/goal` 或 Codex `/goal` 长任务执行提示词 | `references/codex-goal-prompt.md`        |

## 启动检查

执行长任务前读取：

1. 当前 skill 的 `SKILL.md`。
2. 本文件 `AGENT_LONGTASK.md`。
3. 按场景选中的 `references/*.md`。
4. 简易任务包只读该目录的 `handoff.md`、`spec.md`、`plan.md`。
5. OpenSpec 再读根目录 `AGENTS.md` 和 `openspec/config.yaml`。有 `use-openspec` 时再读它的任务写法，不读项目里的 `openspec-*` 副本。
6. OpenSpec 再读当前 change 的 `proposal.md`、`design.md`、`specs/`、`tasks.md`。
7. 仅 OpenSpec 扫描工作区中的 `agent-progress.md` 和 `agent-findings.md`，先处理错位文件，再读取或创建 change 根目录内的固定产物。

恢复中断或上下文压缩后，简易包先读 `handoff.md` 的状态和下一条命令，再读 `plan.md` 当前 Task。OpenSpec 先读 `agent-progress.md` 最近 checkpoint，再读 `tasks.md`。都不凭聊天记忆继续。

## 执行模式

简易任务包按 `references/simple-task-package.md` 执行，不要进入下面的 OpenSpec 步骤。

OpenSpec 执行模式用于真正推进 OpenSpec 长任务。

1. 选定 `tasks.md` 中一个未完成 task。
2. 确定唯一 change 根目录，并扫描、警告、迁移错位的 `agent-progress.md` / `agent-findings.md`。
3. 理清该 task 的验收标准、修改范围、依赖关系和验证命令。
4. 做最小可验证改动。
5. 运行相关测试、lint、typecheck、OpenSpec validate 或替代验证。
6. 把进度、文件变化和验证结果写入规范 change 根目录的 `agent-progress.md`。
7. 把失败路径、风险和不能重复走的方案写入规范 change 根目录的 `agent-findings.md`。
8. 若需要保存过程报告、调研记录或证据文档，先确认落点由 `tasks.md` 或项目 OpenSpec 规范定义，且文件名为 `YY-MMDD-*.md`。
9. 满足完成条件后，才把 task 勾选为 `[x]`。
10. 进入下一个 task 前，重新读取文件状态。

## 提示词生成模式

提示词生成模式用于帮用户生成 Claude Code `/goal` 或 Codex `/goal` prompt，不执行任务。

- 只输出可复制的 `/goal` 提示词。
- 不修改 OpenSpec 工件，也不修改简易包的 `spec.md`、`plan.md`、`handoff.md`。
- 不创建或更新 `agent-progress.md` / `agent-findings.md`。
- 不运行测试、lint、typecheck 或 validate。
- 默认控制在 1500 字以内；用户指定更短或更长时，以用户要求为准。
- 缺少路径时使用占位符，不臆造路径。OpenSpec 用 `<change-name>`；简易包用 `<task-package>`。

详细模板和裁剪规则见 `references/codex-goal-prompt.md`。

## 文件职责

- 简易包唯一主任务源：同级 `plan.md`
- 简易包合同：同级 `spec.md`
- 简易包唯一状态文件：同级 `handoff.md`
- OpenSpec 唯一主任务源：`openspec/changes/<change-name>/tasks.md`
- OpenSpec 交接导航：单组或关联变更第一组的 `handoff.md`，各组反链，遵守项目文件限制
- 固定核心工件：`proposal.md`、`design.md`、`tasks.md`、`specs/*/spec.md`
- 目标和验收来源：`proposal.md`、`design.md`、`specs/`
- 执行状态摘要：change 根目录 `agent-progress.md`
- 发现、失败和风险摘要：change 根目录 `agent-findings.md`
- 过程报告和证据详情：`tasks.md` 或项目 OpenSpec 规范定义的日期化子目录
- 长任务规则入口：`AGENT_LONGTASK.md`
- 详细规则：`references/*.md`

## 不要做

- 不要同时维护 `task_plan.md`、`.agent/tasks.json`、Ralph task list、Superpowers implementation plan 或聊天 checklist 作为第二任务源。
- 不要给简易任务包创建 `agent-progress.md`、`agent-findings.md` 或 OpenSpec change。
- 不要把 `handoff.md` 当成第二份任务清单。
- 不要因为代码写完就勾选 task。
- 不要伪造验证通过。
- 不要无记录地重复同一失败路径。
- 不要让子代理直接修改主任务源，除非主代理明确分配了写入范围。
- 不要为了压缩提示词删掉唯一任务源、验证后完成、失败记录和停止条件。
- 不要移动、重命名或日期化 `proposal.md`、`design.md`、`tasks.md`、`specs/*/spec.md`、`agent-progress.md`、`agent-findings.md`。
- 不要在无法唯一确定 OpenSpec change 时创建 `agent-progress.md` 或 `agent-findings.md`。
- 不要把错位的 `agent-progress.md` / `agent-findings.md` 继续留在仓库根目录、普通 reports 目录、skill 目录或任何多个长任务共用的位置；先警告，再按归属迁移到 active/archive change。
- 不要把阶段报告、验证报告、调研记录或长流水直接写到 change 根目录。
- 不要把超长执行流水塞进 `agent-progress.md` 或 `agent-findings.md`；它们只做摘要索引。

## 完成前总检查

完成或汇报前确认：

- `tasks.md` 中相关 task 状态与实际实现一致。
- `agent-progress.md` 已记录本轮进展和验证结果。
- `agent-findings.md` 已记录重要发现、失败尝试和剩余风险。
- change 根目录没有散落的新增 markdown 过程文档。
- 核心工件和固定产物未移动、未改名、未日期化。
- 工作区没有错位的 `agent-progress.md` / `agent-findings.md`；如曾发现，已迁移到唯一 active/archive change 并回读确认。
- `agent-progress.md` / `agent-findings.md` 没有变成超长流水，只保留摘要和索引。
- 相关验证命令已经运行，或替代验证和剩余风险已写明。
- 没有未解决的 CRITICAL 问题。
- 若只是生成 `/goal` 提示词，没有执行任务或修改 OpenSpec 工件。
