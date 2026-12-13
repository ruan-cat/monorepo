# 修复 Lychee Markdown 扫描范围

## Why

`init-prettier-git-hooks` 的提交钩子示例和 CI 模板使用仓库根目录下的递归通配符 `**/*.md`。Lychee 0.24.2 在展开此通配符时会进入 Git 已忽略的目录，导致本机提交校验耗时随临时目录和副本规模增长，且会把不属于项目维护范围的 Markdown 纳入检查。

在 common 上，仅枚举输入就超过 15 秒，进入了 `.local/content-pr-base/`。改成 Lychee 的目录输入后，真实钩子的链接检查耗时 333 毫秒，0 条错误。Nitro 仓库也实测出现扫描范围膨胀。模板具有全局分发影响，当前仅确认这两个实际下游命中，不能据此推断大量仓库已发生提交阻塞。

## What Changes

- 修正 monorepo 中 `init-prettier-git-hooks` 的钩子接入示例、迁移说明和验证指引。日常检查在仓库根使用 `--extensions md .`。提交门禁检查 Git 本次提交所使用的最终快照，配置、受管 Markdown 和本地链接目标均按该快照解析。用隔离仓的真实提交验证覆盖与失败恢复。
- 将本地链接门禁从按文档数量选配改为项目默认能力，移除以 `docs/` 存在且 Markdown 超过 50 份作为接入前提的规则。目标范围是 `D:/code/ruan-cat` 下的全部实际工作仓库，逐仓迁移旧命令或补齐缺失门禁。
- 保留本机离线链接和标题锚点的硬门禁，以及项目已有的密钥扫描、格式化和自定义钩子。停止默认分发 Lychee 链接检查 Workflow，已有链接检查 CI 仅登记，独立的 PR 格式化 Workflow 沿用现有行为。
- 为技能源验证、分发版本核对、已安装副本验收、下游试点和全量分批迁移建立可独立验收的阶段。已知仓库逐一入册，正式发布及远端操作另按项目与用户授权执行。
- 在独立会话中实施。本轮交付仅为 OpenSpec 工件。

## Capabilities

### New Capabilities

- `markdown-link-check-scope`：定义分发技能如何选取 Markdown 检查范围、保留链接门禁，以及如何验证迁移后的真实入口。

### Modified Capabilities

无。

## Impact

- 上游为 monorepo 的 `ai-plugins/common-tools/skills/init-prettier-git-hooks/` 及该技能现有测试。正式分发需以发布预演核对实际影响范围，包括其他插件元数据和共享 registry。
- 目标目录当前确认 21 个直属工作仓库，另有 `SmallAliceWeb/drill-docx` 这一嵌套 Git 根待判定。首个试点为 `learn-nitro-starter-with-vercel`，补齐门禁试点为 `01s-12psi`，通过后分批覆盖其余已确认仓库。范围外的 common 单列为已知回归参照。
- Git 忽略的本地副本与明确批准的路径排除不进入扫描。已跟踪的项目自维护文档应作为覆盖基准，既有规则导致的漏检须在激活前处理。Prettier、markmv 或其他工具使用的通配符不在本变更范围内。
