# 技术报告参考

这些报告是 `use-other-model` 的历史设计与事故参考，采用渐进式加载：只有需要追溯背景、比较方案或理解 token 节省依据时才阅读，不作为每次启动的前置步骤。

随技能保存的报告正文放在 `reports/`。本文件只做索引。

### 技术报告

- [2026-12-11 Windows 快照：同一 DeepSeek Flash 上的 Claude Code、pi、dsh](reports/2026-12-11-windows-deepseek-flash-cli-snapshot.md)。一轮样本。版本、模型 id 或源站一变就作废。不能拿来改默认启动路径。
- [在 Claude Code 会话中驱动其他 AI 模型的技术方案](https://raw.githubusercontent.com/ruan-cat/11comm/refs/heads/dev/apps/admin/src/docs/reports/2026-03-04-driving-minimax-model-technical-report/2026-03-04-driving-minimax-model-technical-report.md)
- [Token 节省分析报告](https://raw.githubusercontent.com/ruan-cat/11comm/refs/heads/dev/apps/admin/src/docs/reports/2026-03-04-driving-minimax-model-technical-report/2026-03-04-token-savings-analysis.md)

报告用于理解历史方案，不覆盖本技能当前对 OpenCode 方案 C provider 直连、方案 D 裸启动、Claude Code 方案 B、最小 smoke check 和失败分层的最新约束。
