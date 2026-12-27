---
name: clean-vercel-deployment-storage
description: 使用时机：当 Vercel Deployment Storage 部署存储额度将满或已满、需要批量删除历史部署、需要为 Vercel 项目配置 Deployment Retention 自动清理、或删除部署时遇到 vercel api 要求确认、CLI 凭据失效等问题时使用。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "2.0.0"
---

# clean-vercel-deployment-storage：批量清理 Vercel 部署存储

## 核心认知

官方 Vercel MCP 无删除能力；大规模删除的最优解是 **REST API + Bearer token**（`DELETE /v13/deployments/{id}`）。CLI 可用但有两个坑（见 references）。

## 什么时候用，怎么说

- 「团队 `<团队>` 的部署存储快满了，先给我各项目保留和待删的数量，别删也别改设置。」走步骤 1–2，交付报告和摘要后停止。
- 「我确认这份报告的团队和待删范围，先试删前 10 条，逐条复查后告诉我结果。」走步骤 3 的试删和独立复查，到此停止。需要删完剩余项时，先确认授权也覆盖全量。
- 「先整理团队 `<团队>` 的 Deployment Retention 方案，让我看每种部署的保留期和受影响项目。」走步骤 4 的方案核对，等用户单独授权。一次性清理的授权不包含修改保留策略。

日常发布或构建配置走对应部署流程。删除整个 Vercel 项目不属于本技能。

## 执行流程（严格按序）

在技能目录运行命令。仅做离线分析时使用用户提供的脱敏资料。扫描和复查会访问 Vercel，扫描还会写本地报告；需要在线核对时先确定目标团队。

独立分发保留原有 `pnpm dlx tsx` 运行方式（dlx 可能下载运行器，不能视为离线）。异步流程在入口函数内执行，不要求调用目录声明 ESM。可先运行 `pnpm dlx tsx src/cli.ts --help` 查看帮助；该入口不读取部署凭据，也不访问 Vercel。若运行器仍报模块格式等错误，先停止，不要反复尝试带真实凭据的命令。本仓开发环境使用 Node.js 24.24.0，pnpm 版本以仓库根 `package.json` 的 `packageManager` 为准。仅在完整仓库内安装工作区依赖后，才可从技能目录将下方命令的 `pnpm dlx tsx` 前缀替换为 `pnpm exec vpx`，其余参数、授权与确认条件保持不变；不得要求独立技能消费者安装仓库的 vite-plus 开发依赖作为新前提。

