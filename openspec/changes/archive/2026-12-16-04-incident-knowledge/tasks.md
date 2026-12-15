# 04 · 事故知识迁移任务

## 接手与交接（Handoff）

本变更的唯一任务源是本页。按 **01 文档 → 02 依赖 → 03 提交 → 04 事故** 推进。先复核 01 生成目录、02 影响清单、03 提交范围。收尾独立核验事故逐项可回读、旧入口引用和四批联测，未满足授权的退役项保持未完成。

1. 恢复时先读 [交接快照](agent-progress.md) 和 [持续发现](agent-findings.md)，核对分支、HEAD、暂存与未暂存差异。对照 [提案](proposal.md)、[设计](design.md)、本目录 `specs/` 和首个未完成项，用 `openspec instructions apply --change 04-incident-knowledge --json` 复核进度。
2. 主代理只统筹、定边界、验收和更新工件。执行者收到条目编号、文件白名单、依赖、验收和停止条件，只交回差异、命令结果、未决项与建议。独立审核者不得审核自己的改动，按真实入口复核失败反例和放行对照。退回原负责人修正后再审，普通进度与审查无需用户介入。
3. 每完成试点、单项验收、交接、审核返工或遇到阻塞，立即覆盖快照，写当前编号、已验结果、剩余风险、下一条命令和证据位置。同步去重发现，压缩前及恢复后复核。发现缺项时先改本页，按影响更新规格或设计，执行 `openspec validate 04-incident-knowledge --strict` 后继续。仅主代理在证据通过后勾选。
4. 按当前授权推进。新增或改变 CI 门禁、真实钩子安装、外发、批量迁移、删除、提交及发布分别核对授权。仅暂停受影响的步骤。改分发技能时按根 AGENTS.md 执行两项 Creator 回归，核对 Registry 和 01 目录。验收完成时标明交接已结束和后继入口，归档另按 OpenSpec 流程处理。

按 [提案](proposal.md)、[设计](design.md)、[事故知识](specs/incident-knowledge/spec.md) 和 [项目入口](specs/project-guidance/spec.md) 执行。每批复核授权、并行修改和前置结果。缺项先补本清单，再按 `openspec validate 04-incident-knowledge --strict` 校验。所有命令从仓库根执行。

## 1. 试点批次（Pilot Batch）

- [x] [新增] `tests/init-ai-md/fixtures/legacy-incidents.json` - 1.1 使用合成数据描述旧索引、项目自定义段、嵌套同名、部分迁移与目标冲突，逐项核对预期读写路径，不复制真实事故。
- [x] [新增] `tests/init-ai-md/incident-migration.test.ts` - 1.2 隔离验证迁移对照、链接重定位、定制保留、同名冲突、摘要漂移、回退与重复执行。只读比对本仓现存案例映射，旧文件退役后仍能用夹具回归。

试点通过条件为 `pnpm exec vitest run tests/init-ai-md/incident-migration.test.ts` 实际发现用例并通过。漏项、异常改写或目标碰撞必须被检出，原仓事故区无变化。失败时仅修试点。

## 2. 主体任务（Main Tasks）· 正式分发与验证

