# 让 Router 直接查询最新技能的任务

[系列交接与实施顺序](handoff.md) · [本组设计](design.md)

可与 02～04 独立试点。先读实验边界，保留旧清单用于同一提交的迁移对照。

## 1. 试点批次

- [ ] [新增] `packages/skill-router-mcp/tests/github-skills-query.test.ts` - 1.1 先用独立目录夹具和注入的离线响应表达三根发现、缺根、重复 ID、部分错误及截断，计数实际发出的请求。

- [ ] [新增] `packages/skill-router-mcp/repositories/github-skills-query.ts` - 1.2 构造受信三根的 Commit 查询与单技能别名查询，区分预期缺项和异常；以注入的传输层跑试点，不先改服务入口。

- [ ] [修改] `packages/skill-router-mcp/tests/real-skill-resources.test.ts` - 1.3 用独立文件遍历核对实际允许资源并逐项读回，保留非法路径反例和新增 pr-body.md 的回归，消除手写全集。

## 2. 主体任务

- [ ] [修改] `packages/skill-router-mcp/package.json` - 2.1 直接声明 @octokit/graphql；验证共享构建后再精简重复 build，单跑 Worker 和集成测试仍可用。

- [ ] [修改] `pnpm-lock.yaml` - 2.2 仅同步本包直接依赖，核对无顺带升级。

- [ ] [修改] `packages/skill-router-mcp/repositories/github-skill-source.ts` - 2.3 复用鉴权、可测试传输及错误映射，解析额度头，缺授权给明确错误，不把凭据带到公共下载地址。

- [ ] [修改] `packages/skill-router-mcp/services/source-snapshot.ts` - 2.4 支持从查询结果取得精确 SHA，避免同次多解析 ref，保留显式 pin。

- [ ] [修改] `packages/skill-router-mcp/services/skill-registry.ts` - 2.5 将入口文本解析为内存元数据，校验根、唯一 ID、普通文件及字段，保留搜索可用的模型。

- [ ] [修改] `packages/skill-router-mcp/services/skill-router.ts` - 2.6 替换所有 readRegistry 调用，覆盖列举、搜索、加载、资源、兼容读取及 URI 路径。

- [ ] [修改] `packages/skill-router-mcp/mcp/tools/list-skills.ts` - 2.7 下传可选 SHA，取消冗余预读取。

- [ ] [修改] `packages/skill-router-mcp/mcp/tools/search-skills.ts` - 2.8 复用同次来源，保留现有排序和结果结构。

- [ ] [修改] `packages/skill-router-mcp/server/api/mcp.post.ts` - 2.9 接入服务端客户端，验证 Worker 运行时绑定与上游模拟地址的隔离。

- [ ] [修改] `packages/skill-router-mcp/tests/skill-router.test.ts` - 2.10 验证未固定版本看见更新、固定版本不跳转、查询次数及缺失与冲突。

- [ ] [修改] `packages/skill-router-mcp/tests/production-harness.test.ts` - 2.11 用模拟 GraphQL 替换 Registry 响应，跑真实 Nitro 产物和资源 URI。

- [ ] [修改] `packages/skill-router-mcp/tests/resource-policy-regression.test.ts` - 2.12 保留拒绝读取和分页边界，消除依赖实际清单的夹具。

- [ ] [修改] `packages/skill-router-mcp/tests/resource-resolver.test.ts` - 2.13 按新的来源接口验证越界、截断、分片与二进制处理。

- [ ] [修改] `packages/skill-router-mcp/tests/skill-registry.test.ts` - 2.14 以元数据契约和独立预期替代旧 JSON 文件格式断言。

- [ ] [修改] `.github/workflows/skill-router-mcp.yml` - 2.15 在相同构建产物可复用时去除重复构建，保留检查覆盖及独立失败信号。

- [ ] [修改] `packages/skill-router-mcp/README.md` - 2.16 说明最新、pin、限流与异常语义，记录凭据迁移及部署核验入口。

## 验证与停止

在包目录用 pnpm run test:unit 先跑试点，再以 pnpm run typecheck 和 pnpm run test:all 验证集成。比较同一 SHA 下独立枚举的 ID、元数据、搜索顺序和新增附件，保留失败样本。只在具备条件时做一次真实查询冒烟，记录请求数、体积、耗时和 cost。无生产权限时本地验收可收口，线上切换仍待证，不能放行 05 删除。

达标即停。遇到失败先记录实际输入和反例，仅对有新证据的差距复测。范围内缺项先更新本组工件并严格校验。无新证据或需改变承诺时保留未完成项，不用增加重试次数换取通过。
