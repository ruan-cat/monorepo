# 评估 init-ai-md 的 WorkBuddy 全局规则分发

## Why

`init-ai-md` 已通过 Magpie 给 WorkBuddy 和 WorkBuddy AI 分发公共规则，并校验各自 `app/app-config.json` 的 `personalization.customPrompt`。这不等于证明桌面客户端实际把正文带进新会话。[Magpie #3142](https://github.com/yetone/magpie/issues/3142) 提供了另一个候选：某个未注明构建号的 Windows WorkBuddy 在新会话自动读取了 `~/.workbuddy/rules/`，却没读取配置根目录的 `CODEBUDDY.md` 与 `AGENTS.md`。该报告没有测试 `customPrompt` 或 WorkBuddy AI。

## What Changes

- 提议为两个桌面版本分别建立全局规则加载证据，当前 Magpie 路径为基线，`rules/` 和两个根文件为独立对照。
- 先判断现有路径是否已满足需求；仅当有可复现缺口、新路径在目标版本通过且存在明确的单一写入方时，再提请用户决定是否另行实施。
- 本 PR 只新增待办工件。无论审阅还是合并本 PR，都不授权试跑、修改技能、写本机配置、迁移规则、发版或修改外部 PR。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `instruction-authoring`：补充 WorkBuddy 分发路径的验证、变更准入与现有规则保护要求；是待审增量，尚未同步到主规格。

## Impact

未来可能涉及 `init-ai-md` 的 Magpie 文档和分发校验；如实测表明需要新增写入方，再单独设计其接入，不改项目规则或其他客户端。见 [设计](design.md)、[验收](specs/instruction-authoring/spec.md) 和 [待办](tasks.md)。