1. **扫描**：`pnpm dlx tsx src/cli.ts scan --team-id <id> --out report.json`。预检核对 token 身份、团队归属和 OWNER/DEVELOPER 角色，失败即停。通过后报告记录 canonical team ID、扫描时间和 preflight 证据。每项目保留创建时间最新的 production 和最新的 READY production，并列条目全部保留。项目 ID 缺失、状态未知或正在 `BUILDING`、`QUEUED`、`INITIALIZING` 的条目不删。清单范围超出请求或保留对象有疑问时，先查清再提交删除范围。
2. **确认**：交付报告路径、总数、待删数、每项目分布、保留与跳过项、预检身份与角色。只读请求在此停止；没有待删项也无需执行删除。任何删除前须确认用户授权覆盖团队、报告和执行范围。PASS 只代表权限预检通过。`execute` 核对报告与预检团队 ID 一致，重新核验当前身份和团队，并与当前候选核对。发现原候选仍存在但已不满足删除条件时停止；报告之外的部署不会自动纳入删除。凭据、团队或范围变化时，重新扫描并提交变更后的范围供用户审核。
3. **删除**：获授权后用 `pnpm dlx tsx src/cli.ts execute --report report.json --limit 10` 从原报告取前 10 条 `DELETE` 再复核，真实删除其中仍符合条件的条目。`--limit` 必须是正整数；已从当前清单消失的 UID 跳过并计数，不递补，也不把跳过计为删除成功。检查 `execution-report.json` 的失败、数量和 UID，再用独立的只读 API 或 MCP 逐条复查试删 UID、核对保留项。证据不足、试删有失败或保留项异常时停止升级到全量。保留试跑回执，同目录下一次执行会覆盖 `execution-report.json`。只有复查成功、清单仍适用且授权涵盖全量，才用 `pnpm dlx tsx src/cli.ts execute --report report.json`。默认并发 3，上限也为 3。DELETE 返回 404/NOT_FOUND 时归为已删除；执行失败后停止派发新任务，等待在途操作结束，写报告并退出非零。按 UID 复查已发出的删除，确认现状前不要重跑或进入治理。
4. **治理与复查**：清理完成后，有治理需求才进入此步。只有治理请求可直接从本步的只读方案核对开始。先核对团队、套餐、目标项目及 preview、production、canceled、errored 四种保留期，交付方案并取得独立授权。确认范围与脚本行为一致后，执行 `pnpm dlx tsx src/cli.ts retention --team-id <id> --preview <时长> --production <时长> --canceled <时长> --errored <时长>`。省略的字段默认 `1m`；命令直接向项目列表首批（最多 100 个）逐项发送 PATCH，无单项目过滤或预览模式，不能用于未覆盖首批全部项目的授权，也不能宣称治理了团队全部项目。合法值和 Hobby 限制见 [Retention 手册](./references/rest-api-playbook.md#deployment-retention)。检查逐项结果及 `RETENTION total=... fail=...`，再通过项目设置逐项读取策略核对。用 `pnpm dlx tsx src/cli.ts verify --team-id <id>` 复查剩余部署及每项目分布；它只汇总部署，逐 UID 删除结果和 Retention 生效情况各自需要对应证据。汇报成功、失败和未核实的范围。

### 试删范围示例

原报告按顺序列出 `[a, b, c]`，只批准前两项。先固定 `[a, b]`，再按 UID 与当前清单复核。如果 `a` 已消失，当前候选为 `[b, c, d]`，只能处理 `[b]`。不能先过滤再取前两项。若 `b` 仍存在但已受保护，停止整批并重新审核。回执分别列出允许处理、消失、未获授权的 UID。写操作参数须按空格分隔，限额写作 `--limit 10`。脚本会拒绝 `--limit=10`、重复选项、缺值和未知选项。执行时如另传 `--team-id`，必须与报告中的 canonical ID 一致。

## 红线

- 删除是破坏性操作。无 dry-run 清单与用户确认，不得调用任何 `execute`，包括带 `--limit` 的试删。恢复条件见 [30 天恢复期](./references/rest-api-playbook.md#删除后的恢复期)，执行前按无法恢复处理。
- 禁止大规模并发 spawn `vercel` CLI 执行删除——会把本地凭据打挂；脚本走 fetch 直连 REST API。
- 项目一律不删，只删部署。[平台保留例外](./references/rest-api-playbook.md#平台保留例外retention-到期也不删的情形) 适用于 Retention 到期清理。手动 DELETE 的计划不会筛出 alias、活跃环境部署等保护项；确认前用只读工具核对这些对象，有冲突就停下核定候选范围。
- 遇到 CLI 确认提示或 `No existing credentials found`，按 [CLI 通道说明](./references/tool-landscape.md#cli-通道的两个坑) 排查；确认参数不能代替用户授权。脚本凭据优先级为显式 `--token`、CLI 本地凭据、`VERCEL_TOKEN`。身份不一致时停止并使用授权凭据重新预检。报告和对话不记录 token、认证头或原始凭据配置。

## 深入阅读（按需加载）

- [references/tool-landscape.md](./references/tool-landscape.md)：MCP/CLI/API 三通道边界与 CLI 两个坑的根因。
- [references/rest-api-playbook.md](./references/rest-api-playbook.md)：端点速查、retention 合法值、token 获取、平台保留例外、30 天恢复期。
- [references/incident-26-0908.md](./references/incident-26-0908.md)：845→27 实战复盘与凭据失效事故。

当前执行以本页的保留、授权和验证条件为准。复盘和手册中的「保留最新 1 个 production」描述当时的做法。
