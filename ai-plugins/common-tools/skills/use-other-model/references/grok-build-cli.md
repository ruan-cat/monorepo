# 外部委托 Grok Build CLI

主代理在独立进程中启动 `grok`，发送任务包，接收会话事件和候选结果，再用本地文件及测试独立验收。任何能启动进程和读取输出的宿主都能发起调用。单次任务优先用无头模式，持续追问或控制同一会话时用 Agent Client Protocol（ACP）。

CLI 入口固定为 `grok`。遇到缺失、版本或认证错误时回报具体阻塞，避免自动改用旧版 Cursor CLI、桌面应用或其他计费来源。

## 后台启动

无头模式和 ACP 都由当前宿主直接启动 `grok`，从标准输出读取进度，并单独保留标准错误。Windows 上用 Node.js 启动子进程时设置 `windowsHide: true`。需要用 PowerShell `Start-Process` 启动时，传入 `-WindowStyle Hidden` 并重定向标准输出和标准错误。 [Node.js 子进程选项](https://nodejs.org/api/child_process.html#child_processspawncommand-args-options)

桌面操作只在用户明确要求可见界面时使用，优先复用已有的 Grok Build 窗口。

## 启动与账户自检

官方安装器会把 `grok` 加到 PATH。在项目目录运行 `grok` 进入交互终端，也可以直接用以下命令自检。

```text
grok --version
grok whoami
grok usage
grok models
```

启动 Grok Build 前必须先运行 `grok usage` 或 `grok usage --json`，确认仍有可用额度。额度用尽、命令失败或无法确认剩余额度时，不启动并说明原因；不自动开启付费，也不改用其他计费来源。主代理需要解析账户状态时，再用 `grok whoami --format json` 核对认证状态、实际账户和模型。需要重新登录时用 `grok login`，在浏览器完成授权。记录认证结果即可，避免保存凭据或账户详情。

`grok usage --json` 查询账户额度，例如已用百分比。单次执行的 token 取自该会话的结果或用量事件。两种指标来自不同层级，账户池同时有其他任务时，额度变化涵盖并行用量。

### Windows 命令找不到 `grok`

先启动新的 PowerShell，再用 `Get-Command grok` 检查命令是否可见。若普通 PowerShell 能找到 `grok`，VS Code 集成终端却找不到，先保存工作并完全退出 VS Code，再从开始菜单重新打开工作区。安装前启动的编辑器可能把旧 PATH 传给新终端标签。 [VS Code 的进程环境继承说明](https://code.visualstudio.com/docs/configure/command-line#_isolating-vs-code-instances)

要继续使用当前窗口，可以临时补齐官方默认安装目录，再直接运行 `grok`。

```powershell
if (-not (Get-Command grok -ErrorAction SilentlyContinue)) {
    $grokBin = Join-Path $env:USERPROFILE '.grok\bin'
    if (Test-Path -LiteralPath (Join-Path $grokBin 'grok.exe') -PathType Leaf) {
        $env:Path += ";$grokBin"
    }
}
grok --version
```

新会话也找不到命令时，按 [官方 Windows 安装说明](https://docs.grok.com/build/overview#install) 核查安装和用户 PATH。

## 单次委托

使用 [任务封包](context-packet-template.md) 冻结工作目录、读写范围、预期产物和测试命令。确认额度可用后，默认传入 `--model 'grok-4.7[fast=true]' --effort xhigh`，启动前用 `grok models` 核对账户目录是否仍提供 `grok-4.7`。用户指定模型或档位时按请求传参。

在任务工作目录运行 `grok inspect --json`，记录发现的项目指令、插件和 MCP。临时工作区也可能继承本机配置。封包写清哪些基线已经完整提供、哪些文件确实需要再读。没有 CodeGraph 索引、也无需 MCP 的任务，可以在封包和 `--rules` 中明确跳过工具搜索，并用 `--deny MCPTool` 落实权限边界。只有需要的工具才加入 `--tools`。`dontAsk` 配合按路径授权，适合无人值守调用；事件中的权限回显与请求不一致时，保留两份证据并核对实际工具结果。

给任务封包写明墙钟时间和轮次上限，涵盖定位、工具调用及最终回报。对于下面这种基线已全文提供、仅需更新一个已有文件的任务，可以从 **12 轮、4 分钟**起步，再根据任务调整。墙钟超时由主代理控制；`--max-turns` 只限制 Grok 的轮次。

```powershell
$grokArgs = @(
    '--cwd', $workDir, '--model', 'grok-4.7[fast=true]', '--effort', 'xhigh', '--max-turns', '12',
    '--permission-mode', 'dontAsk', '--no-plan', '--no-subagents', '--no-memory', '--disable-web-search',
    '--tools', 'write', '--allow', "Write($targetFile)", '--deny', 'MCPTool',
    '--rules', '封包已提供目标文件的完整基线。直接使用获准的 write 工具；跳过工具搜索和 MCP；写入后按封包返回。',
    '--prompt-file', $promptFile, '--output-format', 'stream-json'
)
grok @grokArgs
```

`workDir`、`targetFile` 和 `promptFile` 取自冻结的任务封包。确实需要读文件时，按实际范围加入 `read` 和对应的 `Read(<path>)`。权限拒绝时先核对工具名和路径，避免用全量授权覆盖问题。

独立保存启动参数、stdout、stderr 和退出状态。`stream-json` 检查最终 `result`，使用 `streaming-json` 时检查最终 `end` 和停止原因。只有原进程正常退出、结果事件正常结束，并且变更集合和独立测试都符合验收条件，才报告单次委托通过。遇到 `max turns reached` 或超时，先检查是否已落盘并保留原退出状态；需要只读收尾时，在同一工作目录明确传入 `--resume <session-id>`，把续跑回执单独记录。 [验证证据](evidence-verification.md)

## 双向会话

启动 `grok agent stdio`，通过标准输入和标准输出交换逐行 JSON-RPC。上游工具用 `initialize` 协商能力；当返回的认证方式包含 `cached_token` 时，可用 `authenticate` 复用本机 CLI 登录。用 `session/new` 提交工作目录，保存返回的 `sessionId`。

从 `session/new` 的 `configOptions` 核对 `model` 和 `reasoning_effort`，用 `session/set_config_option` 设置 `grok-4.7[fast=true]` 和 `xhigh` 并确认回读。用 `session/prompt` 发送任务和后续消息。从 `session/update` 接收文本与工具进度，从请求的最终返回取得 `stopReason`。客户端只声明实际提供的能力；收到 `session/request_permission` 时，按冻结的权限边界回应。主代理仍按同一份任务包验收本地 diff 与测试结果。

[Grok Build 无头模式与 ACP 文档](https://docs.grok.com/build/cli/headless-scripting)
