---
status: expired
expired_at: "2026-12-15"
successor: "../../../packages/skill-check/README.md"
---

# 【已过期】2026-12-15 跨项目局部技能自动维护交接

> 本任务已于 2026-12-15 完成并验收。本文仅供追溯，不得据此恢复执行或沿用旧授权。现行用法见 [skill-check 使用说明](../../../packages/skill-check/README.md)。

[历史目录](README.md) · [已过期的旧交接（仅供追溯）](../26-1214-low-cost-model-skills/handoff.md)

## 【已失效】一分钟恢复

**原收尾责任已履行。** 下方为历史需求及决策依据。

交接时仍在讨论设计。后来采用中央巡检和 Creator 同源分发，取消逐仓复制脚本和维护清单。

上一项任务已经完成。monorepo 的 35 款分发技能和 common 的 7 款局部技能都已做过首轮改造，共 645 道内置题。AI Plugins 16.0.0 已正式发布，两机已更新。不要重做这些工作，不要从旧交接的批次清单继续。

新问题来自第二个仓库的实践。两个项目都在提醒 Agent 主动维护技能，却分别写了指令、检查器和 CI。用户希望以后只说「把这个项目的局部技能改造一下」，Agent 就能判断是否需要接入、复用或升级自动维护机制。用户擅长识别业务结果哪里不对，不想负责追踪 Creator 的每次升级，也不想逐仓记住这些检查步骤。

主仓是 `D:\code\ruan-cat\monorepo`。样本仓是 `D:\store\WorkBuddy\2026-6-30-common`。宿主可能默认打开后者，命令和子代理都显式指定工作目录。**第一轮建议先讨论触发边界**，即什么时候只修一款技能，什么时候默认补齐项目级基础设施。不要一开始就让用户选择十个实现参数。

## 已完成的交付与核对依据

