---
name: pr-ruancat-repo
description: >-
  向第三方上游贡献 PR、评估是否值得提 PR、审查对外性能优化和跨设备回归时，先核实问题、查重和验证证据。只讨论或拟稿不发送。以下批量规则限自有仓库。
  对已克隆的 ruan-cat 仓库做批量修改。默认路由是当前分支 local-commit：用户授权改文件后，同一轮只暂存目标路径并提交，不新建分支，不开 GitHub PR。
  调用本技能、技能名里的 pr、写出 spec 或 plan，都不等于要求开 PR。
  只有用户原文写明开 PR、发 PR、批量 PR 时才走 pull-request，并在开 PR 后跟踪 GitHub Actions、Cloudflare Worker 和 Vercel。
  交付方式没写清时先 grill-me；计划里不写来源分支、worktree 和 gh pr create。
  授权执行后禁止停在工件、禁止等用户再催一次提交。
  本技能是仓库名到本机目录的唯一登记处，允许写入会过期的 Windows 绝对路径；use-memorix 跨项目检索只读 references/target-repos.md，不另抄地址。
  触发关键词：pr-ruancat-repo、批量改仓库、本地提交、当前分支提交、仓库本地路径、克隆目录。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "4.1.1"
---

# PR ruan-cat Repo

自有仓库批量修改默认在当前已经检出的分支上提交。只有用户原文明确要求开 PR 时，才使用自有仓库的 pull-request 流程。

核心策略：`SKILL.md` 只保留入口、决策骨架与强制边界。仓库清单放在 `references/target-repos.md`，任何路由都可以读。复杂度评估、混合执行策略和批量脚本只属于 `pull-request`。

## 默认路由（CRITICAL，先于一切 PR 流程）

先判定路由。路由不是 `pull-request` 时，只执行本节及本节明确指定的参考资料，然后停。后文不读、不抄进计划、不交给子代理。`local-commit` 在本技能内只可额外读取本机路径清单 `references/target-repos.md`。

违反字面要求就是违反本技能。调用本技能不等于要求开 PR。

### 判定

先识别目标和动作。只查目录、整理已有提交、只看 PR 状态，以及**只写正文或改指定段落**，保留下方原入口。其余向第三方上游贡献的请求，先走本节的对外贡献路径并在该路径结束。自有仓库继续按下方原规则判定。以实际接收改动的仓库为准，个人 fork 的上游可能属于别人。目标不明且影响操作时先问，不自动扩成仓库清单。

#### 对外贡献

进入对外贡献路径先读 [对外贡献纪律](references/upstream.md)，核对上游规则、真实问题、根因和已有工作。性能主张逐项回答其中七问，按影响验证跨设备行为。普通修复按实际风险核对差异、原有行为与回归证据。

- 「这个查询慢，值得给上游提 PR 吗？」只读评估，给出继续、补证、协作或停止的依据。未获准不改代码、不发消息。
- 「实现优化，先别发」只在授权范围实施和验证。「给上游发 PR」才可进入创建步骤。逐个目标核对差异、行为与回归证据，关键证据缺失或重复实现未解决时停在本地，报告缺口和下一步。委托时传递这些要求，主代理复核后决定能否发。
- 按上游贡献约定选择目标分支、语言和提交格式，主代理或独立执行者先读 git-commit 技能及其 `references/commit-types.ts` 核对提交。委托执行者只用封包中核实的值，缺失时退回。通过后按 [正文核对](references/pr-body.md) 整理证据，可用 antfu-create-pr 成稿，缺少时直接按上游模板写。只取成稿步骤，发起、更新和跟踪仍由本路径负责。创建前复查授权、上游变化与重复 PR，创建后回读并跟踪本次提交。不要套用下文自有仓库的默认提交、批量模板或分支优先级。

#### 原有快捷入口与自有仓库

用户只要正文时，按 [PR 正文核对](references/pr-body.md) 处理后停止。「用英文拟稿，先别发」只交草稿。「更新已有 PR 的验证段」须确认用户明确授权编辑的仓库、编号和范围，保留其他内容。两者均不启动建分支、提交或开 PR 流程。仅查看、复用链接或获准新开 PR 都不授权改写已有 PR。

1. 用户原文要求本地修改、git commit、git push、当前分支收口，或明确不要 PR：路由 = `local-commit`。
2. 用户原文写明开 PR、发 PR、批量 PR：路由 = `pull-request`。然后才可以读后文。
3. 只调用了本技能、只说「改这些仓库」，或同一段话里又像提交又像开 PR：停。用 grill-me 只问交付方式。推荐项放前面，选项至少包含「只在当前分支提交」和「开 PR」。用户答复前不改目标仓库、不提交、不开 PR。

`/pr-ruancat-repo`、技能名里的 pr、`references/` 里的 PR 模板，都不是第 2 条。

### 用户怎么说，就走哪条路

