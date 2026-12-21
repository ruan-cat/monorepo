# 02 技能依赖与影响分析任务

## 接手与交接（Handoff）

本变更的唯一任务源是本页。按 **01 文档 → 02 依赖 → 03 提交 → 04 事故** 推进。先核对 01 的目录与工作流差异，保留原有无依赖的 Registry 作业。交出调用方清单、断链失败与修复放行对照。

1. 恢复时先读 [交接快照](agent-progress.md) 和 [持续发现](agent-findings.md)，核对分支、HEAD、暂存与未暂存差异。对照 [提案](proposal.md)、[设计](design.md)、本目录 `specs/` 和首个未完成项，用 `openspec instructions apply --change 02-skill-dependencies --json` 复核进度。
2. 主代理只统筹、定边界、验收和更新工件。执行者收到条目编号、文件白名单、依赖、验收和停止条件，只交回差异、命令结果、未决项与建议。独立审核者不得审核自己的改动，按真实入口复核失败反例和放行对照。退回原负责人修正后再审，普通进度与审查无需用户介入。
3. 每完成试点、单项验收、交接、审核返工或遇到阻塞，立即覆盖快照，写当前编号、已验结果、剩余风险、下一条命令和证据位置。同步去重发现，压缩前及恢复后复核。发现缺项时先改本页，按影响更新规格或设计，执行 `openspec validate 02-skill-dependencies --strict` 后继续。仅主代理在证据通过后勾选。
4. 按当前授权推进。新增或改变 CI 门禁、真实钩子安装、外发、批量迁移、删除、提交及发布分别核对授权。仅暂停受影响的步骤。改分发技能时按根 AGENTS.md 执行两项 Creator 回归，核对 Registry 和 01 目录。验收完成时标明交接已结束和后继入口，归档另按 OpenSpec 流程处理。

## 1. 试点批次

试点限本仓的 `init-ai-md`、`install-skills`、`release-ai-plugins`。所有改名、删除、导出失效和命令失效只发生在内存或临时副本。试点先验证样本确实能区分成功与失败，进入主体后复用同一输入测试产品接口。

- [x] [新增] `packages/skill-check/tests/dependency-pilot.test.ts` - 1.1 用三款技能的真实相对导入和拼接路径建立内存快照，对照正常、提供方改名漏改调用方、同步修正三组样本。单测独立确认旧路径悬空与修复的差异，记录旧版增量漏报，避免永久断言旧缺陷。
- [x] [新增] `packages/skill-check/tests/installation-contract.test.ts` - 1.2 在临时安装布局验证接入方命名导出、两调用方的同步命令与退出约定。正常样本通过，删除导出或改变参数时相应断言能捕获失败。屏蔽真实用户目录、外部进程和网络。

先运行 `pnpm --filter @ruan-cat/skill-check exec vitest run tests/dependency-pilot.test.ts tests/installation-contract.test.ts`。未证明对照有效或发现真实客户端写入时暂停主体，复核隔离措施。

## 2. 声明和资源检查

- [x] [修改] `packages/skill-check/package.json` - 2.1 声明纯 JS 解析器 acorn 为直接运行依赖，更新私有检查器规则版本，核对 private 标志和已有脚本。
- [x] [修改] `pnpm-lock.yaml` - 2.2 同步包的依赖记录，检查差异仅含必要解析及版本关联，验证冻结安装闭包。
- [x] [新增] `packages/skill-check/tests/dependencies.test.ts` - 2.3 先覆盖必需依赖缺失、同名歧义、正常外链、可选双向说明、单款范围、伪代码与越界链接，确认失败指向目标断言。 增加跨插件平铺、同名局部、同名歧义与缺资源对照。
- [x] [新增] `packages/skill-check/src/dependencies.ts` - 2.4 根据已有归属、分发技能全集和头部解析声明，区分必需技能、折叠字符串和外部 URL。用上述用例验证局部同名项不能替代分发技能。
- [x] [新增] `packages/skill-check/src/references.ts` - 2.5 只读分析支持的静态运行引用并保留来源行号，校验路径、安全边界和安装布局。用未声明导入、动态表达式及副作用样本证明准确分流且没有执行输入。 按经核对的平铺技能名解析跨插件运行引用，隔离项目局部技能，不把源仓目录差异误判为缺失。
- [x] [修改] `packages/skill-check/src/lifecycle.ts` - 2.6 为诊断补充可选的来源位置、引用类别和目标字段，运行类型检查并确认原有题集诊断仍可用。
- [x] [修改] `packages/skill-check/tests/local.test.ts` - 2.7 用临时仓构造不同的基线与工作区清单，覆盖清单损坏、路径越界、删除、普通仓无清单和单款输入，核对退出码和读取范围。
- [x] [修改] `packages/skill-check/src/discover.ts` - 2.8 整仓工作区额外读取固定的 Registry，禁止跟随链接及依清单扩大目录。验证单款及普通仓行为不变，清单不作为技能附件。
- [x] [修改] `packages/skill-check/src/history.ts` - 2.9 从对应 Git 树纳入同版本 Registry，使用 2.7 的新旧差异验证旧清单不能为新入口提供错误证明。
- [x] [修改] `packages/skill-check/src/github.ts` - 2.10 纳入远端同一树的 Registry 普通文件，将清单纳入 treeKey 与单文件读取分支，保持体积、条数和脱敏限制。用模拟响应核对与本地结果一致，缺失或截断时不宣称全量。

