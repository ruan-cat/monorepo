# 02 技能依赖与改名影响检查

## Why

`install-skills` 的接入脚本直接导入 `init-ai-md/scripts/optional-clients.mjs`。现有静态增量检查看到提供方改名后仍可能跳过未编辑的调用方，等到安装后才暴露错误。

## What Changes

- 使用技能原有的 `metadata.dependencies`，区分必需协作、可选说明、运行时资源和外部 URL，报告具体来源与目标。
- 同时分析基线与当前快照。删除、改名及接口实现变化都能触发关联技能复查。只对有证据的断链报错。
- 通过受控的安装布局测试验证导出与参数。Lychee 继续检查普通文档链接，复用已有扫描边界。
- 共用本仓私有检查包、Creator 独立脚本和现有 CI，保留只读、离线与私有仓计数限制。

## Capabilities

### New Capabilities

- `skill-dependency-integrity` 覆盖跨技能依赖判定、反向影响、安装契约和可复核的失败回执。

### Modified Capabilities

无。现有指令编写职责和变更审核要求保持有效。

## Impact

先用 `init-ai-md`、`install-skills`、`release-ai-plugins` 验证，再盘点本仓全部分发与自有局部技能。改动涉及 `packages/skill-check`、Creator、仓内测试及工作流。保留现有 Registry 结构，不新增业务仓脚本，不激活其他仓钩子，不触发安装、发布或模型外发。
