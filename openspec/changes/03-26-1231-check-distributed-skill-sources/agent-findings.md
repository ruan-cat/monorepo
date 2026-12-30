# 从正式入口验证分发依赖 · 风险

**active** 缺清单可能把确定断链降成待复核。依据为 packages/skill-check/src/dependencies.ts 的 registered 判定，参见 [本组设计](design.md)。这是待验证的迁移风险。同一缺失依赖分别给完整、单款和旧基线输入，核对中央、离线与分发结果。

**active** central.ts 的 unchanged 分支可能沿用旧规则。用同树、未到期、旧标识样本证明重新静态检查，再验证成功后才复用。

**active** Creator 主入口与 evaluation.md 目前只列通用检查命令。若新增范围参数，S3 必须从隔离安装目录按两份指引验证，不以仅检查包内 CLI 代替。

后续按 [任务清单](tasks.md) 记录验证结果，见 [系列交接与实施顺序](../01-26-1231-query-skills-from-github/handoff.md)。

现有 installation-contract 已覆盖交付路径。API、包 CLI 与独立 Creator 副本实际对照位于 distribution.test.ts，新增 2.16。