| 用户的说法                                                                          | 执行入口和停止点                                                                           |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 「把这几个仓库的配置统一一下，就在各自手头的分支提交」「改完在原分支提交，别发 PR」 | 走下方 `local-commit`，同一轮改、验、提交，核对各仓库分支与 commit。                       |
| 「先列一下这些仓库怎么在当前分支改和提交，今天只出方案」                            | 用 `local-commit` 的计划规则，交付计划即停。                                               |
| 「这几个仓库都改一下」                                                              | 用 `grill-me` 问交付方式，得到答复前保留工作区。技能不可用时，用宿主问题框只问这一个决定。 |
| 「notes 和 resume 各开一个 PR，改完盯住检查」                                       | 明确进入 `pull-request`。按后文预检、执行并跟踪流水线。                                    |
| 「11comm 的克隆目录在哪？」「帮我更新这张本机仓库目录表」                           | 只读或按授权修改 [本机路径清单](references/target-repos.md)，核对对应条目后停止。          |

仅整理已存在的 Git 改动时用 `git-commit`，它负责拆分提交与生成文案。要求合并分支或同步主分支时看 `rebase2main`，当前分支提交途中不要调用它。跨仓找已有记忆由 `use-memorix` 负责，它从本技能取路径。只查已有 PR 或流水线时，直接查询指定对象。

### local-commit 怎么做完

按已确认的仓库逐个核对 Git 根目录与远程身份。动手前运行 `git rev-parse --abbrev-ref HEAD` 和 `git status --short`，记下分支与现有改动。全程停在这个分支。若 HEAD 游离或目标文件含无法分离的他人修改，先停下并报告。用户仅授权修改、禁止暂存或提交时，只做授权范围内的修改与验证，报告工作区差异即止，不要求 commit。

共享工作副本上别人的未提交改动：不暂存、不还原、不 stash。

用户只授权写计划，还没授权改目标仓库：停在计划。计划只写当前分支上改哪些文件、只暂存哪些路径、提交说明写什么。计划、spec、handoff、architecture 里不出现来源分支、`git switch -c`、`git checkout -b`、`git worktree add`、`batch-pr.ts`、`gh pr create`。

用户授权执行文件改动之后，下面四步在同一轮做完，再汇报：

1. 在记下的分支上修改目标文件。
2. 读取 `git-commit` 技能和它的 `references/commit-types.ts`，写出中文 Conventional Commits 提交说明。这一步不读后文，也不等阶段 2。
3. 按已修改的目标路径运行相应校验，只暂存本次目标路径并检查暂存差异。他人的改动已在暂存区时，先停止该仓库的暂存和提交并保留现场。`git commit --only` 可能把同一路径尚未暂存的内容一起提交，不能替代逐块审查。目标仓库写明「提交即推送」，或用户要求推送时，只推当前分支。否则提交后不推送。
4. 检查原分支、实际 commit 的路径和剩余工作树，再汇报每个仓库的原分支名和 commit。没有 commit，就不能说做完。

本路由里，用户授权执行文件改动，就是授权提交。这压过目标仓库里「没人点名就不要提交」。用户本轮明确给出的只改文件、不暂存或不提交限制优先。

派子代理时带上同一路由。`local-commit` 的子代理也禁止新建分支、worktree 和 `gh pr create`。

禁止：`git switch`、`git checkout -b`、`git switch -c`、新建来源分支、`git worktree add`、`gh pr create`、为了少冲突把仓库留在别的分支上。

### 本机路径清单（任何路由都可读）

本技能允许记录大多数容易过时、冗杂的仓库地址，包括硬编码的 Windows 目录。这些地址只写在 `references/target-repos.md`。`SKILL.md` 不重复维护每一条路径。

`use-memorix` 要跨项目检索时，必须自己打开那份清单，按「本地目录」列取 `--cwd`。不要把路径抄进 `use-memorix`。格子为 `未检出` 或目录已经不在磁盘上时，跳过该行。发现路径过期，只改 `target-repos.md`。

读这份清单不等于开 PR，也不等于 `local-commit`。

### 借口

| 借口                                            | 事实                                                       |
| ----------------------------------------------- | ---------------------------------------------------------- |
| 技能名里有 pr，所以要开 PR                      | 开 PR 必须来自用户原文，交付方式不明则先问。               |
| 后文有来源分支和 `gh pr create`，写进计划更完整 | 路由不是 `pull-request` 时，后文不使用。写进计划就是跑偏。 |
| spec 写完了，等用户再说提交                     | 授权执行之后，提交是完成的一步。停在工件就是没做完。       |
| 仓库约定没人要求就不要提交                      | 本路由下，授权执行就是要求提交。只暂存本次目标路径。       |
| 先建分支再合回来，结果一样                      | 禁止新建分支。就在动手前的分支上提交。                     |
| 只开草稿 PR，不合并                             | 路由不是 `pull-request` 时，禁止 `gh pr create`。          |

### 红旗 — 停，回到本节

- 计划里出现来源分支、`batch-pr.ts`、`gh pr create`
- 目标文件已经改了，汇报里没有 commit
- 为了提交去新建分支或 worktree
- 用户没说开 PR，却去读 `references/workflow-and-template.md`，或按后文去开 PR。`references/target-repos.md` 只拿来查本机路径，任何路由都可以读

看到任一条，保留现场并重新判定路由。已确认是 `local-commit` 的计划去掉 PR 步骤，再按用户已给的计划或执行授权完成。

