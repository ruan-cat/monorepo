# OpenCode 直连 provider 参考

候选和示例不代表授权。Claude 系列只在用户明确点名模型时可用，自动选择或失败回退须确认实际型号并排除该系列。

本文件是方案 C 的直接启动参考。它显式配置 provider、endpoint 和模型，与方案 D 省略 `--model` 的裸启动内部模型路径并存。

## 先选 shell

在实际执行 `opencode run` 的同一个 shell 里注入变量。PowerShell 用 `$env:`，bash 用 `export`。`.ps1` 只在当前有 PowerShell 时运行。

## 最小 smoke check

PowerShell：

```powershell
$env:ANTHROPIC_API_KEY = "<api-key>"
$env:OPENCODE_CONFIG_CONTENT = '{"provider":{"anthropic":{"options":{"baseURL":"https://<anthropic-compatible-endpoint>/v1"}}}}'
opencode run --model "anthropic/claude-fable-5" "reply with ok"
```

bash：

```sh
export ANTHROPIC_API_KEY="<api-key>"
export OPENCODE_CONFIG_CONTENT='{"provider":{"anthropic":{"options":{"baseURL":"https://<anthropic-compatible-endpoint>/v1"}}}}'
opencode run --model "anthropic/claude-fable-5" "reply with ok"
```

执行边界：

- `ANTHROPIC_API_KEY` 承载认证信息，不得写入 skill、任务封包或日志；
- `OPENCODE_CONFIG_CONTENT` 显式覆盖 Anthropic 兼容 endpoint，公共模板只保留占位符；
- `--model provider/model` 是方案 C 的必要信号，用于验证用户指定 provider 和模型；
- `ANTHROPIC_MODEL` 不是 OpenCode 方案 C 的必需变量，不得加入启动门禁；
- 聊天消息里的 `$env:` 或 `export` 不会自动进入当前 shell，必须在实际调用的那个会话里再注入。

## 可直接读取的脚本

在 skill 安装目录下运行：

```powershell
pwsh -File scripts/smoke-opencode-provider.ps1 `
  -Model "anthropic/claude-fable-5"
```

脚本只检查本次直连所需的两个环境变量，然后原样调用 OpenCode 并返回退出码。它不读取 `ANTHROPIC_MODEL`，不扫描进程，不做 cleanup，也不伪造结果。

## 与裸启动内部模型的边界

如果用户没有指定 provider、API key、baseURL 或 `--model provider/model`，而是要求使用 OpenCode 自身默认模型，转到方案 D，读取 `opencode-headless-launch-templates.md`。不要从 provider 失败自动改写成方案 D；两条路径验证的是不同能力。
