---
name: cleanup-agent-resources
description: |-
  Use when auditing agent-created temporary projects or reclaiming disposable builds on Windows or Linux. 用于 Agent 临时文件、构建副本和任务结束清理，旧名 cleanup-agent-team-node-processes。
  Use when Windows or PowerShell agent-team sessions leave suspected stale node, npx, Windows command processor, agent-browser browser or CLI processes, stale MCP or dev-server children provably owned by the current run, lingering listeners, unclear process ownership after multi-agent automation, or unexplained WorkBuddy prewarm pools, MCP subtrees, native agent-browser workers, or shell-snapshot bash processes.
  当 Windows 或 PowerShell 的 agent team 会话结束后，出现疑似残留 node / npx / Windows 命令处理程序 / agent browser 浏览器或 CLI 进程、可证明归属当前 run 的残留 MCP 或开发服务器子进程、残留监听器、多代理自动化后的进程归属不清，或无法解释的 WorkBuddy prewarm 池、MCP 子树、原生 agent-browser worker、shell snapshot bash 进程时使用。
  也用于 Linux 云任务和本机 Windows 清理当前仓库已登记的 git worktree。显式 --apply 批量处理主检出同级的仓库名-分支与 -pr-base；.worktrees/ 与 worktrees/ 必须点名。不使用 --force，不执行 git worktree prune，不删除远程分支。
  用于审计和清理 Git 项目内 .use-agent-browser 与 .use-other-model 中已到期的任务产物。
metadata:
  author: github.com/ruan-cat/monorepo
  version: "5.1.0"
user-invocable: true
---

# 清理 Agent 临时资源、进程和工作树

## 先选资源

- 「只审计这个 Git 仓库里已到期的浏览器和外部模型任务产物」走 [项目内任务产物](references/project-artifacts.md)。先审计，只在用户授权复核过的计划后执行。
- 从 linked worktree 审计时，分别看当前检出和同仓主检出的只读结果。未到期的 completed 证据保留；旧委派证据交由生产者核实并在授权内逐项迁移，不能据此扩大清理计划。

