# 退役 Registry 并保留一键发布 · 进度

- 进度 44/45。保留任务树与分支。
- L1～L3 已完成。兼容 CI 52862322679 第 1 轮四项成功，独立 Router 52862322635 通过。根构建 dry run 33 项不含 Router。Windows 发布与钩子 230 通过、2 跳过，use-memorix 86 项、目录 42 项通过。
- L4 当前 dev a87cfbc4，main 47ae9b28，安装前因旧测试失败停止。修正后无 JSON 任务树的 skill-check 全包 149 项与指令同步 55 项通过。仅以新修复提交继续，不重新升版。验收范围含 release-ai-plugins 和 use-other-model。
- [任务清单](tasks.md) · [风险](agent-findings.md) · [系列交接](../01-26-1231-query-skills-from-github/handoff.md)
