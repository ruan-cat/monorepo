# 变更提案：记录 post-commit 钩子与 git worktree 协同静默覆盖事故

> **本变更定位**：这是一份**事故记录与流程防御文档包**，不是功能变更。目的是把 2026-11-30
> 实际发生的「post-commit 钩子无条件 restore 与并行会话/worktree 协同，静默覆盖未提交修改」
> 事故的根因、证据、修复与遗留缺口完整暴露，供后续独立 agent 接手做进一步加固。本变更只写
> 文档，不改生产代码，不改 spec（无产品级行为变化，`skip_specs: true`）。

## 1. Why

2026-11-30，旧 `post-commit` 钩子（`simple-git-hooks.mjs`）在**任何**提交后，对 `HEAD~1..HEAD`
全部 ACMR 文件执行**无条件** `git restore --worktree -- <file>`。它把「提交里涉及的文件」的
工作区版本强制回退到 index/HEAD，造成**另一会话/worktree 里未提交的真实修改被静默覆盖丢失**，
并制造了「并行会话顶掉本会话 Edit 成功的未提交修改」的假象（真凶是钩子，不是并行会话）。

该事故的危害点在于**静默性**：钩子 `2>/dev/null || true` 吞掉所有输出，受害者无从察觉。当下
已落地即时修复（只还原 EOL 幽灵文件），但事故的**系统性暴露**（把根因、触发条件、检测信号、
遗留缺口讲清楚）尚未完成，若只改代码不留档，下次换钩子/换工具时仍会重演。故建本事故档案。

**为什么现在**：事故当日修复已合并并推送（dev → origin/dev，tip `c689eab`），修复证据热乎、
可核对；趁记忆完整把事故沉淀为可交接的任务包，避免「改完就走、档案缺失」。

## 2. What Changes

本变更**只新增一个 openspec 事故记录任务包**，不含任何代码或 spec 修改：

- 新增 `proposal.md`（本文件）：事故 WHY、影响、定位。
- 新增 `design.md`：事故完整技术剖析——钩子机制缺陷、worktree `.git` 指针文件的配置冲突、
  事故时间线、证据链、现行修复语义、**遗留缺口清单**。
- 新增 `tasks.md`：供独立 agent 接手的「事故复盘与进一步加固」任务清单（全部带可验证完成判据）。
- 不涉及代码改动、不涉及既有 spec 的 requirement 增减（`skip_specs: true`）。

**关联的即时修复（已交付，仅在此引用、不在本变更内重做）**：

|   提交    |                    类型/scope                     |                     内容                      |
| :-------: | :-----------------------------------------------: | :-------------------------------------------: |
| `39c0c4b` |      🔧 config(root) `simple-git-hooks.mjs`       |        post-commit 只还原 EOL 幽灵文件        |
| `2be8934` |             📃 docs(root) `AGENTS.md`             | 新增「git 钩子行为红线（2026-11-30 起生效）」 |
| `251f7af` | 🐎 ci(ai-rag-api) `rag-sync-schedule.yaml` 头注释 |  空转≠可随便失败；env 与 activeProvider 对齐  |
| `c689eab` |    ✨ feat(ai-rag-api) `llm-config.ts` + 测试     |        provider-钥匙对齐断言自描述报错        |

## 3. Capabilities

### New Capabilities

无。本变更不引入任何产品级能力。

### Modified Capabilities

无。现有 specs 全部为 `ai-rag/*`、`docx-build/*`、`decompress-porn-img-package` 等产品域能力，
无一覆盖 git 钩子或开发工具链；事故域属开发流程工具链，非产品行为。已在 `.openspec.yaml`
设置 `skip_specs: true`，`openspec validate` 据此放行零 delta 的文档型变更。

## 4. Impact

|   维度   |                                      影响                                      |         说明         |
| :------: | :----------------------------------------------------------------------------: | :------------------: |
|   代码   |                                       无                                       |  本变更不写任何代码  |
|   spec   |                                       无                                       |  `skip_specs: true`  |
|   文档   | 新增 `openspec/changes/2026-11-30-post-commit-hook-worktree-overwrite/` 三件套 |   事故档案唯一产物   |
| 交接对象 |                                 后续独立 agent                                 | 按 tasks.md 接手加固 |
|   风险   |                   无新增风险；本变更本身只读事故证据后写文档                   |      改动面为零      |
