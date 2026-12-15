---
name: skill-hardening-from-incidents
description: Use when upgrading, hardening, or creating skills from reports, incident reviews, historical lessons, agent-team feedback, or repeated workflow failures
metadata:
  author: github.com/ruan-cat/monorepo
  version: "1.6.0"
user-invocable: true
---

# Skill Hardening From Incidents

## 概述

把报告、事故复盘和历史经验升级为 skill 时，目标不是复述事故，而是提炼 future-agent 能直接执行的规则。每条规则都必须来自证据、指向未来行为，并能通过 diff、路径扫描和主代理复核验证。

## 使用场景 / 不使用场景

用户要求从事故、报告或反馈中提炼规则或维护技能时使用。

- 用户要求根据报告、事故复盘、历史经验、Memorix 记忆或 agent team 反馈升级、加固或新建 skill。
- 事故已经有结论，需要把经验沉淀为后续 agent 可复用的流程、警戒项或验证清单。
- 发现多个 skill、根级 AI 记忆或对外分发文档之间存在规则漂移，需要统一修正。

不使用场景：

- 事故仍在排查，根因、修复方式或验证证据还没有定论。
- 用户只是要求修 bug、改实现、跑测试，而没有要求沉淀 skill 规则。
- 用户只查历史或记录已验证的修复。按项目索引只读查询，记录交给 `record-bug-fix-memory`，授权仅覆盖案例和索引。
- 可以用脚本、测试或 schema 自动防住的问题；这类约束优先自动化，skill 只记录需要判断的部分。

「根据这次复盘给我一条防错规则，先不改文件。」只交付有依据的规则、例外和验证方法。「把这条规则补进本项目的导出技能。」先核对授权源码，再按下方流程修改和验证。

## 知识保留与迁移协议

`SKILL.md` 是可发现、可执行的入口，不是历史知识的唯一容器。为了避免知识衰减、遗忘或过度删减，必须遵守以下不可逆门禁：

1. 修改前先盘点现有章节、规则、示例、错误模式和验证命令，并为每一块指定保留位置。
2. 从正文删除的**当前仍有效规则**，必须先迁移到 `.agents/skills/skill-hardening-from-incidents/reference/` 下最合适的当前主题文件，再压缩正文。
3. 仅用于保留“拆分前全文 / 旧模板 / 旧规则原貌”的历史快照，必须放到 `reference/archive/<skill-name>/`；禁止与当前规范文件并列放在 `reference/` 顶层。
4. `reference/archive/` 是 **NON-NORMATIVE 历史证据层**。正常 hardening 执行不得加载 archive；只有做知识保留审计、迁移追溯或比较旧规则时才按明确目标读取。
5. 每次迁移都要在 [`reference/README.md`](reference/README.md) 登记“来源章节、目标文件、迁移原因、验证状态”。历史快照的 Deprecated 状态、日期、替代规则和废弃原因统一登记在 archive 索引或迁移台账，不改写原始快照正文。
6. 当前参考文件只能追加或定向修订；如果当前规则过时，保留废弃说明或转入 archive，不得让旧规则继续作为当前规范参与执行。
7. 主文件只保留稳定入口、强制边界和快速检查；细节通过当前参考文件渐进披露。压缩字数不能作为删除知识的理由。
8. 对外分发 skill 还必须满足**运行时自包含**：离开源 monorepo 后，任何正常执行必需的规则、模板、失败边界、验证条件和当前设计依据仍位于该 skill 自己的分发目录内。
9. 完成前检查孤立标题、失效链接、未登记的删除块、archive 误入活跃导航、外发 skill 回源依赖和重复/冲突规则；任何无法解释的减少都视为未完成。

完整契约见 [`reference/retention-contract.md`](reference/retention-contract.md)。

## 最小修改与差异门禁

升级已有 skill 时，行为迁移不等于整份正文重写。执行前后必须遵守：

1. 先读取目标文件的 `HEAD` 原文，并分别检查 `git diff -- <target>` 与 `git diff --cached -- <target>`，确认 staged/unstaged 边界。
2. 列出“必须改变”和“必须保持不变”的内容；正常标题、段落、示例、分支、命令、标点和措辞默认属于保护区。
3. 使用定点 patch 只修改与用户需求直接冲突的部分；禁止为了“更清晰”重排、压缩、改写或规范化未冲突文本。
4. 每个新增、删除或替换的 diff 块都必须能对应一条明确需求；出现无法解释的减少或新增时，停止继续编辑并恢复到基线重新开始。
5. 完成前由主代理同时审阅 staged 与 unstaged diff、变更统计和 `git diff --check`；不能只看最终文件或只相信摘要。

## 当前规则与历史快照边界

- `reference/*.md`：当前、可执行、可作为 future-agent 真值的规则。
- `reference/archive/README.md`：历史快照索引与替代关系。
- `reference/archive/<skill>/...`：历史证据，只用于审计/追溯；不能作为当前技能执行规则。
- 如果当前规则与 archive 内容冲突，以当前 `SKILL.md` + 当前 `reference/*.md` 为准；archive 只解释“过去是什么”，不能反向覆盖当前规则。

## 对外分发自包含边界

项目级 archive 解决“源仓库历史是否还在”，但不能解决“用户把 skill 单独安装出去后还能不能正确运行”。

