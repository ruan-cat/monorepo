# 从 Git 快照发现提交范围的设计

## Context

`configs-package/commitlint-config/src/skill-scopes.ts` 显式拒绝有 distributedRoots 却无 registry 的配置。移除 JSON 前必须先有可用的离线查询入口，并保护已发布包的旧使用者。

## Goals / Non-Goals

在索引、指定文件组及交互入口间保持归属一致。用户同意将包的 Changeset 和 npm 交付纳入未来工作。保留显式旧模式，不改包格式、公共日志语义或其他仓库配置。

## Decisions

- 使用受信配置中明确给出的分发根。没有 registry 选项时从各根直接子目录读取唯一有效入口。显式传入时继续严格验证旧清单，不能在损坏时静默改用扫描。未启用技能增强的项目保持原行为。
- 复用现有文档快照和 Git 索引读取。按命令声明的输入校验名称，拒绝目录逃逸、模板、目录名与声明不符及重复 ID。索引模式继承 GIT_INDEX_FILE，旧名仅从可核实的旧树取。推荐与校验共用归属规则，区分合法范围和实际匹配。目录单独刷新不得伪装成插件发布。
- 先在包测试和隔离项目启用新模式，再切根配置并核验真实钩子。过渡期把旧派生物只作为关联路径处理，最终移除。与 `26-1227-migrate-commitlint-config-to-esm`、`26-1217-share-git-hooks-config` 协调，先看已落地的配置格式与钩子归属，保留其成果。

## Risks / Trade-offs

不承诺当前的版本号。新增兼容模式可建议 minor，若原有公开用法实际失效则按 major 说明迁移，按 [npm 流程](../../../docs/agent-maintenance.md#npm-包发版) 明确等级。先核对发布产物和已用包，再撤下旧数据。仓内 workspace 测试不能证明公开包可用。回退时先恢复 JSON 再还原旧配置，绝不把漏扫当成成功。