## 以下只属于 pull-request

路由是 `local-commit` 时，到这里停止。

### 云流水线跟踪

在 `pull-request` 中，跨多个仓库或用户明确要求跟踪时，先查 PR 实际触发的检查，再跟到结果。开完 PR 不算完成。脚本和子代理两条执行路径都适用，主 Agent 对最终报告负责。

每个仓库先读根目录 `AGENTS.md` 和 `README.md`，确认它实际使用的流水线。下面三类有则查，没有则在结果里写「该仓库没有此通道」：

- GitHub Actions：`gh run list`、`gh run view`，记录失败步骤的错误原文和 run URL。
- Cloudflare Workers：使用该仓库文档写明的 `cf` 或 `wrangler` 命令查看最近一次构建。
- Vercel：使用该仓库文档写明的 `vercel` 命令查看最近一次部署。

按 PR 或来源分支的提交定位运行或部署。继续跟踪排队和运行中的通道，查询受阻时记录命令、错误和地址。通道存在但此次未触发时，根据触发规则标明未触发或仍待触发，保留实际证据。

子代理发现失败且不能在自己的封包内修好时，把仓库、通道、命令、URL 和错误原文交回主代理。禁止子代理停在「PR 已打开」。

派子代理前先按 `use-other-model` 写下代理数量和每个代理的模型。重复的定点修改禁止继承高价父模型。

### 工作副本

`pull-request` 若必须使用来源分支，切换共享工作副本之前先确认用户授权和工作树状态，结束前切回动手前的分支。切回失败就停在原地并报告，禁止覆盖他人改动。开 PR 的授权不包含合并或删除远端分支。PR 来源分支已发布，不能当作未共享的本地临时分支自动删除。

## 首要原则（仅 pull-request）

统一 PR 内容必须先调用 `git-commit` 技能协助生成 `commitMessage`，再基于该 `commitMessage` 派生 `prTitle` 与 `prBody`。不要跳过 `git-commit` 技能直接手写提交文案。

进入本段之前，路由必须已经是 `pull-request`。先评估目标仓库复杂度。本地路径以 `references/target-repos.md` 为准；只有未检出或磁盘上已经没有的仓库，才向用户要那一条路径。

使用本地 git + GitHub API/MCP 的混合模式：本地负责检查、修改、提交与推送来源分支；远程负责 PR 查询、创建和云流水线状态。

简单批量 PR（所有目标仓库有本地路径、变更内容统一、无需仓库级定制、用户确认 `gh` CLI 可用）优先使用脚本自动化模式：生成可本地执行的一次性 TypeScript 脚本（`batch-pr.ts`），替代逐仓库调用 `gh` CLI / GitHub MCP。

## 快速入口（仅 pull-request）

- 目标仓库清单：[references/target-repos.md](references/target-repos.md)
- 执行规范、PR 策略与输出模板：[references/workflow-and-template.md](references/workflow-and-template.md)
- 脚本自动化模式模板：[references/batch-pr-script.ts](references/batch-pr-script.ts)
- 设计规格模板：[references/design-spec-template.md](references/design-spec-template.md)
- 数据契约：[references/data-contracts.md](references/data-contracts.md)

## 工作流程（仅 pull-request）

本段及以下只属于 `pull-request`。路由是 `local-commit` 时，这些阶段不读、不抄进计划、不执行。

### 阶段 1：任务归一化（主 Agent）

1. 读取用户目标，拆成"本次统一改动意图"的一句话描述。
2. 读取 `references/target-repos.md` 的仓库名和本地目录。目录存在就用它。格子是 `未检出` 或磁盘上没有这个目录时，只向用户要这一条路径；用户给不出，再退回远程仓库元数据识别。不要每次把整张表再问一遍。
3. 同一份清单就是默认仓库集合。
4. 合并用户输入约束：
   - 若用户指定仓库白名单：取交集。
   - 若用户指定排除仓库：从集合中剔除。
   - 若用户未指定：使用全部启用仓库。
5. 按 `references/workflow-and-template.md` 的复杂度评估规则，给每个仓库标记复杂度与建议执行模式。
6. 输出"本次执行清单"（仓库列表 + 本地路径可用性 + 复杂度 + 来源分支候选名），作为后续调度输入。

### 阶段 2α：统一内容生成（协调者 Agent）

由协调者统一生成以下 4 项，冻结改动意图、标题、提交说明和分支。正文先拟稿，实际验证后逐仓定稿。

1. `prTitle`：PR 标题
2. `prBody`：PR 正文（Markdown）
3. `commitMessage`：commit 信息（必须遵循 `git-commit` 规范）
4. `sourceBranch`：来源分支（所有仓库一致）

约束：

- `commitMessage` 与 `prTitle` 必须语义一致（标题可由 commit 摘要派生）。
- 按 [PR 正文核对](references/pr-body.md) 说明触发条件、改动和验证边界。英文每个自然段写成一个物理行，交给页面折行。计划和预览不能写成实测结果，失败、未跑和未知项要保留。

## git-commit 使用规范（仅 pull-request）

`local-commit` 的提交走默认路由的四步，不走本节。

