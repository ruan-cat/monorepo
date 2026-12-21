# 03 · 技能提交范围与钩子

## 接手与交接（Handoff）

本变更的唯一任务源是本页。按 **01 文档 → 02 依赖 → 03 提交 → 04 事故** 推进。先复跑 02 的依赖检查。核对提交标题、委托、索引与钩子输出一致，再交出技能改名、新增和删除的范围样本。

1. 恢复时先读 [交接快照](agent-progress.md) 和 [持续发现](agent-findings.md)，核对分支、HEAD、暂存与未暂存差异。对照 [提案](proposal.md)、[设计](design.md)、本目录 `specs/` 和首个未完成项，用 `openspec instructions apply --change 03-skill-commit-scopes --json` 复核进度。
2. 主代理只统筹、定边界、验收和更新工件。执行者收到条目编号、文件白名单、依赖、验收和停止条件，只交回差异、命令结果、未决项与建议。独立审核者不得审核自己的改动，按真实入口复核失败反例和放行对照。退回原负责人修正后再审，普通进度与审查无需用户介入。
3. 每完成试点、单项验收、交接、审核返工或遇到阻塞，立即覆盖快照，写当前编号、已验结果、剩余风险、下一条命令和证据位置。同步去重发现，压缩前及恢复后复核。发现缺项时先改本页，按影响更新规格或设计，执行 `openspec validate 03-skill-commit-scopes --strict` 后继续。仅主代理在证据通过后勾选。
4. 按当前授权推进。新增或改变 CI 门禁、真实钩子安装、外发、批量迁移、删除、提交及发布分别核对授权。仅暂停受影响的步骤。改分发技能时按根 AGENTS.md 执行两项 Creator 回归，核对 Registry 和 01 目录。验收完成时标明交接已结束和后继入口，归档另按 OpenSpec 流程处理。

## 1. 试点批次（Pilot Batch）

仅在隔离环境验证解析，根配置、入口和真实钩子保持原状。每组任务同批验收后勾选，先保留失败对照，再记录通过证据。

- [x] [新增] `tests/fixtures/skill-commit-headers.json` - 1.1 固定带与不带 emoji、单范围、多范围、短横线类型、破坏性标记、发版、错拼及缺字段样本，逐条标注预期字段和允许结果，核对 JSON 可读。
- [x] [新增] `configs-package/commitlint-config/src/header.ts` - 1.2 从现有提交类型构造可选增强解析规则，用 1.1 样本验证捕获组、空范围拒绝和摘要完整性。
- [x] [新增] `configs-package/commitlint-config/src/tests/header.test.ts` - 1.3 用本地 commitlint 和临时配置验证实际解析、枚举与失败退出，覆盖全部现行 type/emoji。运行 `pnpm --filter @ruan-cat/commitlint-config run test -- src/tests/header.test.ts`，另在具备完整历史的本机用 `git log -100 --format=%s 9d396b15 -- ai-plugins` 只读重放，核对 100 个范围与 8 个破坏性标记，历史不可用须注明缺口。

## 2. 主体任务（Main Tasks） · 统一范围来源与查询

- [x] [新增] `configs-package/commitlint-config/src/tests/skill-scopes.test.ts` - 2.1 用隔离 Git 夹具覆盖同名包、模板排除、仅测试、登记滞后、增删改名、中文与空格、部分暂存、临时索引及读取失败，复现旧行为并验证新结果。 补目录错配、非法名称、入口连同附件的整目录改名及未登记技能仅改附件，显式组与暂存组同场对照。
- [x] [新增] `configs-package/commitlint-config/src/skill-scopes.ts` - 2.2 读取项目指定 Registry 和局部技能，按 value 去重并记录来源，技能入口遵循 02 的小写短横线及目录同名约束，验证同名共用、模板不入表、未知路径和配置损坏有诊断。 关联显式文件的未登记入口；入口唯一配对后按相同后缀和清单内证据配对附件，保留双边，避免无关未跟踪项。
- [x] [修改] `configs-package/commitlint-config/src/utils.ts` - 2.3 统一包、公共和用户范围合并规则，验证增强模式不会丢失用户范围或污染下次调用。
- [x] [修改] `configs-package/commitlint-config/src/get-default-scope.ts` - 2.4 增强路径按 NUL 分隔和双边重命名读取当前索引与必要旧版，显式文件组复用归属判断，验证仅暂存相关文件生效及 Git 错误不静默放行。 对照移动附件和明确输入的新旧两端，旧目录从同版本 HEAD 核验。
- [x] [修改] `configs-package/commitlint-config/src/config.ts` - 2.5 接入增强解析、空字段与枚举校验、单技能原名匹配和自动化例外，验证合法但归属错误、缺范围、冒用批量或发版范围均被拒绝。覆盖 01 目录、真实插件发布组合和单技能联动生成。
- [x] [修改] `configs-package/commitlint-config/src/index.ts` - 2.6 公开可选配置并按项目独立创建规则和 cz-git 候选，验证选项、默认推荐、校验值一致，未开启时旧配置可用。
- [x] [新增] `configs-package/commitlint-config/src/tests/scopes-cli.test.ts` - 2.7 通过本地命令测试合法值、显式文件、暂存输入和互斥参数，确认 stdout 是单份 JSON，错误非零，查询前后文件和索引不变。
- [x] [修改] `configs-package/commitlint-config/src/cli.ts` - 2.8 在既有 CLI 添加 `scopes --json --config ./commitlint.config.cjs`、`--files-from`、`--staged`，运行包构建及测试，验证实际 bin、旧 init 帮助和 JSON 字段，说明直接用 Node 查询避免包管理器自动安装，不自动初始化项目。
- [x] [修改] `configs-package/commitlint-config/README.md` - 2.9 说明显式开启、范围来源、错误恢复、只读 CLI 和回退方法，用构建产物跑通示例并确认默认模板不泄漏本仓目录。

