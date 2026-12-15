---
status: expired
expired_at: "2026-12-15"
successor: "../2026-12-15-local-skill-maintenance/handoff.md"
---

# 【已过期】2026-12-14 全局技能低成本模型兼容改造交接

> **自 2026-12-15 起仅供历史追溯。请勿据此恢复任务。**
>
> 十二批改造、16.0.0 发布和 common 局部技能试点均已结束。下文的启动步骤、批次队列、命令与授权均已失效。不得据此继续改造、提交、推送、安装或发版，也不再滚动更新本文。
>
> 如需讨论后续主题，请读 [跨项目局部技能自动维护交接](../2026-12-15-local-skill-maintenance/handoff.md)。其他任务以用户当次请求、目标仓库现行指令和实时状态为准。

**2026-12-15 十二批首轮改造已完成。** 三个插件共 35 款已有题集和回归，不重复实施。下面的批次队列供历史核对。后续按用户实际请求开展，不自动执行发版、安装或业务清理。目标是即使失去高级模型订阅，成熟工程流程仍可由低成本模型独立、可靠地完成。高级模型负责设计、排障和验收，把可复用的经验留在技能里。

## 2026-12-15 最终收尾

全局技能改造和 AI Plugins 16.0.0 发布完成后，common 的 7 款局部技能也已完成首轮改造，[交付提交](https://github.com/ruan-cat/common/commit/60287a5b5485b4da155218a940b898cb888e60cf) 及 [自动回归](https://github.com/ruan-cat/common/actions/runs/49362175146) 可查。两仓合计 42 款、645 道内置题，实际模型验证为抽样。下方「第一分钟」和批次队列仅供历史追溯。

新主题是 [跨项目局部技能自动维护体系](../2026-12-15-local-skill-maintenance/README.md)。下一次对话从 [新交接](../2026-12-15-local-skill-maintenance/handoff.md) 开始，只读讨论后再决定设计。本次不启动新任务。

## 【已失效】原会话启动步骤

1. 先发现当前和延迟工具中的 Memorix MCP，按当前用户与目标仓约定绑定。上次发现无 MCP，本次重新核实。不要写记忆或修配置。对话可能仍绑定 common，**实际主项目始终是 `D:\code\ruan-cat\monorepo`**，每条命令显式传 workdir，子代理也一样。
2. 核对 Git 根、分支、HEAD、暂存、已有修改和远端。读目标仓 [AGENTS.md](../../../AGENTS.md) 及适用的局部规则。若根有 `.codegraph/`，先用 `codegraph_explore` 并传目标绝对路径，Markdown 信息不足才定点阅读。不要重建索引。
3. 从 [ruancat-skill-creator](../../../ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md) 开始，当时按原队列处理，现已全部完成。以 **dev 源码** 为准，全局安装版可能落后。只在需要时读它的 [职责分工](../../../ai-plugins/common-tools/skills/ruancat-skill-creator/references/decisions.md)、[YAML](../../../ai-plugins/common-tools/skills/ruancat-skill-creator/references/frontmatter.md) 和 [评测](../../../ai-plugins/common-tools/skills/ruancat-skill-creator/references/evaluation.md)。依赖 [oil-skill-creator](https://github.com/oil-oil/oil-skill-creator)，缺少本机副本时查上游，不能冒称跑过其独立测试。

```powershell
git rev-parse --show-toplevel
git status -sb
git diff --cached --stat
git rev-parse HEAD origin/dev origin/main
git ls-remote origin refs/heads/dev refs/heads/main
```

## 历史批次与原队列（已全部完成）

第八批的三款均已完成首轮改造，均在 `ai-plugins/dev-skills/skills/`。下表保留原验收目标供回归。

| 顺序 | 技能与交接时版本                                                                                                              | 保护重点和建议实测                                                                                                                                                      |
| ---- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 22   | [init-release-base-relizy-and-bumpp](../../../ai-plugins/dev-skills/skills/init-release-base-relizy-and-bumpp/SKILL.md) 3.0.2 | 先核对 package-linter 分工和现有发布链，保留 `@ruan-cat/utils` 的 relizy-runner，不另造发版器。用临时项目检查首次接入、保留自定义、重复运行及无副作用预演，防止误发版。 |
| 23   | [init-shadcn-docs-nuxt](../../../ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/SKILL.md) 1.9.6                           | 保住六条核心原则、29 条历史事故约束、故障分流和模板引用。试建隔离文档站，验证配置、构建和实际页面。                                                                     |
| 24   | [init-pure-admin-iconify](../../../ai-plugins/dev-skills/skills/init-pure-admin-iconify/SKILL.md) 0.5.0                       | 先核对模式与目标项目现状，保护已有 Vite 插件和自定义配置。用最小组件验证图标导入、类型检查和构建。                                                                      |

以下各批次均已完成，历史顺序为 25–28 `use-vercel-deploy-in-monorepo`、`cleanup-agent-team-node-processes`、`init-linux-cloud-agent-env`、`use-mermaid`，29–35 `get-git-branch`、`init-tsconfig`、`init-playwright`、`clone-ruancat-repo`、`init-claude-code-statusline`、`factory-reset-vscode-fork-ide`、`clean-vercel-deployment-storage`。不要因为改造某款技能就在真实环境运行它的高风险业务操作。

## 历史记录：原会话分工

- 简体中文，用户注意力有限。开工说明验收目标，按 [use-mermaid](../../../ai-plugins/common-tools/skills/use-mermaid/SKILL.md) 在聊天中画一张简短进度图。发现证据、出现错误、决定改法、提交推送时简报，避免长日志。用户只是问原因时先解释，不擅自改变设计。
- 用户明确希望继续委托。主代理统筹、核对跨技能接口、评测、处理失败、审查及独占 Git 写入。按宿主容量使用 Sol 独立负责一款技能，可并行只读分析、按顺序放行修改。上次可用 `gpt-6.2-sol`。派单用全新上下文，写清绝对工作目录、单技能白名单、快照、禁止项、验收和停止点。不要转发完整对话。子代理不暂存、不提交、不推送、不发布、不继续委托。只返回关键差异、测试、失败、待验项，约 200 字。主代理独立核查产物。
- 每款先保存工作区实际原版到扫描目录之外，包含未提交修改，用差异确认副本相同。确认源文件、生成者、消费者、测试和模板。共享文件落笔前重读。遇到同一处并行编辑先停这一处，继续其他独立任务。
- 每批先找最容易漏的真实分支，做最小增量改造，验证一组就分类提交并推送，不积攒审阅负担。每批结束给简洁结果、提交与 CI 链接、未验内容、下一批。当时在压缩前刷新交接，归档后停止更新。

## 历史记录：当时的质量要求

1. **警惕技能能力的降级与失忆。** 逐项对照「原行为与依据 → 承接入口 → 触发条件 → 验收」。不得为了行数或 Token 压缩删掉严格顺序、历史事故、例外、权限、回滚、验证和停止点。即使 reference 还在，执行者没有读取权限或找不到入口也算丢失。尤其不要再次把 git-commit 十步流程移出正文。
2. 默认逐字保留 YAML description，包括中英文、口语、错误码和反例。确有漏选时先保留原版和相邻反例，在隔离候选中验证最小追加，获得具体同意才改正式描述。第五批 add-favicon 的许可只针对那一句。metadata.author 按技能源码归属判断，不把 monorepo 固定作者套到其他 Git 项目。
3. 技能内提供用户能直接复制的问法、适用场景、预期结果、停止位置和相邻技能分工。常规操作给最短路径，严格步骤仍留在可读入口。按任务条件分流，不要求模型自判智力。程序做确定操作、AI 决策后程序执行、程序收集供 AI 分析、AI 主导判断四类按步骤选择。优先复用现有命令，防止每款技能都变成独立迁移器。
4. 输出区分已观察的原有状态与本次实际写入。只读回执不得认领其他人的改动。相同退出码在不同工具中含义不同，说明命令、阶段、下一步、复核证据和停止条件。不能把成功退出、子代理自报、静态检查或单次模型表现当作全面通过。
5. 发现跨技能可重复的问题，就在同一批迭代 `ruancat-skill-creator` 并补回归，不额外积压待办。只做技能维护，不展开历史会话记忆系统研究。

## 历史记录：当时的评测和验收

- 题集属于**每款目标技能内部**。执行题放 `evals/evals.json`，字段为 `skill_name`、`evals`，每题含数字 id、唯一 kebab-case name、prompt、expected_output、files、expectations。附件相对该 JSON 所在目录。触发题放 `evals/triggers.json`，用 `skill_name`、`cases`，每项含 id、query、布尔 should_trigger，包含正例和相邻反例。不要改写已有题目或顺序。快照、密钥、模型输出、临时项目与运行日志不入库。
- 执行 [inspect_skill.py](../../../ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/inspect_skill.py) 时，`--baseline` 指向改造前的 SKILL.md，旧题集存在时再加 `--eval-baseline` 指向**原版** evals.json。当前 [题集测试](../../../tests/ruancat-skill-creator/test_inspect.py) 的技能名单与插件路径需同步核对。不要把新技能名一律归到 common-tools。

```powershell
$creator = 'ai-plugins/common-tools/skills/ruancat-skill-creator'
$skill = 'ai-plugins/dev-skills/skills/init-release-base-relizy-and-bumpp'
# $snapshot 指向本次已核实的独立原版目录
python "$creator/scripts/inspect_skill.py" $skill --require-evals --baseline "$snapshot/SKILL.md"
python tests/ruancat-skill-creator/test_inspect.py
node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.mjs --check
git diff --check -- ai-plugins tests
```

- 真实评测用原生 Luna 和 [use-other-model](../../../ai-plugins/common-tools/skills/use-other-model/SKILL.md) 的喜鹊低成本型号。Sol 负责开发，不代替弱模型验收。先核对当次模型目录、权限、回收路径和并发预算。上批用 `gpt-5.6-luna` 与 `auto/gpt-6-luna`、`auto/hy4flash-free`、`auto/deepseek-v4.1-flash`、`auto/qwen3.8-flash`，每批最多四个。型号仅作历史参考。喜鹊默认取进程 `MAGPIE_KEY`，Windows 未继承时按技能读取用户同名环境变量。禁止回显、写进命令参数、提示词、文件或提交。外部测试仅给必要的公开技能片段和合成输入。
- 触发测试只给候选描述，不能点名正确答案。执行测试另开无历史会话，比较短入口、完整流程及相邻技能混合场景。评测模型不看题集答案。记录请求型号、实际型号、输出格式和真实退出状态。失败先定位原因再复测，保留首轮结果。不要大规模穷举所有题。
- 代码生成题先审查原始候选，再在临时项目分开验证类型、构建、真实运行和异常输入。上批 Nitro 的 Qwen 候选编译成功却返回 HTTP 200 / JSON 400，修订后四个喜鹊型号合计 24/24 请求通过；原生 Luna 曾出现类型路径和源码格式错误。可参考 [HTTP 验收器](../../../ai-plugins/dev-skills/skills/nitro-api-development/evals/verify-health-echo.mjs)。不自动修候选后算作首次成功。Windows pnpm 相对依赖链接离开仓库可能失效，临时夹具应解析具体包真实路径，不共享可写的整套 node_modules。
- Prettier 使用仓库配置及 `pnpm exec prettier --experimental-cli --no-parallel --check <明确路径>`。若 OXC 原生绑定缺失，先核对本机对应版本，必要时仅在格式化或提交的子进程中设置 `NAPI_RS_NATIVE_LIBRARY_PATH`。不要把该值传给 Vitest，曾导致 Rolldown 加载错误模块。不要依赖上轮临时脚本或会话内变量仍在。

## 【已失效】原会话 Git 与发布约定

- 在用户继续此前工作方式的范围内，按 [git-commit](../../../ai-plugins/common-tools/skills/git-commit/SKILL.md) 审查本会话范围，区分修改类型、业务模块、文件类型和影响范围。仅使用当次本地 `references/commit-types.ts` 的 Emoji 映射。重要不兼容改动使用 `!`、`BREAKING CHANGE:` 和迁移说明。普通示例、回归不要虚构破坏性变更。
- 默认多人共享同一工作副本，使用 [共享队列规则](../../../ai-plugins/common-tools/skills/git-commit/references/shared-worktree-race.md)，禁止全量暂存、擅切分支、建 worktree、收走或回退他人改动。先确认暂存区完全属于本组。当前 Git 曾拒绝 `stash push --staged` 与 `--pathspec-from-file` 同用，发现混入就停。审查 staged diff、重命名、敏感信息，运行严格 commitlint、相关测试和钩子。逐组复核实际哈希、文件、分支、HEAD、剩余状态和自身队列。普通推送到当前分支的 origin 后回读 SHA，跟踪该 SHA 的 CI 和 Registry Check。不得强推。
- 分类提交和推送 dev 与正式发布分开。不要每批调用完整发布。需集中发布时重新核实当时目标、范围与授权，使用当时最新 [release-ai-plugins](../../../ai-plugins/common-tools/skills/release-ai-plugins/SKILL.md) 和实际脚本，插件 Major 与各技能自身版本分开判断。没有对应指令不要同步 main、更新机器、触发真实部署或修改全局技能。同一位置有人并发发布就先停受影响动作。

## 2026-12-15 集中发布完成

- [AI Plugins 16.0.0](https://github.com/ruan-cat/monorepo/releases/tag/ai-plugins%4016.0.0) 已发布。发布时 main、dev 与标签均为 `1498aff1d19bca3b8cf2fe713910fd6dc624034c`。不要重复发布或更新。此前各批次“未发版”仅指当时状态。
- [CI](https://github.com/ruan-cat/monorepo/actions/runs/49357252549)、[Registry 和 Creator](https://github.com/ruan-cat/monorepo/actions/runs/49357252586)、[Release](https://github.com/ruan-cat/monorepo/actions/runs/49357900864) 通过。首次 CI 的版本硬编码已修复。两机按既有范围更新 dev-skills 和 common-tools，主力机两组和 SSH 返回 0。本机 28 款、399 个文件匹配。Magpie 7 个已分配目标一致。低频组仅按需安装。skills.sh 仅确认 Creator 名称已收录。
- 35 款共 264 执行题和 271 触发题。Creator 1.1.0 自带 21 道执行题。项目入口和 CI 已接入复核，后续用户提供问题实例即可，先判定局部或通用缺口。参考仓内 [Creator 维护条件](../../../ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md#何时维护-creator-自身)。

## 第十二批历史快照

- 2026-12-15，已推送 7 个提交、14 个文件到 [dev](https://github.com/ruan-cat/monorepo/compare/9ca8e638...390597e0)，未发版。35/35 款共 260 执行题、271 触发题，合计 531。题集覆盖不等于全部真实评测通过。交接与其他代理发布提示词继续排除。
- IDE 重置保留原描述、默认不另备份与回收站、产品豁免和历史案例，先确认安装本体。Vercel 保护最新生产和最新 READY 生产，复核原清单授权前缀，失败停派。破坏性变更见 `42d0d04d`，写操作使用空格分隔的有效参数，部分失败退出非零，重新扫描并确认范围后使用。没有真实重置或云端清理，别把纯函数与模拟测试当成线上验收。
- 喜鹊触发 24/24，原生 Luna 首轮误选递补对象，增加具体示例后新样本正确。四款喜鹊各三组 UID 数组逐项通过。38 项离线 Vitest 和 7 项 Creator 回归通过。Creator 已有 17 道执行题。

## 第十一批历史快照

- 2026-12-15，已推送 9 个提交、13 个文件到 [dev](https://github.com/ruan-cat/monorepo/compare/66adf765...9ca8e638)，未发版。33/35 款共 246 执行题、255 触发题。交接与发布提示词继续排除。
- 原 description 保留，喜鹊触发 24/24。Playwright 修正 stylePath、视口覆盖与 WebGL 禁用，真实单 worker 夹具 3/3 通过，浏览器残留为零。仅用本地服务替换目标项目 dev 命令，未验证产品、MCP 或大屏实站。克隆技能保留原 19 条清单，用本地 Git 验证浅克隆和空目录保护。状态栏修复 20% 黄色和游离 HEAD 短哈希，测试了脚本未验证真实客户端 UI。
- 原生 Luna 一次模拟混入宿主进程信息，排除该样本后用封闭材料复测。下批涉及破坏性流程，模型只读模拟须明确禁止宿主探测，不给真实资源。Creator 现有 16 道执行题，完整示例和边界测试均需保留。

## 第十批历史快照

- 2026-12-15，已推送 8 个提交、12 个文件到 [dev](https://github.com/ruan-cat/monorepo/compare/f3780096...66adf765)，未发版。30/35 款共 226 执行题、233 触发题。三插件均已进入回归名单。保留本地交接和其他代理发布提示词。
- 三款原 description 保留，喜鹊触发抽样 24/24。Mermaid 通用封包曾错误要求 JSON，纠正后重跑新旧版。Chrome + Mermaid 10.9.8 可渲染仍会出现成功失败连续返回，增加互斥规则后喜鹊四款均画对。Creator 已增加格式冲突和语义验收。
- 远端分支技能保留五步，改为按名称与所有生效规则判断，限定远端，避免隐式清理。临时 Git 仓验证旧引用保护。TypeScript 5.9.3 验证四款模型的八份子配置与项目文件覆盖、独立缓存。未测 IDE 内存实际收益。Git 与 TS 混合题 Qwen 输出有代码围栏，裸 JSON 格式 3/4。

## 第九批历史快照

- 2026-12-15，已推送 9 个提交、17 个文件到 [dev](https://github.com/ruan-cat/monorepo/compare/381c9457...f3780096)，未发版。27/35 款共 209 执行题、212 触发题。交接文件与其他代理的发布提示词继续排除。回归名单后续需覆盖 low-frequency-skill。
- Vercel、进程清理、Linux 云初始化三款 YAML 和原流程均保留。喜鹊语义触发 24/24。用 Turbo 2.11.14 实测发现包级配置拒绝 `$comment`，四个模板的说明已迁入索引。四款模型生成 Nitro 配置的预演由 2/4 变为 4/4。退化检查要验证实际消费工具、逐目标混合判定和测试本身的副作用。
- 清理技能只读测试 6 通过、33 跳过。自动审批拒绝合成的 `-Apply -WhatIf`，未动态验证该分支。没有真实部署、终止进程、清理工作树或安装云环境。

## 第八批历史快照

- 2026-12-15，已推送 11 个提交、13 个文件到 [dev](https://github.com/ruan-cat/monorepo/compare/ce3f7167...381c9457)，未发版。24/35 款共 188 执行题、188 触发题。保留交接文件及其他代理的发布提示词，均未暂存。分发题集回归现在校对实际目录和预期名单。
- 原生 Luna 补齐 11 个发布脚本并保留 build。喜鹊四款选技能语义 24/24，Qwen 封装不符合数组要求。完整模板对照 3/4 逐键一致，DeepSeek 多加路径。混合题复测四款均能区分子包与根包。按章节取材，切勿按字符截断命令。未执行实际发版。
- 图标模板补齐严格索引类型，独立类型检查、Vite 构建、Chrome 断网与联网渲染通过。Nuxt 内页直达新增回归，不凭首页与搜索正常验收。
- Nuxt 3 临时站补齐单语言 i18n 后生产内页从 500 恢复 200，首页、内容缓存、搜索和浏览器跳转通过。整站仍为 `needs_check`，生产夹具缺父文档导致 `/getting-started` 预取 404，开发站实际安装并预优化 `@braintree/sanitize-url@7.1.2` 后仍报 `sanitizeUrl` 导出错误。未改用户站点或部署。

## 第七批历史快照

- 2026-12-14，`dev`、`origin/dev` 和远端 dev 都是 [ce3f7167](https://github.com/ruan-cat/monorepo/commit/ce3f7167bc45b07009858ee0e77c803c013de12e)。远端 main 是 `3f1e530e`，插件版本 `15.1.0`。本会话先前发布过 `15.0.0`，切勿按旧版本重复发版。第五至第七批只推了 dev。上批 [CI](https://github.com/ruan-cat/monorepo/actions/runs/49311270762) 和 [Registry Check](https://github.com/ruan-cat/monorepo/actions/runs/49311270325) 通过。
- 写交接文件之前暂存和 stash 均为空。**排除** `docs/prompts/release-ai-plugins/02.md`，这是其他任务的既有修改。此交接文件是本轮新增的本地接力资料，不混到业务提交或发布包。后续发现新变化重新判断归属。
- 35 款中已完成 21 款首轮改造，剩 14 款。已改造技能合计 172 道执行题、163 道触发题，共 335 道，指题库规模，不等于真实模型已全部跑通。第七批 8 个提交、13 个文件，未遗留待回收模型或发布进程。
- 前四批依次为 `init-vscode`、`git-commit`、`ruancat-skill-creator`、`install-skills`、`use-pnpm`、`init-prettier-git-hooks`、`pr-ruancat-repo`、`init-ai-md`、`sync-local-global-agents-skills`、`use-memorix`、`do-long-task`、`use-agent-browser`。第五批 `install-mcp`、`add-favicon`、`use-other-model`。第六批 `release-ai-plugins`、`rebase2main`、`use-cloud-harness`。第七批 `use-cloud-task`、`use-openspec`、`nitro-api-development`。