因此对 `ai-plugins/*/skills/<skill-name>/`：

- 运行时真值必须随该 skill 自身目录分发。
- 项目根 `.agents`、AI 记忆、内部报告和 hardening archive 不得成为当前运行依赖。
- 如果某段事故因果会影响未来维护者保留某个硬门，应提炼成该外发 skill 自己的当前 design/reference memory，而不是只保存在项目级 archive。
- 外部报告只能是可选背景；断网后正常执行仍应成立。
- 完成前执行“只复制该 skill 目录到全新项目”的自包含验收。

详细检查见 [`reference/workflow-boundaries.md`](reference/workflow-boundaries.md) 和 [`reference/validation-and-failure-modes.md`](reference/validation-and-failure-modes.md)。

## 核心执行流程

1. **界定写集** 按 [写入目标](reference/workflow-boundaries.md#写入目标) 明确本轮获准修改的 skill 源码、题集、当前参考文件、历史 archive 和对外分发入口。记录事故不授权改技能，仅提建议时保持只读。目标不明先问用户。
2. **建立基线**：在编辑前运行压力场景或静态断言，记录当前缺口和可复现的失败输出。
3. **读取证据** 核对用户材料、当前 skill、相关 diff、根级 AI 记忆和发布/同步元数据。按 [证据读取清单](reference/workflow-boundaries.md#证据读取清单) 从 `docs/incidents/README.md` 或项目现用的旧索引只读获准的命中案例，保留定制与例外。默认不读 archive，只有迁移审计需要时才定向读取。
4. **提炼规则** 按“现象 → 根因 → 错误诱因 → 未来规则 → 验证方式”编写，禁止把事故流水账直接贴进正文。仅提建议时核对依据和例外，在答复中交付后停止。
5. **迁移与编辑**：当前有效规则先迁移到当前 reference；历史原貌先归档到 `reference/archive/<skill>/` 并登记；对外 skill 的当前必要记忆同步进入其自身分发目录，再用最小补丁更新入口。
6. **独立验证**：主代理亲自查看最终 diff，执行 frontmatter、链接、路径污染、内容保留、archive 隔离、外发自包含和关键命令检查；不能只相信子代理报告。
7. **核对授权与结果** 维护项目指令、写入 Memorix 和 `resolve` 分别需要独立授权。未获授权时不操作，按 [验证清单](reference/validation-and-failure-modes.md#完成前验证) 区分本地验证和实际同步结果。

## 写入目标与证据读取

项目局部、对外分发、全局 skill、根级 AI 记忆和 Memorix 的边界及读取清单见 [`reference/workflow-boundaries.md`](reference/workflow-boundaries.md)。局部经验不得误塞进对外分发 skill；对外 skill 的示例必须以安装后目录为基准，当前运行规则也必须在安装后目录内自包含。

## 规则提炼

处理项目事故时，本技能负责从命中案例提炼项目规则。用仓内 `ruancat-skill-creator` 复核源码归属、旧能力与回归题。至少两款技能复现同类失误，或一次事故暴露通用越权、数据丢失或假验收风险时，再核对 Creator 是否缺少通用判断。已有规则足够时只修获准的落地缺口。发现通用缺口但未获准修改 Creator 时，交付脱敏反例、应放行的对照和建议位置，不改其他技能或全局安装副本。缺少 Creator 时继续已有检查并列明待复核项，不自动安装。

好的规则必须是可操作约束，例如：`对外分发 skill 的示例路径必须以安装目录为基准`。坏的规则是无法执行或验证的流水账，例如：`某次任务忘记改 README，后来又补了两次`。完整的五步提炼法见 [`reference/rule-extraction.md`](reference/rule-extraction.md)。

## agent team 闭环

涉及 agent team 时，主代理、编辑子代理和验证子代理的职责、授权边界、旧任务隔离及证据要求，按 [`reference/agent-team-loop.md`](reference/agent-team-loop.md) 执行。主代理始终保留最终复核责任。

## 验证与失败分流

验证门禁、路径污染扫描模板、常见错误和完成条件见 [`reference/validation-and-failure-modes.md`](reference/validation-and-failure-modes.md)。验证结果必须能回到文件 diff 或命令输出，而不是只写“已检查”。

## 插件市场变更加固

涉及 AI 插件市场时，按 [`reference/plugin-marketplace.md`](reference/plugin-marketplace.md) 建立客户端到安装验证的映射，并同时覆盖维护入口和用户入口。

## 最终边界

- 目标写集与实际 diff 完全一致，没有无关文件修改。
- skill 内容是 future-agent 可执行流程，不是事故叙事。
- 三类 skill 边界清楚，没有把本仓库路径假设泄露到对外分发 skill。
- 对外分发 skill 在只保留自身目录的全新项目中仍能恢复正常执行规则和必要当前设计记忆。
- 被正文移除的当前规则均已进入当前 `reference/`；历史原貌进入 `reference/archive/<skill>/` 并登记。
- archive 没有进入正常执行阅读路线，也没有被当作当前真值。
- 项目指令与 Memorix 各项操作均可核对授权和实证，未授权的目标无写入。
- 主代理完成独立验证，并明确剩余风险或待人工确认项。