- [x] [修改] `tests/vitest.config.ts` - 2.1 把 record-bug-fix-memory 测试目录加入 tests-node 的 include，复核无重复发现，保留其他任务新增项。
- [x] [新增] `tests/record-bug-fix-memory/package.test.ts` - 2.2 隔离复制待分发技能，检查自包含资源、唯一同名入口、独立题集和无项目数据泄漏。先复现缺失入口，再随本批与下一批使对应断言通过。
- [x] [新增] `ai-plugins/common-tools/skills/record-bug-fix-memory/SKILL.md` - 2.3 保留原触发词和负例，给出记录、查询、迁移与停止的问法，核验三段版本、作者和入口链接，明确记录授权范围。
- [x] [新增] `ai-plugins/common-tools/skills/record-bug-fix-memory/references/recording.md` - 2.4 定义修复实证、脱敏、索引与同名恢复步骤，验证未解决、同名不同文均零写入。
- [x] [新增] `ai-plugins/common-tools/skills/record-bug-fix-memory/references/retrieval.md` - 2.5 按项目索引和旧布局定位相关资料，验证未安装、双入口和仅查询均不落盘。
- [x] [新增] `ai-plugins/common-tools/skills/record-bug-fix-memory/references/migration.md` - 2.6 登记原模板版本、旧定制、同名冲突与逐项回退规则，验证基线漂移、授权缺失和中途恢复。
- [x] [新增] `ai-plugins/common-tools/skills/record-bug-fix-memory/references/storage-boundaries.md` - 2.7 说明项目、规则、全局指令和 Memorix 的各自落点，验证只有本地记录授权时不触发其他写入。
- [x] [新增] `ai-plugins/common-tools/skills/record-bug-fix-memory/templates/incident.md` - 2.8 提供日期、状态、标签、关联技能和六类证据模板，验证合成案例能保留误判与验证依据。
- [x] [新增] `ai-plugins/common-tools/skills/record-bug-fix-memory/templates/index.md` - 2.9 给出索引、相对链接、项目例外和孤立案例恢复示例，检查无机器路径、无旧仓记录。
- [x] [新增] `ai-plugins/common-tools/skills/record-bug-fix-memory/evals/evals.json` - 2.10 覆盖脱敏、已修复与未修复、未授权记忆、旧副本、冲突与重复请求，逐题写出可观察结果和禁止副作用。
- [x] [新增] `ai-plugins/common-tools/skills/record-bug-fix-memory/evals/triggers.json` - 2.11 覆盖旧触发说法、查询和相邻的修复、安装、规则提炼反例，检查 ID 和正负样本。
- [x] [修改] `tests/ruancat-skill-creator/test_inspect.py` - 2.12 将正式分发技能补入已登记集合，核对既有名单和新增题集一致，运行 Python 回归。

从 Creator 的检查器按完整路径检查新技能，核对识别数 1、有效题数、附件和历史结果。若模板仍形成同名候选，保留其失败证据并在第 3 批消除，禁止提前切换或分发。

## 3. 调用方兼容与模板退役

- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/references/project.md` - 3.1 把默认复制提示改为读取已存在索引、识别旧版和按需引导，验证空项目不写、旧项目不搬迁。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/references/step-details.md` - 3.2 写明同名来源、定制和逐项撤销预览，验证遇旧副本先读后停。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/templates/project-skills.md` - 3.3 移除新增局部副本的引导，按真实索引有无生成短链接，无索引不生成。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/SKILL.md` - 3.4 统一项目、迁移与可选安装入口，保留触发与原有非事故边界，核验无默认复制或安装。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/evals/evals.json` - 3.5 追加无索引、原位读取、半迁移和重复初始化执行题，核对旧题 ID、顺序及字段。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/evals/triggers.json` - 3.6 追加初始化和记录事故的相邻正负例，验证不误选。
- [x] [修改] `tests/init-ai-md/fixtures/minimal-project.md` - 3.7 补独立索引与无索引场景的预期边界，保留既有零额外写入断言。
- [x] [修改] `tests/init-ai-md/modes.test.ts` - 3.8 校验空项目、已有定制和旧入口指引，验证无额外写入和二次初始化稳定，保留原项目行为抽验。
- [x] [修改] `ai-plugins/common-tools/skills/init-linux-cloud-agent-env/SKILL.md` - 3.9 从项目入口读取新索引，兼容旧目录和未安装场景，检查无一律直读旧路径的命令。
- [x] [修改] `ai-plugins/common-tools/skills/init-linux-cloud-agent-env/evals/evals.json` - 3.10 追加新、旧、缺失三种项目入口的只读行为，验证不触发安装或写库。
- [x] [修改] `.agents/skills/skill-hardening-from-incidents/SKILL.md` - 3.11 明确按授权读取命中事故、规则提炼与 Creator 的分工，复核知识保护和归档边界没有丢失。明确记录、规则提炼、项目指令和记忆写入的不同授权。
- [x] [新增] `.agents/skills/skill-hardening-from-incidents/evals/evals.json` - 3.12 覆盖仅记录、已获准提炼、跨技能复发与保护旧例外，覆盖不得默认同步根指令、写入或 resolve Memorix，验证不得自动改全局副本。
- [x] [新增] `.agents/skills/skill-hardening-from-incidents/evals/triggers.json` - 3.13 验证提炼规则正例和只读查询、修复、单纯记录等反例。
- [x] [修改] `ai-plugins/common-tools/README.md` - 3.14 登记正式入口和旧版迁移说明，调整现行目录树并保留历史变更事实。
- [x] [删除] `ai-plugins/common-tools/skills/init-ai-md/templates/record-bug-fix-memory/SKILL.md` - 3.15 在旧触发语义、定制处理和普通迁移说明已有替代且核对退役授权后，移除分发源码中的嵌套入口。隔离复制全插件验证同名仅一份，旧项目夹具仍可读。
- [x] [修改] `ai-plugins/skill-registry.json` - 3.16 仅通过 release-ai-plugins 的 generate-skill-registry.mjs --apply 生成，随后 --check 验证正式同名唯一、无模板混入。
- [x] [修改] `ai-plugins/docs/skills-catalog.md` - 3.17 通过 01 的 generate-skill-catalog.mjs --apply 再 --check，确认正式技能只有一项、源码链接可达。

