# 技能开发与维护

先确定要维护的源码。仅供当前项目使用的技能放在项目的 `.agents/skills/`，本仓对外分发的技能放在 `ai-plugins/<插件>/skills/<技能名>/`。请在源码中修改，安装副本会在更新时被替换。

## 创建一款技能

从 [ruancat-skill-creator](../common-tools/skills/ruancat-skill-creator/SKILL.md) 开始。先写一个应该触发的请求、一个容易误选的相邻请求和预期产物，再确定入口、脚本与资源。按 [本仓 YAML 约定](../../docs/agent-maintenance.md#skillmd-的-yaml) 声明名称、描述和必要依赖，说明缺少依赖时如何处理。新增分发技能还要在所属插件的 README 中登记。

## 整改现有技能

「选错了技能」和「选对后漏了一步」需要不同的证据。先保留原请求、旧入口、题集与实际结果，沿脚本、模板和调用方确认影响范围，再按 [单款维护与整仓整改](../common-tools/skills/ruancat-skill-creator/SKILL.md#单款维护与整仓整改) 处理。

按 [评测规则](../common-tools/skills/ruancat-skill-creator/references/evaluation.md) 保留旧题，补上能复现问题的反例和正常对照。写法可参考 Creator 的 [触发题](../common-tools/skills/ruancat-skill-creator/evals/triggers.json) 和 [执行题](../common-tools/skills/ruancat-skill-creator/evals/evals.json)。复测时分别记录是否选中、是否生成正确产物、是否在指定边界停下。

## 查阅和记录事故

[record-bug-fix-memory](../common-tools/skills/record-bug-fix-memory/SKILL.md) 提供三种用法。

- [查阅历史](../common-tools/skills/record-bug-fix-memory/references/retrieval.md) 时，从项目现有入口定位相关案例，只读命中项。
- [记录已验证的修复](../common-tools/skills/record-bug-fix-memory/references/recording.md) 时，只写项目案例和索引。
- 旧项目可原位查阅。准备搬迁时先按 [迁移说明](../common-tools/skills/record-bug-fix-memory/references/migration.md) 逐项预览差异和回退方法。

要把案例提炼为本仓规则，再按授权使用 [skill-hardening-from-incidents](../../.agents/skills/skill-hardening-from-incidents/SKILL.md)。跨技能的通用问题交给 [Creator](../common-tools/skills/ruancat-skill-creator/SKILL.md#何时维护-creator-自身) 复核。记录事故不包含修改规则、更新项目指令或写入 Memorix 的授权。

## 只检查一个技能

从本仓根目录调用 Creator 自带的 [只读检查器](../common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs)。以下命令检查 `init-ai-md`，将最后的目录换成目标技能即可。

```sh
node ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs ai-plugins/common-tools/skills/init-ai-md
```

静态检查覆盖入口、题集、附件和可核对的历史差异。`behavior=not_run` 表示尚未验证真实触发和执行。实际调用模型前应确认评测与材料外发范围。需要了解多仓检查结果时，查阅 [中央巡检说明](../../packages/skill-check/README.md#中央巡检)。

## 准备发布

对照 [维护细则](../../docs/agent-maintenance.md#技能分发与市场) 和 [release-ai-plugins](../common-tools/skills/release-ai-plugins/SKILL.md) 核对变更范围。先做 [本地预演](../common-tools/skills/release-ai-plugins/SKILL.md#本地版本准备入口)，检查版本、插件清单、安装说明和变更记录。正式写入、推送及安装各按授权范围执行。只想使用已有技能时，直接看 [安装与更新](./use-vercel-skills-install.md)。

返回 [AI 插件总览](./README.md)。
