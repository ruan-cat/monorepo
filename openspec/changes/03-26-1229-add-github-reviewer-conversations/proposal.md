# 在原讨论中复核代码并初诊 Issue

[GitHub Reviewer 总交接](../01-26-1229-add-github-reviewer-runtime/handoff.md) · 先移植上游实现与测试，再按本阶段规格适配、裁剪。**范围和验收都可能有误。** 规划者推断不等同于用户决定。接手者须按总交接的“先质疑这套规划”主动找反例，按证据修订、删减和补齐任务及验收。

## Why

作者需要在原位置解释或质疑审核结论，维护者需要在 Issue 出现时就看到有代码依据的判断和下一步。两类对话共享安装身份、权限判断和回复去重。

## What Changes

- 支持普通 PR 评论、行级追问、定向复审，以及有条件地解决本 App 发起的讨论。
- 对 Issue 创建、重新打开和补充材料进行中文初诊，按仓库白名单添加分类标签。
- 完成三阶段回归、权限矩阵、部署与回退手册。用测试仓库单独记录实环境是否通过。

## Capabilities

### New Capabilities

- `github-reviewer-conversations` 保证 PR 与 Issue 讨论归属、触发权限、回复质量、标签和线程管理。

### Modified Capabilities

无。复用已有运行契约。

## Impact

依赖 [上一阶段](../02-26-1229-add-github-reviewer-pr-review/proposal.md)。需要 Issues 与 Pull requests 的相应权限。管理讨论所需的附加权限按仓库显式启用。原有人工标签、人工讨论和代码保持不变。
