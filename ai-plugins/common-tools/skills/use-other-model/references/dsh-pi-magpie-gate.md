# dsh 与 pi 的喜鹊硬门

用户当次点名 `dsh`、`deepseek-harness`、`dsh --profile headless`、`pi`、`pi -p` 或 `pi --print` 时才读本文件。没有点名就回到方案 B，不要用本文件改道。

密钥只进入当次进程环境。不写进仓库，不写进证据正文，不回显。桌面模型页里保存的密钥不要当成 headless 已可用。出厂 headless 不读那份凭据库。

不要新增启动脚本。下面的命令是官方 CLI 加上一次验收过的配置。不要换成别的 magpie 产品或本机反代端口。

## 2026-12-08 验收

Linux，Node.js `v22.23.5`。模型目录来自 `GET https://magpie.ruan-cat.com/v1/models`，HTTP 200。MiniMax Flash 对应的 id 是 `auto/minimax-m3.1-flash`。提示词都是要求只回复 `ok`。

| CLI         | 版本         | 结果                                                                                                                     |
| ----------- | ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Claude Code | `2.1.337`    | 退出码 0，JSON `result` 为 `ok`，`modelUsage` 含 `auto/minimax-m3.1-flash`。stderr 有 `unrecognized_model`，请求仍然成功 |
| pi          | `1.8.0`      | 地址不带 `/v1` 时退出码 0，stdout 为 `ok`，stderr 为空。地址写成带 `/v1` 时退出码 1，HTTP 404                            |
| dsh         | `0.2.2-rc.5` | 退出码 0，stdout 为 `ok`，stderr 为空。包声明 `engines.node >=24.9.0`，这次在 `v22.23.5` 上仍跑完                        |

这三台都走 Anthropic Messages。源站都是 `https://magpie.ruan-cat.com`，不要自行再加 `/v1`。pi 和 dsh 的客户端会自己补 `/v1/messages`。

npm 上的 `0.2.2-rc.5` 没有导出 `@deepseek-ai/dsh-llm-pi-ai/provider`。用这个子路径会在启动时导入失败。配置写在已有的 `llm-pi-ai` 行的 `providers` 上。

## Claude Code

沿用方案 B 的环境变量。四个模型变量和 `--model` 一起写成渠道 id。源站不带路径后缀。

```sh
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

模型文件放在 `PI_CODING_AGENT_DIR` 指向的目录，不放进仓库。`apiKey` 用 `$变量名`，不要写字面密钥。`baseUrl` 不带 `/v1`。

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

```sh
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

```sh
dsh --profile headless --patch "<补丁文件>" --approval-policy never "Reply with exactly the single word ok."
```

补丁文件不要放进仓库。`config` 会整段替换该行，所以这一行只保留这次要用的提供方。完成看退出码。使用 `--json` 时还要看 `final.reason.kind` 是否为 `completed`。

`dsh --version` 必须自己退出。桌面窗口被拉起来时，不要用那条命令调度。npm 全局 `dsh` 不能启动或修改名为 `desktop` 的 profile。这次验收的是 npm `0.2.2-rc.5`，不是桌面安装包里的那条可执行文件。

## 验收

主代理验收。退出码 0 不够。子代理写的完成只是候选。和提交同时发生时，工作树冻结仍以提交技能的现有合同为准，不在本文件另写提交步骤。
