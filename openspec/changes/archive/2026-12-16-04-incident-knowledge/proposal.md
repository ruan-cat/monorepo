# 04 · 项目事故知识与技能分离

## Why

项目局部 `record-bug-fix-memory` 把流程、索引和 20 份事故绑在同一个安装目录。它与 `init-ai-md` 内置模板同标 2.0.0，却分别指导更新三份根指令和保留重定向文件，两者都可能让 Agent 未经确认就写 Memorix。模板在批量发现时被过滤，升级也没有覆盖项目定制的行为测试。

## What Changes

- 将 `record-bug-fix-memory` 作为 `common-tools` 正式分发技能，提供记录、查阅、迁移、异常停止和独立题集。项目只需可离线阅读的事故索引和案例。
- **BREAKING** 本仓事故的正式入口迁至 `docs/incidents/README.md`。保留旧案例原文与索引信息，逐项验证所有读者和回退路径后才退役原有副本。新版本停止分发可直接发现的同名嵌套模板，旧项目仍可原地读取。
- `init-ai-md` 维护项目入口并识别旧布局。事故经验的规则提炼归项目 `skill-hardening-from-incidents`，通用技能缺口归 Creator。记录、同步记忆、改规则各有独立写入边界。

## Capabilities

### New Capabilities

- `incident-knowledge` 管理已解决事故的存储、查阅、授权、无损迁移与技能升级。

### Modified Capabilities

- `project-guidance` 增加事故索引发现与旧布局兼容要求，延续现有增量维护、逐项可撤销和空项目零新增要求。

## Impact

仅在 monorepo 试点。受影响部分包括根项目指令、原事故目录、技能分发与检查、云环境初始化提示和测试。使用 01 的目录生成、02 的依赖检查和 03 的技能原名约定。其他项目、已安装副本、真实记忆库及发版操作均保持原状。
