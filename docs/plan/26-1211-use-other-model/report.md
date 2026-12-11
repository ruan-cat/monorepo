# 2026-12-11 蜂群指挥台调研（第二次）

上一版把 `metyatech/agents-mcp` 写成可用方案。GitHub API 在 2026-12-11 返回：`archived: true`，`pushed_at: 2026-09-19`，star 数为 0。那个仓库不能当方案。下面只保留当天用 GitHub API 或官方文档核对过的材料。

X 搜索这次账号不可用，没有帖子可引。

## 结论

人坐在哪个顶级模型会话里，哪个会话就是指挥台。官方产品里，Claude Code 的 agent teams 是目前写明「一个 lead 协调多会话、队友直接互发消息」的功能，而且默认关闭，属于实验功能。Cursor 的 Task 能指定廉价模型并交回一段文本，适合派一块已经写死的活，不是跨 harness 的实时总线。

`use-other-model` 仍然只做路由和封包。它不负责蜂群的增减、心跳和跨 Cursor / Grok / Claude / Codex 的收件箱。

喜鹊上的 `auto/deepseek-flash` 这次没有比核对过的 GitHub 数据更全。它在被禁止列举仓库之后，给出的判断和官方文档一致，但没有带来可核对的新来源。质量差在「引用前没有查 archived 和 pushed_at」，不在模型档位。

## 官方功能

