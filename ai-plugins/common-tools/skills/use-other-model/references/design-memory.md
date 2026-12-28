# 当前设计记忆

本文件随 `use-other-model` 一起分发，用于保存当前设计中**必须跨项目保留的因果记忆**：为什么某些硬门存在、未来维护时哪些约束不能被“简化掉”。

它不是历史 archive，也不是第二份执行规范。正常任务仍以根目录 `SKILL.md` 和对应当前 `references/*.md` 为执行真值；本文件只在维护、扩展、解释或审查这些规则时按需读取。

## 1. 独立分发自包含原则

`use-other-model` 必须能够在一个全新项目中，仅凭安装后的 `use-other-model/` 目录完成正常执行。

因此：

- 任何**运行时必需**的规则、模板、失败边界、验证条件和设计依据，都必须存在于本技能目录的 `SKILL.md`、`references/` 或 `scripts/` 中。
- 不得要求目标项目存在本 monorepo 的 `.agents/`、`docs/reports/`、CI 文件、事故复盘目录或维护者私有路径。
- monorepo 内的 hardening archive 只保存开发期历史原貌；它不是本技能的运行时依赖，也不能作为缺失当前规则的补丁来源。
- 外部技术报告只允许作为可选背景资料；网络不可用、报告移动或目标项目离线时，不得阻断正常执行。
- 如果某条规则从 `SKILL.md` 压缩出去，但未来执行或维护仍需要它，就必须先迁入本技能自己的当前 `references/`，不能只留在 monorepo 项目级记忆中。

### 独立安装验收

维护本技能时，至少用以下思想实验验收：

1. 只复制整个 `use-other-model/` 目录到一个空白项目的 skills 根目录。
2. 假设完全看不到原 monorepo 的 `.agents/` 和 `docs/reports/`。
3. 根 `SKILL.md` 中每个正常执行链接都能在本技能目录内解析，或被明确标记为可选外部背景。
4. A-E 路由、任务合同、弱模型执行、失败分流、验证、安全边界和启动模板都能从本目录恢复。
5. 维护者需要理解关键硬门的原因时，可以读取本文件，不需要查 monorepo 私有 archive。

任一项不满足，就不能称为可独立分发的 skill。

## 2. 为什么它是委托路由器，而不是进程平台

历史上最容易出现的错误，是为了让一次外部 CLI 调用“更稳”，逐步叠加 wrapper、进程树、状态机、cleanup、脱敏、超时和结果生成逻辑，最后重新实现一套不透明的执行平台。

当前边界是：

- 优先官方最小命令和可观察原始输出；
- launcher 只做必要路径准备、CLI 调用、原始输出保存和退出码传播；
- 只有真实、可复现的直接命令失败证据，才允许增加与该失败一一对应的复杂度。

对应执行真值：`SKILL.md` 的 launcher 红线，以及 `references/delegation-contract.md`。

## 3. 为什么 preflight 必须发生在模型调用之前

跨工作区路径错误、不可达文件、provider/model 选择错误、权限不匹配和冻结验收缺失，本质上是调用模型前就可以发现的问题。

让模型先消耗 token 再发现这些静态问题，会同时造成成本浪费和错误归因。因此：

- 工作目录、路径、模型身份、权限、工具范围、验收规则和预算先冻结；
- 硬门失败直接 `PREFLIGHT_BLOCKED`；
- 不使用模型 token 去发现主代理本来就能静态发现的问题。

对应执行真值：`references/delegation-contract.md`、`references/context-packet-template.md`。

## 4. 为什么“模型可发现”不等于“本次模型已选中”

模型列表或昵称只能证明某个名字在当前工具环境中可见，不能证明本次 session 实际运行了指定 provider/model。

同名模型可能来自不同 provider，因此当前证据要求区分：

- provider
- model
- variant
- session
- working directory
- 实际命令与结构化事件

拿不到某字段时保持 unknown/unavailable，不猜测。

对应执行真值：`references/delegation-contract.md`。

## 5. 为什么 exit code 0 不能直接判成功

外部 CLI 可以在以下情况下仍以 0 退出：

- 工具调用发生错误；
- 权限请求被拒绝；
- 任务只输出了“完成”文本却没有生成产物；
- 实际 changed files 越界；
- 验证命令或浏览器验收失败。

所以完成声明必须同时检查退出原因、结构化工具/权限事件、预期产物、changed-file 集合和冻结验证命令。

对应执行真值：`references/evidence-verification.md`。

## 6. 为什么 executor 不能给自己 `VERIFIER_PASS`

执行者天然知道自己的意图，也容易把“我已经做了”当成“已经正确完成”。这种自审无法独立发现范围扩张、遗漏文件、验收规则被改写或原始输出与总结不一致。

