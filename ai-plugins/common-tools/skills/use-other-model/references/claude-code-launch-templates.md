# Claude Code 启动模板

本文件提供方案 B 的标准启动模板。技能正文自包含，运行时不读取 common 仓库的任何笔记。

## 核实依据

以下参数已在 **2026-11-28** 通过本机 `claude --help`、`claude -p --help` 以及喜鹊实测核实可用：

- `-p, --print`
- `--permission-mode`（`bypassPermissions`）
- `--output-format`（`json`）
- `--setting-sources`（`local`）
- `--bare`
- `--strict-mcp-config`
- `--disallowedTools`（`WebSearch`）
- `--append-system-prompt`（通用套和批量套都要带；兼容回退示例也使用）

版本依据分两句写，不要混为一句：

- Windows（PowerShell）段：本机 stable 版本 **Claude Code 2.1.326**，依据见本技能设计记忆 2026-11-28 条。
- 云上（Bash）段：在 `dshsvc` 最小 PATH 下 `/usr/local/bin/claude` 的版本是 **2.1.332 (Claude Code)**，退出码 `0`，见云上 2026-11-28 安装日志（use-vps 技能）。

两边版本不同是安装通道不同所致，均属合规。

## 选择哪一套

- **通用套**：任务需要仓库里的 `CLAUDE.md` / `AGENTS.md` 时用。
- **批量瘦启动套**：任务包写明「批量小任务」或「瘦启动」时用。

批量套不是所有方案 B 的默认，不得把 `--bare` 写成通用套的参数。只有批量套带 `--bare --strict-mcp-config --disallowedTools WebSearch`；两套都带 `--setting-sources local` 和 `--permission-mode bypassPermissions`。

## 密钥与环境变量

启动前确认来源。不得输出密钥、记录完整环境或回退到旧网关。

- 本机交互会话：对已授权的喜鹊任务默认读取进程 `MAGPIE_KEY`。Windows 未继承时，用 `$env:MAGPIE_KEY = [Environment]::GetEnvironmentVariable("MAGPIE_KEY", "User")` 仅注入当次进程。仍缺失时询问用户配置位置，用户拒绝则停止。不要把密钥放进参数、任务包或日志。
- 云上 `dshsvc`：没有本地提问框，走 QQ 私聊交互。出站用 `printf '%s\n' '文本' | sudo -n /usr/local/sbin/dsh-admin-dm` 私聊管理员（收件人固定管理员，不发群、不接收调用方传入 QQ 号），发出后记下当时的秒级时间戳；入站用 `sudo -n /usr/local/sbin/dsh-admin-key-read <unix-seconds-cutoff>` 有限轮询读回（默认 5 分钟，可配；超时即停、再发一条超时通知，不重试）。读回按 SnowLuma `messages` 表过滤 `is_group=0 AND session_id=1219043956 AND private_direction=0 AND timestamp > 发问时刻`，按 `sequence` 取最新一条；`private_direction=0` 才是用户发来的回复，`=1` 是机器人发出的出站问题，不能当 key。读回的 key 只注入当次 `claude -p` 进程，用完即弃，不落盘、不回显完整 key、不读 `/etc/dsh-magpie.env`。脚本与 SOP 见 use-vps 技能的 dsh-admin-key-read 模板。用户没有回复就停止并写明阻塞，不回退旧网关。

`ANTHROPIC_BASE_URL` 只写源站 `https://magpie.ruan-cat.com`，客户端自己补 `/v1`，不要带路径后缀。

把 `MAGPIE_KEY` 同时赋给 `ANTHROPIC_API_KEY` 和 `ANTHROPIC_AUTH_TOKEN`。四个模型变量全部设为 `group/super`，不留一个仍指向别的模型 id。

## Bash 模板：通用套

云上 `dshsvc` 最小 PATH；`MAGPIE_KEY` 来自上面的 QQ 私聊交互读回。

