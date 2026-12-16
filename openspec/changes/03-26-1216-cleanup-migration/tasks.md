## 1. 试点

- [x] [修改] `tests/cleanup-agent-resources/vitest.config.ts` - 核对具名项目使用新 ID，保留三套测试入口与超时
- [x] [修改] `tests/ruancat-skill-creator/test_inspect.py` - 更新分发技能样本 ID，运行 Creator 回归

## 2. 调用方与旧能力

- [x] [修改] `ai-plugins/common-tools/skills/cleanup-agent-resources/SKILL.md` - 核对目录、name 和旧名自然语言说明，明确显式路径迁移
- [x] [修改] `ai-plugins/common-tools/skills/cleanup-agent-resources/evals/triggers.json` - 保留旧名请求并覆盖新资源问法和相邻反例
- [x] [修改] `ai-plugins/common-tools/skills/cleanup-agent-resources/evals/evals.json` - 核查历史题保留、只读与授权执行边界
- [x] [修改] `tests/cleanup-agent-resources/agent-team-node-cleanup.test.ts` - 从新目录运行既有进程回归，核对实际执行与跳过范围
- [x] [修改] `tests/cleanup-agent-resources/agent-team-node-cleanup-structure.test.ts` - 从新路径验证 PowerShell 脚本与资源引用完整
- [x] [修改] `tests/cleanup-agent-resources/worktree-cleanup.test.ts` - 切换技能路径和注册表断言，复验工作树保护
- [x] [修改] `tests/vitest.config.ts` - 对齐独立清理测试项目说明，保留原有排除边界
- [x] [修改] `vitest.config.ts` - 接入新具名测试项目与配置路径，确认可定向运行
- [x] [修改] `common/通用提示词.md` - 更新独立 common 仓的现行清理问法和调用名，保留标题编号与历史原文

## 3. 注册与分发准备

- [x] [修改] `ai-plugins/common-tools/CHANGELOG.md` - 说明目录改名、旧名触发边界、迁移步骤与资源能力
- [x] [修改] `ai-plugins/dev-skills/CHANGELOG.md` - 记录 OpenSpec 分组、日期与单目标命名规则
- [x] [修改] `ai-plugins/skill-registry.json` - 由生成器迁移清理技能唯一 ID 与入口，同步本轮受影响技能版本并校验
- [x] [修改] `ai-plugins/docs/skills-catalog.md` - 由生成器更新目录页，复查新链接和版本并执行 --check
- [x] [修改] `ai-plugins/common-tools/.claude-plugin/plugin.json` - 同步 common-tools 的 claude 插件版本，核对分发入口
- [x] [修改] `ai-plugins/common-tools/.codex-plugin/plugin.json` - 同步 common-tools 的 codex 插件版本，核对分发入口
- [x] [修改] `ai-plugins/common-tools/.cursor-plugin/plugin.json` - 同步 common-tools 的 cursor 插件版本，核对分发入口
- [x] [修改] `ai-plugins/dev-skills/.claude-plugin/plugin.json` - 同步 dev-skills 的 claude 插件版本，核对分发入口
- [x] [修改] `ai-plugins/dev-skills/.codex-plugin/plugin.json` - 同步 dev-skills 的 codex 插件版本，核对分发入口
- [x] [修改] `ai-plugins/dev-skills/.cursor-plugin/plugin.json` - 同步 dev-skills 的 cursor 插件版本，核对分发入口

完成本地任务不代表已发布、已安装或真实模型已选对技能。按 design.md 分别记录路由、热安装与最终分发状态。
