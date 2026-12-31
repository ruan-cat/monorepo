# 从正式入口验证分发依赖

[系列交接与实施顺序](../26-1231-01-26-1231-query-skills-from-github/handoff.md) · 本轮仅提案

## Why

`dependencies.ts` 根据登记状态区分错误和待复核。删清单后，真实断链可能悄悄降级，影响中央巡检与安装后的 Creator。

## What Changes

- 正式分发全集以受信边界内的源码为准，当前和历史快照分别发现，继续处理旧清单与证据不足的输入。
- **BREAKING** 本仓从手工登记切到按正式目录归属。漏登记不再隔离一个有问题的技能，必须修复入口或移出分发根。
- 不改变普通业务仓的默认检查强度，不重设 Creator 的分发形式。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `skill-dependency-integrity` 补充分发全集的证据和快照隔离要求。

## Impact

影响 `packages/skill-check` 的本地、历史、中央输入及 Creator 分发检查器。用同一缺失依赖在整仓与单款下的不同结果检验，不以零错误证明覆盖。