```bash
#!/usr/bin/env bash
set -euo pipefail

unset CLAUDECODE

# 云上 dshsvc 最小 PATH
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
CLAUDE_BIN=/usr/local/bin/claude

WORKDIR="/absolute/path/to/repo"
TASK_DIR="${TASK_DIR:?Set TASK_DIR to the dir returned by artifact-marker create}"
CONTEXT_PACKET="$TASK_DIR/context-packet.md"
RESULT_JSON="$TASK_DIR/result.json"
EXECUTION_LOG="$TASK_DIR/execution-log.md"

[ -f "$TASK_DIR/.lifecycle.json" ] || { printf "%s\n" "Create the task directory with artifact-marker first" >&2; exit 1; }
cd "$WORKDIR"

# 密钥只来自本次 QQ 私聊读回，只注入当次进程：不落盘、不读 /etc/dsh-magpie.env
ASK_TS="$(date +%s)"
printf '%s\n' '请回复 Magpie key：' | sudo -n /usr/local/sbin/dsh-admin-dm
# 有限轮询（默认 5 分钟，超时即停），细节见 use-vps 的 dsh-admin-key-read 模板
MAGPIE_KEY="$(sudo -n /usr/local/sbin/dsh-admin-key-read "$ASK_TS")"
[ -n "$MAGPIE_KEY" ] || { echo "未取得本次 Magpie key，停止" >&2; exit 1; }

export ANTHROPIC_API_KEY="$MAGPIE_KEY"
export ANTHROPIC_AUTH_TOKEN="$MAGPIE_KEY"
export ANTHROPIC_BASE_URL="https://magpie.ruan-cat.com"
export ANTHROPIC_MODEL="group/super"
export ANTHROPIC_DEFAULT_OPUS_MODEL="group/super"
export ANTHROPIC_DEFAULT_SONNET_MODEL="group/super"
export ANTHROPIC_DEFAULT_HAIKU_MODEL="group/super"
UNATTENDED_PROMPT="读完任务包后，立刻执行其中的命令，并把结果写入指定文件。做完就退出。不要停下来等下一步指示。"

# 独立进程组启动，结束时只向这个组发信号
setsid "$CLAUDE_BIN" -p \
  --setting-sources local \
  --permission-mode bypassPermissions \
  --output-format json \
  --model "group/super" \
  --append-system-prompt "$UNATTENDED_PROMPT" \
  "执行任务包 '$CONTEXT_PACKET' 中的命令。把过程写入 '$EXECUTION_LOG'。完成后退出。" \
  > "$RESULT_JSON" 2> "$TASK_DIR/stderr.tmp" &
CLAUDE_PID=$!

cleanup() {
  kill -TERM -- "-$CLAUDE_PID" 2>/dev/null || true
  sleep 1
  kill -KILL -- "-$CLAUDE_PID" 2>/dev/null || true
  # 杀完再采样这个 PID，还在就写入 execution log
  if kill -0 "$CLAUDE_PID" 2>/dev/null; then
    echo "PID $CLAUDE_PID 清理后仍存活" >> "$EXECUTION_LOG"
  fi
  unset MAGPIE_KEY ANTHROPIC_API_KEY ANTHROPIC_AUTH_TOKEN
}
trap cleanup EXIT

wait "$CLAUDE_PID"
```

## Bash 模板：批量瘦启动套

环境变量注入与进程清理同通用套，只有启动参数不同；`--bare --strict-mcp-config --disallowedTools WebSearch` 只属于这一套。

```bash
#!/usr/bin/env bash
set -euo pipefail

unset CLAUDECODE

export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
CLAUDE_BIN=/usr/local/bin/claude

WORKDIR="/absolute/path/to/repo"
TASK_DIR="${TASK_DIR:?Set TASK_DIR to the dir returned by artifact-marker create}"
CONTEXT_PACKET="$TASK_DIR/context-packet.md"
RESULT_JSON="$TASK_DIR/result.json"
EXECUTION_LOG="$TASK_DIR/execution-log.md"

[ -f "$TASK_DIR/.lifecycle.json" ] || { printf "%s\n" "Create the task directory with artifact-marker first" >&2; exit 1; }
cd "$WORKDIR"

ASK_TS="$(date +%s)"
printf '%s\n' '请回复 Magpie key：' | sudo -n /usr/local/sbin/dsh-admin-dm
MAGPIE_KEY="$(sudo -n /usr/local/sbin/dsh-admin-key-read "$ASK_TS")"
[ -n "$MAGPIE_KEY" ] || { echo "未取得本次 Magpie key，停止" >&2; exit 1; }

export ANTHROPIC_API_KEY="$MAGPIE_KEY"
export ANTHROPIC_AUTH_TOKEN="$MAGPIE_KEY"
export ANTHROPIC_BASE_URL="https://magpie.ruan-cat.com"
export ANTHROPIC_MODEL="group/super"
export ANTHROPIC_DEFAULT_OPUS_MODEL="group/super"
export ANTHROPIC_DEFAULT_SONNET_MODEL="group/super"
export ANTHROPIC_DEFAULT_HAIKU_MODEL="group/super"
UNATTENDED_PROMPT="读完任务包后，立刻执行其中的命令，并把结果写入指定文件。做完就退出。不要停下来等下一步指示。"

setsid "$CLAUDE_BIN" -p \
  --setting-sources local \
  --bare \
  --strict-mcp-config \
  --permission-mode bypassPermissions \
  --disallowedTools WebSearch \
  --output-format json \
  --model "group/super" \
  --append-system-prompt "$UNATTENDED_PROMPT" \
  "执行任务包 '$CONTEXT_PACKET' 中的命令。把过程写入 '$EXECUTION_LOG'。完成后退出。" \
  > "$RESULT_JSON" 2> "$TASK_DIR/stderr.tmp" &
CLAUDE_PID=$!

cleanup() {
  kill -TERM -- "-$CLAUDE_PID" 2>/dev/null || true
  sleep 1
  kill -KILL -- "-$CLAUDE_PID" 2>/dev/null || true
  if kill -0 "$CLAUDE_PID" 2>/dev/null; then
    echo "PID $CLAUDE_PID 清理后仍存活" >> "$EXECUTION_LOG"
  fi
  unset MAGPIE_KEY ANTHROPIC_API_KEY ANTHROPIC_AUTH_TOKEN
}
trap cleanup EXIT

wait "$CLAUDE_PID"
```

