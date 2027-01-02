# Vercel 依赖闭包专项续接提示词

在新会话、上下文压缩后或临时换人时使用。能访问本仓的 Agent 可用短版，需要独立上下文时复制完整版。两种写法都只恢复现场，汇报后停下。

## 1. 一句话触发

```text
请读取 ruan-cat/monorepo 的 openspec/changes/26-1231-vercel-output-dependency-closure/trigger.md，按第 2 节只读恢复专项上下文并汇报。若当前检出缺少该文件，先只读查询任务分支 task-vercel-closure-plan-b7552312，不要新建变更或启动实验。
```

## 2. 完整恢复提示词

```text
请接手 ruan-cat/monorepo 的 Vercel 构建产物依赖闭包专项。本轮只读恢复上下文。
OpenSpec 变更为 26-1231-vercel-output-dependency-closure。

先定位 openspec/changes/26-1231-vercel-output-dependency-closure/。
核对当前仓库、工作树、分支、HEAD 和 OpenSpec 状态。找不到时，只读查询原任务分支
task-vercel-closure-plan-b7552312 和 OpenSpec 归档。不要切换分支、接管工作树或重复建任务。

先读 handoff.md 第 0 节，核对直接对话的主代理职责与实际模型，按其中的安全检查和顺序阅读 proposal.md、design.md、
specs/vercel-output-portability/spec.md、tasks.md、agent-progress.md 和 agent-findings.md。
以 tasks.md 为唯一任务清单。核对进度快照、已勾选项和原始证据，指出不一致或过期的记录。
按照 handoff.md 第 0.1 节分别核对 Memorix 与 Codex 的维护状态，在第 4 项一并说明可核实的待办。只读续接仅汇报差异，不写入候选或正式记忆，不把处置权交给子代理。专项候选的批次维护仅在获准开展实验时生效。
再按 handoff.md 的固定提交，查阅 ruan-cat/shadcn-docs-nuxt-production-repro 仓库
docs/task-artifacts/reports/ 下的阶段报告与源稿。材料不可访问时，说明缺口并继续核对其余证据。

围绕三个问题恢复主线。原始产物能否脱离仓库运行？只改变 move-vercel-output-to-root
的复制策略能否逆转故障？哪些 noExternal、inline、overrides 有证据支持逐项退役？
区分历史生产记录、受控实验、当前已验证结果和待证假设，不能把一个仓库的结论推广到全部仓库。

请用简体中文简要汇报五项内容。
1. 原始研究目标与本轮边界。
2. 已证实的结论、适用样本和可回查的证据位置。
3. 仍待验证的假设，以及哪项反例能推翻它。
4. 当前任务编号、已完成数与总数、阻塞项和是否存在需要先核实的在途实验。
5. 下一项最小实验的输入、唯一变量、对照、通过条件和停止条件。只给建议，不执行。

后续调度遵循 design.md 第 4 节。重活和视觉验证由 Dot 云电脑内部 Astra 子代理承担，
调研与清点优先安排已核实可用的喜鹊渠道及低成本模型。不要重复已验证的工作或扩大范围。
本次触发不授权派单、安装、构建、改文件、提交、部署或发版。完成五项汇报后停下。
```

## 3. 维护约定

只在变更标识、阅读入口或恢复方式变化时更新本文件。实时进度看 [当前快照](agent-progress.md)，任务以 [任务清单](tasks.md) 为准，断线或证据不全时按 [交接说明](handoff.md) 处理。
