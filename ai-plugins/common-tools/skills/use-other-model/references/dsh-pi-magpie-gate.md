# dsh 与 pi 的喜鹊硬门

用户当次点名 `dsh`、`deepseek-harness`、`dsh --profile headless`、`pi`、`pi -p` 或 `pi --print` 时才读本文件。没有点名就回到方案 B，不要用本文件改道。

密钥只进入当次进程环境。不写进仓库，不写进证据正文，不回显。桌面模型页里保存的密钥不要当成 headless 已可用。出厂 headless 不读那份凭据库。

此处仅覆盖 CLI，不要为 CLI 新增启动脚本。明确指定 Pi SDK 的纯文本批次另见 [快速委托](pi-batch.md)。下面的旗标和配置是官方 CLI 加上一次验收过的地址。不要换成别的 magpie 产品或本机反代端口。

## 先选 shell

看这次真正启动 CLI 的 shell。下面每一维都用那一套，不要只改赋值、后面仍抄另一种 shell。旗标、源站、模型 id、补丁 YAML、pi 的模型 JSON 两边相同。

| 维             | PowerShell                             | bash                                 |
| -------------- | -------------------------------------- | ------------------------------------ |
| 场合           | Windows 本机 PowerShell                | 云端 Linux，或当前 shell 已经是 bash |
| 赋值           | `$env:NAME = "value"`                  | `export NAME="value"`                |
| 找命令         | `Get-Command dsh`, `pi`, `claude`      | `command -v dsh` 等                  |
| 临时目录       | `$env:TEMP`                            | `${TMPDIR:-/tmp}`                    |
| 用户主目录     | `$env:USERPROFILE`                     | `$HOME`                              |
| dsh 默认家目录 | `Join-Path $env:USERPROFILE .dsh`      | `$HOME/.dsh`                         |
| pi 默认目录    | `Join-Path $env:USERPROFILE .pi/agent` | `$HOME/.pi/agent`                    |
| 传参           | 参数数组，`& claude @args`             | 反斜杠续行                           |
| 停本次进程树   | `taskkill /PID <pid> /T`               | 只向本次进程组发信号                 |
| 读重定向 JSON  | 先看 BOM，`FF FE` 按 UTF-16LE          | 按 UTF-8                             |

Windows 任务不要写成 `export`。云端 Linux 任务不要写成 `$env:`。当前 shell 已经是 bash 时，即使人坐在 Windows 前，也用 bash 这一列。聊天里贴出的赋值不会进正在跑的 shell，要在启动 CLI 的那个会话里再设一次。

`--setting-sources` 后面不要传空字符串。补丁和 pi 的模型文件放在当次临时目录，或已忽略的 `.use-other-model/task-...`。不要提交。不要在 Windows 上写死 `/tmp`，不要在 Linux 上写死 `$env:TEMP`。

## 2026-12-08 验收

只在 Linux、Node.js `v22.23.5` 上跑过请求。模型目录来自 `GET https://magpie.ruan-cat.com/v1/models`，HTTP 200。MiniMax Flash 对应的 id 是 `auto/minimax-m3.1-flash`。提示词都是要求只回复 `ok`。Windows 桌面实机没有复测；下面的 PowerShell 是同一套旗标的写法，不是第二条验收记录。

| CLI         | 版本         | 结果                                                                                                                     |
| ----------- | ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Claude Code | `2.1.337`    | 退出码 0，JSON `result` 为 `ok`，`modelUsage` 含 `auto/minimax-m3.1-flash`。stderr 有 `unrecognized_model`，请求仍然成功 |
| pi          | `1.8.0`      | 地址不带 `/v1` 时退出码 0，stdout 为 `ok`，stderr 为空。地址写成带 `/v1` 时退出码 1，HTTP 404                            |
| dsh         | `0.2.2-rc.5` | 退出码 0，stdout 为 `ok`，stderr 为空。包声明 `engines.node >=24.9.0`，这次在 `v22.23.5` 上仍跑完                        |

