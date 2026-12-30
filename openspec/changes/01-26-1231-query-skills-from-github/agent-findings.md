# 让 Router 直接查询最新技能 · 风险

**active** 部分响应可能被误判为成功。依据为 设计中的三候选实测与 services/skill-router.ts，参见 [本组设计](design.md)。这是待验证的迁移风险。给有效正文同时注入非候选限流错误，必须报告失败。另以大同层文件核对分批或明确失败。

**active** 入口声明与返回提交可能错配。见 mcp/tool-definitions.ts、resource-pagination-race.test.ts。非法 ID 必须零请求，A 游标遇 B 仍读 A，伪造候选不得放行。

后续按 [任务清单](tasks.md) 记录验证结果，见 [系列交接与实施顺序](handoff.md)。
