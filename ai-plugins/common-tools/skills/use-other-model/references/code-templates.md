# 代码模板

方案 B 启动与双向互评见 [Pi CLI](method-b-independent-session.md)。

如果你想按新主线严谨执行，优先看：

2. `context-packet-template.md`
3. `frontend-browser-verification-template.md`
4. `failure-routing.md`

如果你只是想快速拿一个模板起手，本文件仍然有价值。

## A. 任务封包模板 (`context-packet.md`)

> 这是旧“执行计划模板”的升级版。  
> 旧模板偏步骤列表，新模板偏执行契约。

```markdown
# Task Packet

## Working directory

- Repository root: `/absolute/path/to/repo`

## Branch

- Expected branch: `dev`
- Do not switch branches.

## Read first

- `path/to/file-a`
- `path/to/file-b`

## Goal

- [目标 1]
- [目标 2]

## Allowed edits

- `path/to/file-a`
- `path/to/dir/**`

## Do not do

- Do not edit files outside the allowed scope.
- Do not ask follow-up questions unless the packet contains direct contradictions.
- Do not claim completion without running the required verification commands.

## Verification commands

- `pnpm test --filter ...`
- `pnpm build --filter ...`

## Browser verification target

- Required: `yes` / `no`
- URL: `http://localhost:5173/#/`

## Required output log

1. Start time
2. Files read
3. Files changed
4. Commands executed
5. Verification results
6. Browser observations
7. Final status

## Completion rule

You are done only if:

1. Allowed edits are finished
2. Required verification commands have passed
3. Browser verification is completed or explicitly marked blocked with reason
4. The execution log is complete
5. You exit immediately after writing the result
```

## D. 主会话调用骨架

```typescript
// 1. 写 context-packet.md
// 2. 写 unattended-system-prompt.txt
// 3. 按方案 B 的 Pi CLI 模板启动
// 4. 读取 result.json 和 execution-log.md
// 5. 主代理重新验证 diff / 测试 / 浏览器结果
```
