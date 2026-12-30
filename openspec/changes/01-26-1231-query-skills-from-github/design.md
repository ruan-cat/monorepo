# 让 Router 直接查询最新技能的设计

## Context

旧入口先解析 ref，再下载 JSON，load 还要读正文。见 `packages/skill-router-mcp/services/skill-router.ts`。在 [21.18.1 的失败任务](https://github.com/ruan-cat/monorepo/actions/runs/52597445870/job/162754348799) 中，新增普通资源被固定数组误判。后续提交 76e01f1b 修了样例，仍未消除耦合。

## Goals / Non-Goals

用户选定 `@octokit/graphql`。默认读取请求时 GitHub 可见的最新 dev，保留精确 pin、工具和资源 URI。省掉 Release 生成的中转文件、额外同步任务和人工版本判断。无需新数据库、版本差异分类、全量附件下载或定时刷新。

## Decisions

1. 在 Worker 服务端通过已有凭据注入 GraphQL 客户端，使用固定仓库和变量化路径，限制输入与查询深度。新依赖由包直接声明。为测试保留可注入的传输层，检查 Nitro 产物的运行时绑定。不能给匿名 MCP 客户端返回令牌、请求头或未过滤的上游错误。
2. 普通 list/search 用单次查询从同一个 Commit 取 oid、三个正式根的 Tree、直接技能目录下 Blob 元信息与正文。只解析普通文件 `SKILL.md`，屏蔽其他同层文件。校验根存在、目录合法、入口、ID 唯一、描述折叠、版本、截断和二进制标记。沿用现有搜索规范化和排序。不得在 MCP 工具层提前单独 resolveRef。若响应超出预算或截断，固定 SHA 分批补齐或明确失败，不逐文件盲重试。
3. load 按 ID 一次查询候选路径。仅允许预期候选别名上的 NOT_FOUND 缺项，且必须有可用的提交、完整根证据与唯一有效命中。全缺返回技能不存在，多命中报冲突。认证、限流、未知错误与真正的结构缺损分别处理。HTTP 200 也检查 GraphQL errors 和部分数据。正常响应顺手读取额度头，遵守 Retry-After 和 reset，禁止另外轮询额度或立即重试风暴。
4. 资源列表、分片、兼容入口及 resources/read 通过同一来源定位，继续使用现有安全解析和固定提交的 Tree/Blob 读取。只读允许的资源，保留路径、大小、分页和二进制策略。显式传 SHA 时不先取最新分支。多级目录或大型资源不承诺单请求。
5. 优先移除真实技能文件名的固定断言。用独立临时目录清单证明新增资源可读，用固定恶意路径夹具证明过滤仍有效。用同一构建产物跑两类集成测试前先验证隔离，保留单独执行各测试命令的能力。

## Risks / Trade-offs

全量查询比旧 JSON 大。先看 [实验记录](handoff.md) 中的量级并用离线样本复验。仅当新数据证明必要时再考虑按 Tree 标识复用或分批。没有可靠证据时不增加缓存协议。GraphQL 需要可用的服务端授权，旧 REST-only 部署须先验证新入口。切换失败时，在第 05 组移除清单前可退回旧服务。之后回滚须同时恢复对应数据源。

### 复核实验的最短路径

对独立固定样本，先从 Git 树按正式根枚举入口和 blob，独立准备一份期望列表。将实际传输替换成计数的测试响应，分别调用 list、search、load，检查每次对外请求与返回内容。单项输入已知路径时可合取正文和直接参考清单，不要求每次都取附件。对照搜索至少包含一条命中和一条未命中。真实冒烟可用当前已知提交再对比一次；若分支在查询期间前进，按返回的 SHA 回看源码。

`packages/skill-check/src/github.ts` 中的 UNGH/Raw 适合已知路径的公开文件，逐项调用不会自动合并。首版不强制引入代理、重试插件或预查树缓存。前期另一次仅查三个 Tree 的响应约 284 字节，若实测冷搜索数据量成为问题再比较该路径。

参考 [Octokit 部分响应](https://github.com/octokit/graphql.js#errors) 与 [GitHub 限额](https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api)。SDK 版本、延迟和额度均需按实际部署核对。
