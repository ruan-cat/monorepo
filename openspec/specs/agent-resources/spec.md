# agent-resources Specification

## Purpose

规范 Agent 临时资源的只读审计、独占目录回收、授权范围内的定时回收及清理技能入口，保护历史数据与在用资源。

## Requirements

### Requirement: 已有目录只读

系统 SHALL 仅审计显式指定的已有目录，不向该入口授予删除能力。

#### Scenario: 旧副本

- **WHEN** 用户指定很早创建的历史目录并提供标记文件
- **THEN** 报告规模与风险，目录和标记不变

#### Scenario: 链接边界

- **WHEN** 目录树包含外部 Junction、符号链接或挂载
- **THEN** 不进入外部目标，报告阻断

### Requirement: 任务独占回收

系统 SHALL 将自动移除限定为当前调用创建且已确认可丢弃的目录。

#### Scenario: 安全退出

- **WHEN** 前台命令成功且目录身份稳定、无占用和保护项
- **THEN** 移除当前独占目录并复核消失，输出结果

#### Scenario: 失败或状态未知

- **WHEN** 命令失败、目录被替换、存在保护数据或占用无法确认
- **THEN** 保留目录并说明原因，命令失败时保留其退出状态

#### Scenario: 任一规模阈值

- **WHEN** 单次工程达到 1 万项或 500 MiB
- **THEN** 先缩减或分批，大型副本用完立即安排安全回收

### Requirement: 定时回收例外

系统 SHALL 只允许在明确授权的主机、范围和条件下启用定时回收。

#### Scenario: 时间边界

- **WHEN** 专用范围内任务已结束，分别恰好达到所属配置期限和超过该期限
- **THEN** 只有超过期限且确认无占用、无保护数据并可安全回收的任务可进入候选

#### Scenario: 其他路径

- **WHEN** 目录位于授权的专用范围外，或任务结束状态、占用、安全性无法确认
- **THEN** 即使陈旧也不进入定时回收

### Requirement: 清理技能旧名兼容

系统 SHALL 将旧名自然语言请求路由至 cleanup-agent-resources，并保留原请求的授权边界。

#### Scenario: 旧名查进程

- **WHEN** 用户提及 cleanup-agent-team-node-processes 且只要求查看当前任务的 Windows 进程
- **THEN** 加载 cleanup-agent-resources，保留只读预览，不执行终止

#### Scenario: 显式旧路径

- **WHEN** 用户仍指向已退役目录或旧斜杠命令
- **THEN** 给出新入口，未验证宿主别名时不承诺旧命令可用

### Requirement: 清理技能分发与安装边界

系统 SHALL 保持唯一注册入口，记录实际加载来源与安装核验结果以便追踪，目录新鲜度及生成检查遵循 [skill-catalog](../skill-catalog/spec.md)。

#### Scenario: 安装来源冲突

- **WHEN** 旧副本仍被宿主选中或无法确定实际加载来源
- **THEN** 报告冲突和未验证范围，暂停受影响的覆盖与删除

#### Scenario: 历史引用

- **WHEN** 检索命中旧对话、已发布日志和现行提示词
- **THEN** 仅迁移现行调用，保留历史原文和兼容样例