这三台都走 Anthropic Messages。源站都是 `https://magpie.ruan-cat.com`，不要自行再加 `/v1`。pi 和 dsh 的客户端会自己补 `/v1/messages`。

npm 上的 `0.2.2-rc.5` 没有导出 `@deepseek-ai/dsh-llm-pi-ai/provider`。用这个子路径会在启动时导入失败。配置写在已有的 `llm-pi-ai` 行的 `providers` 上。

## Claude Code

沿用方案 B 的环境变量。四个模型变量和 `--model` 一起写成渠道 id。源站不带路径后缀。密钥从当次的 `MAGPIE_KEY` 读，不写字面量。

PowerShell：

```powershell
if (-not $env:MAGPIE_KEY) { throw "未取得本次 Magpie key，停止" }
$env:ANTHROPIC_API_KEY = $env:MAGPIE_KEY
$env:ANTHROPIC_AUTH_TOKEN = $env:MAGPIE_KEY
$env:ANTHROPIC_BASE_URL = "https://magpie.ruan-cat.com"
$env:ANTHROPIC_MODEL = "auto/minimax-m3.1-flash"
$env:ANTHROPIC_DEFAULT_OPUS_MODEL = "auto/minimax-m3.1-flash"
$env:ANTHROPIC_DEFAULT_SONNET_MODEL = "auto/minimax-m3.1-flash"
$env:ANTHROPIC_DEFAULT_HAIKU_MODEL = "auto/minimax-m3.1-flash"
$claudeArgs = @(
  "-p",
  "--setting-sources", "local",
  "--permission-mode", "bypassPermissions",
  "--output-format", "json",
  "--bare",
  "--model", "auto/minimax-m3.1-flash",
  "Reply with exactly the single word ok."
)
& claude @claudeArgs
```

上面是前台冒烟，不是方案 B 后台模板。后台启动抄 `claude-code-launch-templates.md`，Windows 的 `Start-Process` 必须带 `-WindowStyle Hidden`。

bash：

```sh
export ANTHROPIC_API_KEY="$MAGPIE_KEY"
export ANTHROPIC_AUTH_TOKEN="$MAGPIE_KEY"
export ANTHROPIC_BASE_URL="https://magpie.ruan-cat.com"
export ANTHROPIC_MODEL="auto/minimax-m3.1-flash"
export ANTHROPIC_DEFAULT_OPUS_MODEL="auto/minimax-m3.1-flash"
export ANTHROPIC_DEFAULT_SONNET_MODEL="auto/minimax-m3.1-flash"
export ANTHROPIC_DEFAULT_HAIKU_MODEL="auto/minimax-m3.1-flash"
claude -p \
  --setting-sources local \
  --permission-mode bypassPermissions \
  --output-format json \
  --bare \
  --model "auto/minimax-m3.1-flash" \
  "Reply with exactly the single word ok."
```

用户没点 MiniMax Flash 时，方案 B 的默认模型仍是 `group/super`。stderr 里的 `unrecognized_model` 单独出现不算失败。要同时看退出码、`is_error` 和 `modelUsage` 里的 id。

## pi

先运行 `pi --version`。本例使用新版 `@earendil-works/pi-coding-agent`，已在 1.11.0 验证环境变量解析。旧包 `@mariozechner/pi-coding-agent@0.73.1` 会把 `$MAGPIE_KEY` 当作字面量。遇到该版本时停止委托，提示升级后再试。不要仅凭 401 判定密钥失效。

确认当前进程的 `MAGPIE_KEY` 非空，缺失时停止，不打印值。先将 `PI_CODING_AGENT_DIR` 设为本次独占的临时目录，再将下方 JSON 原样写入该目录的 `models.json`，保留美元符号，避免 shell 提前展开。

`baseUrl` 不带 `/v1`。验证结束后回收本次临时目录。

