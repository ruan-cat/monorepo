# Creator 检查器分发改造待办

交给后续独立会话。先完成试点和方案决策，未经选择不执行改造。当前 [设计与基线](./design.md) 和 [验收要求](./specs/creator-checker-distribution/spec.md) 供复核。

## 1. 先用小样本验证

- [ ] [调查] `ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs` - 区分自有检查逻辑、第三方依赖、运行时和许可体积，记录整个技能安装后的大小。
- [ ] [验证] `packages/skill-check/tests/distribution.test.ts` - 在独立夹具上记录当前版本的离线运行、首装、升级、缺件检出和回滚结果。
- [ ] [试点] `packages/skill-check/src` - 只在试验副本中改变一条规则，另做一次纯依赖变化，对比候选方案的审核差异与交付大小。

## 2. 明确方案和边界

- [ ] [决策] `openspec/changes/26-1228-redesign-creator-skill-check-distribution/design.md` - 汇总相同样本的结果、兼容差异和回退步骤，请维护者选择方案。没有可行方案时保留现状。
- [ ] [核对] `packages/skill-check/package.json` - 确认现有检查命令、私有包边界和安装前提。单独列出需要额外授权的发布或服务变更。

## 3. 在后续会话实施和验收

- [ ] [实施] `packages/skill-check/scripts/creator-bundle.mjs` - 按选定设计调整生成与只读校验，普通构建不得意外写入技能目录。
- [ ] [实施] `ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/` - 通过正式生成流程交付候选入口，验证不依赖宿主仓库和本机路径。
- [ ] [验证] `packages/skill-check/tests/distribution.test.ts` - 覆盖两种依赖布局、离线安装、规则等价、JSON 与退出码、损坏样本和版本回滚。
- [ ] [同步] `packages/skill-check/README.md` - 写清源码归属、安装前提、生成、验证、故障恢复和不应直接编辑的文件。
- [ ] [复核] `ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md` - 核对公开命令、旧题和新反例，运行现有 Creator 回归与注册表、目录校验。
