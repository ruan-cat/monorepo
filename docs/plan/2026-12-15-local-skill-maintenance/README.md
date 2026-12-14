# 跨项目局部技能自动维护体系

**2026-12-15 · 设计待讨论，尚未实施。** 本目录保存下一次对话的本地接力资料。上一项技能改造和发布工作已收尾。

## 从哪里开始

先读 [handoff.md](handoff.md) 的「一分钟恢复」。新任务要解决的问题是，用户在另一个 Git 项目提出「改造局部技能」时，Agent 如何发现已有维护能力、补齐适用的回归机制，并在以后升级时保留项目差异。

- 主仓库为 `D:\code\ruan-cat\monorepo`，负责 Creator、公共指令源和分发技能。
- 实践样本为 `D:\store\WorkBuddy\2026-6-30-common`，已有七款局部技能和独立检查。
- [已过期的旧交接（仅供追溯）](../2026-12-14-low-cost-model-skills/handoff.md)。无需重读十二批历史或重复发版。

## 可复制的新对话启动提示词

```text
请先读 D:\code\ruan-cat\monorepo\docs\plan\2026-12-15-local-skill-maintenance\handoff.md，从「一分钟恢复」开始。

这是新任务。请核对 monorepo 和 common 的现状，先与我讨论跨项目局部技能自动维护机制、全局与项目 AGENTS.md 的分工，以及 Creator、init-ai-md、install-skills 的职责。上轮建议尚未批准，请独立判断，一次讨论一个影响范围的决定。先不改文件，不分发、不提交、不发版。

保留主代理统筹、Sol 独立复核、用简体中文和 use-mermaid 说明关键选择的工作方式。需要时再查看旧任务证据。
```

后续如形成正式决策或实施文档，再从这里链接实际文件。当前没有待执行的脚本或自动任务。