路由是 `pull-request` 时，必须显式复用 `git-commit` 技能生成 `commitMessage`，禁止凭经验手写。

### 调用时机

1. 进入阶段 2 时先读取 `git-commit` 技能规则和 `references/commit-types.ts`。
2. 先产出 `commitMessage`，再派生 `prTitle` 与 `prBody`，确保三者语义一致。

### 生成要求

1. 提交信息必须是中文。
2. 必须使用 Conventional Commits + Emoji：
   - 普通：`<emoji> type(scope): summary`
   - 破坏性：`<emoji> type(scope)!: summary`
3. `emoji` 与 `type` 必须以 `commit-types.ts` 为准，不得自造类型。
4. 若为破坏性变更，正文必须追加：
   - `BREAKING CHANGE: <迁移说明>`

### 语义一致性规则

1. `prTitle` 默认从 `commitMessage` 的标题行派生（可去掉 emoji）。
2. `prBody` 必须覆盖 commit 的"改动内容 + 原因 + 验证方式"。
3. 不允许出现 PR 标题与 commit 含义相冲突的情况。

### 批量仓库场景约束

1. 一次批量任务只生成一份统一 `commitMessage`，由所有子代理复用。
2. 不允许子代理私自改写 commit 文案；若仓库差异导致不适配，子代理应返回失败原因，由主 Agent 决策是否拆分任务。

## 阶段 2β：范围探索（主 Agent，仅 pull-request）

在统一意图确定后、进入执行阶段前，必须先对目标仓库做范围探索，产出结构化的范围分析数据。

### 探索目标

对每个目标仓库执行以下扫描，生成 `scopeAnalysis` JSON。`localPath` 以 `references/target-repos.md` 的「本地目录」为准，下面的值只说明字段形状。

```json
{
	"scopeAnalysis": {
		"repos": [
			{
				"repo": "ruan-cat/notes",
				"localPath": "<target-repos.md 里该仓库的本地目录>",
				"status": "in-scope",
				"affectedFiles": [".github/workflows/ci.yaml", ".github/workflows/vercel-deploy-tool.yaml"],
				"fileCount": 2,
				"observations": ["包含 release 工作流，需保留 registry-url"],
				"currentValues": ["22.14.0", "22.14.0"]
			}
		],
		"excludedRepos": [
			{
				"repo": "ruan-cat/mall-nuxt",
				"reason": "未在本地克隆"
			}
		],
		"totalFiles": 22,
		"totalOccurrences": 23,
		"specialPatterns": ["release 工作流需保留 registry-url", "lts/* 版本需要替换为具体版本号"],
		"transformations": [
			{
				"description": "替换所有 setup-node 的 node-version 为 24.18.0",
				"glob": ".github/workflows/*.{yml,yaml}",
				"search": "node-version:\\s*\\S+",
				"replace": "node-version: 24.18.0"
			}
		]
	}
}
```

### 探索步骤

1. **验证本地路径**：检查每个仓库的 `localPath` 是否存在。不存在则加入 `excludedRepos`。
2. **扫描目标文件**：根据任务类型扫描相关目录。例如 `.github/workflows/*.{yml,yaml}` 查找 `setup-node` 配置。
3. **grep 搜索**：使用 `grep -R -n` 查找目标模式，记录匹配文件路径和行号。
4. **计数与归类**：统计受影响文件数、匹配次数、当前值分布。
5. **识别特殊模式**：发现不同仓库的差异（如 release 文件有额外字段、部分仓库使用不同版本号、引号格式不一致）。
6. **归纳转换规则**：将探索结果抽象为 `transformations[]` 规则（见下方数据契约），供脚本使用。每条规则必须包含人类可读的 `description`、精确的 `glob`、安全的 `search` 正则和最小改动的 `replace`。
7. **汇总输出**：产出完整的 `scopeAnalysis` JSON。

### 排除原则

- 本地未克隆：加入 `excludedRepos`，原因标注"未克隆"
- 已克隆但无目标文件：加入 `excludedRepos`，原因标注"已克隆，但无目标文件"
- 权限不足或无法读取：加入 `excludedRepos`，原因标注"权限不足/读取失败"

## 阶段 2γ：设计规格生成（主 Agent，仅 pull-request）

基于阶段 2α 的统一内容和阶段 2β 的范围探索结果，生成完整的设计规格文档 `spec.md`。

### spec.md 结构

> spec.md 的完整模板（11 节结构）逐字下沉至 [`references/design-spec-template.md`](references/design-spec-template.md)；生成 spec.md 前必须先读取该模板。

### 生成要求

- spec.md 必须存放在本次任务的输出目录（与 `batch-pr.ts` 同目录）。
- spec.md 的"替换策略"和"验证方式"必须直接从 `scopeAnalysis.transformations[]` 派生。
- spec.md 的"风险与回滚"必须覆盖 `scopeAnalysis` 中发现的特殊模式。
- spec.md 的"验收标准"必须与 `transformations[]` 一一对应。
- `spec.md` 是 AI 生成脚本和用户审查的桥梁——用户可通过审查 spec.md 来确认 AI 的理解是否正确。

## 脚本自动化模式（Script Automation Mode，仅 pull-request）