## Windows 无可见控制台

`claude.exe` 是 Windows 控制台子系统程序。方案 B 的 PowerShell 经常跑在没有自己控制台的宿主里。不带 `-WindowStyle Hidden` 的 `Start-Process` 把 stdout 重定向到文件时，每个进程新开一扇可见控制台。输出已经进文件，所以窗口是空的、黑的。开几个进程就有几扇。

两套 PowerShell 模板都必须带 `-WindowStyle Hidden`。它只隐藏窗口，不改变参数、stdout 文件、退出码和 `taskkill /PID /T`。不要删掉这个参数，也不要为了藏窗口改成 `ProcessStartInfo` 或自己拼引号。

验收脚本是 `scripts/smoke-claude-no-window.ps1`。静态检查两处 `Start-Process` 都有 `Hidden`；本机有 `claude` 时，再实测 `--version` 的新增可见控制台数量为 0。

交互式 lead 不使用下面两套后台模板。可见窗口、无 `-p`、喜鹊旗舰档的规则在 `SKILL.md` 的「交互式 Claude 队伍」。下面模板继续服务 `claude -p`，`Hidden` 保持不变。

## PowerShell 模板：通用套

本机先按「密钥与环境变量」读取 `MAGPIE_KEY`，仅缺失时询问配置位置，绝不写字面量。

```powershell
$ErrorActionPreference = "Stop"

Remove-Item Env:CLAUDECODE -ErrorAction SilentlyContinue

$workdir = "<repo-root>"
if (!$env:TASK_DIR) { throw "Set TASK_DIR to the dir returned by artifact-marker create" }
$taskDir = $env:TASK_DIR
$contextPacket = Join-Path $taskDir "context-packet.md"
$resultJson = Join-Path $taskDir "result.json"
$executionLog = Join-Path $taskDir "execution-log.md"
$stdoutTmp = Join-Path $taskDir "stdout.tmp"
$stderrTmp = Join-Path $taskDir "stderr.tmp"

if (!(Test-Path -LiteralPath (Join-Path $taskDir ".lifecycle.json") -PathType Leaf)) {
  throw "Create the task directory with artifact-marker first"
}
Set-Location $workdir

if (-not $env:MAGPIE_KEY) { throw "未取得本次 Magpie key，停止" }
$env:ANTHROPIC_API_KEY = $env:MAGPIE_KEY
$env:ANTHROPIC_AUTH_TOKEN = $env:MAGPIE_KEY
$env:ANTHROPIC_BASE_URL = "https://magpie.ruan-cat.com"
$env:ANTHROPIC_MODEL = "group/super"
$env:ANTHROPIC_DEFAULT_OPUS_MODEL = "group/super"
$env:ANTHROPIC_DEFAULT_SONNET_MODEL = "group/super"
$env:ANTHROPIC_DEFAULT_HAIKU_MODEL = "group/super"

# PowerShell 禁止 --setting-sources ""：空串会被吃掉，下一个参数会被当成 source
# 等价命令行：claude -p --setting-sources local --permission-mode bypassPermissions --output-format json --model "group/super" --append-system-prompt "<硬约束>" "<任务>"
$unattendedPrompt = "读完任务包后，立刻执行其中的命令，并把结果写入指定文件。做完就退出。不要停下来等下一步指示。"
$taskPrompt = "执行任务包 $contextPacket 中的命令。把过程写入 $executionLog。完成后退出。"
$claudeArgs = @(
  "-p",
  "--setting-sources", "local",
  "--permission-mode", "bypassPermissions",
  "--output-format", "json",
  "--model", "group/super",
  "--append-system-prompt", $unattendedPrompt,
  $taskPrompt
)

$proc = Start-Process -FilePath "claude" -ArgumentList $claudeArgs -PassThru -WindowStyle Hidden `
  -WorkingDirectory $workdir -RedirectStandardOutput $stdoutTmp -RedirectStandardError $stderrTmp
