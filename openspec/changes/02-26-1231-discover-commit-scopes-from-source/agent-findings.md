# 从 Git 快照发现提交范围 · 风险

**active** 工作区草稿或损坏的显式旧配置可能被误当作有效范围。依据为 src/skill-scopes.ts 和根 commitlint.config.cjs，参见 [本组设计](design.md)。这是待验证的迁移风险。用临时索引和坏旧清单分别重放，确认新旧模式界线并核对实际 npm 产物。

后续按 [任务清单](tasks.md) 记录验证结果，见 [系列交接与实施顺序](../01-26-1231-query-skills-from-github/handoff.md)。
