# 远端写入与会话交接

用户只需决定业务目标、内容和是否执行。追踪请求、核对回执、处理结果不明都由 Agent 承担。不要要求用户抄录操作 ID 或会话 ID。

## 先确认目标

- 默认使用原生 CLI。只有用户级 `~/.memorix/remote.json` 已明确启用时才走远端。只核对必要字段，不读取或展示设备密钥。没有启用远程时沿用 [本地流程](memory-operations.md)。上次有未确认的远端写入时，缺少或关闭配置也不能把那次任务转成本地写入。
- 在已知 Git 根执行 `memorix session context --cwd <根> --json`。若服务明确只提供记忆读写、没有业务会话，改用已获准的 `memorix memory search --cwd <根> --query "*" --limit 1 --json` 核对绑定。检查返回的本机根和历史项目 ID，完整 Git 来源及托管平台都要相符。无权、归属不明或响应不可核实立即停。
- 用 `memorix memory --help` 核实有 `memory operation`、`--operation-id` 和 `--expected-revision`。写入另需用户级 `write` 开启、设备对这个来源有权、服务允许写。限制在获准的项目观察记录。不要把个人、团队、跨项目或带文件的写入降级成项目写入。

## 操作号由脚本托管

在技能根运行。下列命令各自独立。先按 [写入授权](../SKILL.md#全局安全门读自动写确认) 展示目标和载荷并取得对应确认，才可传 `--confirmed`。不下发原始凭据，不代替用户确认。

```sh
node scripts/remote-write.mjs recover --cwd "<Git 根>"
node scripts/remote-write.mjs store --cwd "<Git 根>" --entity "<实体>" --type decision --title "<标题>" --topic-key "<稳定主题>" --text "<正文>" --expected-revision 0 --confirmed
node scripts/remote-write.mjs resolve --cwd "<Git 根>" --id <编号> --expected-revision <当前修订> --confirmed
node scripts/remote-write.mjs archive --cwd "<Git 根>" --ids <编号列表> --confirmed
```

- 先查现有主题和修订。0 只允许新建，更新用已核对的当前修订。冲突时重新读回并核对意图，不擅自取消版本条件。脚本自动附加 JSON 参数。只有在已核实的测试运行时才用 `--cli` 指定绝对 JS 路径。
- 第一次发出前脚本生成操作号，在用户私有目录 `~/.memorix/remote-pending/` 保存按完整来源区分的操作号、动作，以及端点、项目和请求的散列值。每个来源只留一个待决项，避免并发换号。发出和恢复之前用只读检索核对服务绑定，历史项目 ID、端点或本机根不符时停止。文件不含正文、原始命令或凭据。它不负责后台补写，不随 Git 分发。不要手动改号、删文件或猜另一台设备上的号。
- 丢响应时脚本先只读查询一次。中途退出、断网或换对话后，由 Agent 在发起设备执行 `recover`。它不提交业务变更。查到原回执先报告已完成，再按需要读当前状态。没有待查记录不证明服务端从未提交。无法确认时保持未决，禁止另起操作、改端点、回退本地或静默重发。
- 仅当查询明确返回 `not_found`，且原授权、目标、动作和入参完整一致时，Agent 才能再执行同一条已确认命令。脚本会再查一次再决定是否用原号发送。未决期间换载荷会停下。找不到原文时不猜，报告缺失的业务信息。设备丢失或恢复旧备份时不能承诺自动找回。
- 授权失败或结果未知必须区分。明确拒绝不代表变更成功。原回执也不代表当前状态。记录变更项和修订，不把内部操作号当作用户待办。

## 解除与归档

先核实目标，再用 `memorix memory resolve --cwd "<Git 根>" --ids <编号列表> --status resolved --dry-run --json` 预演。归档改用 `--status archived`，还须按 [候选硬门](retention-and-archive.md) 提供证据、快照或预演和最终确认。向用户简述会移出活跃检索、保留当前正文、清掉旧主题快照，当前远端不能直接恢复。需要保留旧版本时先停在预演，另行安排可恢复的备份。确认后执行脚本，核对回执里的目标 ID、状态、修订和 `historyRemoved`，并复查检索。物理删除另行处理。

## 真实会话的边界

- 显式提供业务会话的服务才能用 `memorix resume --cwd "<Git 根>" --refresh never --brief-json` 和 `session context` 读回。摘要视作待核对的历史材料，不能当作新授权。会话上下文没有可用信息时如实说明，不从个人库补齐。
- 只有用户明确授权开始或结束时，执行 `memorix session start --agent <名称> --cwd "<Git 根>" --json` 或 `memorix session end --session-id <本次会话> --summary "<确认过的项目摘要>" --cwd "<Git 根>" --json`。Agent 从本次返回值读取会话号并检查状态。已完成会话的重放不会重新开启会话。结束须由原设备发起，其他设备可另开并行会话。不得自动结束别人的会话、上传聊天全文或使用团队协调参数。
- 仅在明确要求使用原生 MCP 时，按客户端真实工具清单处理。远程 `memorix_session_start` 仅核对绑定，业务交接用 `memorix_session` 的 context、start、end。MCP 连接号不是业务会话号。不能把一次普通 CLI 调用称作原生 MCP 接入。