try {
  if (-not $proc.WaitForExit(120000)) { throw "claude 超时" }
  $proc.WaitForExit()
  if ($proc.ExitCode -ne 0) { throw "claude 退出码 $($proc.ExitCode)" }
  # stdout 可能是 UTF-16：先看 BOM 再解析
  $bytes = [System.IO.File]::ReadAllBytes($stdoutTmp)
  if ($bytes.Length -ge 2 -and $bytes[0] -eq 0xFF -and $bytes[1] -eq 0xFE) {
    $text = [System.Text.Encoding]::Unicode.GetString($bytes, 2, $bytes.Length - 2)
  } elseif ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
    $text = [System.Text.Encoding]::UTF8.GetString($bytes, 3, $bytes.Length - 3)
  } else {
    $text = [System.Text.Encoding]::UTF8.GetString($bytes)
  }
  $result = $text | ConvertFrom-Json
  if ($result.is_error) { throw "claude 返回 is_error=true" }
  Copy-Item -Path $stdoutTmp -Destination $resultJson -Force
} finally {
  # 只结束这一棵进程树，不按名字扫全机
  if (-not $proc.HasExited) {
    taskkill /PID $proc.Id /T | Out-Null
  }
  try { $still = Get-Process -Id $proc.Id -ErrorAction Stop } catch { $still = $null }
  if ($still) { Add-Content -Path $executionLog -Value "PID $($proc.Id) 清理后仍存活" }
  Remove-Item Env:ANTHROPIC_API_KEY, Env:ANTHROPIC_AUTH_TOKEN, Env:MAGPIE_KEY -ErrorAction SilentlyContinue
}
```

## PowerShell 模板：批量瘦启动套

环境变量注入、stdout 解码与进程清理同通用套，只有参数不同。

```powershell
$ErrorActionPreference = "Stop"

Remove-Item Env:CLAUDECODE -ErrorAction SilentlyContinue

$workdir = "<repo-root>"
if (!$env:TASK_DIR) { throw "Set TASK_DIR to the dir returned by artifact-marker create" }
$taskDir = $env:TASK_DIR
$contextPacket = Join-Path $taskDir "context-packet.md"
$resultJson = Join-Path $taskDir "result.json"
$executionLog = Join-Path $taskDir "execution-log.md"
$stdoutTmp = Join-Path $taskDir "stdout.tmp"
$stderrTmp = Join-Path $taskDir "stderr.tmp"

if (!(Test-Path -LiteralPath (Join-Path $taskDir ".lifecycle.json") -PathType Leaf)) {
  throw "Create the task directory with artifact-marker first"
}
Set-Location $workdir

if (-not $env:MAGPIE_KEY) { throw "未取得本次 Magpie key，停止" }
$env:ANTHROPIC_API_KEY = $env:MAGPIE_KEY
$env:ANTHROPIC_AUTH_TOKEN = $env:MAGPIE_KEY
$env:ANTHROPIC_BASE_URL = "https://magpie.ruan-cat.com"
$env:ANTHROPIC_MODEL = "group/super"
$env:ANTHROPIC_DEFAULT_OPUS_MODEL = "group/super"
$env:ANTHROPIC_DEFAULT_SONNET_MODEL = "group/super"
$env:ANTHROPIC_DEFAULT_HAIKU_MODEL = "group/super"

# PowerShell 禁止 --setting-sources ""
# 等价命令行：claude -p --setting-sources local --bare --strict-mcp-config --permission-mode bypassPermissions --disallowedTools WebSearch --output-format json --model "group/super" --append-system-prompt "<硬约束>" "<任务>"
$unattendedPrompt = "读完任务包后，立刻执行其中的命令，并把结果写入指定文件。做完就退出。不要停下来等下一步指示。"
$taskPrompt = "执行任务包 $contextPacket 中的命令。把过程写入 $executionLog。完成后退出。"
$claudeArgs = @(
  "-p",
  "--setting-sources", "local",
  "--bare",
  "--strict-mcp-config",
  "--permission-mode", "bypassPermissions",
  "--disallowedTools", "WebSearch",
  "--output-format", "json",
  "--model", "group/super",
  "--append-system-prompt", $unattendedPrompt,
  $taskPrompt
)