因此状态所有权分开：

- execution agent 只提交候选状态与证据；
- verifier 由独立 reviewer、确定性检查或主代理承担；
- human acceptance 只能由用户/人工产生。

对应执行真值：`references/evidence-verification.md`。

## 7. 为什么必须保留原始 stdout / stderr / JSONL

摘要是解释层，不是事实源。如果 wrapper 覆盖、重写或“美化”原始输出，就无法再判断真正失败发生在哪一层。

所以：

- 原始输出与派生摘要分文件保存；
- retry 不覆盖上一轮证据；
- verifier 能直接回到原始 evidence，而不是只能相信 `result.json` 或 execution log。

对应执行真值：`references/evidence-verification.md`、`references/delegation-contract.md`。

## 8. 为什么默认最多一次失败重试

相同参数、相同上下文和相同权限条件下反复调用模型，只是在重复同一实验，不会增加有效信息。

当前规则要求：

- 默认最多一次失败重试；
- retry 必须改变失败层或输入条件；
- 没有可解释的新条件就由主代理接管。

弱模型更严格：未在 packet 中预定义的失败不允许自行恢复。

对应执行真值：`references/failure-routing.md`、`references/weak-executor-contract.md`。

## 9. 为什么弱模型必须 `DECISION_BUDGET: 0`

弱模型的主要风险不是“不会执行替换”，而是在遇到歧义时仍会尝试完成任务，并自行选择实现、扩大范围或修复意外问题。

因此不是要求弱模型理解更多治理文本，而是减少它需要理解和决定的东西：

- 强主代理接收 Goal；
- 强主代理完成选路、preflight 和任务编译；
- 弱模型只接收 Procedure；
- 未预定义情况立即 `BLOCKED`。

对应执行真值：`references/weak-executor-contract.md`。

## 10. 为什么 `--auto` 和未来 CLI 参数不能被默认假设

自动写入会扩大故障半径，而报告或设计稿中的期望参数不一定已经存在于用户当前 CLI 版本。

因此：

- `--auto` 只在用户明确授权、写范围可枚举且可回滚时启用；
- `--dry-run`、`--scope`、`--read-only`、`models --json` 等能力必须由当前 `--help` 证明存在；
- 不存在时使用当前 CLI 的可观察能力 + 进程外验证，不伪造功能。

对应执行真值：`references/delegation-contract.md`。

## 11. 为什么 Cursor 的模型清单不能写成永久真值

Cursor 每次会话给出的可委托 slug 会变，账号额度也可能拒绝清单里的某一条。把某一天的列表写成「永远只能用这些」，下次会话就会把合法型号挡在外面，或者在额度拒绝后发明一个清单外的名字。

所以执行真值是当前会话清单。`references/cursor-host-subagents.md` 只保存核对过的快照和「禁止顶替」这条不容易漂移的规则。

## 12. 为什么方案 B 不能只靠进程环境变量

2026-11-28 实测确认：只改进程里的 `ANTHROPIC_BASE_URL` 打不到喜鹊。原因是 `~/.claude/settings.json` 的 `env` 会盖过当前进程的同名变量，命令行临时写入的地址根本没有发出去。

因此：

- `--bare` 挡不住这份用户设置，仍会读到旧网关并返回中文 403「此 API Key 已过期」。
- 方案 B 必须用 `--setting-sources local` 避开用户设置，才能把喜鹊源站地址发出去；`ANTHROPIC_BASE_URL` 只写 `https://magpie.ruan-cat.com`，客户端自己补 `/v1`。
- 不指定模型时，请求体里的模型会变成 `claude-opus-5-5`，喜鹊目录里没有这个 id；必须显式把模型设成渠道模型，四个模型变量写同一个值。
- 单独的 `claude -p` 默认渠道模型选 `group/super` 超级组，不绑死单一具体渠道（如早期实测用的 `catpaw/deepseek-v4-pro`）。2026-11-29 实测 `claude -p --model group/super` 在喜鹊返回退出码 0、`modelUsage` 含 `group/super`；超级组由网关聚合多模型，避免单一渠道下线或涨价时整体失效。用户在任务里点名别的渠道模型时，四个变量一起换。交互式 lead 不用这一档，见第 16 节。

对应执行真值：`references/claude-code-launch-templates.md`、`references/environment-variables.md`。

## 13. 为什么 dsh 和 pi 不能抄方案 B 的地址

2026-12-08 先按文档核对，再在 Linux 上用 MiniMax Flash（目录 id `auto/minimax-m3.1-flash`）各跑了一次只回复 `ok` 的请求。Claude Code `2.1.337`、pi `1.8.0`、npm `dsh` `0.2.2-rc.5` 都在源站 `https://magpie.ruan-cat.com` 上退出码 0。pi 把源站写成带 `/v1` 时得到 404，因为客户端还会再补 `/v1/messages`。dsh `0.2.2-rc.5` 没有导出 `dsh-llm-pi-ai/provider`，提供方要写在 `llm-pi-ai` 行的 `providers` 里。