[Claude Code：Orchestrate teams of Claude Code sessions](https://code.claude.com/docs/en/agent-teams) 在 2026-12-11 可打开。页面写明：

- agent teams 是实验功能，默认关闭。打开方式是环境变量 `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`。
- 一个会话当 team lead，负责协调、分任务、汇总。队友各自有上下文，可以互相直接通信。人也可以不经过 lead，直接对某个队友说话。
- 更轻的做法是 subagents：活在同一个会话里。跨会话传结论时，文档指向 cross-session messaging，由人自己开着的会话之间传递。
- 文档列出的强使用场景包括：分头调研和评审、各自拥有一块新模块、用互相竞争的假设排查。
- 已知限制包括会话恢复、任务协调和关闭行为。

[Claude Code：Create custom subagents](https://docs.anthropic.com/en/docs/claude-code/sub-agents) 同一天返回 HTTP 200。子代理可以选择模型。这是「贵的 lead、便宜的工人」在 Claude Code 里的原生开关，不需要第三方仓库。

Cursor 侧，本会话的 Task 工具可以指定清单里的模型。2026-12-11 用 `composer-2.5-fast` 做了一跳：只计算 1 到 17 的和，返回 `SUM: 153`，没有改仓库。这证明封包能穿过 Cursor。它没有队友之间的 `SendMessage`，也没有共享任务板。

## 第三方仓库

只列 GitHub API 当天查到的 `pushed_at`。超过大约 90 天没有推送的，不作为可以接入的方案。

| 仓库                                                                                  | pushed_at          | stars | 怎么用这条记录                                                                                                                                                |
| ------------------------------------------------------------------------------------- | ------------------ | ----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Yeachan-Heo/oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode)       | 2026-12-11         | 41320 | 仍在更新。它把 Claude Code 的 team 当成主编排，并用 tmux 拉起 `claude` / `codex` / `gemini` 等独立进程。这是「指挥在 Claude，工人可以是别的 CLI」的现成例子。 |
| [bompus/swarmail](https://github.com/bompus/swarmail)                                 | 2026-12-08         |     2 | 最近有提交，但是 2 star 的本机邮箱。只能当跨会话收件的一种实现，不能当默认基础设施。                                                                          |
| [pankaj-mahaur/Agent-Daemon](https://github.com/pankaj-mahaur/Agent-Daemon)           | 2026-12-10         |     0 | 最近有提交，0 star。仓库简介已经是「带记忆的终端代理」，不是一份可以照搬的蜂群协议。                                                                          |
| [jvogan/a-fable-of-codexes](https://github.com/jvogan/a-fable-of-codexes)             | 2026-11-17         |    56 | 仍新。指挥用贵模型，实现交给 Codex 工人，并要求指挥不要自己写功能代码。                                                                                       |
| [ek33450505/claude-agent-team](https://github.com/ek33450505/claude-agent-team)       | 2026-11-23         |     9 | 仍新，但是小项目。它在 Claude Code 的 hook 和 subagent 之上加本地 SQLite 记录和提交门。                                                                       |
| [midego1/claude-orchestrate](https://github.com/midego1/claude-orchestrate)           | 2026-09-10         |     9 | 约三个月没推送。只说明「先拆成可机器验收的单元，贵模型不进常规循环」这个形状还在被用，不建议现在装。                                                          |
| [rwspatin/agent-orchestration](https://github.com/rwspatin/agent-orchestration)       | 2026-10-02         |     0 | 约两个月没推送，0 star。规则本身清楚：最强模型只编排，写代码的不做终审，两个写者不要共用一个工作树。                                                          |
| [mttzzz/claude-code-agent-teams](https://github.com/mttzzz/claude-code-agent-teams)   | 2026-07-16         |     1 | 过期。它提醒旧文档里的 `TeamCreate` / `broadcast` 已经不能用，但仓库本身停在 7 月。以官方 agent teams 页为准。                                                |
| [jackkslash/cimux](https://github.com/jackkslash/cimux)                               | 2026-07-08         |     1 | 停更，不接入。                                                                                                                                                |
| [LevDomasnih/coordinaut](https://github.com/LevDomasnih/coordinaut)                   | 2026-06-28         |     0 | 停更，不接入。                                                                                                                                                |
| [lightsofapollo/opus-codex-spark](https://github.com/lightsofapollo/opus-codex-spark) | 2026-02-13         |     2 | 停更，不接入。                                                                                                                                                |
| [metyatech/agents-mcp](https://github.com/metyatech/agents-mcp)                       | 2026-09-19，已归档 |     0 | 上一版调研的错误来源。不要用。                                                                                                                                |

## Flash 这次做了什么

同一句提示词，禁止列举任何 GitHub 仓库，要求只谈官方功能，并用 `SUM 153` 收尾。模型 id 是 `auto/deepseek-flash`。

| 通道             |     墙钟 | 退出码 | 结果                                                                                                                           |
| ---------------- | -------: | -----: | ------------------------------------------------------------------------------------------------------------------------------ |
| pi `0.73.1`      |  6480 ms |      0 | 人坐在该会话时，由 Claude Code agent teams 当指挥；subagents 和 Cursor Task 做范围已定的委派。末行 `SUM 153`。                 |
| dsh `0.1.1-rc.2` | 11117 ms |      0 | 同样把 agent teams 放在指挥位，并写明 subagents 不能让人直接改助手、Cursor Task 更像编辑器里的一次性并行任务。末行 `SUM 153`。 |

更早一次把长提示词交给 pi，9.1 秒后 stdout 为 0 字节，那次作废。

Flash 没有发现 oh-my-claudecode，也没有核对 star 和提交时间。那些是 GitHub API 做的。所以不能说 Flash 这次调研比核对过的 API 更全面。它避免了编仓库，是因为提示词禁止了仓库名。

## 设计

1. 指挥台等于人当前的顶级模型会话。坐在 Claude Code 里，才用官方 agent teams，并显式打开实验开关。坐在 Cursor 或当前这个 Grok 会话里，用 Task 派廉价 slug，父会话验收。不要为了「蜂群」先换宿主。
2. 工人只拿压平任务：文件范围、验收命令、`DECISION_BUDGET: 0`。增减工人、跑测试、判对错留在指挥台。写代码的那个不给自己盖通过。
3. 两个写者不要共用一个工作树。并行时拆文件或拆 worktree。
4. 跨 Cursor、Grok、Claude、Codex 的实时对讲，官方只明确写了 Claude 自己的 teammates 消息和 cross-session messaging。其他组合没有在这次核对里看到一条仍在维护、又覆盖这四家的总线。`use-other-model` 不新做这条总线。
5. 第三方只考虑上表里 2026-11-17 之后还有推送、且说得清自己在包哪一层的仓库。当前最清楚的是 oh-my-claudecode：Claude 当指挥，其他 CLI 当工人。要不要装，是下一步决定，不是这次调研已经装上。

## 下次实验的模型

下一轮喜鹊 Flash 不用 `auto/deepseek-flash`。用 2026-12-11 目录里看到的 `auto/deepseek-v4.1-flash`。三条命令仍用同一个 id。

## 不用 claude -p 当调度台

2026-12-11 官方 [agent teams](https://code.claude.com/docs/en/agent-teams.md) 写明：拉起队友必须是交互式会话。`-p` 和非交互 Agent SDK 即使用 `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`，也不会拉起队友；被点名的子代理仍只是普通 subagent。

同一天的本机探针：进程环境已设该变量，模型用 `auto/deepseek-v4.1-flash`，`claude -p` 退出码 0，`is_error` 为 false，回答写成「两个队友都回复了 ok」。`~/.claude/teams` 下没有今天新建的目录，最新目录仍是 2026-07-30。结束后没有残留 `claude` 进程。这段「组队成功」是模型编的。

因此并行调研或分文件写代码，要留在一个活着的 Claude Code 交互会话里当 lead。`use-other-model` 现在的 `-p` 只能当工人，不能当这个 lead。本机没有 `omc`，也没有 `tmux`，分割窗格那条路现在走不通。

## 作废

- 任一 `pushed_at` 或官方文档句子变了，以新的 API 或页面为准。
- Claude Code 若取消 agent teams 或改掉环境变量名，第 1 条改写。
- 这份记录的核对日是 2026-12-11。
