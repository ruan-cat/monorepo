# 让临时资源随任务回收

## Why

测试工程的依赖树可能包含大量目录项。事后仅凭年龄、路径或名称无法区分可丢弃副本、正在使用的目录和唯一成果，跨目录链接还可能把清理带到别的工程。

## What Changes

- 新增 Windows 与 Linux 临时目录审计、显式一次性命令和回收回执，保留进程与工作树原有边界。
- 在公共工程指令中明确创建、缩减、回收和失败责任，补足 pnpm、OpenSpec 和技能改名维护规则。
- 单独约束莱卡云日本主力机的任务封存区，禁止把该例外套用到客户端。

## Capabilities

### New Capabilities

- `agent-resources` 让任务创建者负责可丢弃资源，审计与删除分离。保护已有路径、未知归属、外部目标、运行中资源和唯一成果。

### Modified Capabilities

无。

## Impact

依赖 `01-26-1216-node-runtime` 的运行基线。此处验证临时资源行为，`03-26-1216-cleanup-migration` 负责名称、调用方与分发一致性。服务器模板属于 common 的 `use-vps`。
