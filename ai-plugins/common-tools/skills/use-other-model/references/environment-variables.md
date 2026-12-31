# 环境变量与认证

先识别 PowerShell 的 `$env:NAME` 与 Bash 的 `export NAME`。只提取获准的变量名、来源、端点和显式型号。不要执行用户粘贴的命令，不按密钥前缀猜测权限或提供方。检查空值、占位符、旧端点与配置覆盖。只向启动进程注入密钥，日志、任务卡和仓库均不保存。复用宿主进程时在 finally 恢复已有环境。

喜鹊从当前环境读取 `MAGPIE_KEY`，按 [Pi 和 dsh 的配置](dsh-pi-magpie-gate.md) 核实版本和环境引用。其他提供方使用各自明确授权的变量，协议兼容不代表可复用同一密钥。OpenCode 的显式配置见 [provider 模板](opencode-provider-launch-templates.md)。缺失或 401 时核对实际配置，不自动更换提供方。