## 3. 标题消费与提交委托

- [x] [修改] `packages/release-toolkit/src/tests/changelog-parsing.test.ts` - 3.1 复用 1.1 样本验证原始消息到日志行，保留已有标准、非标准 emoji、破坏性标记和哈希链接场景。在该包目录运行 `pnpm exec vitest run src/tests/changelog-parsing.test.ts` 并核对实际用例数。 同时覆盖竖线、制表符、两类正式破坏性尾注与相似正文，核验单哈希和范围结果。 覆盖 includeAuthors 与 Co-authored-by 的旧能力。
- [x] [修改] `packages/release-toolkit/src/plugins/changelog-with-changelogen.ts` - 3.2 补齐短横线类型、多范围和带 emoji 的破坏性标题解析，复跑 3.1 和 `pnpm --filter @ruan-cat/release-toolkit run test`，不得丢失原有回退处理。 Git 历史原字段用 NUL 提取，常规标题优先，历史解析兜底。 保留共同作者和旧回退路径。
- [x] [修改] `tests/git-commit/inspect.test.mjs` - 3.3 用隔离仓验证显式同仓索引、外部环境污染、HEAD 漂移、重命名和已暂存内容保护，比较两份 commit-types 的全部 type/emoji，执行 `node --test tests/git-commit/inspect.test.mjs`。
- [x] [修改] `ai-plugins/common-tools/skills/git-commit/scripts/inspect.mjs` - 3.4 保持默认环境隔离，显式指定并验证同仓临时索引时核对与查询及钩子一致的文件组，不一致即停止，用 3.3 证明未读错索引。已有 JSON 包可用 --plan、--group 只读核对完整组和暂存文件，不执行输入。
- [x] [修改] `ai-plugins/common-tools/skills/git-commit/SKILL.md` - 3.5 增加先分组后查询、暂存后复核与异常停止，明确新版路径和标题字段、旧包映射及只读边界，回读十步顺序、子代理白名单、身份与敏感信息审查仍在。
- [x] [修改] `ai-plugins/common-tools/skills/git-commit/references/command-reference.md` - 3.6 给出本地能力判断、查询及失败分流示例，先核对已安装包的 bin 并用 Node 直接运行，明确提供受信配置路径，验证新版调用成功、明确旧版回退、不联网不安装。
- [x] [修改] `ai-plugins/common-tools/skills/use-other-model/references/delegation-contract.md` - 3.7 对齐完整提交包的 `allowedPaths`、`groups[].commitScopes` 与旧字段映射，验证字段冲突和漏授权退回主代理。
- [x] [修改] `ai-plugins/common-tools/skills/use-other-model/references/context-packet-template.md` - 3.8 补全提交专用字段与组内文件、排除项、身份和验证信息，用完整示例核对普通委托不受影响。
- [x] [修改] `ai-plugins/common-tools/skills/git-commit/evals/evals.json` - 3.9 追加单技能、测试、改名、跨技能拆分、旧项目、只拟文案、查询失败和并发场景，验证旧编号保留且包含应放行对照。
- [x] [修改] `ai-plugins/common-tools/skills/use-other-model/evals/evals.json` - 3.10 增加新旧封包、混合冲突、证据不足和禁止扩大权限的正反例，核对委托场景只按既定范围执行。
- [x] [修改] `tests/release-ai-plugins/use-other-model-package.test.ts` - 3.11 从实际示例调用 inspect 的只读封包核对，验证新旧字段、无效授权、身份、验证缺项与停点，运行 `pnpm exec vitest run tests/release-ai-plugins/use-other-model-package.test.ts`。

