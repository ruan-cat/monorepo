# WorkBuddy 全局规则分发评估（已终止）

## 2026-12-28 终止决定

本任务已过时，决定放弃双版本试点及后续推广，保留 Magpie 现有分发方式。归档仅保留调查历史。四项待办均未执行（0/4），[规格增量](specs/instruction-authoring/spec.md) 已撤回，不同步到正式规格。

### 为什么过时

- 2026-12-14，仓库已通过 [1db585b5](https://github.com/ruan-cat/monorepo/commit/1db585b5) 接入 Magpie 分发和写入校验。12 月 17 日的 [原提案](proposal.md) 引用了 Rulesync 对用户级规则路径的 [审阅疑问](https://github.com/dyoshikawa/rulesync/pull/4186#discussion_r4946690183)，计划比较两个桌面版的多个加载入口。
- 12 月 21 日，Rulesync 维护者因缺少加载依据，[合并时移除了两个 WorkBuddy 目标](https://github.com/dyoshikawa/rulesync/pull/4186#issuecomment-7904899156)。12 月 23 日，提案人 [确认 Windows 全局指令已统一交给 Magpie 管理，并放弃跟进这两个 Rulesync 目标](https://github.com/dyoshikawa/rulesync/pull/4186#issuecomment-7991196636)。这次路线选择消除了继续为 Rulesync 核实候选路径的动机。

### 调研结论与证据边界

[Magpie #3142](https://github.com/yetone/magpie/issues/3142) 只报告了一个未注明构建号的 Windows 客户端对规则目录和根文件的加载差异，未测试现用的 `personalization.customPrompt` 或国际版。[Magpie 的目标定义](https://github.com/yetone/magpie/blob/main/internal/library/targets.go#L677-L684) 仍使用该字段，注释给出了 5.5.6 的客户端实现依据。仓库历史未见现有入口可复现的加载故障，缺少投入双版本完整测试和迁移的理由。

本轮只复核历史和实现，未实测 WorkBuddy 5.12.1 或 WorkBuddy AI 5.11.7。写入校验无法证明新会话完整加载正文，短标记生效也不能排除长指令截断。今后若出现具体故障，另立任务先验证受影响版本的现有入口及正文完整性，再决定是否比较其他路径。

## 原始待办（仅供追溯）

### 1. 隔离试点

- [ ] [新增] `workbuddy-load-evidence.md` - 在单独获准的 Windows 隔离环境按设计保存两个版本的测试矩阵。记录当前 Magpie 路径、两个根文件与目录候选的分项结果、构建号及正负控制。不可复验记为未知。

### 2. 证据复核与决策

- [ ] [更新] `design.md` - 独立复核证据，按版本提出保留、文档补充、另行审议最小调整或暂缓的建议。若需调整，先说明载体、唯一写入方、旧入口退场与回退；等用户决定后再写实现任务。

### 3. 仅在批准相应方向后

- [ ] [更新] `ai-plugins/common-tools/skills/init-ai-md/references/magpie.md` - 只记录已验证的版本与路径，区分写入、实际加载和未知。方案只需补文档时，不动脚本或清单。
- [ ] [更新] `tasks.md` - 仅当用户另行批准映射变更时，按已选写入方补齐单文件实现任务和防回归任务；写入前严格校验。验收覆盖单次生效、重跑无差异、手写内容及另一版不变、受限回退。
