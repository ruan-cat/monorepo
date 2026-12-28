# 仓库接入 Lychee 本地链接检查

## Purpose

[Markdown 链接检查范围](../markdown-link-check-scope/spec.md) 定义扫描哪些文档以及如何判定断链。本规格说明如何将 Lychee 接入仓库现有的提交流程，并验证离线检查能否拦截含有断链的提交。

## Requirements

### Requirement: 保留仓库现有的检查机制

接入或更新 Lychee 时 MUST 保留仓库已有的钩子管理方式、保护规则和检查顺序。未经授权不得新增或更改 CI 门禁。

#### Scenario: 本地已接入，CI 仍有漏扫

- **WHEN** 本地提交钩子已调用 Lychee，但现有 CI 漏扫了受管文档
- **THEN** 复用本地入口，不重复添加检查，单独记录 CI 的覆盖缺口

### Requirement: 本地验收以 Git 实际执行的钩子为准

本地验收 MUST 核对 Git 实际启用的 `pre-commit` 钩子、Lychee 的输入清单和检查结果。仓库已有链接检查工作流时，单独记录 CI 结果。

#### Scenario: 离线检查生效

- **WHEN** 通过提交钩子分别检查有效链接、缺失文件和失效锚点
- **THEN** Lychee 实际检查了预期文档，有效链接通过，缺失文件和失效锚点均能阻断提交

#### Scenario: 已配置但钩子未执行 Lychee

- **WHEN** 已安装技能或写入配置，但 Git 提交时跳过了 Lychee
- **THEN** 本地验收不能通过，即使钩子退出码为零或 CI 已通过
