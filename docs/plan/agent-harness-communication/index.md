# Codex 并发委托与通信底座研究

Agent：Codex Cloud `gpt-6.1-terra`；2026-12-18；本轮只读协作 6 个 `gpt-6.1-terra`。上轮另有 1 个 `gpt-6.3-astra`。本系列是方案研究，不改变技能或运行配置。

场景：2026-12-24 后无 Grok 的假设，Windows 三条 Codex 主线并发委托远程低价模型，未来 Linux/Dot 分开验证。首要指标是内存。结论暂为 **no-go 默认替换**：源码可证明多会话能力的部分边界，尚无跨机 HUD、Windows A/B 和足够的并发测量证明收益。

- [Pi 反向组序补证与选型收尾](./2026-12-20-pi-order-sensitivity.md)
- [Pi 会话复用与逐题新建对照](./2026-12-20-pi-session-comparison.md)
- [Claude 与 Pi 离线启动及逐题 token](./2026-12-20-claude-pi-cold.md)
- [Claude Code 与 Pi 喜鹊委托对照](./2026-12-20-claude-pi-comparison.md)
- [Pi SDK 最小文件会话与空闲退出示例](./2026-12-20-pi-minimal-host.md)
- [Pi 空闲退出和文件会话恢复云端试验](./2026-12-20-pi-idle-exit.md)
- [原 HUD 成本推导、阈值和 Windows 采样](./2026-12-18-hud-cost.md)
- [DSH 并发与通信](./2026-12-18-dsh.md)
- [Pi 并发与通信](./2026-12-18-pi.md)
- [Codex 与 HUD 链路](./2026-12-18-codex-hud.md)
- [实验设计与判定](./2026-12-18-experiment.md)
- [云端实测记录](./2026-12-18-results.md)
- [P1、P2 与 DSH 真实模型对照预注册和实测](./2026-12-18-p1-p2-real-preregistration.md) - 包含 27 题严格校验与十轮低频试验，列明测量限制。
- [Pi 控制与模拟器监听队列对照](./2026-12-18-pi-control-backlog.md) - 最新控制和单变量验证。
- [无 GUI HUD 与多会话阶梯实验](./2026-12-18-headless-stairs.md) - 最新无头、并发与恢复验证。
- [HUD 与 DSH 本机双向消息实验](./2026-12-18-hud-roundtrip.md) - 最新工具投递、回信及 Codex 空闲基线。
- [统一进程树采样与 HUD 中继](./2026-12-18-unified-measurement.md) - 同口径资源实测。
- [A3 三会话本地模拟并发对照](./2026-12-18-a3-simulation.md)

所有文档区分源码、实测、模拟、推算和未知。用相同任务、模型和限额分别测直接路径与 HUD，发送成功不等于模型消费、结果完成或主线可见。研究日期早于假设日期，不能预知未来版本与服务状态。
