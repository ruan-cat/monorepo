# 退役 Registry 并保留一键发布 · 风险

**active** 删除工作流后旧发布脚本可能持续等待。依据为 complete-release.mjs 的固定工作流名称及 release-ai-plugins.ps1 文本核验，参见 [本组设计](design.md)。这是待验证的迁移风险。先核实必需检查、外部引用与实际使用的脚本版本，用错误 SHA 和缺失任务验证阻断。

后续按 [任务清单](tasks.md) 记录验证结果，见 [系列交接与实施顺序](../01-26-1231-query-skills-from-github/handoff.md)。
