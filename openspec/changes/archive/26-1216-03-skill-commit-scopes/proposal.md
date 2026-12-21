# 03 · 让技能原名出现在 Git 提交范围

## Why

读 Git 历史时应能从标题认出具体技能。对 `9d396b15` 及之前最近 100 条涉及 `ai-plugins/` 的提交，用当时根配置的默认解析器提取 scope，结果为 0 条，即使已经写了技能名，带 emoji 或 `!` 的标题仍可能绕过枚举校验。

## What Changes

- 为 `@ruan-cat/commitlint-config` 新增可选能力，让交互候选、合法范围、暂存推荐和只读查询共享同一项目配置。直接使用技能原名，同名包只显示一次。
- **BREAKING（限本仓启用后的提交门禁）** 本仓拒绝解析失败、非法范围及明确只改一款技能却未包含该名称的普通提交。为现有自动化和真实批量操作界定例外。未启用的其他项目保留原行为。
- 让 `git-commit` 和 `use-other-model` 区分允许操作的路径与标题范围，旧封包可用。保留内容审查、重命名配对与并发保护。
- 同步根钩子和 `init-prettier-git-hooks` 的条件式模板，覆盖 Prettier、Oxfmt 两种路径。验证发布日志能消费相同标题。

## Capabilities

### New Capabilities

- `skill-commit-scopes`：从项目与 Git 变更推导、传递、校验技能范围，并保持标题消费者兼容。

### Modified Capabilities

无。`changelog-parsing-verification` 中关于常规标题、emoji、破坏性标记及链接的既有要求继续适用。对新标题补联合回归，保留历史非标准标题的宽容读取。

## Impact

涉及共享配置包及其 CLI、仓库根配置、发布工具、三款分发技能和对应测试。沿用 01 的 Registry 来源和 02 的反向影响分析。范围限本仓，安装与提交测试只在隔离样本中进行。保留工作区差异，不向其他仓库推广，不自动安装真实钩子、提交、发包或发布插件。
