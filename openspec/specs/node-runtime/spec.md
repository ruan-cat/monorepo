# node-runtime Specification

## Purpose

统一本仓与关联仓库的 Node.js 运行基线，确保开发环境和 CI 能使用临时目录回收所需的接口。

## Requirements

### Requirement: 自有包的最低运行版本

系统 SHALL 在自有包中声明 `engines.node` 为 `>=24.24.0`。

#### Scenario: 旧版消费者

- **WHEN** 检查仍运行旧 Node 的消费环境
- **THEN** 明确其低于支持下限，提示升级，不自动修改机器版本

#### Scenario: 版本反例

- **WHEN** 文件是外部依赖锁定数据或专门用于校验旧版本的输入
- **THEN** 保留原始数据并记录排除理由

### Requirement: 验证环境一致性

系统 SHALL 将适用的版本文件和 CI Node 选择固定到 `24.24.0`。

#### Scenario: 工作流覆盖默认值

- **WHEN** 工作流同时存在复合 Action 默认值和独立的 Node 设置
- **THEN** 两者均选用 24.24.0，进程验证能够访问临时目录释放接口

#### Scenario: 重复检出

- **WHEN** 本机与服务器检出属于同一仓
- **THEN** 分别记录检出和验证结果，源码仓只计一次，不能用本机结果代替远端结果
