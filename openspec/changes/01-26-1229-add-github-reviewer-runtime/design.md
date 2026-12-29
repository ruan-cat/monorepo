# 运行基架与上游移植边界

## Context

本组选择路线 C。上游固定为 [Astro Factory ebfb920](https://github.com/withastro/factory/tree/ebfb92002f4aa5fd5e54f58b0a7110f4bb13b16c)，仓内参考基线为 `3f274e042db52b0ced5d5392522bea85eae4e95d`。以实际实现和许可为准，不追随浮动 main。上游面向 Astro 自用，已有能力不等于在本仓已验证。

## Goals / Non-Goals

目标是复用 Factory 的分层和核心代码，在单一私有子包里保留可独立扩展的能力模块。一个 PR 是一个逻辑会话，每次事件可以启动新的短期执行。恢复不依赖某个 Agent 窗口或服务器进程。

不引入 Hono 服务、单独网站、常驻 VPS、D1、KV、额外 Queues、Discord、任意命令执行、自动改代码、自动合并、发布平台和全套 Astro 角色。DO 已负责协调，Workflows 已负责步骤恢复。未来需要全局报表再单独设计数据库。

## Decisions

### 迁移清单

| 固定版本中的来源                                                 | 本包落点                                                    | 保留与调整                                                                                                                                             |
| ---------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| src/app.ts、src/router.ts                                        | server/routes/github/webhook.post.ts、server/core/router.ts | 保留纯路由判定，用 Nitro 接收原始请求。去掉 Astro 仓库、标签及 persona 前置条件                                                                        |
| src/coordination/queue-coordinator.ts、src/review/coordinator.ts | server/runtime/coordinator.ts                               | 复用排队与完成通知机制，按安装、仓库和工作项隔离，协调提交更新和人类追问                                                                               |
| src/review/workflow.ts、src/review/contracts.ts                  | server/runtime/workflow.ts、server/core/events.ts           | 保留 WorkflowEntrypoint、step.do、结构化输入和终态回报。按能力调用，禁止生产空处理器报告成功                                                           |
| src/cloudflare.ts、wrangler.jsonc                                | 包内 Worker 导出和 wrangler.toml                            | 导出协调器及工作流类，重新声明本项目绑定、迁移和资源名，禁止复制上游账户和通道                                                                         |
| LICENSE、skills/review/LICENSE                                   | THIRD_PARTY_NOTICES.md                                      | 逐文件登记复制、改编或仅参考。复制或实质改编时保留适用的完整 MIT 文本及 2026 Astro 声明，使用审核技能另保留 2021 Fred K. Schott 声明，复核其他嵌套来源 |

### Nitro 与 Worker 的分界

参考 `packages/cf-build-notifier/nitro.config.ts` 和 `packages/skill-router-mcp/vitest.worker.config.ts`。使用工作区现有 Nitro v3 基线（当前两包均为 3.0.260610-beta）、cloudflare_module、nodeCompat、deployConfig 和 server/。根 pnpm-workspace.yaml 已匹配 packages/*。沿用 skill-router-mcp 的独立 Worker 测试入口，避免把 Cloudflare pool 强塞给根 Vitest。包名 @ruan-cat/github-reviewer，private 为 true，不走 npm 发版。

HTTP 仅由 Nitro 承接。包根 wrangler.toml 为部署绑定源，声明 REVIEW_COORDINATOR（SQLite DO 及首次迁移）、REVIEW_WORKFLOW、对应 class_name 与独立环境名。先用现有 Nitro 的正式导出扩展点暴露命名类。若默认入口不能导出，以包内受版本控制的模块入口转发 Nitro 构建的默认 fetch 并显式导出两类，在构建配置中指向该入口。不得手改生成物或使用第二套 HTTP 框架。以构建后的实际 Wrangler 入口加载两类并完成一次本地调用为准。若当前工具无法承载，保留原始错误，停止依赖步骤并更新工件，不得降级为内存队列。

### 身份和事件

- POST /github/webhook 在解析 JSON 前对原始字节验签。@octokit/webhooks 校验和解析投递，@octokit/app 管理安装身份，octokit 提供安装级 REST / GraphQL 请求。明确唯一验签入口，不重复分发。
- 密钥仅用 Worker Secrets 或被忽略的本地配置。先核 App 自身身份、安装、仓库授权、允许清单和事件动作。凭据不跨安装复用。仅申请 Metadata 读、Contents 读及按能力启用的 Pull requests / Issues 写。Checks、Contents 写和 Workflows 写均非基架前提。
- 完整工作键为 installationId、repositoryId、种类和编号。普通 PR 评论归入原 PR。原始投递以 deliveryId 去重，业务键按能力区分自动审核的 headSha、人工指令的 commentId。只持久化标识、最小进度和结果引用，禁止把凭据、完整源码、原始事件或模型正文写入日志。
- 验签失败返回 401，合法签名但载荷错误返回 400，未授权安装返回 403，无关事件返回 204。只有持久接收成功才返回 202，重投复用原任务，持久确认后返回成功。去重只防止另建任务，不能用接收记录或首个成功步骤推断整项完成。接收失败返回 503 并记录可定位的投递号。GitHub 不自动补投，运维从失败投递列表重送，仍走相同去重。

### 同时到达、失败和恢复

同一键在 DO 存储事务内登记待办和活动任务，启动 Workflow 使用稳定实例 ID。登记后启动失败由闹钟恢复，重复启动时核对原实例。A 运行时又来 B、C，待审提交合并为当前真实 HEAD，独立人工问题按序保留。不同 PR 可并行。只有匹配实例的完成通知可清除活动项，迟到的 A 不得覆盖 C。异常终止由带期限的检查恢复，先查询原实例再决定补偿。

多步骤写入按原任务和动作分别记录进度。仍运行的实例由原执行者继续，中断后检查每步结果并恢复可重试的缺项。终态成功不重放，明确终止、耗尽重试或待核对的动作不能靠重投重置预算。只有所有必需动作都已确认完成或明确按策略豁免，才能标成功；部分失败要保留未完成项。

重试仅针对限流、超时和临时服务错误，遵守 Retry-After，默认每步最多三次总尝试。永久错误进入失败终态，释放后续任务。外部写入结果不确定时先回读和核对身份，不能证明未写入则挂起人工核对。没有跨 GitHub 与 DO 的原子提交保证。

## Risks / Trade-offs

本地模拟无法证明云端路由和权限正确。每阶段分别记录离线和真实环境证据。测试用合成载荷、模拟 GitHub 与模型。在获准的测试仓库开通后才验证真实 Webhook、重投与安装撤销。出现误写时先停用受影响能力和新任务，发布前再检查禁用状态，保留去重记录并回退到已知兼容 Worker 版本。不可逆的存储迁移须单独评审。
