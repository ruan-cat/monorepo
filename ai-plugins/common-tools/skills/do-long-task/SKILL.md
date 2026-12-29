---
name: do-long-task
description: >-
  大工程、多阶段或留给新线程、其他 Agent 的工件，即使不实施也准备交接。Prepare handoff before coding.
  当用户要执行、续跑、交接或验收同目录含 spec.md、plan.md、handoff.md 的任务包时使用，包括任务包、交接文档、
  docs/plan、docs/prompts、docs/one-use、简易长任务，以及大约 30 分钟到 1.5 小时、通常一次上下文就能做完的实施计划。
  当复杂开发、修复、重构、迁移、验证或 OpenSpec change 需要跨 checkpoint 持续推进、上下文恢复，或需要把进度与失败记录
  存放在具体 OpenSpec change 或 archive 目录内时也使用。当用户要求生成 Claude Code `/goal`、Codex `/goal` 或
  do-long-task 长任务提示词时也使用。不要用于一次性短改、问答、简单格式化、changeset、发版日志，或尚未开始执行的纯计划讨论。
  Use when executing, resuming, handing off, or accepting a task package that contains sibling spec.md, plan.md,
  and handoff.md, including docs/plan, docs/prompts, docs/one-use, and 30-minute to 1.5-hour implementation packages.
  Also use when an OpenSpec change must advance across checkpoints or keep progress inside a concrete change or
  archive directory. Also use when asked to generate a Claude Code `/goal`, Codex `/goal`, or do-long-task prompt.
  Skip one-off edits, Q&A, formatting, changesets, release notes and discussion without deliverables. Prepare a requested handoff even before implementation.
  中断后从 OpenSpec 的 tasks.md 继续执行剩余检查点（checkpoint）时，用本技能恢复进度和推进实施。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "1.7.0"
---

# do-long-task

按用户授权区分准备交接、执行、只读验收和生成提示词。只读时不改工件、不迁移文件。单份简单提案交给官方 `openspec`，纯讨论不启动长任务。

## 从用户请求选入口

