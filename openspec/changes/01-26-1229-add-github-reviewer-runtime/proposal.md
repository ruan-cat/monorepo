# GitHub Reviewer 的运行基架

[GitHub Reviewer 总交接](./handoff.md) · 先移植上游实现与测试，再按本阶段规格适配、裁剪。**范围和验收都可能有误。** 规划者推断不等同于用户决定。接手者须按总交接的“先质疑这套规划”主动找反例，按证据修订、删减和补齐任务及验收。

## Why

多仓库的 PR 需要独立于开发会话的审阅者。先把 Astro Factory 的事件分派、持久化协调与可恢复工作流移入本仓，证明 Nitro 产物能承载它们。GitHub 负责展示和讨论，服务不依赖常驻 VPS。

## What Changes

- 新增私有子包 `packages/github-reviewer`，采用 Nitro v3 和 Cloudflare Workers，通过 Octokit 以 GitHub App 安装身份工作。
- 在本地 Worker 运行时走通签名事件、确定性路由、按安装与工作项隔离的 Durable Object、Workflow 和可查询的终态。使用测试替身证明调度，生产环境未启用的能力必须跳过。
- 后续变更在此基础上实现实际审查和沟通。本项不向 GitHub 发评论，不调用模型，不创建云资源。

## Capabilities

### New Capabilities

- `github-reviewer-runtime` 负责可信事件接收、按工作项调度、恢复和运行边界。

### Modified Capabilities

无。

## Impact

新增私有包和锁文件条目，沿用已有工作区匹配规则。既有 Worker、发布包、工作流和主站路由均保持原行为。开发线程先读本目录的 design.md 和 tasks.md。
