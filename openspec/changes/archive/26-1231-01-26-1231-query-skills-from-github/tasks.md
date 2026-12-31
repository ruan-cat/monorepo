# 让 Router 直接查询最新技能的任务

[系列交接与实施顺序](handoff.md) · [本组设计](design.md)

可与 02～04 独立试点。先读实验边界，保留旧清单用于同一提交的迁移对照。

## 1. 试点批次

- [x] [新增] `packages/skill-router-mcp/tests/github-skills-query.test.ts` - 1.1 先用独立目录夹具和注入的离线响应表达三根发现、缺根、重复 ID、部分错误及截断，计数实际发出的请求。

- [x] [新增] `packages/skill-router-mcp/repositories/github-skills-query.ts` - 1.2 构造受信三根的 Commit 查询与单技能别名查询，区分预期缺项和异常；以注入的传输层跑试点，不先改服务入口。

- [x] [修改] `packages/skill-router-mcp/tests/real-skill-resources.test.ts` - 1.3 用独立文件遍历核对实际允许资源并逐项读回，保留非法路径反例和新增 pr-body.md 的回归，消除手写全集。

## 2. 主体任务

- [x] [修改] `packages/skill-router-mcp/package.json` - 2.1 直接声明 @octokit/graphql；验证共享构建后再精简重复 build，单跑 Worker 和集成测试仍可用。

- [x] [修改] `pnpm-lock.yaml` - 2.2 仅同步本包直接依赖，核对无顺带升级。

- [x] [修改] `packages/skill-router-mcp/repositories/github-skill-source.ts` - 2.3 复用鉴权、可测试传输及错误映射，解析额度头，缺授权给明确错误，不把凭据带到公共下载地址。

- [x] [核对] `packages/skill-router-mcp/services/source-snapshot.ts` - 2.4 支持从查询结果取得精确 SHA，避免同次多解析 ref，保留显式 pin。 现有入口经集成验证可直接复用，无需改源文件。

- [x] [修改] `packages/skill-router-mcp/services/skill-registry.ts` - 2.5 将入口文本解析为内存元数据，校验根、唯一 ID、普通文件及字段，保留搜索可用的模型。

- [x] [修改] `packages/skill-router-mcp/services/skill-router.ts` - 2.6 替换所有 readRegistry 调用，覆盖列举、搜索、加载、资源、兼容读取及 URI 路径。

- [x] [修改] `packages/skill-router-mcp/mcp/tools/list-skills.ts` - 2.7 下传可选 SHA，取消冗余预读取。

- [x] [修改] `packages/skill-router-mcp/mcp/tools/search-skills.ts` - 2.8 复用同次来源，保留现有排序和结果结构。

- [x] [核对] `packages/skill-router-mcp/server/api/mcp.post.ts` - 2.9 接入服务端客户端，验证 Worker 运行时绑定与上游模拟地址的隔离。 现有入口经集成验证可直接复用，无需改源文件。

- [x] [修改] `packages/skill-router-mcp/tests/skill-router.test.ts` - 2.10 验证未固定版本看见更新、固定版本不跳转、查询次数及缺失与冲突。

- [x] [修改] `packages/skill-router-mcp/tests/production-harness.test.ts` - 2.11 用模拟 GraphQL 替换 Registry 响应，跑真实 Nitro 产物和资源 URI。

- [x] [核对] `packages/skill-router-mcp/tests/resource-policy-regression.test.ts` - 2.12 保留拒绝读取和分页边界，消除依赖实际清单的夹具。 现有入口经集成验证可直接复用，无需改源文件。

- [x] [核对] `packages/skill-router-mcp/tests/resource-resolver.test.ts` - 2.13 按新的来源接口验证越界、截断、分片与二进制处理。 现有入口经集成验证可直接复用，无需改源文件。

- [x] [修改] `packages/skill-router-mcp/tests/skill-registry.test.ts` - 2.14 以元数据契约和独立预期替代旧 JSON 文件格式断言。

- [x] [修改] `.github/workflows/skill-router-mcp.yml` - 2.15 在相同构建产物可复用时去除重复构建，保留检查覆盖及独立失败信号。

- [x] [修改] `packages/skill-router-mcp/README.md` - 2.16 说明最新、pin、限流与异常语义，记录凭据迁移及部署核验入口。

- [x] [修改] `packages/skill-router-mcp/mcp/tool-definitions.ts` - 2.17 修订工具说明，校验单段 ID，复用底层校验以覆盖非工具入口。

- [x] [修改] `packages/skill-router-mcp/mcp/skill-resource-template.ts` - 2.18 校验 URI 解码后的 ID、插件与提交，拒绝编码越界，复用同一来源约束。

- [x] [修改] `packages/skill-router-mcp/tests/resource-pagination-race.test.ts` - 2.19 移除 REGISTRY_PATH 模拟，验证 A 翻页、B 最新、冲突拒绝以及候选正文与提交不符。

- [x] [修改] `packages/skill-router-mcp/tests/mcp-server.test.ts` - 2.20 覆盖工具和 URI 的非法 ID 零上游请求，验证诊断与错误不暴露文件或认证信息。

- [x] [核对] `agent-progress.md` - 2.21 记录真实部署版本、无 JSON 的读取证据及来源 SHA。没有部署条件时标明本地已验和线上待证，保留此项。

- [x] [修改] `packages/skill-router-mcp/nitro.config.ts` - 2.22 R3 解决 YAML 在 Worker 产物中的 node:process 加载错误，用相同生产构建验证初始化和查询。

## 检查点与分工

- **R1 · 1.1～1.3**。主代理冻结提交一致性与独立预期，中档分别负责离线响应和资源夹具，1.2 先用注入查询函数。包内运行 `pnpm run test:unit -- tests/github-skills-query.test.ts tests/real-skill-resources.test.ts`。新增附件可读，越界被拒。完整适配前仅记录预期失败。
- **R2 · 2.1～2.9、2.17～2.18**。主代理独占依赖与锁、认证、快照和安全边界。接口冻结后可分派 2.7～2.8 的工具接入。确认工具层未预取 ref，三条普通调用各一次，失败不得部分放行。
- **R3 · 2.10～2.16、2.19～2.21**。中档可并行准备分页与生产夹具，低价执行者按固定 SHA 枚举入口，主代理核对结果、串行构建。实装验证与本地验证分开，未取得真实服务证据不得撤表。

## 验证与停止

在包目录用 pnpm run test:unit 先跑试点，再以 pnpm run typecheck 和 pnpm run test:all 验证集成。比较同一 SHA 下独立枚举的 ID、元数据、搜索顺序和新增附件，保留失败样本。只在具备条件时做一次真实查询冒烟，记录请求数、体积、耗时和 cost。无生产权限时本地验收可收口，线上切换仍待证，不能放行 05 删除。

达标即停。遇到失败先记录实际输入和反例，仅对有新证据的差距复测。范围内缺项先更新本组工件并严格校验。无新证据或需改变承诺时保留未完成项，不用增加重试次数换取通过。
