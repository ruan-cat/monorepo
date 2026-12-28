# 修复 Lychee Markdown 扫描范围

## Why

`init-prettier-git-hooks` 的提交钩子示例和 CI 模板使用仓库根目录下的递归通配符 `**/*.md`。Lychee 0.24.2 在展开此通配符时会进入 Git 已忽略的目录，导致本机提交校验耗时随临时目录和副本规模增长，且会把不属于项目维护范围的 Markdown 纳入检查。

在 common 上，仅枚举输入就超过 15 秒，进入了 `.local/content-pr-base/`。改成 Lychee 的目录输入后，真实钩子的链接检查耗时 333 毫秒，0 条错误。Nitro 仓库也实测出现扫描范围膨胀。模板具有全局分发影响，当前仅确认这两个实际下游命中，不能据此推断大量仓库已发生提交阻塞。

## What Changes

- 修正 `init-prettier-git-hooks` 中已启用 Lychee 的工作树检查示例和链接检查模板。以仓库根目录为基准，使用 Git 来源清单和 Lychee 原生 `--files-from`，保持现有接入条件、钩子顺序和 Workflow 分发策略。
- 在固定隔离样本中用 Git 清单核对受管来源，验证忽略副本不入选、真实断链和坏锚点仍能拦截。单列跟踪文件与忽略规则的冲突，比较耗时仅作诊断。
- 交付限于技能源和隔离回归，Nitro 仅作只读对照。验收和停止条件见 [任务清单](./tasks.md)。

## Capabilities

### New Capabilities

- `markdown-link-check-scope`：定义 Lychee 工作树扫描的输入边界与离线检查行为。

### Modified Capabilities

无。

## Impact

影响范围为 `ai-plugins/common-tools/skills/init-prettier-git-hooks/` 及相关回归用例。已安装副本和下游仓库不会随源码修复自动更新。其他工具的通配符不在范围内。

默认接入、CI 策略、提交快照、发布和跨仓迁移保留在 [后续待讨论事项](./design.md#后续待讨论事项)，不作为本变更完成条件。
