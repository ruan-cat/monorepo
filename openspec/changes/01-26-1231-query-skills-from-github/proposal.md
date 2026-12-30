# 让 Router 直接查询最新技能

[系列交接与实施顺序](handoff.md) · 本轮仅提案

## Why

在 21.18.1 中，新增 `pr-body.md` 后 Router 正确列出 6 份资源，手写的 5 项断言却使发布 CI 失败。当前读单个技能还需先取登记文件。用户要的是每次尽快取得最新内容。

## What Changes

- 用 `@octokit/graphql` 直接读取正式源码，默认跟随 `dev`。把同一调用中的提交、目录、正文合并查询，保留指定提交和资源安全边界。
- **BREAKING** 停止依赖 `ai-plugins/skill-registry.json`。自定义数据源必须能提供 GraphQL 读取能力及所需授权，迁移前验证真实配置。保留客户端工具名、参数和响应语义。
- 不引入 R2、同步服务或新发布步骤，不在此组删除仓内清单。

## Capabilities

### New Capabilities

- `skill-router-source` 定义最新读取、固定版本、部分错误及资源发现。

### Modified Capabilities

无。

## Impact

`packages/skill-router-mcp` 和它的独立检查。历史试验见 [设计](design.md)，不能从本机耗时推定云端性能。先用新增资源的反例验证结果，生产切换单独核实。