脚本自动化模式是本技能 v0.5.0 引入的**低 token 消耗执行方案**，旨在将简单的批量 PR 操作从 AI 实时编排转为本地一次性脚本执行。

该模式在阶段 2β（范围探索）和阶段 2γ（设计规格生成）完成后触发。范围探索提供的 `scopeAnalysis` 数据（含 `transformations[]` 规则）直接驱动脚本生成，确保脚本具备**精准的文件内容变换能力**而非仅整文件拷贝。

### 适用条件

以下条件**全部满足**时，必须优先选择脚本自动化模式：

1. **所有目标仓库均在本地有克隆**（用户已提供本地路径映射）。
2. **变更内容高度统一**——所有仓库的修改语义一致（例如：同一配置文件、同一文案更新、同一依赖升级）。
3. **用户确认 `gh` CLI 已安装并已认证**（`gh auth status` 通过）。
4. **用户明确同意或未反对脚本执行方案**（询问后获许可）。
5. **复杂度分级为 low 或 medium**（非 high 复杂度仓库）。

以下场景**不适合**脚本自动化模式，应退回子代理调度：

- 不同仓库需要不同的文件修改或不同的 commit 内容。
- 某个仓库需要手动构建验证或感知上下文（如 monorepo 包依赖变更）。
- 用户没有提供完整的本地路径，或部分仓库只能远程操作。
- 用户本地没有 `gh` CLI，或 Node.js 缺少生成脚本使用的 API。引用模板的 `fs.globSync` 需要 Node.js 22+。

独立交付的任务脚本继续采用下文已有的 `npx tsx` 方式，要求调用方自行准备兼容的 tsx 与实际使用 API 所需的 Node.js 版本；不因本仓内部工具链升级而要求消费者安装 vite-plus。