## 3. 反向影响和入口

- [x] [新增] `packages/skill-check/tests/impact.test.ts` - 3.1 用提供方删除、技能改名、传递依赖、环和无关对照验证影响集合，检查重复运行顺序一致。
- [x] [新增] `packages/skill-check/src/impact.ts` - 3.2 合并新旧快照的关联和历史配对，反向遍历并保留影响证据，运行影响测试验证旧边不会制造修正后的断链。
- [x] [修改] `packages/skill-check/src/index.ts` - 3.3 在增量跳过前核对所属清单和影响集合，清单单独变化时重查归属，复核未改调用者，保留缺基线退出 2 优先、硬错误退出 1 和行为未测语义。用试点输入和原有本地回归验证。
- [x] [修改] `packages/skill-check/tests/dependency-pilot.test.ts` - 3.4 将原试点快照接到实际检查入口，断言旧导入退出 1、来源行号正确、未改调用方仍复核且同步修正后退出 0。
- [x] [修改] `packages/skill-check/src/cli.ts` - 3.5 让文本和 JSON 返回稳定的影响范围、来源路径、错误和复核原因。以全仓及单款 CLI 结果核对退出码与覆盖边界。
- [x] [修改] `packages/skill-check/tests/central.test.ts` - 3.6 用 GitHub 树和 blob 夹具覆盖同版本清单、预算超限、规则更新后的首次全量检查、未改调用方和私有输出脱敏，检查私有路径与原文不进入日志或公共检查点。
- [x] [修改] `packages/skill-check/tests/orchestration.test.ts` - 3.7 用仅变更清单的固定树验证检查点失效和新增规则首轮重扫。对照普通仓与私有仓，确认未扩大访问或泄露内容。

## 4. 同源分发与仓内验收

- [x] [修改] `packages/skill-check/README.md` - 4.1 给出三款技能的复现条件、单款限制、动态路径复核方式、Lychee 和安装契约分工，逐条试跑只读命令。
- [x] [修改] `ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md` - 4.2 将资源改名后的调用方复查纳入现有维护流程，保留触发描述和只读边界，检查未复制仓库专属清单。
- [x] [修改] `ai-plugins/common-tools/skills/ruancat-skill-creator/evals/evals.json` - 4.3 追加跨技能漏改反例和可选说明放行对照，复核旧题编号、顺序与字段不变。
- [x] [修改] `ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs` - 4.4 在私有包构建后用 `pnpm --filter @ruan-cat/skill-check run creator:bundle` 生成，执行 `creator:check` 核对内联依赖和许可证，禁止手改。
- [x] [修改] `packages/skill-check/tests/distribution.test.ts` - 4.5 对比脱离工作区的独立脚本和包入口，验证相同样本的影响、错误、退出码与行为未测标记一致。
- [x] [修改] `.github/workflows/ai-plugins-skill-registry-check.yml` - 4.6 核对 CI 门禁授权后补齐检查包、局部技能和相关测试的触发路径，在有依赖的步骤接入本仓离线依赖及安装契约验证。用本地等价命令和工作流语法校验确认不改原有 Registry 纯文本阶段及中央私有巡检边界。

## 5. 联合验收与移交

在本仓复核以下结果，归入当前检查点证据。若需要改动额外文件，先补齐对应文件任务并重新严格校验。

1. 运行私有包的 `build`、`typecheck`、`test`、`creator:check`，再执行 `node ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs . --json`。按 Registry 与局部发现清单逐项对账，核实非试点范围没有新增误报。
2. 用 `pnpm exec vitest run --config tests/vitest.config.ts tests/init-ai-md tests/release-ai-plugins` 核对真实调用约定。用 `lychee --offline --include-fragments=anchor-only` 配合明确的技能 Markdown 输入清单核对链接，报告排除项和未测试的外链，不改 Git 钩子。
3. 执行 `python -X utf8 -B tests/ruancat-skill-creator/review_changes.py` 和 `python -X utf8 -B -m unittest discover -s tests/ruancat-skill-creator`，校对题集、生成物与并行修改。模型未运行和远端 CI 未运行时分别注明。
4. 由未参与本批写入的审核者复验旧引用失败、修复放行、隔离及私有输出。运行 `openspec validate 02-skill-dependencies --strict`，交接给 03 及 04 时附上可复用的只读命令和检查边界。
