# 从 Git 快照发现提交范围的任务

[系列交接与实施顺序](../26-1231-01-26-1231-query-skills-from-github/handoff.md) · [本组设计](design.md)

与 01、03、04 独立。先看现行包导出及根配置文件，另一个 ESM 变更若已落地，先定位对应路径。

## 1. 试点批次

- [x] [修改] `configs-package/commitlint-config/src/tests/skill-scopes.test.ts` - 1.1 同一批文档构造仅指定根、显式旧登记、坏登记、模板与冲突的对照。

- [x] [修改] `configs-package/commitlint-config/src/skill-scopes.ts` - 1.2 允许省略 registry，从受信根发现原名；显式旧模式严格失败，保留删除、改名和发布例外。

## 2. 主体任务

- [x] [修改] `configs-package/commitlint-config/src/get-default-scope.ts` - 2.1 对齐交互与机器来源，防止工作树草稿污染暂存判断。

- [x] [修改] `configs-package/commitlint-config/src/tests/scopes-cli.test.ts` - 2.2 验证临时索引、删除与移动、非法配置、非增强模式及旧配置兼容。

- [x] [修改] `tests/init-prettier-git-hooks/commit-scope-contract.test.ts` - 2.3 验证单款原名、跨技能、目录派生变更与真发布，显式配置错误仍被拒绝。断言旧模式 sources 返回保留，源码模式的来源与快照一致。

- [x] [修改] `commitlint.config.cjs` - 2.4 本仓切换到根目录发现，过渡期保留关联文件归属，不借机改配置模块格式。

- [x] [修改] `configs-package/commitlint-config/README.md` - 2.5 写明两种输入方式、启用条件、升级与回退步骤。

- [x] [新增] `.changeset/26-1231-discover-skill-scopes.md` - 2.6 在实施阶段确认版本等级并按仓库规范生成变更集，日期按实际创建日调整。

- [x] [修改] `agent-progress.md` - 2.7 完成并分别记录包构建、真实钩子、Changeset 发布 PR、npm 实际产物与标签、分支同步及保留例外的状态与证据，不能仅更新文档勾完。

## 检查点与分工

- **C1 · 1.1～1.2**。主代理确定来源语义，中档按固定期望写对照。包内 `pnpm run test -- src/tests/skill-scopes.test.ts` 核对好根、重复 ID、坏旧清单。
- **C2 · 2.1～2.5**。主代理负责索引和配置，接口冻结后分别委托 2.2 CLI 和 2.3 钩子夹具。先构建待测包，再验真实索引与旧配置，不借主检出旧产物证明新能力。
- **C3 · 2.6～2.7**。主代理独占版本和发布。分别核对 PR、已审 SHA、npm 版本与标签、同步结果。恢复先查原回执，未获交付条件只保留对应待办。

## 验证与停止

在包内 pnpm run build 和 pnpm run test，根目录执行 pnpm exec vitest run --config tests/vitest.config.ts tests/init-prettier-git-hooks/commit-scope-contract.test.ts。用隔离索引复现“暂存后再改”。公共包交付按 docs/agent-maintenance.md 的八步流程逐段核对 Changesets PR、rebase 合并、发布、npm 实际版本与标签、同步及收尾。没有交付条件只登记待办，不能把 workspace 结果写成已发布。

达标即停。遇到失败先记录实际输入和反例，仅对有新证据的差距复测。范围内缺项先更新本组工件并严格校验。无新证据或需改变承诺时保留未完成项，不用增加重试次数换取通过。