$proc = Start-Process -FilePath "claude" -ArgumentList $claudeArgs -PassThru -WindowStyle Hidden `
  -WorkingDirectory $workdir -RedirectStandardOutput $stdoutTmp -RedirectStandardError $stderrTmp
try {
  if (-not $proc.WaitForExit(120000)) { throw "claude 超时" }
  $proc.WaitForExit()
  if ($proc.ExitCode -ne 0) { throw "claude 退出码 $($proc.ExitCode)" }
  # stdout 可能是 UTF-16：先看 BOM 再解析
  $bytes = [System.IO.File]::ReadAllBytes($stdoutTmp)
  if ($bytes.Length -ge 2 -and $bytes[0] -eq 0xFF -and $bytes[1] -eq 0xFE) {
    $text = [System.Text.Encoding]::Unicode.GetString($bytes, 2, $bytes.Length - 2)
  } elseif ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
    $text = [System.Text.Encoding]::UTF8.GetString($bytes, 3, $bytes.Length - 3)
  } else {
    $text = [System.Text.Encoding]::UTF8.GetString($bytes)
  }
  $result = $text | ConvertFrom-Json
  if ($result.is_error) { throw "claude 返回 is_error=true" }
  Copy-Item -Path $stdoutTmp -Destination $resultJson -Force
} finally {
  if (-not $proc.HasExited) {
    taskkill /PID $proc.Id /T | Out-Null
  }
  try { $still = Get-Process -Id $proc.Id -ErrorAction Stop } catch { $still = $null }
  if ($still) { Add-Content -Path $executionLog -Value "PID $($proc.Id) 清理后仍存活" }
  Remove-Item Env:ANTHROPIC_API_KEY, Env:ANTHROPIC_AUTH_TOKEN, Env:MAGPIE_KEY -ErrorAction SilentlyContinue
}
```

## PowerShell stdout 编码

PowerShell 的 `>` 重定向可能把 JSON 写成 UTF-16。解析前先看 BOM：`FF FE` 按 UTF-16LE，`EF BB BF` 按 UTF-8，其它按 UTF-8。上面模板已按这个顺序解码。

## 完成判据

退出码 0 且 JSON 里 `is_error` 为 false 才算成功。stderr 上单独出现的 `unrecognized_model`、`query_source=sdk` 不算失败，不要因为这两行就判任务失败或中断。

## 进程清理

两套模板都记下本次 `claude` 的 PID，并在成功、失败、超时和主代理中断的 `finally` 里只结束这棵进程树：

- Windows 用 `Start-Process -WindowStyle Hidden -PassThru`，结束时 `taskkill /PID <pid> /T`。不带 `Hidden` 时，无控制台宿主会为每个 `claude.exe` 弹出一扇空黑窗。
- Linux 用独立进程组启动，结束时只向该进程组发终止信号。
- 杀完再采样这个 PID，还在就写入 execution log。不得扩大成全机清理，禁止按 `node.exe`、`claude.exe` 或 `claude` 的名字扫全机；`cleanup-agent-resources` 只作为用户事后点名的审计工具，不接进默认收尾。

## 无人值守系统提示模板

把下面内容写入 `unattended-system-prompt.txt`:

```plain
你是 unattended coding agent，不是普通问答助手。

硬约束:
1. 不要反问，除非任务封包本身存在直接冲突。
2. 读完任务包后，立刻执行其中的命令，并把结果写入指定文件。做完就退出。不要停下来等下一步指示。
3. 先读任务封包指定的文件，再修改代码，再运行命令，再做验证。
4. 需要浏览器验收的前端任务必须执行页面访问、视觉检查和至少一个核心交互。
5. 必须把实际执行过程、运行命令、验证结果、浏览器观察写入 execution log。
6. 如果任务无法完成，输出失败原因和停留位置，不要伪装成“基本完成”。
7. 完成后立即退出。
```

## 主代理侧超时建议

| 场景             | 建议超时   |
| ---------------- | ---------- |
| 启动 smoke check | 120000 ms  |
| 中等任务         | 900000 ms  |
| 复杂任务         | 1800000 ms |
| 复杂前端任务     | 2100000 ms |

## 兼容回退

只有在确认当前环境 **不支持** `--permission-mode` 时，才考虑回退到兼容命令。

回退前必须：

1. 运行 `claude --help`
2. 记录为什么不能用 `--permission-mode bypassPermissions`
3. 确认运行环境是受控的

兼容回退示例：

```bash
claude -p \
  --dangerously-skip-permissions \
  --tools default \
  --output-format json \
  --append-system-prompt "<硬约束系统提示>" \
  "<主提示>"
```

这个回退写法不是默认值。
