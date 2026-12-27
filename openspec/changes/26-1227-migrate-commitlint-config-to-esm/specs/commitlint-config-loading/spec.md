# Commitlint 项目配置加载

## Purpose

项目可以按需选择 Commitlint 配置格式。配置加载应保护已有项目的提交行为，让范围推荐、交互式提交和自动校验在迁移前后使用一致的规则和范围来源。

## ADDED Requirements

### Requirement: 保留旧项目入口

系统 MUST 保留原有 require 调用方式和 CLI 行为，移除兼容性须单独批准。

#### Scenario: 旧项目升级

- **WHEN** 项目继续用 require 获取预设并指定原有 CJS 配置
- **THEN** 原命令、查询结果和消息校验退出码保持一致

### Requirement: 显式查询受信配置

范围查询 SHALL 只加载显式指定的项目内相对路径指向的受信 CJS 或 MJS 普通文件。

#### Scenario: 默认导出等价

- **WHEN** 用户分别指定已启用相同 `skillScopes` 的 CJS 配置和 MJS 默认导出，用文件清单或暂存区查询同一组文件
- **THEN** 两次查询均成功，标准输出各只有一份等价 JSON，诊断信息写入标准错误

#### Scenario: 路径不合规

- **WHEN** 配置路径为绝对路径、越界、经过符号链接或指向非普通文件
- **THEN** CLI 在执行配置前拒绝请求并以非零状态退出

#### Scenario: 缺少查询能力

- **WHEN** 配置缺少所需查询能力或 MJS 缺少默认导出
- **THEN** CLI 以非零状态退出，将原因写入标准错误，标准输出为空

### Requirement: 初始化保护已有入口

初始化程序 MUST 保持旧项目同格式初始化的既有行为，每个新项目只生成一个配置入口。

#### Scenario: CJS 项目重复初始化

- **WHEN** 现有 CJS 项目按原命令再次初始化
- **THEN** 提示和写入行为与迁移前相同，不额外生成 MJS 入口

#### Scenario: 已有配置与所选格式冲突

- **WHEN** 项目已有另一格式的配置或同时存在两个入口，即便指定了 `--force`
- **THEN** 程序在写入前停止并提示处理冲突，不覆盖原配置或 `.czrc`，也不额外生成入口

#### Scenario: 首次初始化

- **WHEN** 空项目明确选择 MJS 模板
- **THEN** 只生成一个 Commitlint 配置文件并提供默认导出

### Requirement: 迁移后各工具读取一致的配置

用户明确选择迁移后，提交工具链 MUST 使用同一项目配置。

#### Scenario: 迁移项目提交相同改动

- **WHEN** 用户在 Windows 和 Linux 上通过交互助手、范围查询、Git 钩子及 CI 处理同一组变更和消息
- **THEN** 可选范围、推荐依据及消息放行或拒绝结果均与迁移前一致

### Requirement: Utils 兼容入口独立验收

迁移项目配置时系统 SHALL 继续提供 Utils 对外承诺的运行时、声明和命令行入口。

#### Scenario: 旧调用方仍使用专用路径

- **WHEN** Commitlint 已能加载 MJS，但仍有消费者通过根 require、node-cjs 子路径或旧版 TypeScript 读取 Utils
- **THEN** 安装包仍能提供对应入口及声明，任何删除决定都需要独立的消费者迁移和回滚证据
