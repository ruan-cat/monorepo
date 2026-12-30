# 从源码独立刷新 GitHub 技能目录 · 风险

**active** 目录补生成可能打断在途发布。依据为 complete-release.mjs 在安装和同步前核对远端 SHA，参见 [本组设计](design.md)。这是待验证的迁移风险。模拟生成期间分支前进，旧候选不得覆盖，不能为补目录重跑升版。

**active** skill-navigation.test.ts 和 scripts/check-links.mjs 可能重新阻塞发布。用过期链接、缺页和无关断链对照，04 与 05 各验对应语义。

**resolved** 原稿改名导致 strict 报遗漏场景。已恢复三个原场景名；后续改写 MODIFIED 条款须保留既有场景并复验。

后续按 [任务清单](tasks.md) 记录验证结果，见 [系列交接与实施顺序](../01-26-1231-query-skills-from-github/handoff.md)。

共享读取器已能在生成 JSON 时发现无效依赖。2.10 将目录故障注入移至旧清单校验完成后，仍要求仅升版一次、恢复命令完整。
