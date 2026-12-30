# 从正式入口验证分发依赖 · 风险

**active** 缺清单可能把确定断链降成待复核。依据为 packages/skill-check/src/dependencies.ts 的 registered 判定，参见 [本组设计](design.md)。这是待验证的迁移风险。同一缺失依赖分别给完整、单款和旧基线输入，核对中央、离线与分发结果。

后续按 [任务清单](tasks.md) 记录验证结果，见 [系列交接与实施顺序](../01-26-1231-query-skills-from-github/handoff.md)。
