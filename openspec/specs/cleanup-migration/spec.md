# cleanup-migration Specification

## Purpose

将清理技能统一迁移到 cleanup-agent-resources，保留旧名自然语言触发能力，并确保调用入口与分发记录一致。

## Requirements

### Requirement: 旧名语义兼容

系统 SHALL 将旧名自然语言请求路由至新技能并维持原有授权边界。

#### Scenario: 旧名查进程

- **WHEN** 用户提及 cleanup-agent-team-node-processes 且只要求查看当前任务的 Windows 进程
- **THEN** 加载 cleanup-agent-resources，保留只读预览，不执行终止

#### Scenario: 显式旧路径

- **WHEN** 用户仍指向已退役目录或旧斜杠命令
- **THEN** 给出新入口，未验证宿主别名时不承诺旧命令可用

### Requirement: 分发一致性

系统 SHALL 保持唯一注册入口和可追踪的安装结果。

#### Scenario: 生成目录

- **WHEN** 检查注册表、技能目录和生成页
- **THEN** 名称、路径和版本对应同一技能，生成检查无漂移

#### Scenario: 热安装冲突

- **WHEN** 旧副本仍被宿主选中或无法确定实际加载来源
- **THEN** 报告冲突和未验证范围，暂停受影响的覆盖与删除

#### Scenario: 历史引用

- **WHEN** 检索命中旧对话、已发布日志和现行提示词
- **THEN** 仅迁移现行调用，保留历史原文和兼容样例
