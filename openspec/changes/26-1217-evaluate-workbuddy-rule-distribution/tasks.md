# 实施待办

所有任务保留未勾选。仅在用户后续明确授权后进入试点；试点本身不授权实现、真实 profile 写入或发布。

## 1. 隔离试点

- [ ] [新增] `openspec/changes/26-1217-evaluate-workbuddy-rule-distribution/workbuddy-load-evidence.md` - 在单独获准的 Windows 隔离环境按设计保存两个版本的测试矩阵。记录当前 Magpie 路径、两个根文件与目录候选的分项结果、构建号及正负控制。不可复验记为未知。

## 2. 证据复核与决策

- [ ] [更新] `openspec/changes/26-1217-evaluate-workbuddy-rule-distribution/design.md` - 独立复核证据，按版本提出保留、文档补充、另行审议最小调整或暂缓的建议。若需调整，先说明载体、唯一写入方、旧入口退场与回退；等用户决定后再写实现任务。

## 3. 仅在批准相应方向后

- [ ] [更新] `ai-plugins/common-tools/skills/init-ai-md/references/magpie.md` - 只记录已验证的版本与路径，区分写入、实际加载和未知。方案只需补文档时，不动脚本或清单。
- [ ] [更新] `openspec/changes/26-1217-evaluate-workbuddy-rule-distribution/tasks.md` - 仅当用户另行批准映射变更时，按已选写入方补齐单文件实现任务和防回归任务；写入前严格校验。验收覆盖单次生效、重跑无差异、手写内容及另一版不变、受限回退。