Windows 下分三次独立执行：准备配置、调用 Pi CLI、清理临时文件。换 PowerShell 进程时，将 `PI_CODING_AGENT_DIR` 重新设为同一临时路径。先记录调用退出码和结果，再清理。清理失败时单独报告残留路径和脱敏原因，保留原委托结论，不重跑模型。

```json
{
	"providers": {
		"xique": {
			"baseUrl": "https://magpie.ruan-cat.com",
			"api": "anthropic-messages",
			"apiKey": "$MAGPIE_KEY",
			"models": [
				{
					"id": "auto/minimax-m3.1-flash",
					"name": "MiniMax M3.1 Flash",
					"input": ["text"],
					"contextWindow": 200000,
					"maxTokens": 1024
				}
			]
		}
	}
}
```

PowerShell：

```powershell
if (-not $env:MAGPIE_KEY) { throw "缺少 MAGPIE_KEY" }
if (-not $env:PI_CODING_AGENT_DIR) { throw "缺少 Pi 临时目录" }
if (-not (Test-Path -LiteralPath "$env:PI_CODING_AGENT_DIR/models.json")) { throw "请先写入 models.json" }
pi --provider xique --model "auto/minimax-m3.1-flash" -p "Reply with exactly the single word ok."
```

bash：

```sh
: "${MAGPIE_KEY:?缺少 MAGPIE_KEY}"
: "${PI_CODING_AGENT_DIR:?缺少 Pi 临时目录}"
test -f "$PI_CODING_AGENT_DIR/models.json" || exit 1
pi --provider xique --model "auto/minimax-m3.1-flash" -p "Reply with exactly the single word ok."
```

模型 id 本身带斜杠。`--provider` 和 `--model` 分开写，不要把 `xique/auto/...` 合成一个字符串再交给只按第一个斜杠拆分的参数。

## dsh headless

一次任务没有 `--model`。默认模型写在补丁里。密钥用 `apiKeyEnv` 指向当次环境变量。

```yaml
- id: llm-pi-ai
  name: "@deepseek-ai/dsh-llm-pi-ai"
  config:
    providers:
      xique:
        displayName: Xique
        apiKeyEnv: MAGPIE_KEY
        api: anthropic-messages
        baseURL: https://magpie.ruan-cat.com
        models:
          - id: auto/minimax-m3.1-flash
            name: MiniMax M3.1 Flash
            contextWindow: 200000
- id: agent-default-model
  name: "@deepseek-ai/dsh-agent-default-model"
  config:
    provider: xique
    model: auto/minimax-m3.1-flash
```

PowerShell：

```powershell
$env:DSH_HOME = Join-Path $env:TEMP "dsh-home"
$patch = Join-Path $env:TEMP "xique.patch.yml"
dsh --profile headless --patch $patch --approval-policy never "Reply with exactly the single word ok."
```

bash：

```sh
export DSH_HOME="${TMPDIR:-/tmp}/dsh-home"
dsh --profile headless --patch "$patch" --approval-policy never "Reply with exactly the single word ok."
```

补丁文件不要放进仓库。`config` 会整段替换该行，所以这一行只保留这次要用的提供方。完成看退出码。使用 `--json` 时还要看 `final.reason.kind` 是否为 `completed`。

`dsh --version` 必须自己退出。桌面窗口被拉起来时，不要用那条命令调度。先确认这次命中的是哪一条：PowerShell 用 `Get-Command dsh`，bash 用 `command -v dsh`。npm 全局 `dsh` 不能启动或修改名为 `desktop` 的 profile。喜鹊请求这次验收的是 Linux 上的 npm `0.2.2-rc.5`。Windows 桌面菜单登记的 `dsh.cmd` 旗标与它相同，实机请求还没有复测。

## 验收

主代理验收。退出码 0 不够。子代理写的完成只是候选。和提交同时发生时，工作树冻结仍以提交技能的现有合同为准，不在本文件另写提交步骤。