- 「这次测试工程用完自动清掉」或「只盘点以前的临时依赖」先读 [临时资源](references/temporary-resources.md)。新任务用 `scripts/temp-resources.mjs run --disposable --` 包住可信的前台命令，已有路径只用 `audit`。只读请求到此结束。
- 「以前的 cleanup-agent-team-node-processes，查一下这个 WorkBuddy 池」继续使用下方 Windows 进程入口。Git 检出只走 [worktree 门禁](#git-worktree-清洁)。多种资源分别复核。
- 旧名保留自然语言触发。显式路径、斜杠命令及安装清单请更新为 `cleanup-agent-resources`，不要同时加载旧副本。

## 进程概述

在 Windows / PowerShell 环境中，高强度调用 agent team 后，如果怀疑残留了可归属当前 run 的 `node.exe`、`npx.exe`、Windows 命令处理程序 / 包装器（如 `cmd.exe`、`powershell.exe`、`pwsh.exe`、`conhost.exe`）、agent browser 浏览器进程（如 `chrome.exe` / `msedge.exe` / `chromium.exe`）或 agent browser CLI 进程，请在安装后的 skill 目录内使用本技能。

核心原则是：先审计当前命令输出，再只清理可复核、可解释、已明确收窄范围的进程。默认不在当前工作区、仓库或 skill 目录生成进程台账、报告或其他清理产物。

本技能的执行主体是随 skill 分发的 `scripts/agent-team-node-cleanup.ps1` 和 Windows 原生进程信息。AI agent 只负责从当前任务上下文提取窄范围参数、执行脚本并解释结果；不得依赖特定 AI 模型、外部模型 CLI 或模型专属能力完成清理，也不得把清理临时文件的责任留给后续模型。

WorkBuddy 会通过 daemon 启动 prewarm 池，池内再启动命令包装器、Node MCP 服务和原生 agent-browser worker。进程数量多只能触发审计，不能证明泄漏或空闲；本技能按单次不可变进程快照分组。命令行不可见时，脚本只在 daemon→sidecar→MCP server→非 WorkBuddy 子树结构完整且存在同级池分支时输出 `topology-inferred` 中置信度审计对象，不生成虚构的 pool ID。高置信度显式池可用唯一 pool ID 或 PID；中置信度拓扑池只能用精确根 PID。两者都必须在监听器观察成功、子树无保护角色，并由操作者分别确认该池不是当前会话和已经空闲后，才生成停止计划。

本节用于 agent team 运行后的事后清理，不用于日常进程管理。

Windows 进程清理由 `scripts/agent-team-node-cleanup.ps1` 承担。git worktree 清理由 `scripts/worktree-cleanup.mjs` 承担，Linux 云任务和本机 Windows 用同一份脚本、同一套门禁。worktree 脚本不调用 PowerShell 清理入口，也不改 `use-cloud-task` 里“这一次自己创建的检出”的删除步骤。

第一判断不是“有没有目标进程名”，而是资源消耗是否确实来自当前 agent run 的残留进程。若高 CPU、磁盘或内存来自 `Code.exe`、`rg.exe`、`tsserver.js`、文件 watcher、AI 索引器、Windows Defender、构建产物或缓存目录，应转为 VSCode 排除规则、搜索索引、文件监听、TypeScript Server、Defender 排除项或缓存治理；临时工程走上方只读审计，不执行进程清理。

## 入口与停止点

- 「这次 Windows agent team 跑完后还有几个 Node 进程占 CPU，先帮我查归属，只看结果。」按 [工作流程](#工作流程) 先定位资源来源，再运行 PowerShell dry-run，逐行复核后回报证据和阻断项。只读请求到此结束。若来源是编辑器、索引器或 Defender，转到相应配置排查。
- 「这个 WorkBuddy 预热池可能是上一轮留下的，先确认它是不是当前会话的。」仍从同一 dry-run 入口开始，检查 `ListenerObservation` 和 `WorkBuddyGrouping`。监听器观察未知、有监听、子树含保护角色或归属未证实则停在审计。满足所有门禁且获准清理后，用唯一选择器并分别确认非当前会话和空闲，拓扑推断池只用精确根 PID。
- 「预览这个仓库登记的 worktree，看看哪些能清理，先别删。」走 [git worktree 清洁](#git-worktree-清洁) 并回报每棵的决定和阻断项。获准批量清理时只处理主检出直接同级的合规布局，包括符合命名的 detached `-pr-base`。内部目录每次点名一个，主检出和调用者所在检出保留。单棵阻断或删除失败时留下该棵，其他选中的检出仍各自过门禁。

同时问到多个目标时，分别列出每个进程、WorkBuddy 池和工作树的归属证据、处置决定及阻断原因。未能确认归属的目标保留并明确报告。

Windows 进程处置按诊断 → dry-run → 复核 → 获准后按原流程收窄并 Apply → 重新采样的顺序执行。预演后发现同一 PID 的名称或创建时间变化，保留新实例并回到审计。执行一次性 Node CLI 卡死恢复前先完整读取 [受限恢复流程](references/stuck-one-shot-recovery.md)，无法同时证明精确命令、持续 CPU 自旋和无监听时停在审计。

## 安全规则

- 默认先执行 dry-run。脚本默认模式只把 JSON 审计结果输出到当前命令的标准输出，不停止进程，也不传 `-OutputPath`。
- 禁止按 `node.exe`、`npx.exe`、`cmd.exe`、`powershell.exe`、`pwsh.exe`、`conhost.exe`、浏览器进程名、包装器命令或单一关键词批量杀进程。
- 先诊断资源来源，不先 kill。不是当前 agent run 残留进程的问题，就不要套用本技能清理。
- 判断归属时要同时看 PID、PPID、`CommandLine`、`ExecutablePath`、`CreationTime`、工作目录线索、监听端口、父进程是否仍存活，以及 agent 关键词命中情况。
- Agent run 归属必须能回到 runId、sessionId、父 agent、任务名、checkpoint、执行日志、trace、失败重试 / scheduled retry、人工确认记录、监听端口、PPID 和命令行中的多个证据点；只有一个线索时只能记为待审计。
- 证据缺失时要降低置信度。工作目录无法安全读取时，保留为未解析线索，不要编造确定性结论。
- WorkBuddy 的会话归属使用 `current` / `not-current` / `unknown` 三态。命令行与可用路径证据均为空、父子拓扑不完整、角色无法识别时保持 `unknown`；不得把创建时间较旧、最近没有新子进程或没有监听端口单独当成 `not-current` 或空闲证明。
- WorkBuddy daemon、sidecar、`codebuddy --serve --mcp-config` MCP server、未知角色、UI / renderer / utility / crashpad / GPU、嵌套 prewarm pool、当前 PowerShell 保护链和通过 `-ProtectedProcessId` 指明的会话链永远不可清理。选中 pool 根之外，只要子树任一层出现这些 WorkBuddy 角色，整池永久 `blocked` 且 `StopPlan` 为空。普通 Git Bash 与 WorkBuddy shell snapshot bash 都只审计，不自动 Apply。
- WorkBuddy Apply 必须用 `-WorkBuddyPoolId` 或 `-WorkBuddyPoolPid` 唯一命中一个池，并同时显式传入 `-ConfirmWorkBuddyPoolNotCurrent` 与 `-ConfirmWorkBuddyPoolIdle`。高置信度显式池可使用 ID 或 PID；`topology-inferred` 中置信度池只接受精确根 PID；低置信度永久阻断。前一个确认只负责会话归属，后一个只负责空闲；只传其中一个不能互相代替，也不能生成候选。脚本不会声称能仅凭进程年龄自动知道当前会话池。
- 监听器观察使用 `known` / `unknown` 两态，结果写入 `ListenerObservation`。`Get-NetTCPConnection` 不可用或查询失败时必须记录 `unknown` 与原因，并用 `listener-observation-unknown` 阻断 Apply；不得把观察失败当成零监听。观察成功后，目标 WorkBuddy 池任一子孙 PID 监听 TCP 端口仍阻断整池清理。
- 原生 `agent-browser-win32-x64.exe` 只有在完整父子拓扑证明其位于选中池内时才进入该池；同名外部进程不进入停止计划。
- 清理前必须在当前会话内核对任务上下文和 dry-run 输出，但默认不持久化为报告。涉及监听端口、长期服务关键词、父进程仍存活或归属不清的高风险停止，必须先取得人工确认。
- 只有显式传入 `-Apply`，并把脚本要求的 `-OutputPath` 指向操作系统临时目录时，才可能调用 `Stop-Process`；通用路径还必须提供足够窄的 `-IncludePattern`，WorkBuddy 路径则必须提供唯一 pool 选择器与显式确认。
- `-Apply`、`-Force` 和卡死恢复使用的临时 JSON 必须在同一段 PowerShell `try/finally` 中删除；命令成功、失败或抛出异常都不得在工作区留下 `agent-process-ledger*.json`。
- `-Force` 只能作为第二道门：普通停止路径失败后，且 PID 仍然可复核时才使用。
- 对仍有直接父 `cmd.exe` 的一次性 Node CLI，默认仍拒绝自动清理。只有已核对常规 dry-run 输出、用户显式开启卡死恢复门禁，并同时证明命令特征、持续 CPU 自旋和无监听端口时，才允许停止 Node 子进程；绝不由此自动停止父 `cmd.exe`。
- 保护长期服务：MCP gateway、工具市场、记忆服务、监控服务、定时任务、queue worker、SSE / chat session、RAG / vector 服务、IDE / 编辑器扩展宿主、用户明确保留的开发服务器和包管理器后台任务默认不清理。
- 清理后必须重新采样目标 PID 和监听端口，确认结果后再说环境已清理。

## 工作流程

1. 先诊断资源来源并定义清理范围，不要一上来碰进程。
   - 先区分资源来源是 `node.exe`、`Code.exe`、`rg.exe`、`tsserver.js`、watcher、AI 索引器、Windows Defender，还是构建产物 / 缓存目录引起的扫描。
   - 如果不是当前 agent run 遗留的残留进程，转去治理 `files.exclude`、`search.exclude`、`files.watcherExclude`、TypeScript Server 内存 / watch 配置、Defender 排除项或缓存清理。
   - 刚结束的是哪一次 agent team 运行？
   - 哪个 runId、sessionId、父 agent、任务名、checkpoint、日志片段、trace、失败重试 / scheduled retry、人工确认记录、工作区或命令片段能识别本次任务拥有的进程？
   - 哪些长期运行的开发服务器、编辑器、包管理器或终端任务必须排除？

2. 审计候选进程，只查看命令输出，不写工作区文件。

```powershell
powershell -ExecutionPolicy Bypass -File scripts/agent-team-node-cleanup.ps1
```

脚本默认审计这些目标进程名：`node.exe`、`npx.exe`、`cmd.exe`、`powershell.exe`、`pwsh.exe`、`conhost.exe`、`chrome.exe`、`msedge.exe`、`chromium.exe`、`agent-browser.exe`、`agent-browser-cli.exe`、`WorkBuddy.exe`、`agent-browser-win32-x64.exe`、`bash.exe`。如需收窄审计范围，可显式传入 `-ProcessName node.exe,cmd.exe`；这只影响审计采样范围，不会绕过候选阻断规则。不要为了“留证”给 dry-run 追加 `-OutputPath`；除非用户明确要求导出，否则标准输出就是本次 dry-run 的完整结果。

WorkBuddy 分组默认包含在 dry-run 中，无需额外开关；命令仍然 stdout-only：

```powershell
powershell -ExecutionPolicy Bypass -File scripts/agent-team-node-cleanup.ps1
```

结果中的 `ListenerObservation` 会先说明监听器查询是否成功；`WorkBuddyGrouping` 会列出 `CoreProcesses`、`PrewarmPools`、每个池的 `DescendantPids`、`RecognitionMethod`、`IdentificationEvidence`、`Confidence`、`SessionState`、`ProtectionReasons`、`Decision` 和 `StopPlan`。显式命令行识别的高置信度池与保守拓扑推断的中置信度池都可以作为审计对象；中置信度池的 `PoolId` 可以为 `null`，只能通过 `-WorkBuddyPoolPid` 精确选择。合法但尚未完成双确认的池保持 `needs-confirmation`；低置信度、监听器观察未知、受保护、含监听器或子树含保护角色的池是 `blocked`。脚本不会自动生成 `candidate-zombie-*`。

3. 在执行清理前，逐行复核 dry-run 输出。

> 完整字段字典与 `Summary` 兼容字段说明见 [`references/dry-run-field-reference.md`](references/dry-run-field-reference.md)；逐行复核前先读取。

4. 只有收窄候选列表后，才允许执行清理。

清理一个已在脚本外确认不属于当前会话且已经空闲的 WorkBuddy pool 时，只使用一个 pool ID 或 PID。Apply 台账仍只放系统临时目录，并在同一段 `finally` 删除：

```powershell
$ledgerPath = Join-Path ([IO.Path]::GetTempPath()) (
  "agent-process-ledger-{0}.json" -f [guid]::NewGuid()
)
try {
  powershell -ExecutionPolicy Bypass `
    -File scripts/agent-team-node-cleanup.ps1 `
    -WorkBuddyPoolId "wb-pool-exact-id" `
    -ConfirmWorkBuddyPoolNotCurrent `
    -ConfirmWorkBuddyPoolIdle `
    -MinAgeMinutes 30 -OutputPath $ledgerPath -Apply
  if ($LASTEXITCODE -ne 0) {
    throw "WorkBuddy pool cleanup failed with exit code $LASTEXITCODE."
  }
} finally {
  Remove-Item -LiteralPath $ledgerPath -Force -ErrorAction SilentlyContinue
}
```

`-ProtectedProcessId` 应传入已知属于当前活动会话的 PID；脚本会保护该 PID 及其祖先链。停止计划固定为：先冻结 PID、名称和 `CreationTime`，停止 pool 根，等待 2 秒，再按深度从叶到根处理原快照中仍存活的子孙。每次停止前重新核对三元组以防 PID 复用；新 respawn 只进入 `Verification.RespawnedProcessPids`，同一批次不追杀。WorkBuddy 路径禁止 `-Force`。

命令行不可见、`RecognitionMethod=topology-inferred` 且 `Confidence=medium` 时，不能填写或猜测 pool ID。先从 dry-run 读取唯一根 PID，再使用相同双确认与临时台账门禁：

```powershell
$ledgerPath = Join-Path ([IO.Path]::GetTempPath()) (
  "agent-process-ledger-{0}.json" -f [guid]::NewGuid()
)
try {
  powershell -ExecutionPolicy Bypass `
    -File scripts/agent-team-node-cleanup.ps1 `
    -WorkBuddyPoolPid 12345 `
    -ConfirmWorkBuddyPoolNotCurrent `
    -ConfirmWorkBuddyPoolIdle `
    -MinAgeMinutes 30 -OutputPath $ledgerPath -Apply
  if ($LASTEXITCODE -ne 0) {
    throw "WorkBuddy topology pool cleanup failed with exit code $LASTEXITCODE."
  }
} finally {
  Remove-Item -LiteralPath $ledgerPath -Force -ErrorAction SilentlyContinue
}
```

```powershell
$ledgerPath = Join-Path ([IO.Path]::GetTempPath()) (
  "agent-process-ledger-{0}.json" -f [guid]::NewGuid()
)
try {
  powershell -ExecutionPolicy Bypass `
    -File scripts/agent-team-node-cleanup.ps1 `
    -IncludePattern "run-id-fragment|session-id-fragment|workspace-fragment|task-token" `
    -ExcludePattern "vite|next|storybook|mcp|gateway|tool-market|memory|monitor|cron|scheduler|queue|sse|rag|vector|extensionHost|tsserver|keep-alive" `
    -MinAgeMinutes 30 -OutputPath $ledgerPath -Apply
  if ($LASTEXITCODE -ne 0) {
    throw "Process cleanup failed with exit code $LASTEXITCODE."
  }
} finally {
  Remove-Item -LiteralPath $ledgerPath -Force -ErrorAction SilentlyContinue
}
```

通用清理路径会拒绝没有 `-IncludePattern` 或没有 `-OutputPath` 的 `-Apply`，并拒绝只用进程名或 `agent`、`agent-browser`、`playwright`、`codex` 等宽泛关键词作为 include。`-OutputPath` 是脚本内部安全门禁，不是要求用户保留报告；必须指向唯一的系统临时文件，并由 `finally` 自动删除。

只有第二道门才使用强制终止：

强制重试必须重新运行上一个完整代码块，以生成新的 `$ledgerPath` 并继续执行相同的 `try/finally`，仅在 `-Apply` 后追加 `-Force`；不要把路径改回当前工作区。

> **卡死一次性 Node CLI 例外**：仅适用于已由证据证明为同步 CPU 自旋的一次性命令，且必须启用 `-EnableStuckOneShotRecovery`；执行前必须完整阅读 [`references/stuck-one-shot-recovery.md`](references/stuck-one-shot-recovery.md)，不得凭记忆或猜测拼装命令。

5. 复核重新采样结果。
   - 确认 `Verification.RemainingCandidatePids` 为空；如果不为空，逐个解释剩余 PID。
   - 如果终端、编辑器或 MCP 运行时仍然明显变慢或噪音很大，再跑一次不带 `-OutputPath` 的 dry-run。
   - 如果已停止的 PID 重新出现，检查父级服务，不要重复盲目清理。

## 候选规则

内置脚本只有在所有安全检查通过后，才会把进程标记为 `candidate`：

- 它属于 `-ProcessName` 指定的目标进程名；
- 它不是当前 PowerShell 进程、脚本宿主进程，也不在当前父进程链上；
- 它的存活时间达到 `-MinAgeMinutes`；
- 它至少命中一个 `-IncludePattern`；
- 它没有命中任何 `-ExcludePattern`；
- 它的父进程已经不存在；
- 它没有监听 TCP 端口。
- 如果它是 `chrome.exe`、`msedge.exe` 或 `chromium.exe` 浏览器进程，还必须具备 agent browser / Playwright / profile / run / session / workspace 等多证据；普通用户浏览器默认只进入 `audit-only`。
- `candidate-stuck-one-shot` 是受 `-EnableStuckOneShotRecovery` 保护的窄范围例外：只豁免直接父 `cmd.exe` 存活这一项，其他候选门禁全部保留。
- WorkBuddy prewarm 池默认是 `needs-confirmation`，不是候选。高置信度显式池必须由唯一 ID 或 PID 选择；`topology-inferred` 中置信度池必须由精确根 PID 选择；低置信度池永久阻断。选择器、完整年龄证据、监听器观察为 `known` 且零监听、无保护链、子树无任何 WorkBuddy 保护角色，以及 `-ConfirmWorkBuddyPoolNotCurrent` / `-ConfirmWorkBuddyPoolIdle` 双确认同时满足时，池根才成为 `candidate-workbuddy-pool-explicit`；它的子孙只由根的冻结 `StopPlan` 管理，不能各自绕过父进程存活门禁。

除上述 WorkBuddy pool 决策外，其他进程都会保持为 `audit-only` 或 `excluded`。

> 执行前对照 [`references/common-mistakes.md`](references/common-mistakes.md) 逐条自检；每一条都对应历史踩坑场景，命中任意一条立即停止并回到审计步骤。

## git worktree 清洁

先用 git-worktree 的 status 区分负责人、实际检出和历史记录。受管检出在预览和 apply 中均显示 `blocked`、`managed-task`，交回原线程按 status 和交付证据走 wrap 或 finish。原来依赖 `would-remove` 判断受管任务占用的调用方须同步更新 git-worktree，逐项核实标记、阻碍和进程。暂停、其他线程和 CHECK 保留。EXTERNAL 仅表示未匹配任务登记。同一交付任务已有清理授权时沿用该范围，按 git-worktree 的「未登记旧工作树」执行 inspect-legacy 和单目录占用预览。禁止单凭预览删除、停止进程或扩大分支范围。

在主检出里运行。脚本用调用者的当前目录识别“当前会话”；人如果正站在某个 worktree 里启动脚本，那一棵会留下来。指定 `--worktree` 时只检查该检出，不连带选择同级任务。候选只来自当前仓库的 `git worktree list`，不扫全机，不删除未登记的目录。

默认 dry-run，只把 JSON 打到标准输出：

```bash
node scripts/worktree-cleanup.mjs --repo "<主检出>"
```

核对每条记录的 `layout`、`decision`、`blockers`、`stopPids` 和 `branchAction`。字段含义见 [`references/worktree-cleanup.md`](references/worktree-cleanup.md)。

显式 `--apply` 时，批量处理主检出的直接同级目录，且目录名能对上 `<仓库目录名>-<分支>` 或 detached 的 `<仓库目录名>-<分支>-pr-base`。仓库内 `.worktrees/` 与 `worktrees/` 不进这批，必须再点名一个路径：

```bash
node scripts/worktree-cleanup.mjs --repo "<主检出>" --apply
node scripts/worktree-cleanup.mjs --repo "<主检出>" --worktree "<主检出>/.worktrees/<名字>" --apply
```

每一棵单独过门禁，一棵失败或被阻断不影响下一棵：

- 不是主检出，也不是调用者当前所在的 worktree。
- 非受管检出须由主检出 HEAD 完整包含。仅本地有提交、只推过上游或仅补丁等价时，先保留检出和分支，由负责人复核交付范围。执行中提交或分支变化时停止。
- `git status --porcelain` 没有已跟踪改动，也没有未忽略的未跟踪文件。所有未经核实的忽略项均保留，包括 `node_modules` 和 `.env`。受管任务由负责人按 git-worktree 的「临时产物」小节核实和处理已登记产物，通用入口继续阻断。
- `git worktree list` 显示 `locked` 时不删。
- 进程快照失败时不删。cwd 读不到的进程不当成占用，也不据此杀进程。
- cwd 确实在这一棵里时：保护角色（IDE、编辑器、用户终端、语言服务、MCP、gateway）不杀；有监听端口的不杀；父进程还活着的不杀。这三种都会让这一棵留下。
- 只停止同时满足这些条件的进程：cwd 在这一棵里，父进程已死或在非 Windows 上已被 init 收养，无监听，不是保护角色，也不在当前清理进程链上。停止后再次采样仍有占用，就留下目录。
- 删除目录只用 `git worktree remove`，不传 `--force`，不执行 `git worktree prune`。remove 被拒绝就留下这一棵并写入 `error`。
- 目录删掉之后才处理本地分支。detached 的 `-pr-base` 没有分支要处理。相对 upstream 没有独有提交时用 `git branch -d`。没有 upstream、仍有未推送提交，或 `-d` 被拒绝，就改名为 `leftover/<原名>-<短sha>`。不删除远程分支，也不改 `main`、`master` 和主检出当前分支。

禁止参数是 `--force` 和 `--prune`。脚本发现这两个参数会直接退出，不会去列 worktree。

## 完成条件

- 文件任务核对返回码、实际目录及保留原因。以下检查只适用于对应的进程或工作树任务。

- 目标 PID 已停止，且 `Verification.RemainingCandidatePids` 为空；未停止的 PID 已逐个说明阻断原因。
- dry-run、清理和恢复流程均未在当前工作区、仓库或 skill 目录生成 `agent-process-ledger*.json`、报告或其他产物。
- 临时 `-OutputPath` 位于操作系统临时目录，并已在同一段 `finally` 中删除。
- 清理决策来自脚本输出和 Windows 进程证据，不依赖具体 AI 模型、外部模型 CLI 或模型生成的报告。
- 受保护的长期服务、用户浏览器、编辑器和开发服务器未被误停。
- WorkBuddy Apply 只影响唯一选中池的冻结子树；核心进程、其他池、UI / renderer、外部 agent-browser、bash 和 PID 复用实例均未进入停止结果，respawn 已单独报告。
- worktree `--apply` 只删除报告里 `directoryRemoved: true` 的路径。`decision` 为 `blocked` 或 `keep` 的路径还在。远程分支还在。临时进程快照不留在仓库里。

## 资源索引

| 路径                                    | 用途                                            |
| :-------------------------------------- | :---------------------------------------------- |
| `scripts/agent-team-node-cleanup.ps1`   | Windows PowerShell 审计与门禁清理脚本。         |
| `scripts/worktree-cleanup.mjs`          | Linux 与 Windows 共用的 git worktree 清洁入口。 |
| `scripts/worktree-plan.mjs`             | 布局、占用和分支动作的纯判断。不删目录。        |
| `scripts/process-snapshot.mjs`          | 读取 Linux `/proc` 或调用 Windows 快照脚本。    |
| `scripts/read-process-snapshot.ps1`     | Windows 进程快照。只由 worktree 入口调用。      |
| `references/worktree-cleanup.md`        | worktree dry-run / apply 的字段和门禁。         |
| `scripts/lib/`                          | 入口按固定顺序加载的私有实现模块。              |
| `references/dry-run-field-reference.md` | dry-run 输出字段字典与 `Summary` 兼容字段说明。 |
| `references/stuck-one-shot-recovery.md` | 卡死一次性 Node CLI 受限恢复的完整命令与门禁。  |
| `references/common-mistakes.md`         | 常见错误做法与修正方式对照表。                  |
