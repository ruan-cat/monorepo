# 2026-12-11 — use-other-model 启动 Claude Code 弹出空黑窗

## 现象

用 use-other-model 方案 B 在 Windows 上启动当前的 Claude Code 后，桌面叠出多扇标题为 claude 的空黑窗。窗口里没有输出。有几次委托，就有几扇。

## 根因

`claude.exe` 是 Windows 控制台子系统程序（PE subsystem 3）。方案 B 的 PowerShell 模板用 `Start-Process` 把 stdout/stderr 重定向到文件，并且没有 `-WindowStyle Hidden`。Cursor 里跑这条命令的 PowerShell 没有自己的控制台（`GetConsoleWindow=0`，父进程是 Cursor）。这种组合下，每个 `claude.exe` 都会分到一扇新的可见控制台。输出已经进文件，所以窗口是空的、黑的。

第一条可信信号是用户截图里的空黑窗，不是 Claude Code 自己调用 `AllocConsole`。对照实验把「一个 Start-Process 对应一扇窗」和「加上 Hidden 后窗数为 0」分开测过。二进制里能搜到 `windowsHide` 字符串，搜不到 `AllocConsole`。

## 修复

属于模板层覆盖，不是新 launcher。

- `references/claude-code-launch-templates.md` 的两套 PowerShell 模板都加上 `-WindowStyle Hidden`。
- 技能正文、method-b、code-templates、environment-variables、dsh 前台冒烟旁注，都把后台启动指回这份模板。
- 不引入 `ProcessStartInfo`、异步管道或手工引号。`-WindowStyle Hidden` 在 Windows PowerShell 5.1 上已经能消掉窗口，同时保留文件重定向和退出码。
- `metadata.version` `0.14.3` -> `0.14.4`。

## 验证

修复前，`scripts/smoke-claude-no-window.ps1` 退出码 1，原文是 `Start-Process claude missing -WindowStyle Hidden`。

修复后同一条命令退出码 0：

```log
STATIC_OK starts=2
LIVE_OK newWindows=0 exit=0 stdout=2.1.326 (Claude Code)
```

`generate-skill-registry.ps1 -Check` 输出 `skill-registry.json is current`，退出码 0。

对照基线（修复前，同一台无控制台 PowerShell 5.1）：不带 `Hidden` 的 `Start-Process -RedirectStandardOutput` 对 `cmd.exe` 和 `claude.exe --version` 的新增可见控制台数量都是 1；带 `Hidden` 的长驻 `ping` 和 `claude --version` 都是 0。

## 教训

- 空黑窗不是 Claude 的 TUI。stdout 被重定向之后，控制台还在，只是没字。
- 多扇窗是多次 `Start-Process`，不是一扇窗裂成多扇。一个进程一扇。
- 这个症状只允许加 `-WindowStyle Hidden`。不要借机做成进程平台。
- 源码在 `ai-plugins/common-tools/skills/use-other-model/`。`~/.agents/skills/use-other-model` 是另一份副本。只改仓库源码时，下一次代理仍会读旧的全局副本。