历史参考模板并非可直接执行的生产脚本。使用 `--help`（或 `-h`）仅查看参数说明，不读配置、不写报告、不调用 Git/gh；显式 `--workdir` 缺值或紧接选项时会在执行前报错。本仓开发者使用 Node.js 24.24.0，pnpm 版本以仓库根 `package.json` 的 `packageManager` 为准。冻结安装后如需用本地 vpx 验证模板，只能按照 [模板的隔离验证说明](references/workflow-and-template.md#独立运行器与仓内隔离验证) 使用合成配置与模拟 Git/gh，不触碰真实仓库。生成任务专用脚本时仍须先满足脚本执行边界。

### 收益量化

| 指标            | 子代理模式（18 仓库） | 脚本自动化模式   | 节省幅度 |
| :-------------- | :-------------------- | :--------------- | :------- |
| AI 工具调用次数 | 90–180 次             | 0 次（执行阶段） | ~100%    |
| AI token 消耗   | 80k–150k              | 5k–15k           | ~80–90%  |
| 用户等待时间    | 10–30 min（AI 执行）  | 1–3 min（本地）  | ~90%     |
| 可重复执行      | 需重新调度            | 可随意重跑       | —        |

### 产出物清单

当选择脚本自动化模式时，AI 在阶段 3a 一次性生成以下文件，**全部放在 `batch-pr-<YY-MMDD>/` 工作目录中**（目录名不可省略）：

| 文件                              | 用途                                | 生成者 |
| :-------------------------------- | :---------------------------------- | :----- |
| `pr-config.json`                  | 仓库清单 + 本地路径 + PR 元数据     | AI     |
| `pr-body.md`                      | PR 正文（Markdown，默认）           | AI     |
| `commit-message.txt`              | git commit 信息（纯文本，默认）     | AI     |
| `spec.md`                         | 完整设计规格文档                    | AI     |
| `pr-transform.json`               | 文件内容转换规则（如有）            | AI     |
| `batch-pr.ts`                     | 可执行的 TypeScript 脚本            | AI     |
| `README.md`                       | 使用说明与执行指引                  | AI     |
| `changes/<repo_safe>/*`           | 跨仓库共享的待修改文件（可选）      | AI     |
| `commit-message--<repo_safe>.txt` | **per-repo 差异化** commit（可选）  | AI     |
| `pr-body--<repo_safe>.md`         | **per-repo 差异化** PR 正文（可选） | AI     |

用户只需执行 `npx tsx batch-pr.ts`，脚本会自动完成所有仓库的 git 操作 + PR 创建，并输出 `execution-summary.md`。

### 与子代理模式的对比

```plain
┌─ 子代理模式（v0.4.0 默认） ─────────────────────┐
│  AI → 18× sub-agent → ~90 tool calls → 报告      │
│  Token 消耗: 高                                    │
│  容错: AI 可实时调整                               │
│  适用: 所有场景                                    │
└──────────────────────────────────────────────────┘

┌─ 脚本自动化模式（v0.5.0 新增） ──────────────────┐
│  AI → 1× 生成脚本 → 用户本地执行 → AI 读取报告    │
│  Token 消耗: 低                                    │
│  容错: 脚本内建错误处理 + 可重跑                   │
│  适用: 简单统一变更 + 全部本地路径                  │
└──────────────────────────────────────────────────┘
```

### 阶段 3a：脚本生成（主 Agent）

当阶段 2 完成且「脚本自动化模式」的适用条件全部满足时，按以下步骤生成产出物：

1. **创建强制工作目录**：**必须**在工作目录或当前项目根目录下创建 `batch-pr-<YY-MMDD>/` 目录。AI 生成的所有产物文件全部写入该目录。用户后续在此目录中执行脚本。

2. **生成 `pr-config.json`**：包含仓库列表、本地路径、来源分支名、PR 标题。`localPath` 从 `references/target-repos.md` 抄，不把示例路径当成第二份登记。格式如下：

   ```json
   {
   	"repos": [
   		{
   			"repo": "ruan-cat/notes",
   			"localPath": "<target-repos.md 里该仓库的本地目录>",
   			"sourceBranch": "feat/update-vitepress-config"
   		}
   	],
   	"prTitle": "docs: 统一更新 Vitepress 配置",
   	"sourceBranch": "feat/update-vitepress-config"
   }
   ```

3. **生成 `pr-body.md`**：按 [PR 正文核对](references/pr-body.md) 写所有仓库都成立的内容。有差异时生成第 7 步的逐仓完整正文，检查脚本最终选用的文本。

4. **生成 `commit-message.txt`**：从阶段 2 冻结的 `commitMessage` 写入纯文本文件，**不带 Emoji**（`gh` CLI 创建的 PR 标题会独立使用 emoji，commit 内容保持干净）。例如：`feat(config): update vitepress base path configuration`。

5. **生成 `batch-pr.ts`**：以 `references/batch-pr-script.ts` 为参考模板，根据本次任务的实际情况生成**定制化**的 TypeScript 脚本：
   - 必须将 `pr-config.json` 中的仓库列表直接嵌入脚本（或用读取 `pr-config.json` 的方式）。
   - 必须硬编码 `prTitle` 和 `sourceBranch`。
   - 默认使用脚本自身所在目录作为工作目录（通过 `import.meta.url` 解析），确保用户从任意目录执行都不会读错配置。
   - 可选包含 `--workdir <path>` 参数支持，用于覆盖默认工作目录。
   - 必须包含健壮的错误处理：工作树不干净、推送被拒绝、PR 已存在等场景应优雅跳过并记录原因。
   - 必须支持 `--dry-run` 参数用于预览。
   - 必须在执行完成后写入 `execution-summary.md`。
   - 必须集成阶段 2β 产出的 `transformations[]` 规则，使脚本具备 inline 搜索替换能力而非仅整文件拷贝。转换规则以 `pr-transform.json` 文件形式与脚本同目录存放。
   - 必须支持 per-repo 差异化文件（`commit-message--<repo_safe>.txt`、`pr-body--<repo_safe>.md`），读取优先级：per-repo 文件 > 通用文件。
   - 创建前逐仓核对最终差异、验证记录和实际发送的正文。需要差异稿却缺失或为空、结果与稿件不符时跳过该仓并报告，不能静默回退。创建后回读原始正文，核对结果记入汇总。
   - 保留任务失败后的重跑入口。遇到未提交改动时保留现场并报告，转换规则覆盖的文件集合不能证明改动归属。
   - 参考模板只供生成，运行前逐项核对 [脚本执行边界](references/workflow-and-template.md#脚本执行边界)。校验不通过时保留工件，切换到逐仓执行方式。

6. **生成 `pr-transform.json`（如有转换规则）**：从 `scopeAnalysis.transformations[]` 写入独立 JSON 文件，格式如下：

   ```json
   {
   	"transformations": [
   		{
   			"description": "替换所有 setup-node 的 node-version 为 24.18.0",
   			"glob": ".github/workflows/*.{yml,yaml}",
   			"search": "node-version:\\s*\\S+",
   			"replace": "node-version: 24.18.0"
   		}
   	]
   }
   ```

7. **生成 per-repo 差异化文件（可选）**：当某仓库需要与其他仓库不同的 commit 或 PR 正文时，按以下命名规则额外生成覆盖文件：

   ```plain
   commit-message--<repo_safe>.txt   # 例如：commit-message--ruan-cat__notes.txt
   pr-body--<repo_safe>.md            # 例如：pr-body--ruan-cat__notes.md
   ```

   其中 `<repo_safe>` 为 repo 标识中的 `/` 替换为 `__`。脚本读取时**优先使用 per-repo 文件**，不存在时回退到通用文件。

8. **生成待修改文件（可选）**：在 `changes/` 子目录下以 `<repo_safe>` 格式组织待拷贝文件：

   ```plain
   changes/ruan-cat__notes/    # per-repo 优先
   changes/ruan-cat__monorepo/ # per-repo 优先
   ```

   脚本执行顺序为：inline 转换 → per-repo changes 拷贝 → 通用 changes 拷贝。

9. **验证产出物**：
   - 确保所有文件在同一目录下。
   - 确保 `pr-config.json` 中的路径**均为有效绝对路径**。
   - 对 `batch-pr.ts` 做**语法快速检查**，用项目已安装的 TypeScript 执行 `--noEmit` 检查，或使用只解析源文件的工具。直接 import 会运行模板入口，不能用作语法检查。核对独立的 `--dry-run` 只读 Git 和 GitHub 状态。

### 阶段 3b：用户本地执行

生成脚本后，主 Agent 向用户输出清晰的执行指引：

1. 告知用户产物所在目录（`batch-pr-<YY-MMDD>/`）。
2. 建议的执行命令（脚本默认读取自身所在目录的配置）：
   - `cd batch-pr-<YY-MMDD> && npx tsx batch-pr.ts --dry-run`（先预览效果）
   - `cd batch-pr-<YY-MMDD> && npx tsx batch-pr.ts`（实际执行）
   - 或从其他目录通过 `--workdir` 指定：`npx tsx /path/to/batch-pr.ts --workdir ./batch-pr-<YY-MMDD>`
   - 合并模式先按 [合并与清理策略](references/workflow-and-template.md#a5-分支合并与清理策略) 逐仓固定 `reviewedPR` 编号和两端 SHA，再用 `npx tsx batch-pr.ts merge --dry-run` 预览，获准后用 `npx tsx batch-pr.ts merge` 实际合并
3. 告知用户预期结果：脚本执行后将生成 `execution-summary.md` 汇总报告；合并模式生成 `merge-summary.md`。
4. 请用户执行完毕后反馈 `execution-summary.md` 内容，或告知执行结果。

**在用户执行期间，AI Agent 不消耗 token**——这是脚本自动化模式的核心收益。

### 阶段 3c：结果收集与清理

用户执行完毕后，读取 `execution-summary.md`（或由用户粘贴/提供其内容），按「云流水线跟踪」核对适用通道，再进入阶段 4 结果汇总。

**工作目录清理**：用户确认结果满意后，可删除 `batch-pr-<YY-MMDD>/` 临时工作目录以释放空间。脚本产的 `execution-summary.md` 建议留存归档。

---

### 阶段 3（传统）：并发调度（主 Agent -> 多子 Agent）

当**不适合使用脚本自动化模式**（条件不满足或用户拒绝）时，回落到此传统模式。阶段 2β 的范围探索数据（`scopeAnalysis`）仍可为子代理提供参考。

> **决策点**：进入此阶段前，必须明确选择"脚本模式"或"子代理模式"。如果选择了脚本模式（阶段 3a→3b→3c），则**跳过此阶段**。

对每个仓库启动一个子 Agent，并发执行。每个子 Agent 严格执行同一协议：

1. 接收统一输入：`prTitle`、`prBody`、`commitMessage`、`sourceBranch`。
2. 校验仓库可访问（本地路径、远程存在性、权限）。
3. 按复杂度与本地路径可用性选择执行模式：
   - 简单远程元数据任务：可使用 GitHub API/MCP 远程完成。
   - 需要批量文件修改或验证：优先使用本地 git/Bash 循环执行，再用 GitHub API/MCP 创建 PR。
   - 高复杂度仓库：先本地检查构建系统、分支、依赖与脚本，再决定是否拆分 PR。
4. 目标分支决策（分支探测）：

```plain
若存在 dev   -> target = dev
否则若存在 main -> target = main
否则若存在 master -> target = master
否则 -> 标记失败并返回（无法确定目标分支）
```

5. 按 [PR 正文核对](references/pr-body.md) 用本仓实际差异和验证记录补全草稿，发起 PR（GitHub API/MCP；必要时配合本地 git commit/push），回读原始正文。不得把共享工作副本留在来源分支上。
6. 按「云流水线跟踪」查看该仓库的 GitHub Actions、Cloudflare Worker 和 Vercel。失败且无法在封包内修好时，把证据交回主代理，不要把 `status` 标成成功。
7. 返回标准结果对象：
   - `repo`
   - `localPath`
   - `executionMode`
   - `complexity`
   - `targetBranch`
   - `status` (`success` | `failed`)
   - `prUrl`（成功时）
   - `pipeline`（GitHub Actions、Cloudflare、Vercel 的结论、URL 和失败原文；没有该通道时写明没有）
   - `reason`（失败时）

### 阶段 4：结果汇总（主 Agent）

1. 聚合所有仓库的执行结果（来自脚本模式或子代理模式）。
2. 不因单仓库失败中断全局流程。
3. 按"成功在前，失败在后"输出报告。
4. 汇总模板使用 `references/workflow-and-template.md`。
5. 额外输出：
   - 成功数 / 失败数
   - 每个仓库的云流水线结论；失败必须带错误原文和 URL
   - 失败仓库重试建议（权限问题、分支不存在、仓库不可达）

### 阶段 5：收尾与可追溯性

1. 回显本次统一输入（标题、来源分支、commit 摘要）供用户复核。
2. 若用户要求二次执行（重试失败仓库），只对失败仓库重跑阶段 3。
3. 获准合入后保持唯一线性历史。PR 使用 Rebase and merge，本地仅快进。合前合后均按 [合并与清理策略](references/workflow-and-template.md#a5-分支合并与清理策略) 核对新增区间，不改写已共享历史。
4. 复核动手前的分支和工作副本。仅自动回收本轮自建、未共享且目标完整包含的临时本地分支，来源已发布或归属不明时保留，删除远端另需明确授权。
5. 若用户要求扩容/缩容默认仓库，提示修改 `references/target-repos.md`。

## 子代理调度规范（仅 pull-request）

### 调度粒度

- 一仓库一子代理，避免多仓库状态互相污染。
- 子代理之间不得共享可变状态；统一内容由主 Agent 只读广播。
- 子代理修不了的云流水线失败，连同错误原文交回主代理，不在子代理里换路线重开 PR。

### 并发策略

- 默认"全并发"。
- 若遇到平台限流或权限风控，降级为"小批并发"（例如每批 2-3 个仓库）。

### 幂等与重复执行

- 若仓库已存在同源分支到同目标分支的未合并 PR：
  - 默认返回"已存在"并附现有 PR 链接；
  - 不重复创建新的 PR（除非用户明确要求新建）。

> 输入契约、输出契约、scopeAnalysis 范围探索契约与 pr-transform.json 转换规则契约的完整定义见 [`references/data-contracts.md`](references/data-contracts.md)；阶段 2β「归纳转换规则」所指的「见下方数据契约」即此文件。

## 强制要求

### 先判定路由

- 先完成「默认路由」。路由是 `local-commit` 时，只执行那一节，然后停。禁止评估 PR 复杂度，禁止生成 PR 文案，禁止开 PR，禁止把后文步骤写进 spec、plan、handoff、architecture。
- 意图不清时只用 grill-me 问路由。用户答复前不改目标仓库、不提交、不开 PR。
- 用户授权执行且路由是 `local-commit`：同一轮在动手前的分支提交，再汇报。提交前读取 `git-commit` 与 `references/commit-types.ts`。只暂存本次目标路径。没有 commit 不算做完。

### 仅 pull-request

- 不得把共享工作副本留在任务分支上。工作副本回到动手前的分支，分别报告本地及远端引用去留。
- 批量开 PR 或用户明确要求跟踪时，按「云流水线跟踪」核对 GitHub Actions、Cloudflare Worker 和 Vercel。
- 必须先评估目标仓库复杂度，再决定 PR 执行手段。
- 本地路径先读 `references/target-repos.md`。只有 `未检出` 或磁盘上已经没有的那几条，才向用户要路径；整表都要不到时才降级为远程识别。
- 可以混合使用本地 git/Bash 与 GitHub API/MCP；不要把 `gh` CLI 作为唯一手段。
- 批量跨仓库 PR 的默认高效模式是本地 Bash 循环 + 远程 GitHub API/MCP。
- 来源分支名在所有仓库保持一致。
- 单仓库失败不影响整体任务，继续处理剩余仓库。
- 不引入新的 merge commit。保护规则或合并队列无法保证线性时停止，不自动改选其他合并方式。
- PR 合并成功不证明原 SHA 已进入目标，也不自动授权删除已发布的来源分支。
- 若用户要求"增删目标仓库"或改本机目录，只更新 `references/target-repos.md`，不在 `SKILL.md` 内硬编码路径。
- `references/target-repos.md` 任何路由都可以读，它登记会过期的本机地址。`references/workflow-and-template.md` 仍只在 `pull-request` 时读取。`local-commit` 不读 workflow 文件。
- 每次开 PR 前必须先读取 `git-commit` 技能与 `references/commit-types.ts`，再生成 `commitMessage`。
- 在**阶段 2β（范围探索）**完成前，禁止直接进入脚本生成或子代理调度。必须先扫描目标仓库的文件结构，确认范围。
- 在**阶段 2γ（设计规格生成）**完成前，禁止生成 `batch-pr.ts`。脚本必须依据 spec.md 中定义的转换规则生成。
- **脚本自动化模式要求**：生成 `batch-pr.ts` 时必须参考 `references/batch-pr-script.ts`，确保脚本包含 `--dry-run` 支持、`--workdir` 参数、优雅错误处理、`execution-summary.md` 输出及清晰的执行日志。
- **脚本自动化模式要求**：产出物**必须**放在 `batch-pr-<YY-MMDD>/` 强制工作目录中，不允许散落在项目根目录。
- **脚本自动化模式要求**：生成 `pr-config.json` 时，所有 `localPath` 必须是已验证存在的**绝对路径**，且必须使用正斜杠（`/`）而非反斜杠（`\`）。
- **脚本自动化模式要求**：生成 `commit-message.txt` 时**不允许包含 Emoji 字符**，保持纯文本格式以便 shell 命令直接引用。
- **脚本自动化模式要求**：如果阶段 2β 产出了 `transformations[]` 规则，必须生成 `pr-transform.json` 文件，不能仅依赖 `changes/` 整文件拷贝。转换规则优先于整文件拷贝执行。

## 维护规则

- **新增/移除仓库**：改 `references/target-repos.md`
- **调整执行规范或报告结构**：改 `references/workflow-and-template.md`
- **调整 PR 正文**：改 `references/pr-body.md`。对外贡献判断改 `references/upstream.md`。资源变化时复验源码仓 `packages/skill-router-mcp/tests/real-skill-resources.test.ts` 动态枚举的完整列表与逐份加载。
- **更新脚本模板或自动化执行规范**：改 `references/batch-pr-script.ts`
- **本文件仅保留入口与流程，不重复维护仓库明细**