- [x] [修改] `.agents/skills/skill-hardening-from-incidents/reference/workflow-boundaries.md` - 3.18 改为索引命中读取和分项授权，保留手写定制、归档、锁文件与分发规则，取消默认更新三份指令。
- [x] [修改] `.agents/skills/skill-hardening-from-incidents/reference/validation-and-failure-modes.md` - 3.19 撤销默认写入或 resolve Memorix 的错误验收条件，覆盖仅查询和仅提炼的放行对照。
- [x] [修改] `.agents/skills/skill-hardening-from-incidents/reference/agent-team-loop.md` - 3.20 用独立授权约束团队交接，区分本地验证通过与实际同步证据，不在无授权时写库。
- [x] [修改] `.agents/skills/skill-hardening-from-incidents/reference/README.md` - 3.21 登记旧授权指引出处、替代入口、变更日期与核验结果，核对活动引用，不改历史原件。
- [x] [修改] `ai-plugins/docs/skills-development.md` - 3.22 承接 01 预留入口。仅在正式技能可用后链接其记录、只读和旧项目迁移指引，区分规则整改；检查链接。

复核 `pnpm exec vitest run tests/init-ai-md tests/record-bug-fix-memory` 和 02 的安装布局与反向引用，按 03 的查询入口验证正式技能和测试能推导原名。分发源码与旧本仓副本如暂时同名，先在隔离布局逐项核对，不放宽全仓检查，不接入真实安装。

## 4. 本仓数据对照和索引

实施前重查源目录 `.agents/skills/record-bug-fix-memory/`，以同名文件一一映射。首轮清点 20 份，新增、删除或改变内容均须更新清单及授权基线。记录可恢复的 Git 基准、原摘要、索引独有内容及每项 SHA-256。未提交且没有安全可恢复副本时停止。先在新目录建立索引，复制时逐个补链，保留全部旧文件。

