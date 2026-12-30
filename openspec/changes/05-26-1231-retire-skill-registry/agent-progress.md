# 退役 Registry 并保留一键发布 · 进度

- 进度 39/43。保留任务树与分支。
- L1～L3。兼容基线 892ee278 的 [CI](https://github.com/ruan-cat/monorepo/actions/runs/52862322679) push/dev 第 1 轮四项必需 job 均成功，另有独立 [Router](https://github.com/ruan-cat/monorepo/actions/runs/52862322635) 成功。根构建 dry run 33 项，不含 Router。保留原任务树。
- 移除旧入口后 39 项源码、目录、链接校验通过。Windows PowerShell 5.1 入口的发布和提交测试 230 通过、2 跳过。目录 42 项，包括缺脚本、附件和缺入口。下一步核对清洁提交的 use-memorix 范围、双机和生产服务。
- [任务清单](tasks.md) · [风险](agent-findings.md) · [系列交接](../01-26-1231-query-skills-from-github/handoff.md)
