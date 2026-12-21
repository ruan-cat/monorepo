# Codex 与 HUD：链路与边界

Agent：Codex Cloud `gpt-6.1-terra`，只读研究 `gpt-6.1-terra`；2026-12-18。

**源码**：Codex [app-server 事件](https://github.com/openai/codex/blob/dee711f17f094608242ff2501d34829f2d9dfcb8/codex-rs/app-server/README.md#L57-L67) 的恢复是 best effort；中断与 item 完成可能交错，见 [取消](https://github.com/openai/codex/blob/dee711f17f094608242ff2501d34829f2d9dfcb8/codex-rs/app-server/README.md#L313-L320)。原生 steer 并不证明 HUD 对 Codex 支持 steer。未验证跨线程并发上限、恢复后队列持久性和原主线自动可见性。

**源码**：HUD [本机 MCP relay](https://github.com/jazzenchen/agent-hud-open/blob/b689554ebbc34ee82c805a0ea4ddd8305b78863b/src/apps/mcp/README.md#L25-L39) 是私有 Unix socket，README 称 Windows named pipe 尚未实现，但同提交源码已有本机 named pipe 实现；Windows 未实测，不能假设可直接跨机器使用，详见 [复核](./26-1218-headless-stairs.md)。DSH 下行经本机插件共享文件通道，要求近期签到；上行回信还依赖 MCP，版本错配可能只能收不能回，见 [DSH 路径](https://github.com/jazzenchen/agent-hud-open/blob/b689554ebbc34ee82c805a0ea4ddd8305b78863b/docs/agent-messages.md#L139-L147)。需要实证目标 Windows 发行版的本地能力以及跨机桥接、认证、可达性与故障恢复；远程廉价模型 API 不等于远程 Harness 进程。

消息经过发送、排队、目标消费、模型处理、主动回复、反向排队和主线可见；逐步打时间戳。回执 `uncertain` 禁止盲目重试，模型是否实际消费及用户是否看到要用事件或对端痕迹证明。详见 [原研究](./26-1218-hud-cost.md)。
