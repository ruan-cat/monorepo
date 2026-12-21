# 迁移清理技能名称与分发入口

## Why

原名称只描述 Node 进程，无法覆盖临时工程和 Git 工作树。直接移动目录会让显式调用、目录页、测试项目和已安装副本指向不同版本。

## What Changes

- **BREAKING** 将 `cleanup-agent-team-node-processes` 迁移为 `cleanup-agent-resources`，同步源码、测试、注册表、生成目录与现行通用提示词。
- 保留旧名自然语言问法与进程清理能力，显式路径和命令迁往新名。
- 区分本地结构、真实路由和终端安装结果，发布操作仍按各自授权执行。

## Capabilities

### New Capabilities

- `cleanup-migration` 形成唯一可发现的新入口并保留已有能力。不为兼容复制第二套技能，不将自然语言兼容扩展为宿主命令别名。

### Modified Capabilities

无。

## Impact

依赖 `02-26-1216-agent-resources` 的能力边界及 `01-26-1216-node-runtime` 的运行基线。monorepo 提供分发源码，common 维护现行通用提示词。历史对话、已发布日志及专门的兼容样例保留旧名。