- [x] [新增] `docs/incidents/README.md` - 4.1 说明阅读、维护及旧布局兼容方式，逐项保留原摘要、项目信号、稳定基线、禁改配置、分类、验证与包级资料边界和审定过的差异依据，验收文件与链接双向唯一。
- [x] [新增] `docs/incidents/2026-03-01-crlf-loop-phantom-modified.md` - 4.2 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-03-01-git-phantom-modifications-cursor.md` - 4.3 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-04-01-codex-memorix-mcp-startup.md` - 4.4 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-04-01-codex-memorix-roots-list.md` - 4.5 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-06-30-consola-node24-esm-resolve.md` - 4.6 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-07-02-git-commit-broken-rename.md` - 4.7 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-07-02-git-commit-skill-violation.md` - 4.8 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-07-02-sync-local-global-agents-skills-design-pitfalls.md` - 4.9 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-07-02-use-vercel-deploy-skill-pitfalls.md` - 4.10 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-08-10-init-prettier-git-hooks-overengineering.md` - 4.11 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-08-11-vitepress-node24-pnpm-entrypoint.md` - 4.12 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-08-12-turbo-cache-output-and-package-closure.md` - 4.13 逐字节复制并比对后仅将报告链接调整到 `../reports/`，确认可达并反向还原该链接后核验原摘要。
- [x] [新增] `docs/incidents/2026-08-23-init-shadcn-docs-nuxt-production-boundaries.md` - 4.14 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-08-31-dual-qoder-session-cpu-saturation.md` - 4.15 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-09-01-init-ai-md-over-modification.md` - 4.16 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-09-01-init-shadcn-docs-nuxt-vercel-runtime-closure.md` - 4.17 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-11-15-use-other-model-git-commit-conflict.md` - 4.18 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-11-24-git-commit-shared-worktree-race.md` - 4.19 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-12-02-post-commit-worktree-shared-hooks.md` - 4.20 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `docs/incidents/2026-12-11-use-other-model-claude-console-window.md` - 4.21 从旧目录同名文件复制，与记录的源 SHA-256 比对并核对索引摘要。
- [x] [新增] `tests/record-bug-fix-memory/index.test.ts` - 4.22 验证索引可达、反查无孤立或重名、历史无头部兼容、报告链接有效，合成断链应失败，不永久写死案例数。

## 5. 活动入口切换与原文件退役

清理前由独立审核者复查逐项映射、定制、活动读者、回退证据及现有迁移授权。授权不足或预览后有漂移时，保留原件，暂停对应步骤并更新交接。移除每个原件前都复核本项两端摘要，不能整目录删除，不能覆盖他人改动。

- [x] [修改] `AGENTS.md` - 5.1 只替换事故入口为新索引并保留独立存档约束，验证没有技能时仍可导航，其他规则原样。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-03-01-crlf-loop-phantom-modified.md` - 5.2 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-03-01-git-phantom-modifications-cursor.md` - 5.3 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-04-01-codex-memorix-mcp-startup.md` - 5.4 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-04-01-codex-memorix-roots-list.md` - 5.5 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-06-30-consola-node24-esm-resolve.md` - 5.6 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-07-02-git-commit-broken-rename.md` - 5.7 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-07-02-git-commit-skill-violation.md` - 5.8 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-07-02-sync-local-global-agents-skills-design-pitfalls.md` - 5.9 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-07-02-use-vercel-deploy-skill-pitfalls.md` - 5.10 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-08-10-init-prettier-git-hooks-overengineering.md` - 5.11 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-08-11-vitepress-node24-pnpm-entrypoint.md` - 5.12 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-08-12-turbo-cache-output-and-package-closure.md` - 5.13 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-08-23-init-shadcn-docs-nuxt-production-boundaries.md` - 5.14 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-08-31-dual-qoder-session-cpu-saturation.md` - 5.15 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-09-01-init-ai-md-over-modification.md` - 5.16 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-09-01-init-shadcn-docs-nuxt-vercel-runtime-closure.md` - 5.17 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-11-15-use-other-model-git-commit-conflict.md` - 5.18 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-11-24-git-commit-shared-worktree-race.md` - 5.19 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-12-02-post-commit-worktree-shared-hooks.md` - 5.20 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/2026-12-11-use-other-model-claude-console-window.md` - 5.21 复核同名目标、源基线及新索引命中无误后退役原件，确认仅新路径保留该案例。
- [x] [删除] `.agents/skills/record-bug-fix-memory/SKILL.md` - 5.22 最后复核索引、定制、旧引用和新全局入口。确认本仓无其他未分类资产，按授权移除旧入口，核对无同名冲突。

收尾随最后一项重新执行以下联合检查。任何缺口保留相应任务未勾选。

- `pnpm exec vitest run tests/init-ai-md tests/record-bug-fix-memory`，检查发现数、迁移后布局和隔离回滚。
- `python -X utf8 -B tests/ruancat-skill-creator/review_changes.py` 与 `python -X utf8 -B -m unittest discover -s tests/ruancat-skill-creator`。
- `node ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs . --json`，复核正式技能、局部硬化技能、跨技能引用与移除影响。按 01、02 的现行入口复查目录、Registry、旧路径和安装布局。
- `lychee --offline --no-progress docs/incidents AGENTS.md`，复查相对链接、删除和新增成对、迁移二次预检为空，抽验离线阅读和升级后数据摘要。真实模型只在获准的隔离环境使用合成输入，分开记录已验证和未测结果。
- `openspec validate 04-incident-knowledge --strict`，回读差异并独立审核，不提交、发布、安装或跨仓迁移。

## 迁移前的恢复证据（2026-12-16）

Git 基准为 `74a4572df8bc195c0dfa43282eb177c1b64f6773`。下表为迁移前原始字节的 SHA-256。裸文件名相对 `.agents/skills/record-bug-fix-memory/`，带目录的路径相对仓库根。每项均已核对 HEAD、索引和工作树，恢复时先对照差异，不能覆盖后来的修改。原索引摘要按文件名一一对应，必要时在同一 Git 基准下读取旧 SKILL.md。

只有 2026-08-12 案例中的一个报告目标需将 `../../../../docs/reports/` 改为 `../reports/`，重定位后预期摘要为 `7cc4a6f8dc1f9d89e8532ceab39971b4216f744cbb3d24f38f0381f57d479320`。不得忽略同一行的其他字符。

| 迁移前来源                                                                           | SHA-256                                                            |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `2026-03-01-crlf-loop-phantom-modified.md`                                           | `74b0083be659270567093263ccc6095e5257c535988db4a14a8953fc3a1d7b4a` |
| `2026-03-01-git-phantom-modifications-cursor.md`                                     | `1efecce661ada377b2877772eaedba766d55734a8c13fbefa380ef8cd0ad31bb` |
| `2026-04-01-codex-memorix-mcp-startup.md`                                            | `9e85e883963a4f85c7bca1a76fdd10efb854b89ba143ed52195c91176a7aaab1` |
| `2026-04-01-codex-memorix-roots-list.md`                                             | `d78372c21a3f8dd73d04aedaf1e98cae5238a8f256453efe7a80647f8ba7e3a9` |
| `2026-06-30-consola-node24-esm-resolve.md`                                           | `2eadc8788d46c877006af265d25d1168fb3559ba28041f2a0b740ab0b5c5ed81` |
| `2026-07-02-git-commit-broken-rename.md`                                             | `c9165f62f4b5beb373d7aca4a3ce95ab41666130773ebd271657c48ef9c80e97` |
| `2026-07-02-git-commit-skill-violation.md`                                           | `17040114a8538c1f27c4f1263c91b791392464bb8dab8194427a5dde4a7fe211` |
| `2026-07-02-sync-local-global-agents-skills-design-pitfalls.md`                      | `86274e251466d2eaef9da08a11342fede935a042bef242681148322df9fbba97` |
| `2026-07-02-use-vercel-deploy-skill-pitfalls.md`                                     | `f5c5064eae29419dc5770fe37c0ca9201a760e775f8e6e7a5a7c15190898cf42` |
| `2026-08-10-init-prettier-git-hooks-overengineering.md`                              | `b3abb5f62f2226abbba20a55cb0f0782214e200db8130e2008128cbe023b13aa` |
| `2026-08-11-vitepress-node24-pnpm-entrypoint.md`                                     | `39246be475a00a484c000ca487726cccca6fa90849940b711f506e8a34c6d842` |
| `2026-08-12-turbo-cache-output-and-package-closure.md`                               | `fc4ed69cb932e9cc10f04261b862ad788bc8cb7861349f2d5be5b8495de87832` |
| `2026-08-23-init-shadcn-docs-nuxt-production-boundaries.md`                          | `039edec354f2016b07eb8d8ed069c9fbdaf1009ab194c19328119f5ef4fe930a` |
| `2026-08-31-dual-qoder-session-cpu-saturation.md`                                    | `f04f41b539ace023194d543b462a03ad1fc5a99a05d01f6d76ab3b93e6484d01` |
| `2026-09-01-init-ai-md-over-modification.md`                                         | `210c4c0878465d3cb89620450a212e62247d40c2d74daf73b89bb4689d3096b1` |
| `2026-09-01-init-shadcn-docs-nuxt-vercel-runtime-closure.md`                         | `f116dcbed54940770ba888334d1f9a1b9e55b312eeb4c0ed558fd1642c4b0628` |
| `2026-11-15-use-other-model-git-commit-conflict.md`                                  | `4ef593b880479e81c84cbd06eba1f01d97823cd6534a2764e6f9c7d08e6d18a0` |
| `2026-11-24-git-commit-shared-worktree-race.md`                                      | `241bd4e3a307cc4544bb41c9b5a4d3688e20f695ada8cb906a6c601b52768a46` |
| `2026-12-02-post-commit-worktree-shared-hooks.md`                                    | `e0dd67372250bc2570ae03f9fca9b2ee0d58ff3c6b603ac820a6ed044d06771d` |
| `2026-12-11-use-other-model-claude-console-window.md`                                | `8fed0df3abebd74e75b4eae50fcd9f2467e036977267e6c012d9f9c0b4996363` |
| `SKILL.md`                                                                           | `e5a4ead32cacb3f07941ed3e14ab708fc3d111f4f67cd906b292d0103f6aea98` |
| `AGENTS.md`                                                                          | `a95631d20ce4c073ab833e31546306af14c60a638a33dbf4b818ee75506c62eb` |
| `ai-plugins/common-tools/skills/init-ai-md/templates/record-bug-fix-memory/SKILL.md` | `c2095115f953d26e5cdc88986dd45d65af404638fcb6359ce5bffc239c76e025` |
