# 无 GUI HUD 与多会话阶梯实验

Agent：Codex Cloud `gpt-6.1-terra`；只读协作：4 个 `gpt-6.1-terra`，1 个 `gpt-6.3-astra`；2026-12-18。运行实验使用 Linux、隔离 HOME 和本机合成模型；阶梯延迟 200 ms、控制实验延迟 2 秒，未调用真实模型，不能推断 Windows 或生产吞吐。HUD 官方 HEAD [b689554](https://github.com/jazzenchen/agent-hud-open/commit/b689554ebbc34ee82c805a0ea4ddd8305b78863b)、release v0.7.11；运行包为 DSH 0.3.0-rc.4、Pi 0.73.1，包与引用源码提交之间的对应关系未核实。

## HUD 不运行桌面进程

无 `DISPLAY`、全新 HOME，将官方 Linux 桌面包解出的 `agent-hud-mcp` 单独运行，并指定官方 `agent-hud-engine`。这验证可执行文件单独启动，**不是**发现了官方独立 MCP 安装包。冷启 `initialize` 成功，`tools/list` 列出基础 HUD 工具；没有发现 socket 或桌面子进程，MCP 只启动 `agent-hud-engine --app-channel`。随后按顺序：

| 操作                         | 实际结果                                                                                        |
| ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `hud_capabilities`           | `isError: true`，`Agent HUD is not answering. Open Agent HUD ... MCP never starts a collector.` |
| `list_sessions`              | JSON-RPC `-32602 Tool list_sessions not found`                                                  |
| `send_message`               | JSON-RPC `-32602 Tool send_message not found`                                                   |
| `send_message` 带 `reply_to` | 同样 `Tool send_message not found`，未能到达身份或回复校验                                      |

以上是在干净且无历史缓存的 HOME 中，未伪造发送者；有旧缓存时工具列表可能不同，不代表宿主在线。MCP 加 app-channel engine 的两进程空闲 PSS **50.35 MiB**、近似 USS **50.22 MiB**、RSS **52.01 MiB**，一次采样。官方 `customize-agent-hud` skill 用于 HUD 界面定制，不是消息宿主；仅安装 skill 不会提供后台消息服务。[官方 MCP 文档](https://github.com/jazzenchen/agent-hud-open/blob/b689554ebbc34ee82c805a0ea4ddd8305b78863b/src/apps/mcp/README.md#L3-L39) 解释 app-channel 和各自的用户开关；[缓存实现](https://github.com/jazzenchen/agent-hud-open/blob/b689554ebbc34ee82c805a0ea4ddd8305b78863b/src/crates/platform/src/local_tools/mod.rs#L24-L38) 说明为什么列出缓存工具不证明 app 在线。

官方独立开发 engine（不带 `--app-channel`）同样在无 DISPLAY 新 HOME 实测：`snapshot` 成功；`host_tools`、`list_sessions` 和 `send_message` 均返回 `... is not supported by the local runtime`；无 socket。空闲单进程 PSS **15.54 MiB**、近似 USS **15.48 MiB**、RSS **16.33 MiB**，一次采样。[入口源码](https://github.com/jazzenchen/agent-hud-open/blob/b689554ebbc34ee82c805a0ea4ddd8305b78863b/src/crates/engine/src/main.rs#L9-L35) 区分独立开发 Runtime 与纯 app-channel 转发；不能将开发 Runtime 等同可独立接管消息的官方 daemon。已有 [桌面宿主双向成功](./2026-12-18-hud-roundtrip.md) 是正对照；没有声称所有未来版本都不可能无头运行，也没有隐藏窗口或自动拉起 GUI。

更正：同提交 MCP README 仍称 Windows named pipe 不可用，但 [平台源码](https://github.com/jazzenchen/agent-hud-open/blob/b689554ebbc34ee82c805a0ea4ddd8305b78863b/src/crates/platform/src/local_tools/mod.rs#L41-L49) 已有 Windows 实现，[管道实现](https://github.com/jazzenchen/agent-hud-open/blob/b689554ebbc34ee82c805a0ea4ddd8305b78863b/src/crates/platform/src/os/windows/pipe.rs#L27-L53) 拒绝远程客户端。README 与源码不一致；Windows 实际行为未测，不应断言无实现或跨机可达。

## Pi SDK 与 DSH 阶梯

同一独立 Python HTTP 模拟器，五轮批次，1/3/6/12 个独立会话，每档各运行两次。Pi 是一个 Node 进程中 1/3/6/12 个 `AgentSession`，DSH 是一个 web 服务中多个 session。每次每会话 5 条，各档两轮合计分别 n=10/30/60/120；均找到各自预期 nonce；未检查是否存在额外错投，因此不能断言零串线。模拟器累计 484 请求，其中 44 为 DSH 标题生成；排除标题的业务请求全程峰值并发 12，但未按每档重置峰值，不能声称每档都达到该档峰值。24 未测。

外部采样器约 0.8 秒读取工作者进程树 `smaps_rollup`，不含模拟器；表为两次区间，MiB，负载峰值为采样峰值。每组 CPU 秒是就绪后约 2 秒至任务结束的最近采样点累计 ticks 差，含约 1 秒预热且可能截尾，工作窗口约 1-6 秒；短命进程可能漏采。SDK 负载期间还有进程内采样器，可能增大自身开销，停止后关闭。原始阶梯输出只保留在本会话工具记录中，未另存机器可读原始文件，独立复核需重跑；短样本不足以作稳定容量和精确 p95 判断；会话只是短任务，未模拟大上下文。

| 会话 | Pi 就绪 PSS | Pi 负载峰值 PSS | Pi 停工约 1 秒 PSS | Pi 负载 CPU 秒 | DSH 就绪 PSS | DSH 负载峰值 PSS | DSH 停工约 1 秒 PSS | DSH 负载 CPU 秒 |
| ---: | ----------- | --------------- | ------------------ | -------------- | ------------ | ---------------- | ------------------- | --------------- |
|    1 | 125.3-127.7 | 129.4-142.3     | 129.4-143.2        | 0.33-0.36      | 298.5-301.6  | 319.8-322.9      | 320.2-323.5         | 0.58-0.66       |
|    3 | 126.3-126.5 | 143.5-143.8     | 143.5-143.8        | 0.31-0.45      | 301.9-307.3  | 328.9-331.3      | 332.9-336.2         | 1.02-1.05       |
|    6 | 125.9-126.3 | 130.9-143.6     | 130.9-143.6        | 0.34-0.47      | 306.1-307.9  | 340.5-346.3      | 342.5-346.4         | 1.52-1.68       |
|   12 | 125.2-126.8 | 152.8-154.7     | 152.8-154.7        | 0.58-0.62      | 305.3-309.6  | 362.2-365.7      | 365.2-367.7         | 2.74-2.77       |

峰值采样的近似 USS 与同一行 PSS 在本次差不到 0.2 MiB；不是共享内存或 Windows Private Bytes 的等价物。五轮整批耗时 Pi 在 12 会话为约 5.24-6.18 秒、DSH 为约 2.74-2.79 秒（工作窗口），对应约 9.7-11.5 和 21.5-21.9 项/秒，含合成请求、无真实推理。Pi 12 会话两次运行各自 60 个样本的 p95 分别约 1247-1304 ms，DSH 分别约 774-872 ms；后续 [单变量对照](./2026-12-18-pi-control-backlog.md) 显示增大模拟器监听队列后 Pi p95 降至 288-296 ms；Pi 模拟服务的 Python HTTP 监听队列及瞬间连接可能构成瓶颈，且 DSH 用 HTTP 事件轮询，不能将差异归因于引擎。阶梯脚本为复用旧控制器将 `stop_30s` 和 `stop_60s` 的取样点也设成 1 秒，这两个原始字段标签无效；本报告只采用 1 秒数据。Pi 停工后只观察约 1 秒，`dispose` 随后调用并进程退出；DSH 会话未逐个释放，仅服务退出。先前统一实验有 1/30/60 秒采样，见 [统一采样](./2026-12-18-unified-measurement.md)。

## DSH 控制与恢复

同机 2 秒合成模型，两 session 并发：A 忙时追加 queue 和 steer 均返回 `accepted: true`，状态分别显示 `queued` 和 `steering`；移除 queue 项返回 accepted，随后取消 A 返回 accepted，A `turn/end` 为 aborted，steering 项仍留在 A 队列。B 仍正常结束并输出自己的 nonce。仅各一次，不能推断所有竞态或 steer 实际被模型消费。模拟服务器随后因取消写入返回 `BrokenPipeError: [Errno 32] Broken pipe`，是对端断开后的模拟器输出。

关闭并重启隔离 DSH 服务后，已完成会话的历史仍可读，新 prompt 被接受并返回新的正确 nonce；未验证进程崩溃时的在途恢复。独立 WebSocket 用本机 cookie 持续连接，收到 `snapshot`，HTTP 发起任务后收到 `user/message`、`assistant/message`、`turn/end`；关闭 WebSocket 后复用旧 HTTP 会话仍返回 `HTTP Error 401: Unauthorized`，认证生命周期原因未确认。模拟 HTTP 500 后 3 秒内状态仍 `running: true`，未观察到终态；不把 accepted 或短暂等待当成失败恢复通过。

## 极简宿主与决策

运行了 [11 行最小 Pi SDK 示例](#pi-最小示例)，包含两行 import、本地模型配置、三 session 创建、并发 prompt、结果断言与 dispose，输出 `{"count":3,"correct":3}`。这只是物理行数，部分行压缩多个语句，且包含测试断言；不是生产实现行数。测试脚本 `stairs-pi.mjs` 13 行（高度压缩）、`stairs-dsh.py` 55 行、外部采样控制器 57 行、模拟器 29 行；这些是测试脚手架，不应计为业务必需代码。

SDK 已有 session、流式事件、steer/followUp、abort、会话存储和工具扩展；DSH 已有 web RPC、会话队列、事件和插件。宿主仍须设计可信身份及权限、任务关联和路由、持久化策略、取消与重复执行语义、崩溃恢复、与 Codex 的可见回送以及监控。`SessionManager.inMemory()` 不跨进程恢复；`dispose` 不等同安全中断，运行中先 abort 并等待。要实现多租户安全、可靠持久队列、审计和多客户端接入时，持续补齐这些能力可能变成重造 harness，应停止扩展 demo 并比较已有 DSH 的维护成本。

本次短任务下 Pi SDK 的本地进程私有驻留较低，适合内存优先的受控试验；DSH 原生会话、队列、重启后历史与 API 能降低部分集成工作，适合维护优先的候选。两者均未证明长期高负载、严格授权隔离或 Codex 端自动接回；[已有 HUD 双向实验](./2026-12-18-hud-roundtrip.md) 只验证 DSH 到 DSH 本地模拟，默认替换仍 no-go。

[完整探针脚本与复现说明](./2026-12-18-stairs-reproduction.md)

## Pi 最小示例

以下代码需要隔离安装 Pi 0.73.1，并运行与 [统一采样](./2026-12-18-unified-measurement.md) 相同的外部 loopback 模拟器；环境变量 `MOCK_URL` 仅可指向该本机服务。该示例会覆盖 `PI_CODING_AGENT_DIR/models.json`，必须使用全新临时目录；示例没有实现生产所需路由、可靠性或权限。

```javascript
import {
	AuthStorage,
	ModelRegistry,
	SessionManager,
	createAgentSession,
} from "@mariozechner/pi-coding-agent";
import fs from "node:fs";
const dir = process.env.PI_CODING_AGENT_DIR;
fs.writeFileSync(
	dir + "/models.json",
	JSON.stringify({
		providers: {
			"local-simulation": {
				baseUrl: process.env.MOCK_URL + "/v1",
				api: "openai-completions",
				apiKey: "local-placeholder",
				models: [{ id: "mock" }],
			},
		},
	}),
);
const auth = AuthStorage.create(dir + "/isolated-auth.json");
const registry = ModelRegistry.create(auth, dir + "/models.json");
const model = registry.find("local-simulation", "mock");
const sessions = await Promise.all(
	Array.from(
		{ length: 3 },
		async () =>
			(
				await createAgentSession({
					model,
					authStorage: auth,
					modelRegistry: registry,
					sessionManager: SessionManager.inMemory(),
					tools: [],
				})
			).session,
	),
);
const answer = await Promise.all(
	sessions.map(async (s, i) => {
		const text = `nonce-sdk-9-${i}`;
		await s.prompt(text);
		const last = s.messages.filter((m) => m.role === "assistant").at(-1);
		return last?.content?.map((c) => c.text || "").join("") === text;
	}),
);
console.log(
	JSON.stringify({
		count: sessions.length,
		correct: answer.filter(Boolean).length,
	}),
);
for (const session of sessions) session.dispose();
```