另外，headless 不在命令行上选模型，出厂配置也不读桌面保存的密钥。桌面登记的 `dsh` 和 npm 全局 `dsh` 共用命令实现，不是同一个可执行文件。`desktop` 这个 profile 名字不属于 npm 全局命令。

因此点名这两条 CLI 时只用这次验收过的源站，不要再加 `/v1`。密钥仍只来自当次环境。默认仍是方案 B。验收机器是 Linux。Windows 与云端 Linux 的旗标相同。分叉不只有赋值：找命令、临时目录、家目录、传参、停进程和读 JSON 都跟当前 shell。方案 B、C、D 同一条规则。

对应执行真值：`references/dsh-pi-magpie-gate.md`。

## 14. 维护规则

本文件只保存**当前仍然成立的设计原因**，不保存旧版全文。

维护时：

- 行为规则改变：先修改对应规范 reference，再同步本文件的因果说明。
- 某个原因已经过时：明确写替代原因或删除本文件中的旧解释，同时确保当前执行规则没有依赖它。
- 需要逐字追溯旧版本：那属于源仓库维护期 archive 的职责，不属于独立分发 skill 的运行时需求。
- 本文件与当前 `SKILL.md` / 专题 reference 冲突时，应立即修复漂移；不能长期保留双真值。

## 15. 为什么 Windows 的 Start-Process 必须带 Hidden

2026-12-11 的现象是：用方案 B 启动 Claude Code 后，桌面上叠着多扇标题为 claude 的空黑窗。

`claude.exe` 是 Windows 控制台子系统程序，二进制里没有 `AllocConsole` 这个字符串。方案 B 的 PowerShell 模板用 `Start-Process` 把 stdout/stderr 重定向到文件，又没有 `-WindowStyle Hidden`。代理宿主经常没有自己的控制台。这种组合下，每个 `claude.exe` 都会分到一扇新的可见控制台；输出已经进文件，所以窗口是空的。一次委托起几个进程，就有几扇。

同一天在 Windows PowerShell 5.1 上的对照：不带 `Hidden` 的 `Start-Process -RedirectStandardOutput`，新增可见控制台数量是 1，窗口标题是 `claude.exe` 的路径；加上 `-WindowStyle Hidden` 后数量是 0，`--version` 仍退出 0，stdout 仍是版本号。长驻的 `cmd.exe ping` 在带 `Hidden` 时同样是 0。因此不需要 `ProcessStartInfo`、异步管道或手工引号。launcher 红线继续有效：这个症状只允许加 `-WindowStyle Hidden`。

对应执行真值：`references/claude-code-launch-templates.md`。验收脚本：`scripts/smoke-claude-no-window.ps1`。这条只约束后台 `claude -p`。可见交互式 lead 见第 16 节，不用 `Hidden`。

## 16. 为什么交互式 lead 用喜鹊旗舰，并且窗口必须可见

2026-12-11 的探测：`claude -p` 即使带上 `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`，模型文本也可以声称队友已回复，但 `~/.claude/teams/` 没有新目录。官方说明同样要求交互式会话才会拉起队友。所以 `-p` 保持工人，不能升成 lead。

`Hidden` 加 stdout 重定向会得到一扇空窗口，或者完全看不见。人守不住这场队伍。lead 必须留在可见终端里，环境变量只放在当次进程，不写用户设置。

`group/super` 仍是单独 `claude -p` 的默认，用来避免绑死单一渠道。lead 要的是旗舰判断，所以另用喜鹊旗舰档（kimi、deepseek pro、minimax M4、glm 5.4 这一档）。具体 id 当次从目录对上，触发规则里不写死某一个 id。同一场进程里的队友继承这套变量。便宜工人在队伍外另开 `-p`。

主代理是人正在用的这场会话里的执行者。不把某一种桌面 harness 写成所有任务的方向和验收主体。主动调度可选获准的宿主原生子代理，用户点名其他路径时不得替换。只有选定方案 B 后才判断是否需要交互式队伍。

对应执行真值：`SKILL.md` 的「交互式 Claude 队伍」。

## 17. 为什么区分支线数量和写入者数量

旧版把发布准备和独立核验都限制在一个一级代理里，导致没有依赖的检查也要排队。现在由主代理按 [独立支线委托](independent-side-task.md) 并行安排只读采证，保留一个正式写入者。需要旧的单支线行为时，指定「只派一个，不再委托」。只读盘点遗留资源默认零新增。
