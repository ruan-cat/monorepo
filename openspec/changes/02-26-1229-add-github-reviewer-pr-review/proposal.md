# 用喜鹊驱动独立 PR 审核和复审

[GitHub Reviewer 总交接](../01-26-1229-add-github-reviewer-runtime/handoff.md) · 先移植上游实现与测试，再按本阶段规格适配、裁剪。**范围和验收都可能有误。** 规划者推断不等同于用户决定。接手者须按总交接的“先质疑这套规划”主动找反例，按证据修订、删减和补齐任务及验收。

## Why

多个开发 Agent 同时提交 PR 时，维护者需要独立、可追问、绑定当前版本的中文审核。每次推送都从头评论会制造噪声，漏审时盲目批准则会误导合并者。

## What Changes

- 在运行基架上移植 Factory 的审阅工作流、只读上下文工具、结构化发现、发布与复核逻辑。
- 支持喜鹊初审及独立复核。可按仓库启用 COMMENT、APPROVE 和 REQUEST_CHANGES，首次启用默认仅评论。
- 失败、覆盖不全、旧提交、争议和不确定的写入均有独立终态。保留模型、覆盖范围和调用量证据。

## Capabilities

### New Capabilities

- `github-reviewer-pr-review` 管理自动触发、增量阅读、模型审核、正式裁决及幂等发布。

### Modified Capabilities

无。复用已有运行契约。

## Impact

依赖 [上一阶段](../01-26-1229-add-github-reviewer-runtime/proposal.md)。仅在安装且启用的仓库产生 GitHub Review，正式裁决可能影响分支保护。首期不主动写入代码、合并、修改保护规则或关闭 PR。普通对话及 Issue 由下一阶段承接。
