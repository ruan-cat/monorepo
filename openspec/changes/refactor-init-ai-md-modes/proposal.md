# Proposal

## Why

init-ai-md 25.0.1 将个人偏好和仓库事实放入同一套模板。清理项目后再次初始化，模板 12 仍会无条件补写，六份模板还允许整节替换。四个样本仓库的根指令均超过 32 KiB。需要从生成规则入手，避免跨仓复制和丢失项目例外。

## What Changes

- 为技能重构加入分级派发、预算与返工上限、执行者自测、独立审核及中断接力。旧模板退役前，独立审核必须核对替代规则和负例；交接前复核测试契约、实际行为与交付包的一致性。

- 保留一个技能入口，按意图选择全局、项目或迁移模式。三种模式分别限定写入范围。
- **BREAKING** 项目模式停止无条件安装技能、补写通用模板和整节覆盖。空项目允许不生成文件。保留已有自定义规则及旧入口中独有的内容。
- 把 common 的六份草稿和旧模板按作用域整理为可单独分发的短指令，技能包携带源文件和选用说明。
- 迁移先预览再逐项确认，未验证覆盖时保留原文。以测试和隔离样例作为下游准入条件。

## Capabilities

### New Capabilities

- `instruction-authoring` 管理单入口路由、公共源和可交付副本。
- `project-guidance` 管理项目事实提取、增量维护和旧规则迁移。

### Modified Capabilities

无。当前主规格没有覆盖该技能的能力。

## Impact

修改范围限于 monorepo 的 `ai-plugins/common-tools/skills/init-ai-md/`、关联文档和 `tests/init-ai-md/`。影响使用旧模板的用户。交付给 ruan-cat/common 的 `refactor-init-ai-md-and-distribute-instructions`。本变更不发布插件、不写用户目录、不执行真实仓库迁移。
