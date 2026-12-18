# 新会话入口 · 高频 Markdown 保存与统一推广

**2026-12-19，两仓试点已完成。** 登记 18 仓，另有表外 common。试点 2 仓已完成，14 仓待迁，3 仓未检出。先看 [当前矩阵](repositories.md#2026-12-19-当前进度) 和 [复验记录](repositories.md#2026-12-17-两仓复验)。本轮只做到 notes 与 resume。人工保存优先。

## 整体进度与决策

当前哪些工作已经结束，下一步从哪一仓开始？

```mermaid
flowchart TD
    subgraph pilots["已完成 · 两仓试点"]
        mono["monorepo 试点通过"] --> tools["初始化技能支持两种方案"]
        tools --> common["common 长文和 PR 验收通过"]
    end
    common --> current(["两仓统一来源 · common 存量已排版"])
    current --> notes["notes 隔离断言后改配置"]
    notes --> notesCfg["notes 独立提交配置"]
    notesCfg --> notesStyle["干净基线后存量并 style 提交"]
    notesStyle --> notesCi["notes 推送 dev，确认已有 CI"]
    notesCi --> resume["resume 隔离断言后改配置"]
    resume --> resumeCfg["resume 独立提交配置"]
    resumeCfg --> resumeStyle["干净基线后存量并 style 提交"]
    resumeStyle --> resumeCi["resume 推送 dev，确认 format-check"]
    resumeCi --> stop(["本轮停止 · 其余 12 仓待后续决定"])
    style notes stroke:#d97706,stroke-width:4px
```

按 [候选仓库](repositories.md) 和 [任务清单](tasks.md) 推进。每仓先验配置并独立提交配置，干净基线后再做存量并单独 `style` 提交。notes 用已有 `dev` CI；resume 需新增只读 `format-check.yml`。本轮到 resume 为止，其余 12 仓不自动推进。未检出仓库保持暂缓。

## 已经完成什么

| 仓库              | 可核验证据                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 仍需区分的工作                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| ruan-cat/monorepo | [第一次 PR 试验 #164](https://github.com/ruan-cat/monorepo/pull/164) 的 17 份样本中 13 份改写、4 份保持不变，已关闭。两款初始化技能的双路线随 16.1.0 发布，见 [430db6fd](https://github.com/ruan-cat/monorepo/commit/430db6fd)。干净基线 `da6e6adf` 后完成 33 文件的非 Markdown 历史差异清理至 [b247c1b9](https://github.com/ruan-cat/monorepo/commit/b247c1b9)，本次核实该提交已在远端跟踪的 dev 和 main 历史中                                                                                                                                                                | 不重复发布、开旧测试 PR 或重新跑全量。后来的临时文件规范属于独立维护事项 |
| ruan-cat/common   | [验收记录](https://github.com/ruan-cat/common/blob/fd53aae9e1c7967c245c769c12ac48c215f5c45a/openspec/changes/migrate-common-formatting/verification.md) 及本仓库本地的 `openspec/changes/migrate-common-formatting/`。配置、工作流、分卷与验收提交依次为 `657b5c8`、`6f2b271`、`5ed85c7`、`fd53aae`，已推 dev。[测试 PR #21](https://github.com/ruan-cat/common/pull/21) 修改 10 份、保留 4 份，[自动写回](https://github.com/ruan-cat/common/actions/runs/49550155266) 和 [视觉测试](https://github.com/ruan-cat/common/actions/runs/49549841334) 通过，已关闭未合并，分支已删 | 旧试点记录。12 月 17 日已完成存量排版，见上方复验记录。                  |

共同基线为 Oxfmt 0.82.0 排版，rumdl 0.4.1 只启用 MD089。以下是首次试点的历史数据。common 的 VS Code 1.149.0 隔离实测共 88 次长文保存。3,000 行增量中位数从 718.6 ms 降到 36.65 ms，10,000 行从 2528.95 ms 降到 85.6 ms。5,000 行曾有一次 324.8 ms 波动。实测支撑 common 取消千行硬限制，不能据此修改其他仓库的分卷约定。

## 观察什么

正常工作即可，无需刻意压测。反馈可只写一行，例如「仓库、日期、文件类型与大致行数、按 Ctrl+S 后发生什么、是否能复现」。以下均为待观察项。

- 重启或升级 VS Code 后，首存和频繁保存是否仍能收敛空行，长文是否卡顿，是否要按两次保存。
- 中文英数间距、链接显示文本、裸网址、强调与行内代码外侧的空格是否符合个人习惯。旧插件与 MD089 存在差异。
- 长 Markdown 与普通 Markdown 使用同一套根规则。提示词文件按普通 Markdown 对待，不单列语言，不强制样本。一次 Ctrl+S 后应完成排版，编号、续接、链接目标及代码仍完整。
- 保存后提交是否反复改写，是否影响部分暂存、钩子或其他项目。出现异常先留脱敏最小样本、环境和两路日志，记录问题再决定是否扩大。

**2026-12-17 反馈**。旧试点把提示词不排版当作保护，导致最常用的文件按 Ctrl+S 没有效果。已取消这一规则和临时编辑器专用配置。维护者接受批量排版差异，集中为 `style` 提交。12 月 16 至 17 日第五卷另有 11 次 `UNKNOWN: unknown error, open`，其中两次发生在 Prettier 停用后。另一次工作区编辑冲突发生于不同时间，不能合并定因。

## 在新会话继续

新会话先核对 Git 根、分支和 [逐仓回执](repositories.md)，读 [提案](proposal.md)、[设计](design.md)、[验收规格](specs/repository-formatting-rollout/spec.md) 和 [任务](tasks.md)。下一仓是 notes，本轮做到 resume 为止。不要重复处理已完成的存量，未解决的保存故障独立跟踪。1.8 仍为观察项。
