# 让 Router 直接查询最新技能 · 风险

**resolved** 部分响应可能被误判为成功。依据为 设计中的三候选实测与 services/skill-router.ts，参见 [本组设计](design.md)。给有效正文同时注入非候选限流错误，必须报告失败。另以大同层文件核对分批或明确失败。

**resolved** 入口声明与返回提交可能错配。见 mcp/tool-definitions.ts、resource-pagination-race.test.ts。非法 ID 必须零请求，A 游标遇 B 仍读 A，伪造候选不得放行。

后续按 [任务清单](tasks.md) 记录验证结果，见 [系列交接与实施顺序](handoff.md)。

**resolved** R2/R3：类型检查前生成 build-info，独立 test:unit 也要能自举。Worker 测试初始化返回 500，产物 yaml.mjs 引用 node:process。验证官方浏览器入口，禁止弱化测试。

**resolved** YAML Node 入口使 Worker 初始化 500，使用包内浏览器入口后通过；Worker 不接受 redirect:error，改为 manual 并禁止跟随。真实对照发现 cleanup-agent-resources 的竖线描述换行差异，补折叠回归并复验一致。

**resolved** 生产 Worker 的 get_server_info、搜索、固定读取、资源列表和读取通过。无 JSON 的 a87cfbc4 与线上 list_skills 共 39 项，ID 全等。传 a87cfbc4c 与完整 SHA 均返回发布技能 6.0.0，传 a1868a37 的完整 SHA 返回 5.2.0。未穷举其他客户端或歧义短 SHA。
