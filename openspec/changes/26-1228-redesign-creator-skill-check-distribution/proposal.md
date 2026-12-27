# 重新设计 Creator 检查器的分发与审阅方式

## Why

[PR #179](https://github.com/ruan-cat/monorepo/pull/179) 更换构建工具后，[skill-check.mjs](../../../ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs) 的差异超过三万行。维护者很难从中看出检查规则改了什么，也很难判断安装后的技能是否仍然可靠。

## What Changes

- 在独立任务中重新评估检查器的交付方式。先量化体积和审核成本，再选择方案，允许改变目前的单文件设计。
- 让维护者能够从正式源码审阅规则、定位依赖变化，并验证实际交付给用户的内容。
- 以脱离开发仓库的首装、升级、离线运行和回滚为验收场景。任何改变命令、依赖前提或旧版本兼容性的方案都需先说明影响并由维护者确认。

## Capabilities

### New Capabilities

- `creator-checker-distribution` 规定 Creator 检查器如何交付、追溯、复核和恢复。

### Modified Capabilities

无。保留现有检查规则及诊断语义。

## Impact

涉及 [私有检查包](../../../packages/skill-check/README.md)、[生成器](../../../packages/skill-check/scripts/creator-bundle.mjs)、Creator 的技能入口、分发测试和可能受影响的安装流程。中央巡检作为行为对照，默认保持不变。

本 change 只在 #179 中登记。实施留给后续独立会话，不计入本次工具链迁移的验收项，也不在此决定发包、上线新服务或删除旧入口。
