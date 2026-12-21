# 变更提案：补齐 use-memorix 的 long-term 域知识空白与收尾验证误导

> **本变更定位**：这是对全局技能 `use-memorix`（源码在 `ai-plugins/common-tools/skills/use-memorix`，当前 4.0.4）的**知识空白补齐 + 一处误导修正**。不改 memorix CLI，不改 hooks，不改黄金集。产出是技能正文与 reference 的文档改动 + 版本号 4.0.4 → 4.0.5。

## 1. Why

2026-11-30 在 common 仓库做 magpie 配置决策的 memorix 收尾时，用户明确要求把 3 条记忆存成**全局 / 跨项目**记忆。按 `use-memorix` 的路由（SKILL.md 第 20 行：「`long-term` 一律路由官方」）去读官方 `memorix-memory/SKILL.md`，发现**官方那一页完全没有 long-term 内容**——只有 MCP 工具路由表和 `store --type` 的 type 映射。路由指过去，那边没东西。

接手的 agent 只能靠 `memorix <cmd> --help` 现场摸 + JSON 落盘解析，才把 3 条 `user + portable` 记忆写进去并 approve。整个过程没有任何技能指导。更糟的是收尾验证阶段踩了一个**假失效**：按技能收尾流程用 `memorix search` 做标题原词检索，返回 0 命中，agent 一度误判为「检索失效」准备走黄金集流程——实际是 `search` 只覆盖 observation 表，long-term 是另一张表，**结构上永远搜不到**。

**为什么现在**：三处摩擦刚刚实际发生，v1.10.5 的命令合同、生命周期、两表分离都是当场实测出来的，证据新鲜可核对。用户裁决：**保留官方路由路径，同时在本技能补内容**——不是替换路由，是双轨。

## 2. What Changes

用户裁定「技能有责」的三项，逐项对应改动：

| #   | 问题                                                                                                                                                                                                                          | 性质                 | 改动落点                                                                                                                                                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 要走 long-term 时，技能说「路由官方 memorix-memory」，但官方技能没写 long-term → **路由落空**                                                                                                                                 | 知识空白             | `SKILL.md` 触发路由表加 `long-term` 域一行；保留「路由官方」句子不动，**同时**指向新建 `references/long-term.md` 作为兜底                                                                                             |
| 2   | 收尾流程要求「标题原词向量检索」验证刚写入的记忆，但 `memorix search` 只覆盖 observation 表，long-term 是另一张表 → **假失效，差点误走黄金集**                                                                                | **误导（错误内容）** | `SKILL.md` 收尾段 + `references/memory-operations.md` 的「写入后的检索」明确写死：long-term 的验证**不是 search**，而是 `long-term list --all --json` 读回 + `context --brief-json` 看 `receipt.governance.decisions` |
| 3   | `long-term add` 后自动 `qualified`，在 context brief 里是 `probationary / freshness unknown`，180 token 预算下被挤掉；需显式 `approve` 才到 `approved`（`include / verified / current`）→ **靠 agent 自己摸出来的，技能没写** | 知识空白             | 新建 `references/long-term.md` 写明生命周期与 approve 时机                                                                                                                                                            |

**明确不改**（用户裁定的边界）：

- 不删除、不改写「路由官方 `memorix-memory`」这句话。官方路由保留，本技能只补官方缺失的内容作为兜底。
- 不改 memorix CLI、hooks、黄金集、embedding 配置。
- 不动 `memorix-cli-global-memory-usage` 这条过时记忆（它说「全局 = `long-term add user+portable`」，v1.10.5 已无顶层 `long-term` 子命令，真实路径是 `memory long-term add`）——那是记忆库问题，不在本变更范围，只在 design.md 记一笔供接手 agent 决定是否另案处理。

## 3. 非目标

- 不重写 `memorix-memory` 官方技能（那是上游，改不了）。
- 不解决 `--tags` 在 `long-term add` 时静默不落库的 CLI 行为（3 条实测全 `tags: []`，疑似 CLI bug）——只在 `long-term.md` 的已知坑里记一笔，不修。
- 不处理 common 仓库 `AGENTS.md`「运维流水不写入 memorix」与本次「决策准则值得存」的边界争议——用户已当面裁决本次 3 条该存，不立通则。

## 4. 影响范围

- **修改文件**（全在 `ai-plugins/common-tools/skills/use-memorix/`）：`SKILL.md`（触发路由表 + 收尾段 + 七域路由表）、`references/memory-operations.md`（写入后的检索段）、**新建** `references/long-term.md`。
- **版本号**：`SKILL.md` 的 `metadata.version` 4.0.4 → 4.0.5，并补一条 changeset（monorepo 用 changesets）。
- **生效路径**：用户走 `skills add` 硬通道（AGENTS.md §5.1 两条命令）把 `common-tools` 技能同步到 6 个 agent 目标。本变更只改 monorepo 源码，**不在本变更里执行 skills add**。
- **风险**：极低。纯文档改动，无代码、无配置、无 hooks。唯一风险是写错 v1.10.5 的命令合同——所以 design.md 里每条命令都标明「2026-11-30 实测来源」。