- 「把迁移拆成三组 OpenSpec 变更，写好给新线程接手，今天不动代码。」走 [交接准备](#交接准备)，交付可独立接手的入口、各组快照与风险，到工件验收为止。
- 「接着做这个目录里的迁移任务包。上次已经做过一轮，启动后先对一下现在的工作区。」走简易包执行。先看交接记录，复核其中的 HEAD、工作区和依赖门，再从计划选一项推进。
- 「会话压缩过，接着把 `openspec/changes/report-export/tasks.md` 里没做完的任务做完。」走 OpenSpec 恢复。先刷新 change 工件和状态，再选未完成任务，验证通过才勾选。
- 「帮我验收这个任务包，告诉我还有什么没验证，不改文件。」按对应工件族复核任务和已有验证证据，到证据缺口为止，遵守只读范围。
- 「给这个迁移任务包写一段约 600 字的 Codex `/goal`，稍后我自己开会话。」按 [提示词生成模式](#提示词生成模式) 交付一段可复制的提示词。
- 「先聊聊迁移方案，今天先不做。」继续方案讨论。单独写 changeset、更新发版日志、格式化文档也直接按相应短任务处理。

## 交接准备

编写大工程、多阶段工件，或明确交给其他 Agent、新线程时，主动读 [交接与复核](references/handoff.md)。按下方协作声明组织 OpenSpec。每组通过位置门禁，关联变更共用第一组的 `handoff.md`，各组反链并独立维护快照和风险。简易包沿用三文件。只准写指定文件时在其中交接并说明缺口。只授权准备时，回读链接、核对证据和下一步后停止，不实施、不勾实现任务。

**唯一任务源也会错。** 准备、接手、执行和验收时均按 [工件复核](references/handoff.md#工件复核) 区分用户决定、推断和证据，找独立反例。获准写入且目标不变时，主动删减、改正、补齐错误任务与验收并同步相关工件，保留理由。禁止降标，遇到目标或授权冲突只暂停受影响部分。

## 执行与恢复速查

1. [确定工件族](#先判定工件族)，再按 [读取顺序](#先读什么) 完成准备工作。只有提示词模式可以用占位符代替未知路径。
2. 简易包先复核 [handoff 的易腐栏](references/simple-task-package.md#接手复核) 与依赖门，再用 `plan.md` 执行一项任务。进度与证据回写该包的 `handoff.md`。执行中遇到依赖门未过时不得继续或勾完成；暂停前在已有授权范围内向 `handoff.md` 记录当前 Task、已有证据、阻塞和下一条命令。仅只读复核时口头报告，不落盘。缺件、门未满足或差异改变任务范围时，按 [停止规则](references/simple-task-package.md#失败与停止) 处理。
3. OpenSpec 先通过 [产物位置门禁](#固定产物位置门禁) 和 [错位文件检查](#错位文件检查与迁移)，再用 change 的 `tasks.md` 执行一个 task 或 checkpoint。发现工件遗漏走 [动态补全](references/openspec-task-source.md#动态任务补全)，已有失败走 [失败记忆纪律](references/verification-and-failure.md#失败记忆纪律)。有已获授权的委托或收到子代理回报时，按 [子代理协作规则](references/subagent-collaboration.md) 处理候选。
4. 每项任务按对应工件族的完成前清单验收并更新其状态。遇到路径归属不明、权限问题、破坏性风险、需求冲突、产品决策或连续三次同类失败，按对应门禁或停止规则暂停。

## 先判定工件族

动手或生成提示词之前，先判定只有一个工件族：

1. 用户点名的目录，或当前目录，有同级 `spec.md`、`plan.md`、`handoff.md`，且不是 OpenSpec change：简易任务包。读取 `references/simple-task-package.md`。任务源只使用 `plan.md`，状态只写入 `handoff.md`。接手时先复核 handoff 的易腐栏，过期则原位改正后再实现。
2. 用户要新建 OpenSpec 工件，或点名 `openspec/changes/<change>`、其 `tasks.md` 或当前变更目录时，按 OpenSpec 处理。新建时主动读 `use-openspec` 并走官方 `openspec`，由官方工作流定位变更目录，无需用户先给路径。
3. 两边都像：以用户点名的那个目录为准。
4. 两边都不能唯一确定：先问路径。不要猜，也不要把简易包改写成 OpenSpec。

候选目录已经有这三份文件中的一部分、但不是 OpenSpec change 时，指出缺件并停止。不要补造 OpenSpec 文件。OpenSpec change 不要求这三份文件。

## 提示词生成模式

当用户要求“生成 Claude Code `/goal` 或 Codex `/goal` 提示词”“生成长任务执行提示词”“用 do-long-task 写 1500 字以内提示词”时，进入提示词生成模式。

提示词生成模式只做一件事：输出一段可复制给 Claude Code `/goal` 或 Codex `/goal` 使用的长任务执行提示词。不要开始执行该长任务。

生成提示词时：

- 不修改当前工件族的任务文件。OpenSpec 不改 change 工件；简易包不改 `spec.md`、`plan.md`、`handoff.md`。
- 不创建或更新 `agent-progress.md` / `agent-findings.md`。
- 不运行测试、lint、typecheck 或 validate 命令。
- 不把聊天 checklist 当任务源。
- 默认把最终提示词控制在 1500 字以内；如果用户指定更短或更长的字数限制，以用户指定为准。
- 工件族或路径不能确定时，不要臆造路径。OpenSpec 用 `<change-name>` 占位；简易包用 `<task-package>` 占位，并列出需要补齐的项。

OpenSpec 提示词保留：读取 OpenSpec 工件、只使用 `tasks.md`、小步推进、动态补全、进度和失败只进该 change 的 `agent-progress.md` / `agent-findings.md`、验证后再完成、真正阻塞才暂停。简易包提示词保留：三文件职责、只使用 `plan.md`、状态只进 `handoff.md`、不创建 OpenSpec 进度文件、验证后再完成、真正阻塞才暂停。

详细模板、占位符策略和裁剪规则见 `references/codex-goal-prompt.md`。按 `AGENT_LONGTASK.md` 的读取路由只加载相关 reference，不要无脑读取全部长文。

## 协作声明

- OpenSpec 工作流交给官方路由 `openspec`（Codex 为 `$openspec`，其他代理为 `/openspec`）。执行 change 时，用它理解 `proposal.md`、`design.md`、`specs/` 和 `tasks.md`。
- 准备或接手 OpenSpec 时主动从宿主查读 `use-openspec` 的工件复核、文件级任务、试点批次与动态补全。官方 `openspec` 负责工作流，本技能负责交接与执行纪律。已由对方路由进来就沿用本轮判断，不递归调用或重复创建。缺少补充技能时说明并按本技能复核，缺官方入口时说明受阻的工作流，不自行替代。
- 项目规则以根目录 `AGENTS.md` 和 `openspec/config.yaml` 为准。不要为了执行 change 先去读 `.agents/skills`、`.claude/skills`、`.codex/skills` 或 `.agent/skills` 里的 `openspec-*` 副本。
- 当检测到当前任务位于 `openspec/changes/<change>` 下时，必须以当前 OpenSpec 工件链为准，`tasks.md` 是唯一可执行任务源。
- 长任务执行中发现遗漏任务时，先更新当前 change 的 `tasks.md`，再继续执行。
- 不得只把遗漏任务写在聊天 checklist、`agent-progress.md` 或子代理报告里。

## 固定产物位置门禁

本门禁只约束 OpenSpec。简易任务包禁止创建 `agent-progress.md` 和 `agent-findings.md`，状态只写该包的 `handoff.md`。

OpenSpec 交接准备和执行时，逐个确定唯一的 OpenSpec change 根目录，再创建或更新 `agent-progress.md` / `agent-findings.md`。交接入口按 [交接与复核](references/handoff.md) 定位。

规范位置只有两类：

- 正在执行的 change：`openspec/changes/<change-name>/agent-progress.md` 与 `openspec/changes/<change-name>/agent-findings.md`
- 已归档的 change：`openspec/changes/archive/**/<change-name>/agent-progress.md` 与 `openspec/changes/archive/**/<change-name>/agent-findings.md`

确定 change 根目录时，按优先级判定：

1. 用户明确给出的 `openspec/changes/<change-name>`、`openspec/changes/<change-name>/tasks.md` 或 archive 下的具体 change 目录。
2. 当前工作目录位于某个 `openspec/changes/<change-name>` 或 `openspec/changes/archive/**/<change-name>` 内。
3. 扫描到唯一一个与用户目标、`tasks.md` 标题或当前 checkpoint 明确匹配的 change 目录。

如果无法唯一确定 change 根目录，不要在当前目录、仓库根目录、`openspec/changes/` 顶层、`openspec/changes/archive/` 顶层、普通报告目录或 skill 目录中创建这两个文件；先提示用户补齐 change 路径。

## 错位文件检查与迁移

准备交接和执行模式每次启动、恢复、上下文压缩后、创建固定产物前，以及完成前，都要检查工作区内是否已有错位文件。可使用 `rg --files -g agent-progress.md -g agent-findings.md` 或等价文件搜索。迁移限已授权、归属明确的文件。

对每个命中的 `agent-progress.md` / `agent-findings.md`：

1. 判断路径是否位于规范 active change 根目录或 archive change 根目录。
2. 若路径不规范，立即警告用户：列出相对路径、为什么不规范、准备迁移到哪个 change 目录、归属证据是什么。
3. 若当前任务已唯一确定 active change，把错位内容迁移或合并到该 change 根目录对应文件；目标文件已存在时，追加一个 `## Migrated from <relative-path> on <YYYY-MM-DD>` 小节，保留原文和迁移原因。
4. 若内容属于已归档任务，且能唯一识别 archive 下的具体 change 目录，把内容迁移或合并到 `openspec/changes/archive/**/<change-name>/` 的对应文件。
5. 若存在多个候选 change、无法从内容识别归属，或迁移可能覆盖已有记录，停止并询问用户；不要猜测、不要把多个长任务继续累积到同一个文件。
6. 迁移后回读目标文件确认内容存在，再删除错位源文件；不能确认时保留源文件并记录风险到目标 `agent-findings.md` 或当前汇报。

不要把迁移理解为“整理到 reports”。这两个文件是 OpenSpec change 的附属状态文件，只能跟随具体 active change 或 archive change。

## 什么时候用

- 用户要执行、续跑、交接或验收同目录的 `spec.md`、`plan.md`、`handoff.md`。
- 大约 30 分钟到 1.5 小时、通常不必压缩上下文，但仍然需要任务源、门禁和证据交接的实施计划。
- 需要跨多个步骤持续推进的开发、修复、重构、迁移或验收任务。
- OpenSpec change 会经历上下文压缩、会话中断、测试失败、恢复续跑。
- 任务必须把计划、进度、发现、失败和验证写入文件，而不能依赖聊天记忆。

## 什么时候不要用

- 单文件小改动或一次性格式化。
- 只是在回答问题、解释方案，或者还在做需求探索。
- 写 `changeset`、提交信息、更新日志这类短任务。
- 不需要任务包、checkpoint、恢复续跑或失败记录的简单操作。

## 先读什么

开始前先读这些文件，再动手：

1. `AGENT_LONGTASK.md`（如果存在）
2. 按工件族和 `AGENT_LONGTASK.md` 读取路由选中的 `references/*.md`
3. 当前 skill 的 `SKILL.md`

简易任务包接着只读该目录的 `handoff.md`、`spec.md`、`plan.md`。不要因为缺 OpenSpec 文件就去补 `proposal.md` 或 `tasks.md`。

OpenSpec change 再读：

4. 根目录 `AGENTS.md` 和 `openspec/config.yaml`。有 `use-openspec` 时再读它的任务写法，不读项目里的 `openspec-*` 副本
5. 当前 OpenSpec change 的 `proposal.md`
6. 当前 OpenSpec change 的 `design.md`
7. 当前 OpenSpec change 的 `specs/*/spec.md`
8. 当前 OpenSpec change 的 `tasks.md`
9. 先扫描并处理错位的 `agent-progress.md` / `agent-findings.md`
10. change 根目录的 `agent-progress.md`
11. change 根目录的 `agent-findings.md`，以及从工件链接或目录定位的已有 `handoff.md`

OpenSpec 工件缺失时先补齐，再继续。简易包缺三文件之一时停止，不补齐。

## 核心纪律

- 先判定工件族。简易包的任务源是 `plan.md`，状态文件是 `handoff.md`；OpenSpec 的任务源是 `tasks.md`，状态文件是该 change 根目录的 `agent-progress.md` 与 `agent-findings.md`。不要混用。
- 任务源只用一份。若项目使用 OpenSpec，就以 `openspec/changes/<change-name>/tasks.md` 为唯一任务清单。
- 不要再创建第二套任务系统，也不要把聊天里的临时 checklist 当主任务源。
- 每次只处理一个明确的 task 或一个明确 checkpoint。
- 不要跳过未完成任务。
- 不要把未验证的内容标记为完成。
- 代码修改后必须做相关验证。
- OpenSpec 工件链必须完整维护：先读 `proposal.md`、`design.md`、`specs/*/spec.md`、`tasks.md`，再动手；发现遗漏任务先扩展 `tasks.md`；改变用户可见行为先同步 `specs/*/spec.md`；改变技术路线先同步 `design.md`。
- 过程报告、进度文档、调研文档若需要保存在当前 OpenSpec change 内，必须放入 `tasks.md` 或项目 OpenSpec 规范明确指定的子目录，并使用 `YY-MMDD-*.md` 命名；不得在 change 根目录散放 markdown。
- change 根目录只保留 OpenSpec 核心工件、`agent-progress.md`、`agent-findings.md`、交接时的固定入口 `handoff.md` 以及项目规范明确允许的根级文件。项目另有限制按 [交接与复核](references/handoff.md) 处理。阶段报告、验证报告、调研记录仍放指定子目录。
- `agent-progress.md` 固定在 change 根目录，不能移动、改名或日期化；只记录 checkpoint、当前 task、核心进度、验证摘要和下一步，不承载超长执行流水。
- `agent-findings.md` 固定在 change 根目录，不能移动、改名或日期化；只记录核心痛点、风险、失败索引、禁止重复路径和待办入口，不承载完整长报告。
- 新建、读取、写入这两个文件前必须先通过位置门禁；若发现仓库根目录、普通 reports 目录、skill 目录或多个任务共用的错位文件，先警告并迁移到具体 active/archive change，再继续执行。
- 当 `agent-progress.md` 或 `agent-findings.md` 过长时，先压缩为摘要和索引；详细日志、证据或调研内容迁入 `tasks.md` 指定的日期化子目录或证据文件。
- 不要每个小步骤都问用户是否继续，除非遇到真正阻塞。
- 只有遇到权限问题、破坏性风险、需求冲突、产品决策问题，或连续 3 次同类失败时，才暂停并请求用户介入。

## 状态文件 harness 控制

本节只约束 OpenSpec 的 `agent-progress.md` 与 `agent-findings.md`。简易任务包不创建这两个文件；`handoff.md` 的写法见 `references/simple-task-package.md`。

`agent-progress.md` 与 `agent-findings.md` 是交接状态文件，不是事件日志、聊天转储或原始输出仓库。违反以下写入契约会制造上下文噪音：

### `agent-progress.md`：覆盖式快照

- 每次 checkpoint 或 task 边界更新当前快照；修改现有状态，不按命令或对话逐条追加。
- 快照只保留：当前 checkpoint、当前 task、状态、最近验证摘要、阻塞点、下一步和证据索引。
- 默认软上限为 40 行；超过后必须先合并重复内容、删除过期状态，再继续写入。不得用空行或大段日志规避上限。
- 只保留最近 3 个证据索引；完整命令输出必须留在命令结果、`tasks.md` 已指定的日期化证据文件或其他项目规定位置。

### `agent-findings.md`：去重后的持久发现

- 每条发现必须回答：结论是什么、证据在哪里、状态是什么、后续动作是什么。
- 状态只使用 `active`、`superseded`、`resolved`；新证据推翻旧判断时更新或删除旧条目，不重复追加同一发现。
- 只保留会改变后续 agent 决策的根因、风险、失败索引、禁止重复路径和待办入口；不记录聊天摘要、完整 traceback、重复版本树或普通成功日志。
- 默认软上限为 80 行或 20 条有效发现；达到任一上限时先压缩、合并或移除已解决条目。

### 写入前门禁

写入前逐项检查：

1. 下一位 agent 是否会因为这条信息采取不同动作？不会则不写。
2. 是否有证据索引或明确状态？没有则先验证或标记为待验证，不写成结论。
3. 是否已经存在同义条目？存在则更新原条目，不新增重复条目。
4. 是否属于任务清单？属于则写入 `tasks.md`，不要把它藏进状态文件。

每个 checkpoint 结束时，必须覆盖更新 `agent-progress.md`，并对 `agent-findings.md` 做一次去重和过期条目清理；这两个文件都不允许演变成长期流水账。

## 标准推进方式

简易任务包按 `references/simple-task-package.md` 推进。下面的步骤只适用于 OpenSpec。

1. 开始前刷新文件状态。
2. 确定唯一 change 根目录，并扫描、警告、迁移错位的 `agent-progress.md` / `agent-findings.md`。
3. 选定一个 task。
4. 理清该 task 的验收标准和验证命令。
5. 核对本轮是否需要同步 `design.md`、`specs/*/spec.md` 或补写 `tasks.md`，先维护工件链再实现。
6. 如需生成过程报告、进度文档或调研文档，先确认 `tasks.md` 或项目 OpenSpec 规范已经定义落点和命名规则。
7. 只做最小可验证改动。
8. 运行相关测试、lint、typecheck、OpenSpec validate 或其他必要验证。
9. 把 checkpoint、文件变化和验证摘要写进规范 change 根目录的 `agent-progress.md`。
10. 把失败索引、风险和不能重复走的路径写进规范 change 根目录的 `agent-findings.md`。
11. 只有满足验收标准才把 task 勾为完成。
12. 再进入下一个 task 前，重新读取文件状态。

## 完成前检查

简易任务包改用 `references/simple-task-package.md` 的完成前清单。下面只适用于 OpenSpec。

在标记完成前，确认下面几项都成立：

- 代码已经实现。
- task 的验收标准已经满足。
- 相关验证命令已经通过，或者已经明确记录无法自动验证的替代方式。
- `agent-progress.md` 已记录本轮进展和验证结果。
- `agent-findings.md` 已记录重要发现、失败尝试或剩余风险。
- 新增 markdown 文档没有散落在 change 根目录；所有过程报告、进度文档、调研文档都位于 `tasks.md` 或项目 OpenSpec 规范定义的日期化子目录或证据文件中。
- `agent-progress.md` 和 `agent-findings.md` 仍在 change 根目录，未移动、未改名、未日期化，且只保留摘要、checkpoint、索引和核心风险。
- 工作区不存在错位的 `agent-progress.md` / `agent-findings.md`；若曾发现错位文件，已警告、迁移到唯一 active/archive change，并回读确认。
- 没有未解决的 CRITICAL 问题。

## 你要记住的事

- 长任务靠文件，不靠聊天记忆。
- 只保留一个任务源。
- 小步推进。
- 每步都要能恢复。
- 先验证，再完成。
