# 从源码独立刷新 GitHub 技能目录 · 风险

**active** 目录补生成可能打断在途发布。依据为 complete-release.mjs 在安装和同步前核对远端 SHA，参见 [本组设计](design.md)。这是待验证的迁移风险。模拟生成期间分支前进，旧候选不得覆盖，不能为补目录重跑升版。

后续按 [任务清单](tasks.md) 记录验证结果，见 [系列交接与实施顺序](../01-26-1231-query-skills-from-github/handoff.md)。