- [x] [新增] `packages/release-toolkit/vitest.config.ts` - 3.12 为包目录下的命令指定 changelog-parsing.test.ts，避免根 projects 相对路径误解析或重复执行脚本式用例。复跑包内 Vitest 与原 test 脚本。

- [x] [修改] `packages/release-toolkit/src/configs/changelogen.config.ts` - 3.13 将消费方的原始 TS 子路径换成 commitlint-config 已导出的 commitTypes 公共入口。实际加载构建后的 Node ESM 和 CJS 插件，防止类型符号在运行时被当作值导入。

## 4. 两种格式化器共用钩子

- [x] [修改] `tests/init-prettier-git-hooks/skill-behavior.test.ts` - 4.1 验证 Prettier、Oxfmt 共用条件模板，无配置不加 commit-msg，普通项目不强制增强，保护既有命令与管理器边界，复跑本目录测试。
- [x] [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/simple-git-hooks.mjs` - 4.2 提供消息路径安全引用与普通、增强策略互斥示例，验证默认仅启用 pre-commit，不内置技能枚举。
- [x] [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/SKILL.md` - 4.3 明确校验配置、已安装 CLI 和项目策略的顺序，保留已有管理器、保护标记和安装限制，保留已按项目范围校验定制的自动格式化流程，核对仅切换格式化器时不加新门禁。
- [x] [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/references/oxfmt.md` - 4.4 引用同一钩子条件，验证 Oxfmt 单独使用或与 rumdl 联用时均不替换已有提交校验。
- [x] [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/evals/evals.json` - 4.5 追加缺配置、已有普通配置、增强项目、受保护命令和只读迁移题，核对无授权安装与覆盖均为失败。
- [x] [修改] `tests/init-prettier-git-hooks/root-config.test.ts` - 4.6 用一次性 Git 仓检验安装后真实 commit-msg 的正反例、消息路径含空格、临时索引及未暂存保护，确认 linked worktree 不改写共享钩子。先在隔离增强配置中通过，再随 5.2 核对本仓配置。

- [x] [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/references/pr-workflow.md` - 4.7 完整初始化仍要求有 PR 流程，缺文件才复制模板。已定制的暂存范围查询和机器人防重要保留，复跑技能回归。

## 5. 本仓启用与交付

- [x] [修改] `commitlint.config.cjs` - 5.1 显式启用技能范围、关联目录页、测试与聚合映射，运行 `pnpm exec commitlint --print-config text` 并用隔离索引验证合法、归属错误及发版对照。
- [x] [修改] `simple-git-hooks.mjs` - 5.2 定点调整 commit-msg 调用，保留 pre/post 及安装保护，运行 `pnpm exec vitest run tests/init-prettier-git-hooks`，区分源码和已安装状态。
- [x] [修改] `.github/workflows/ci.yaml` - 5.3 核对 CI 门禁授权后覆盖相关 PR 触发路径和根测试未收录的 Git、日志用例，核对构建先于 CLI 测试、工作流语法和本地等价命令。远端未执行时单列。
- [x] [新增] `.changeset/skill-commit-scopes.md` - 5.4 按实际 API 兼容性登记受影响发布包，说明增强模式与迁移，执行 `pnpm exec changeset status` 验证识别范围。不得直接升版或发包。

- [x] [修改] `.github/workflows/cloud-pr-prettier.yml` - 5.5 按实际暂存查询生成单技能原名或批量格式化标题，保留纯非技能和机器人旧标题。校验脚本、查询失败中止和新旧标题防重，不触发云端任务或改变权限。

## 6. 联合验收

- [x] [新增] `tests/init-prettier-git-hooks/commit-scope-contract.test.ts` - 6.1 在同一隔离样本对比 cz-git、查询、真实 commitlint、钩子、委托封包和发布日志。运行 `pnpm --filter @ruan-cat/commitlint-config run build`、`pnpm --filter @ruan-cat/commitlint-config run test` 和 `pnpm exec vitest run tests/init-prettier-git-hooks/commit-scope-contract.test.ts`，覆盖云端格式化新旧标题、单款/多款/非技能与查询失败的离线对照，正反例及下列检查均符合预期才通过。

勾选 6.1 前，运行 Registry 生成器的 `-Check`、02 的依赖检查、`python -X utf8 -B tests/ruancat-skill-creator/review_changes.py` 和 `python -X utf8 -B -m unittest discover -s tests/ruancat-skill-creator`。核对旧触发题、分发副本与生成物，发现漂移先补单文件任务。静态通过不能替代真实模型证据。
