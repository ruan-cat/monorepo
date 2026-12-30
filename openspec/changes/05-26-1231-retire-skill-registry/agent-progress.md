# 退役 Registry 并保留一键发布 · 进度

- 阶段为开发前工件审查，实施 0/40。下一检查点 **L1**，候选任务 [1.1](tasks.md)，先核实消费者就绪和旧门禁覆盖。尚未选择实施项。
- 初审输入 `64858b06cbb5ac3bd62b4523425804b5927cd7c8`，实现 SHA 无。接手用 `git status -sb` 和 `git rev-parse HEAD` 核对当前候选及差异，不把初审输入当作最新提交。
- 在途实施包、写者及未归档执行回执均无。审核不占实施写区。分别保留目标 SHA、必需 run/attempt、两机、Magpie、main、插件与保留结果。
- 原提案严格校验通过，仅证明结构有效。业务阻塞与边界见 [风险](agent-findings.md)。01～04 的实际交付、替代检查和保护设置均待核。缺证不得撤除。
- 首条组内预检为 `openspec validate 05-26-1231-retire-skill-registry --strict`。通过后运行 `git diff HEAD -- tests/release-ai-plugins/complete-release.test.ts` 排查同文件草稿，按任务清单的 L1 操作。保留工作树和分支。
- 证据入口见 [系列交接与实施顺序](../01-26-1231-query-skills-from-github/handoff.md)。
