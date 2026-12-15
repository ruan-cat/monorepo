# 实施任务

本文件是唯一执行任务源。当前供审阅，收到实施指示后按序推进。每条路径相对 monorepo 根。组内实现先用最小输入验证，再以同组回归验收；未验证不勾选。新增遗漏先补本文件，外部行为或路线变化同步规格或设计，执行 `openspec validate add-central-skill-check --strict`。改变目标边界先确认。

恢复时刷新 Git 根、HEAD、暂存与相关差异，依次读 [提案](proposal.md)、[设计](design.md)、[四份规格](specs/)、本清单。扫描错位状态文件后读取 [进度](agent-progress.md) 和 [发现](agent-findings.md)。每个检查点覆盖进度、清理重复发现，记录最近证据、失败根因和下一步。连续三次同类失败停下说明。只在本变更保留这两份摘要，不额外建任务包。

## 1. 试点批次 · 旧题正常演进

- [x] [新增] `packages/skill-check/src/lifecycle.ts` - 1.1 纯函数保留旧字段和顺序，支持缺省有效、追加、同类型向后替代及有据退役；以整数与字符串 id 各一组输入核对新旧计数、缺失依据和越界引用。
- [x] [新增] `packages/skill-check/vitest.config.ts` - 1.3 隔离根 projects，试点与包内测试均须实际发现 tests/*.test.ts。
- [x] [新增] `packages/skill-check/tests/lifecycle.test.ts` - 1.2 覆盖旧自定义字段、重新排序、同请求新预期、替代链、成环、错误类型、无依据停用与终点退役。运行 `pnpm exec vitest run --root packages/skill-check tests/lifecycle.test.ts`，核实实际发现并执行了该文件，确认删旧题会失败且合法替代通过。仓库根 Vitest 采用显式项目清单，试点不能依赖默认发现。

## 2. 公共包与构建边界

- [x] [新增] `packages/skill-check/package.json` - 2.1 按 package-linter 声明包名、CLI、导出、类型、文件范围、构建和测试命令，显式声明 YAML、tinyglobby 和构建测试依赖；核对工作区可按包名定位。
- [x] [新增] `packages/skill-check/tsconfig.json` - 2.2 继承本仓基线，隔离测试与产物；用 TypeScript 展开配置核对包含范围。
- [x] [新增] `packages/skill-check/tsup.config.ts` - 2.3 配置库、CLI 及本地独立脚本构建，限制普通构建写入 dist；核对入口清单、依赖内联和类型产物配置。
- [x] [修改] `package.json` - 2.4 仅新增工作区包的 workspace:^ 开发依赖，先复核并行修改，核对单项差异。
- [x] [修改] `pnpm-lock.yaml` - 2.5 由仓库指定 pnpm 生成对应 importer，核对冻结安装与依赖解析，不混入其他工作区的锁变更。

## 3. 本地静态检查

- [x] [新增] `packages/skill-check/src/discover.ts` - 3.1 识别两类源码根及单技能输入，排除副本、模板、链接和嵌套仓；用含同名技能、未登记新技能和定制依赖的临时目录核对归属与去重。
- [x] [新增] `packages/skill-check/src/validate.ts` - 3.2 校验 YAML、两套现有 JSON、有效题正反例与附件边界；用 BOM、引号、折叠、重复键、路径上跳和越界链接核对错误码。 自有技能 metadata.version 软提示与 Creator 的行为对照，不以缺号改变退出码。
- [x] [新增] `packages/skill-check/src/history.ts` - 3.3 读取 Git 旧版与未提交现状，按路径并集处理改名、删除和纯升版；用临时仓复现空基线、全零、错根、中文空格路径、末款删除、旧附件同名覆盖和新题另存附件，检查暂存区未动。
- [x] [新增] `packages/skill-check/src/index.ts` - 3.4 导出 checkSkills 与共享快照检查，合并生命周期和复核信号；核对历史失真、存量缺题、描述变化与行为未执行的区别。
- [x] [新增] `packages/skill-check/src/cli.ts` - 3.5 接入目录、--base、--json，隔离标准输出和错误；验证 0/1/2 优先级、选项注入拒绝及无模型配置时可运行。
- [x] [新增] `packages/skill-check/tests/local.test.ts` - 3.6 用隔离 Git 样本覆盖 3.1–3.5 和旧工具兼容边界，放置一执行就报错的模拟业务脚本；运行包测试并确认无目标写入、无外部模型请求。
- [x] [新增] `packages/skill-check/README.md` - 3.7 说明静态能力、题集生命周期、API、命令和退出码；执行包构建、类型检查与临时打包安装，运行文档示例并核对包内无真实题材和本机路径。

## 4. 中央巡检

- [x] [新增] `packages/skill-check/src/github.ts` - 4.1 按所有者分页、去重、核对可见性与私有名单，固定提交读取受限树和文件；用模拟 API 验证转私有、转移、跨主机重定向、截断、超限及部分失败。 验证 dev 优先、main 次之、默认分支兜底、空仓跳过及网络故障不得假退回。
- [x] [新增] `packages/skill-check/src/checkpoint.ts` - 4.2 仅管理中央公开仓检查点，校验来源、分支、祖先和版本；模拟重跑、点名 B 时剔除已转私有的 A 及未核实项、历史分叉、规则更新及失败重试，确认既有风险不被清空。 模型状态独立于静态基线，覆盖月度轮换、无变化补测与撤权清队。
- [x] [新增] `packages/skill-check/src/central.ts` - 4.3 编排全量发现及限定点名，按树变化筛选，私有仓按受控基线检查，输出分类统计；模拟混合成功与失败，确认原始异常、私有路径和令牌不外泄。
- [x] [新增] `packages/skill-check/tests/central.test.ts` - 4.4 对照中央规格，离线复现跨页新增、无关提交、仅锁文件变化引起重分类、漏升版、脚本变更、删除、限流、名单越权、私有标记和失效产物；运行包测试并确认公开输出无敏感值。
- [x] [新增] `.github/workflows/skill-check.yml` - 4.5 北京时间每周一、三、五 03:17 定时入口与手动补测，限制可信默认分支、只读权限、并发与超时，使用 setup-monorepo，隔离构建和凭据，恢复及保存公开检查点；校验工作流语法、现有 workflow-guard 和模拟失败路径，离线核对 48/48/72 小时间隔及同一窗口高频提交合并，禁止触发远端。
- [x] [修改] `packages/skill-check/README.md` - 4.6 补充中央允许名单、所需权限、基线降级、脱敏、退出状态和停用步骤；以合成数据核对全量及点名示例，不提供真实凭据或私有仓名。

## 4A. 喜鹊模型抽测与降级

- [x] [新增] `packages/skill-check/src/sampling.ts` - 4.7 筛选公开有效题、待补测项和月度轮换，按仓公平调度。验证过期题、同批重复提交、已完成样本和更新后旧任务均不误跑。
- [x] [新增] `packages/skill-check/src/model-input.ts` - 4.8 各次外发前验证可见性、来源及脱敏许可。以私有标记、授权撤回、恶意正文、地址注入、裁判输入和替代附件验证默认不外发。
- [x] [新增] `packages/skill-check/src/magpie.ts` - 4.9 从受限环境读取模型设置，按顺序切换两级备用，记录实际模型和用量。模拟鉴权、限流、重定向、无效输出和超时，核对不泄密、不重试永久错误。
- [x] [新增] `packages/skill-check/src/budget.ts` - 4.10 统一限并发、次数、时间和 Token，覆盖裁判及重试。使用假时钟与并行请求验证原子预留、渠道暂停、缺失计量和未完成项留存。
- [x] [新增] `packages/skill-check/src/evaluate.ts` - 4.11 分离盲选触发题、模拟工具执行、按需语义裁判和同条件对照。核对答案隐藏、禁止写入尝试、裁判不得覆盖硬失败、跨型号不可归因及复测结论。
- [x] [修改] `packages/skill-check/src/central.ts` - 4.12 接入静态后独立抽测，汇总可观察证据和覆盖范围。模拟无密钥或断网时静态可用、下轮补测、策略跳过和部分失败。
- [x] [新增] `packages/skill-check/tests/model.test.ts` - 4.13 用离线假服务和合成输入逐条覆盖模型评测规格，验证两个备用顺序、预算边界、私有内容零泄露、静态零推理与状态恢复。包测试不得访问真实渠道。 未到月度轮换时验证无变化无待测零调用、有待测仅补缺口；到期后允许按预算抽查。对照仅目标变化与其他候选变化。仅许可主模型的私有样本在主模型不可用时，备用和裁判请求均为零。
- [x] [修改] `.github/workflows/skill-check.yml` - 4.14 仅在可信评测步骤注入 Actions Secret 和模型变量，隔离私有读取权限。核对调度、被测和裁判失败时仍收集静态摘要，不打印原始请求和响应。
- [x] [修改] `packages/skill-check/README.md` - 4.15 写明模型变量、两级回退、硬预算、脱敏例外、降级、调度停用及恢复，按无凭据离线示例复核。记录模拟评测与真实客户端验证的区别。
- [x] [新增] `packages/skill-check/tests/orchestration.test.ts` - 4.17 在隔离仓实际调用本地 API 及构建后 CLI，对照伪造中央快照，覆盖调度、预算轮换、补测、私有与撤权边界。
- [x] [新增] `packages/skill-check/scripts/smoke.ts` - 4.18 仅显式启用时对四个已配置型号执行合成样本实测，记录实际模型、计量和结果，不记录密钥或原文，离线测试不加载此入口。
- [x] [验证] `packages/skill-check/src/magpie.ts` - 4.16 获准实测后以小额合成样本核对真实喜鹊推理协议、两级候选、裁判结构、工具调用、实际计量和脱敏。仅目录可读、未获试跑授权或渠道不可用时保持未勾选。

## 5. Creator 同源分发与项目维护

- [x] [新增] `packages/skill-check/scripts/creator-bundle.mjs` - 5.1 显式生成或只读核对独立脚本，正常构建不得改技能；核对临时重建字节、版本、许可及重复生成零差异。
- [x] [新增] `ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs` - 5.2 仅用生成器落盘，保留来源与验证入口；在脱离 monorepo 的临时副本执行，确认无需安装目标依赖。
- [x] [修改] `.oxfmtrc.json` - 5.9 仅排除由同源构建生成的 Creator 检查脚本，运行格式检查和独立重建对照，避免提交钩子改写。
- [x] [新增] `packages/skill-check/tests/distribution.test.ts` - 5.3 对同一夹具比较包 API、CLI 和 Creator 副本，覆盖漂移、缺件与旧 Python 检查差异；核对版本、发现及退出语义，漂移必须能被检出。在隔离配置和用户目录用真实 skills CLI 从双版本本地测试源首装再更新，离开源仓验证新旧版本与业务仓零写入。仅复制文件不算验证安装渠道。
- [x] [修改] `ai-plugins/common-tools/skills/ruancat-skill-creator/references/evaluation.md` - 5.4 说明原件保护、两类题的替代和退役、真实行为验证及旧门禁冲突；逐项回读旧题示例和生命周期反例，保留旧入口。
- [x] [修改] `ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md` - 5.5 补单款与整仓维护路径、检查命令、缺失处理和自维护停点；核对真实入口可达，未授权时无写入、无安装、无门禁变化。 保留已落地的版本软提示和原发布校验。
- [x] [修改] `ai-plugins/common-tools/skills/ruancat-skill-creator/evals/evals.json` - 5.6 追加新增能力、过期旧题、无包项目、并行差异和定制 CI 案例；对比编辑前原件，确认旧题原序原字段保留。
- [x] [修改] `ai-plugins/common-tools/skills/ruancat-skill-creator/evals/triggers.json` - 5.7 追加误判反馈、整仓整改与普通执行、安装、纯升版反例；核对触发正反例及旧题保留，区分结构检查和真实模型抽测。
- [x] [修改] `.github/workflows/skill-check.yml` - 5.8 在读取跨仓权限之前运行同源校验；以过期副本模拟失败，确认失败时不读取名单、不进入巡检。

## 6. 公共指令与恢复验证

- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/instructions/common/05-engineering.md` - 6.1 只补维护意图、Creator 入口和授权停点；对照普通使用、安装和只读反例，保留客户端差异。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/distribution.json` - 6.2 同步正式源摘要，核对目标列表不漂移，禁止写入本机客户端。
- [x] [修改] `docs/global-ai-instructions.md` - 6.3 从 init-ai-md 技能根运行 `node scripts/sync-instructions.mjs --refresh` 生成阅读页；回读相关章节并验证重复刷新零差异。
- [x] [修改] `tests/init-ai-md/fixtures/instruction-delivery-manifest.json` - 6.5 仅更新 05-engineering.md 的实际字节数和 SHA256，独立复核交付清单与全文页，不改消费者和断言。
- [x] [修改] `tests/init-ai-md/modes.test.ts` - 6.4 保护全局路由、项目模式无额外文件及已有入口保留；运行 `pnpm exec vitest run tests/init-ai-md`，由未参与规则编写者独立复查。

## 7. 集成验收与交接收尾

- [x] [验证] `packages/skill-check/package.json` - 7.1 按 package-linter 复核包，运行 `pnpm --filter @ruan-cat/skill-check run build` 和 `pnpm --filter @ruan-cat/skill-check run test`；本仓分发与局部技能分开只读核对，合成样本验证业务仓零新增。记录未实测的模型、远端和私有范围。
- [x] [验证] `tests/ruancat-skill-creator/review_changes.py` - 7.2 运行 `python -X utf8 -B tests/ruancat-skill-creator/review_changes.py`、`python -X utf8 -B -m unittest discover -s tests/ruancat-skill-creator` 和 `./ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.ps1 -Check`。区分并行变更和本轮失败，禁止改门禁消除失败。
- [x] [验证] `openspec/changes/add-central-skill-check/tasks.md` - 7.3 独立对照四份规格和差异，严格校验，确认所有前序证据、阻塞、授权和未验证项；向用户提交验收，未验收前保持旧交接有效。
- [x] [修改] `packages/skill-check/package.json` - 7.6 声明私有工作区包并移除发布配置，复验冻结安装、工作区链接、构建和 Creator 同源校验。
- [x] [修改] `packages/skill-check/tests/distribution.test.ts` - 7.7 用包清单断言防止误开启 npm 发布，验证完整分发回归。
- [x] [修改] `packages/skill-check/README.md` - 7.8 说明内部使用边界、中央工作流的源码入口和 Creator 副本，实际运行文档中的本地检查命令。
- [x] [修改] `docs/plan/2026-12-14-low-cost-model-skills/handoff.md` - 7.9 更新指向后继交接的历史提示，核对不再引导重新启动。
- [x] [修改] `docs/plan/2026-12-15-local-skill-maintenance/handoff.md` - 7.4 仅整项任务完成并获验收后按过期清单标注日期、失效入口和已核实后继，回读 YAML 与标题，保留历史证据。
- [x] [修改] `docs/plan/2026-12-15-local-skill-maintenance/README.md` - 7.5 同步过期状态，检查指向旧交接的链接和启动提示，复核工作区与固定状态文件。归档、提交、推送、分发和发布均另核授权。