| 范围                         | 执行题 | 触发题 | 可核对的交付                                                                                                                                       |
| ---------------------------- | -----: | -----: | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| monorepo 三个分发插件，35 款 |    264 |    271 | [AI Plugins 16.0.0](https://github.com/ruan-cat/monorepo/releases/tag/ai-plugins%4016.0.0)，发布 SHA 为 `1498aff1d19bca3b8cf2fe713910fd6dc624034c` |
| common 局部技能，7 款        |     44 |     66 | [改造差异](https://github.com/ruan-cat/common/compare/21391705...60287a5)，交付 SHA 为 `60287a5b5485b4da155218a940b898cb888e60cf`                  |
| 合计，42 款                  |    308 |    337 | 题库共 645 道。真实模型采用抽样，未做全题跨模型认证                                                                                                |

- 发布时 [CI](https://github.com/ruan-cat/monorepo/actions/runs/49357252549)、[Registry 和 Creator](https://github.com/ruan-cat/monorepo/actions/runs/49357252586)、[main Release](https://github.com/ruan-cat/monorepo/actions/runs/49357900864) 均通过。Creator 1.1.0 有 21 道执行题和 5 道触发题。日常安装覆盖两个高频插件，本机 28 款、399 个文件匹配，主力机两组安装和 SSH 回执成功。低频插件按需安装。
- common 的 [局部技能回归](https://github.com/ruan-cat/common/actions/runs/49362175146) 已通过。七款覆盖 VPS、Cloudflare 邮箱、提示词与短语、多链路排障、故障复盘、视频学习和视频分析。原有触发描述保留，使用合成数据抽测，没有运行真实运维。
- 交接时两个工作副本均在 `dev`。monorepo 的 HEAD 仍为发布提交，common 已前进到 `9be32644` 并包含上述交付。两者均可能继续变化。保留 monorepo 的 `docs/prompts/release-ai-plugins/02.md`、common 的 `prompt/05.prompt.md` 及无法确认归属的后续改动。本目录与旧交接是本地资料，不混入业务提交。

## 当时的设计原则

1. 长期目标是低成本模型也能维持工程工作流。用户只需指出业务结果的偏差，Agent 应主动判断问题归属。程序做确定性校验，模型处理根因、例外和取舍。
2. 警惕技能降级和失忆。先固定实际工作区原版，核对入口、严格顺序、中文及英文触发词、用户例外、失败恢复、模板和引用。不能为了缩短正文丢失旧能力。修改描述须有漏选证据、相邻反例和明确取舍。
3. 题集跟随每款技能，使用 `evals/evals.json` 与 `evals/triggers.json`。保留旧题编号、顺序和字段，新增用例追加。运行日志、临时项目、凭据和机器数据不进入分发目录。
4. 只读请求保持只读。普通业务、单次环境抖动和纯升版不触发通用重写。两款技能出现同类可复现失误、单次严重的通用越界或假验收、Creator 的指导或检查器自身出错，值得复核。已有规则足够时只修落地缺口。
5. 先确认源码所有权。自有技能按目标 Git 仓归属，保留第三方署名、许可、定制差异和已有生成字段。区分正式源、安装副本、链接、嵌套仓库及用于生成其他技能的模板。避免重复计数或改写副本。

## 两个仓库的真实差异

### monorepo

- [根指令](../../../AGENTS.md) 路由至仓内 [Creator](../../../ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md)。查看 [自维护判断](../../../ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md#何时维护-creator-自身)、[评测规程](../../../ai-plugins/common-tools/skills/ruancat-skill-creator/references/evaluation.md) 和 [检查器](../../../ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/inspect_skill.py) 即可，不必加载整套题库。
- [变更检查](../../../tests/ruancat-skill-creator/review_changes.py) 识别多技能、题集、运行资产和 Creator 本身的变化，过滤纯升版。[Python 回归](../../../tests/ruancat-skill-creator/test_inspect.py) 将显式名单与已有题集目录对照。[工作流](../../../.github/workflows/ai-plugins-skill-registry-check.yml) 还负责跨平台 Registry 和 PowerShell 发布迁移测试。这些插件发行任务不应直接复制到普通项目。
- 检查器能接收独立基线，但 CI 尚未逐款比较全部历史题。显式名单与题集目录相等，也不能发现一款从未登记且没有题集的新技能。
- 另有三款仓内局部技能未计入 35 款分发技能，分别是 [package-linter](../../../.agents/skills/package-linter/SKILL.md)、[record-bug-fix-memory](https://github.com/ruan-cat/monorepo/blob/66d760fbe368fb94fdaf79535cb4ec89078cc95b/.agents/skills/record-bug-fix-memory/SKILL.md)、[skill-hardening-from-incidents](../../../.agents/skills/skill-hardening-from-incidents/SKILL.md)。最后一款已有事故提炼与知识保护规程。是否作为试点、如何与 Creator 分工，留待讨论。

### common

从样本仓 Git 根按需阅读下列相对路径。该仓为私有仓库，不向外部模型发送完整运维材料。

| 入口                                                                      | 需要核实的经验                                                                                                 |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`、`.agents/skills/index.md`                                    | 项目指令只保留触发、项目约束、相对入口及本地命令。另有提示词和 VPS 自己的维护规则                              |
| `scripts/check-local-skills.mjs`                                          | Node 内置模块自动扫描一级目录。检查题集、触发正反例、附件边界和 Git 基线旧题。描述、批量及运行资产变化只作提示 |
| `scripts/check-local-skills.test.mjs`                                     | 临时仓库正反例。运行 `pnpm run check:skills`、`pnpm run test:skills`，不依赖全局 Creator                       |
| `.github/workflows/local-skills.yml`                                      | 相关 PR、dev/main 推送及手动触发，权限只读。本地和 CI 共用检查器，不自动调用付费模型                           |
| `.agents/skills/use-bilibili/`、`.agents/skills/bilibili-video-analysis/` | 本仓业务入口与带上游许可的定制依赖并存。注意保留分工、构建产物和本地题集                                       |

不要原样复制 common 的实现。它对目录层级、YAML 文本写法、Git 文件名和基线有假设。首次推送的全零 SHA 或缺失基线应明确报告「只验当前结构」，不能声称验证过历史。考虑带引号的 YAML、折叠描述、BOM 和 CRLF、改名与移除、链接越界及纯版本更新。

## 【已失效】当时的推荐方案

**下文是上轮主代理的建议，未经用户批准。** 新主代理应独立评估复杂度、替代方案和反例。以下拟议文件与命令均不代表已经实现。

### 先讨论全局和项目分别记什么

公共规则只提醒 Agent 在编写技能或收到失误反馈时使用 Creator，检查适用的局部回归机制。候选源为 [05-engineering.md](../../../ai-plugins/common-tools/skills/init-ai-md/instructions/common/05-engineering.md)，已有 [distribution.json](../../../ai-plugins/common-tools/skills/init-ai-md/distribution.json) 分配。不要直接编辑本机客户端输出。项目仍需保留自身命令、授权例外、源码路径，以及新机器和云端也需要的团队约束。

[init-ai-md](../../../ai-plugins/common-tools/skills/init-ai-md/SKILL.md) 分开处理 [公共源](../../../ai-plugins/common-tools/skills/init-ai-md/references/global.md)、[项目指令](../../../ai-plugins/common-tools/skills/init-ai-md/references/project.md) 和 [迁移](../../../ai-plugins/common-tools/skills/init-ai-md/references/migration.md)。先核对实际客户端等价覆盖，再考虑移除旧段。[install-skills](../../../ai-plugins/common-tools/skills/install-skills/SKILL.md) 保留安装和客户端分发职责，普通第三方安装不应隐式接管项目。

### 再讨论如何分发与升级

比较直接复制、GitHub 可复用工作流、Creator 内置版本化模板三条路线。上轮倾向第三种。检查器和正反例可离线使用，CI 只负责选基线、运行和展示结果。模板版本与技能版本分离，记录来源版本和受管文件摘要。重复接入应零差异，本地改过的文件先比较再合并，已有等价实现优先复用。

仍需决定是否需要独立配置文件和接入脚本，如何识别受管根目录、保护第三方和派生副本，如何给旧题设计可审计的替代关系。不要预设所有仓库都有 pnpm、GitHub Actions、固定分支名或同一套目录。没有自有技能的项目不应产生空设施。

### 最后讨论试点与验收

候选试点包括 monorepo 的三款局部技能、已有机制的 common、没有包清单的临时仓库，以及混有第三方与链接副本的临时仓库。先双跑对照，再考虑迁移。验证首次接入、重复零差异、已有自定义、历史题损伤、纯升版、缺失基线、运行资产变化与拒绝越权。需要模型时独立测试判断和产物，不依赖脚本通过推断语义正确。

## 【已失效】工作节奏和交接边界

- 先遵循新会话的工具发现与项目指令，核对两个 Git 根、分支、HEAD、暂存区和未提交差异。有 CodeGraph 索引时先查索引，不自行重建。以当前状态为准。
- 简体中文沟通，一次讨论一个真正影响行为的决定。主代理负责判断、复核与 Git 单写入；按用户要求用 Sol 做范围明确的独立调查或实施，用 use-mermaid 展示关键关系。不要把旧对话整个传给子代理。
- 实施阶段再按需要用 Luna 和喜鹊做脱敏抽样。高风险任务使用封闭材料、隔离目录和无真实写入能力的替身。不要读取真实凭据、运维主机或个人文件作为合成证据。
- 当前没有待恢复的安装、发版、模型任务或提交队列。不要依赖旧会话变量、临时脚本或旧授权。新会话讨论清楚后按当时授权实施和验收，分类提交与推送、公共指令分发、跨仓迁移及正式发布分别核对范围。

## 已执行的交接过期清单

交接文档、阶段计划和临时操作说明都有有效期。任务仍在讨论、暂停或等待验收时，保持本文有效并更新进度。仅切换对话或压缩上下文不代表任务完成。

以下清单记录当时的收尾要求，不再触发操作。

1. 将顶部 YAML 改为 `status: expired`，用 `expired_at` 记录实际收尾日期（YYYY-MM-DD）。有已核实的后继文档才填写 `successor` 和相对链接。
2. 一级标题加「【已过期】」，在正文最前面说明任务已结束、本文仅供追溯、不得据此恢复执行或沿用旧授权。将「一分钟恢复」等可能被单独检索到的执行入口标为已失效，保留历史决策与验收证据。
3. 同步更新 [目录说明](README.md) 中的任务状态、交接链接和启动提示词，检查其他指向本文的入口，避免继续引导 Agent 启动已结束的任务。
4. 回读状态、标题和入口，验证链接与格式，在最终回复中说明过期标记已完成。若有阻塞，准确说明尚未更新的位置。
