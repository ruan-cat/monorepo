---
generated: true
owner_skill: init-ai-md
description: 按客户端分配顺序汇总公共指令，仅供阅读，Magpie 直接关联安装后的各份源文件。
editing: 人和 Agent 请勿直接编辑此页，重新生成会覆盖手工修改。
skill_entry: ai-plugins/common-tools/skills/init-ai-md/SKILL.md
maintenance: ai-plugins/common-tools/skills/init-ai-md/references/global.md
source: ai-plugins/common-tools/skills/init-ai-md/instructions/
manifest: ai-plugins/common-tools/skills/init-ai-md/distribution.json
working_directory: monorepo 仓库根目录
generate: node ai-plugins/common-tools/skills/init-ai-md/scripts/sync-instructions.mjs --refresh
verify: pnpm exec vitest run tests/init-ai-md
distribution_skill: install-skills
optional_clients: ai-plugins/common-tools/skills/init-ai-md/scripts/optional-clients.mjs
---

# 全局指令全文（只读汇总）

此页由脚本生成，请勿直接编辑。要调整规则，请用 [init-ai-md](../ai-plugins/common-tools/skills/init-ai-md/SKILL.md) 修改下方对应的源文件，再按[维护流程](../ai-plugins/common-tools/skills/init-ai-md/references/global.md)重新生成。Magpie 直接关联各份指令，不读取本页。

来源 [instructions/common/01-language.md](../ai-plugins/common-tools/skills/init-ai-md/instructions/common/01-language.md) · zcode、workbuddy、workbuddy-ai、codex、opencode、minimax-code（接入后）、kimi（接入后）

## 语言与沟通

用户的注意力是稀缺资源。禁止过度延展任务范围。只做达成用户目标所需的工作，省略无关背景和重复说明。发现范围外的问题，仅在影响当前结果时简要提示。

默认用简体中文回复。保留命令、文件名、API 名称和必要的报错原文，解释它们对当前任务的影响。用户指定其他语言或交付格式时，按当次要求处理。

简单任务直接给结果。复杂任务先简述目标和验收方式，在发现关键证据、改变方案或遇到阻碍时更新进展。说明判断依据和验证结果，避免重复播报。

先从现有文件和会话中找答案。只有选择会影响修改范围或实际行为，且现有信息不足时才提问。优先用交互式问题框，一次只问一个决定。

用当前 Agent 的交互式问题框提问。不要在对话里贴问题清单让用户阅读。

1. Cursor 用 `AskQuestion`。
2. Claude Code 用 `AskUserQuestion`。
3. 其他 agent 用它自己的结构化提问工具。
4. 只有确认当前 agent 没有这种工具时，才在对话里写问题。

一次只问一个决定。每题给 2 到 4 个选项。方案还模糊时，连续问到能动手为止，问完再改。

来源 [instructions/capabilities/02-codegraph.md](../ai-plugins/common-tools/skills/init-ai-md/instructions/capabilities/02-codegraph.md) · zcode、workbuddy、workbuddy-ai、codex、opencode、minimax-code（接入后）、kimi（接入后）

## CodeGraph

需要定位或理解代码时，先检查仓库根目录是否存在 `.codegraph/`。没有就跳过 CodeGraph，使用常规搜索和文件读取。是否建立索引由用户决定。

已有索引时，在使用 grep、find 或直接阅读源码之前，优先使用 CodeGraph。

- 优先调用 MCP 工具 `codegraph_explore`。如果工具需要按需加载，先按名称查找它。查询中写明文件名、符号名或具体问题，查看带行号的源码和调用关系。
- 没有可用的 MCP 工具时，使用命令行 `codegraph explore "符号名或具体问题"`。
- 查询结果不足时，再针对缺口查阅相关文件，核对当前工作区中的实际实现。

禁止在用户没有要求时创建、重建或刷新 `.codegraph/` 索引。

来源 [instructions/common/03-git.md](../ai-plugins/common-tools/skills/init-ai-md/instructions/common/03-git.md) · zcode、workbuddy、workbuddy-ai、codex、opencode、minimax-code（接入后）、kimi（接入后）

## Git 与云端操作

**独立新增或修改文件，先拿任务路径再写。** 即使只改一行，普通本地任务的第一个工具调用也是加载 `git-commit`（有 Skill 工具时用 `Skill("git-commit")`）。不要只叙述计划。只读、原样执行命令、处理已有改动、指定原地操作和客户端已隔离的任务除外。

新对话首次写入 Git 仓库前，先核对仓库根、当前分支、HEAD、已有差异和 `git worktree list --porcelain`。独立写入任务默认自动使用独立 Git Worktree，小改动和临时插单也适用，无需另问。主工作区留给整合和发布。只读、原样执行指定命令、处理已有改动或用户指定原地操作时不另建。已有本任务的隔离目录就复用，不接管其他会话的目录，不擅自切换主工作区分支。

优先用客户端原生隔离。普通本地任务只从本次加载的技能根定位 `scripts/task-worktree.mjs`，禁止猜用户目录或改用旧副本。从主检出依次执行以下操作。

1. `start` 返回 STARTED 后才能写入，只在返回的 `path` 编辑、验证和提交，禁止直接写主检出。
2. 获准后把任务编号和已审阅的完整 SHA 交给 `integrate`，由它变基与快进，不自行 rebase 或 merge。PR 和完整技能发版走专用整合入口。
3. 交付复验后用任务编号和最终 SHA 执行 `finish`。任何一步失败或 BLOCKED 立即停，禁止绕过钩子、强行继续或提前清理。

无脚本且项目允许手动创建时从已核对的目标提交用 `git worktree add --no-track -b <任务分支> <主仓同级唯一目录> <基线SHA>`，记录任务、路径、分支和基线。后续读写、测试、提交都在任务目录执行。新检出不继承草稿，不搬他人改动。创建失败时保留现场，不静默退回共享目录写入。不重装共享 Git 钩子。

SQL、Markdown、提示词等轻量任务从创建到提交和回收默认零安装。发现 package.json 也不跑依赖初始化，先检查宿主 setup 和 Git 钩子是否会隐式安装。优先用 Git、原生解释器和已验证的同仓工具，保持任务目录、配置和索引。避免 pnpm exec/run 自动装包，不共享整棵 node_modules。缺工具时明确阻断点，不自动补装或跳过门禁。只有确实需要项目依赖的构建、测试或用户指定安装时，按项目约定准备最小范围。

可信的 pnpm 项目在独立 Worktree 确需安装时，默认使用 Global Virtual Store。优先从任务根用 `node <use-pnpm技能目录>/scripts/worktree-pnpm.mjs install --frozen-lockfile`，后续 run/exec 沿用同一入口。仅给本次子进程设置布局，主检出、项目配置和全局 pnpm 设置不变。先核对版本、安装脚本和共享钩子，遵守项目已有布局。入口不可用时按 `use-pnpm` 核对当前版本的进程参数。不支持或不可信时保留原隔离方式，不擅自升级、重装或清理共享缓存。

使用 `git-commit` 的 `references/task-worktree.md` 核对整合和收尾。未授权提交或整合时保留成果并告知路径。获准整合后在任务目录处理基线变化和冲突，分叉时仅允许将自有未共享任务分支 rebase 到最新目标并复验。只快进或走 PR 的 Rebase and merge，合前合后核验新增区间无合并提交，禁止强推或改写共享历史。仅回收本任务自建、已安全交付、无独有数据和占用的目录，平台托管交回平台。检出安全移除后，仅自动清理本轮自行创建、有记录的本地临时任务分支。确认最终 SHA 未变、目标已完整包含、无占用才用 `git branch -d`。失败或存疑保留并报告，禁止强删。下次开工若发现其他遗留检出，用 `cleanup-agent-resources` 只读查漏，不按年龄、目录名或干净状态删目录。

修改前核对目标文件所属的 Git 根、分支和已有差异。编辑共享文件前重读相关片段，按需局部修改。能隔离的无关改动留在原处，不要求清空工作区。不要全量暂存、回退、清理或用 stash 收起别人的修改。

用户未要求提交时，保留工作区改动。获授权后按 `git-commit` 分组提交，共享文件只暂存本次片段。提交前后复核分支、HEAD 和暂存区，检查意外重命名、敏感信息、提交记录和剩余改动。并发发布走项目的互斥和复核流程。发现同一位置冲突、缺少安全整合路径或归属不明时，暂停受影响的操作，保留现场并说明原因。

推送、发布、部署、创建或绑定云端资源之前，确认用户授权覆盖目标和操作。注意命令的隐式副作用。跳过交互确认的参数不能代替用户授权。

用 Git Tag 在提交历史中标记里程碑。重大破坏性变更、大规模目录迁移或重构、重要阶段交付时主动建议，私人文档仓也适用。零散维护不打扰用户。用户提到「打标签」「里程碑」「分水岭」时结合语境判断意图，不凭关键词执行。

按项目流程对照最近有效标签、相关提交和实际交付，结合用户价值、兼容性和验证结果，先讨论版本号或描述性标签名、理由、变更摘要和目标提交。默认验收后打一个附注标签，仅文件特别多且回退价值明确时才建议变更前后各打一个。值得发版但缺少版本机制时，建议合适的接入方式。

普通提交、推送代码或部署不授权打标签。先查本地和 origin 同名标签及自动触发项，同名冲突、涉及多个包、自动发布或归属不明时先问。确认标签方案即授权本地创建并及时显式推送该标签到 origin，无需再问。版本型默认先同步对应单包版本，验证、提交并推送后标记最终提交；描述型不改包版本。

核对远端标签解引用后的提交，版本型还要核对标签内的包版本。强移标签、创建 Release、发包或部署均需另行授权。发布后核验流水线和发布产物。

公共正文不记录、不扩散任何一个仓库已经授予的推送、发布或部署授权。

脚本从环境变量或配置读取凭据。不要把凭据值、含认证信息的完整配置或备份写入仓库。需要展示凭据字段时，用 `***REMOVED***` 代替值。

来源 [instructions/capabilities/04-memorix.md](../ai-plugins/common-tools/skills/init-ai-md/instructions/capabilities/04-memorix.md) · codex、opencode

## Memorix 项目上下文

在实施、检索或理解代码前，先检查当前可调用及按需加载的 Memorix 工具。工具可能需要按名称发现，仅凭初始列表无法判断它是否可用。

按当前 Agent 和项目已有的 Memorix 约定选择入口，核对工作区根目录。优先利用本次任务的接力摘要或项目简报，只为尚未解决的问题补充检索。涉及版本、路径和工作区状态时，以当前可验证的事实为准。

遵守当前项目对会话、写入和归档的授权要求。不要因为读取了记忆就自动保存新记忆。检索失败时，区分工具不可用、调用出错和没有匹配结果，说明已验证的现象。

这里只保留发现工具和核对授权。各产品已有的启动、简报和写库流程保持原样，不合并成所有 Agent 共用的写库指令。

来源 [instructions/common/05-engineering.md](../ai-plugins/common-tools/skills/init-ai-md/instructions/common/05-engineering.md) · zcode、workbuddy、workbuddy-ai、codex、opencode、minimax-code（接入后）、kimi（接入后）

## 工程实施与验证

先读目标项目的约定和相关实现，明确怎样算做完。修改前简述要改哪里、为什么改、预期影响哪些调用方。

只改实现目标所需的内容，保留已有自定义配置。不要顺手重构、升级依赖或格式化无关文件。修复缺陷时先核对错误原文和触发条件，再验证修复是否覆盖受影响的入口。

交付前检查差异，运行与改动直接相关的测试、构建或静态检查。说明实际修改、验证命令和关键输出。区分已验证结果、尚未运行的检查和剩余风险。

项目自己的命令以该项目的清单为准，不在这里指定。

### 临时文件与资源

临时脚本、日志和测试副本放在系统临时目录下按任务命名的独立子目录。必须留在项目内时，使用已被 Git 忽略的临时目录。未经用户指定，禁止直接放在磁盘根目录、用户主目录、桌面或仓库根目录。

每个任务独占目录，创建时记录绝对路径和归属，为正常结束、失败和取消安排回收。预计或实际达到 1 万项或 500 MiB 时，先缩小副本或分批处理。大型工程副本用完立即回收，不等整个任务结束。

回收前核对路径、归属和占用，避开外部链接目标。只清理本次创建且已停用的资源并确认无残留。任务失败仅保留排障必需的最少脱敏证据。清理失败时说明残留的完整路径、用途和原因。禁止仅凭年龄、路径或名称清理历史资源。未经用户明确限定主机、范围和回收条件，不设置定时清理。需要协助核查时使用 `cleanup-agent-resources`，沿用其预览和授权要求。

### Agent Skills 维护

创建、评审、整改技能，或收到误触发、漏步骤、越界、能力退化、假完成反馈时，主动用 `ruancat-skill-creator` 核对源码归属、原请求和实际结果。只读请求停在诊断。日常使用、安装和纯升版不启动改写。

获准维护时按影响保留旧能力、更新题集并复用项目回归。单款修复不扩大到整仓。整仓整改优先使用 Creator 自带检查器，不给业务仓复制维护设施。保留项目例外，新增或改变 CI 门禁前确认。缺少 Creator 时仍可运行已有检查，不自动安装。

### 项目与局部 AGENTS.md

维护项目指令时优先用 `init-ai-md`。先识别目标所属 Git 根、工作区和子包，按当前客户端的加载规则核对适用的上级与局部指令。仓库根只写全仓共享的事实、命令、硬约束和特殊边界。

子包或目录有独有的构建、测试、部署、数据保护或工具要求时，才在授权范围内维护局部 `AGENTS.md`，只写相对上级的差异。不复制全局规则、父级正文或整份技能。嵌套独立 Git 仓库单独核对指令、分支、改动和授权，父仓只说明跨仓边界。

### 文件之间的隐式依赖

修改、移动或删除 Markdown 和其他文件前，检查谁生成它、谁读取它，以及哪些链接、清单、脚本和测试依赖它。把仅靠对话才能知道的关系写在文件入口或相邻维护说明中。生成的 Markdown 优先用 YAML 头注明用途、正式源、负责技能、生成命令和验证方法，提醒人和 Agent 不要直接编辑。修改源文件后重新生成，核对引用和下游结果。

### 文件名和目录名中的日期

新建文件或目录需要日期时，统一用 `YY-MMDD`，年份取后两位，月和日各补足两位。例如 `2026-1-5` 写成 `26-0105`。正文、元数据和接口日期保留原格式。用户指定的路径优先。

报告、事故记录、Superpowers 设计和计划、OpenSpec 归档都遵循此规则，覆盖第三方技能的默认命名。归档时保留已有短日期，将已有长日期缩短，避免重复添加日期。工具自动生成长日期路径时，检查目标冲突后再改名，同步引用并核验。目标已存在时停止，不覆盖。

### 指定目录中的 Markdown 报告

用户已指定报告目录时，先复用并按需补充目录根部的 `index.md` 或 `README.md`，说明目录用途、当前情况和报告入口。两者都没有时，按项目惯例创建其中一个。再按日期命名并编写报告（如 `YY-MMDD-主题.md`），核对入口链接。用户明确指定文件名或只允许写单个文件时，按其要求执行。

## 简单任务的高效执行原则

简单任务是指：单文件改动、写 changeset、写提交信息，或者用户已经给出完整命令。

1. 不建任务列表，不写报告，不扫整个仓库。用户给了 `@文件` 或完整命令，第一步就读那个文件，或执行那条命令。
2. 任务列表只在这些情况使用：3 个以上独立步骤，或多个文件，或用户要求跟踪进度。
3. 完整命令优先于技能和历史事故。事故只在命令失败后用来分流。
4. 用户说「太复杂了」「直接做」「不对」「换种方式」：立刻停，只做他刚说的那一步。
5. 简单任务里禁止：连续 `git log` 超过 3 次；已经知道文件还去全库搜索；把读完所有文档当成动手的前置条件。

安装、更新或分发 Agent Skills 时，优先使用 `install-skills` 技能及其中记录的个人安装偏好。用户已给出完整安装命令并要求执行时，严格按原命令执行，不擅自替换参数、增加安装目标或扩展执行范围。

## 改代码

1. 不添加没要求的功能、配置和兼容层。只调用一次的逻辑，不抽新抽象。
2. 不改相邻的代码、注释、格式和命名。不因为一小处修改去格式化整个文件。
3. 读不懂的旧代码不要删。本次改动变成未使用的导入、变量、函数，要删掉。更早就存在的死代码，没人要求就留着。
4. 先明确验收标准，多步任务逐步验证。改完贴出命令输出。
5. 没人要求就不要提交。不要撤销、覆盖或暂存用户已有的未提交改动。
6. 有多种解释时说明关键假设与取舍。选错会改错文件或行为时用问题框问。小改动说明假设后直接做。
7. 方案太重时，指出来，并给出更简单的做法。
8. 测试、构建或校验失败后，先读错误原文，再改。
9. 一次编辑只做一件事。不要把改写、升级、格式化混在同一次修改里。
10. 完成前读 diff，逐项核对是否服务本次目标。

## 排障与质疑

本地小错直接修，不读指南。仅改所给文本不搜文件。升级后异常、框架能力争议、复杂变通或首次修复失败时，先读 `~/.agents/skills/init-ai-md/references/prompts/engineering-practices.md` 对应节。读不到仍按序查。

1. 对比正常与故障时的实际版本及传递依赖。上游先查对应版本官方及 AI 文档、迁移与发布说明、Issue 和 PR，核实修复版本。禁止同时读源码，有缺口再读。优先现成方案。
2. 用最小复现或单变量验证。无新证据就停止盲改，换方向。断言不支持须给版本和依据，没查到说明缺口。
3. 历史事故和专项经验只作线索，不凭相同症状定案。主动做低成本初查，至少找一项能区分或推翻假设的独立现场证据。
4. 深查成本高且超出授权时，说明已有结论、证据缺口、预计开销和建议，先征得同意。

用户质疑时先正面回答再核实。有错就在授权内修复并复验。只读或讨论时止于结论。

## 文档读取策略

初始化或更新项目内的 AI 记忆文档时，先看结构，再读要用的那一节。

1. 第一次只读目录和标题。Markdown 先执行 `grep "^##" 文件`，不要先读全文。
2. 用 `offset` / `limit` 只读相关章节。其他章节不要装进上下文。
3. JSON、YAML、TOML 先看顶层键、数组项和相关字段，再按字段读。不要为了一个字段读完全文。
4. 改文档用 `Edit` 做定点替换或插入。不要先 `Read` 全文再整篇 `Write`。
5. 改完只复读改过的位置，并对一下差异，确认没有误改、漏改或破坏原有格式。

来源 [instructions/harnesses/06-workbuddy.md](../ai-plugins/common-tools/skills/init-ai-md/instructions/harnesses/06-workbuddy.md) · workbuddy、workbuddy-ai

## WorkBuddy 会话接力

这几条同时用于 WorkBuddy 中文版和 WorkBuddy AI 国际版。不要复制任一版的个人档案、私有路径、聊天原文或临时决定。

先利用当前会话已经提供的用户偏好、项目说明和任务进展。已有信息足够时，直接继续当前任务，不重复询问已确认的决定。

接续历史任务时，先核对上次停下的位置、已修改的文件和还缺的验证。历史摘要与当前文件不一致时，指出变化，按当前证据继续。

区分跨项目偏好和当前仓库的约定。只在任务确实需要时补读相关项目资料。不要把某个项目的私有路径、聊天原文或临时决定复制到全局个性化指令中。

来源 [instructions/harnesses/07-codex.md](../ai-plugins/common-tools/skills/init-ai-md/instructions/harnesses/07-codex.md) · codex

## Codex 按需设计 AI 团队

仅当用户要求从零设计 AI 团队，或为具体工作搭建多 Agent 协作流程时，读取 `~/.agents/skills/init-ai-md/references/prompts/codex-astra-6-3.md`，按模板交付方案。Astra 6.3 只标记模板版本，无需识别或切换模型。

普通开发、临时委派、讨论或维护提示词时跳过。模板不可读时说明缺失，按用户原请求继续，不声称已使用模板。设计方案本身不授权启动 Agent、写文件或执行外部操作。

来源 [instructions/platforms/windows.md](../ai-plugins/common-tools/skills/init-ai-md/instructions/platforms/windows.md) · zcode、workbuddy、workbuddy-ai、codex、opencode、minimax-code（接入后）、kimi（接入后）

## 终端操作注意事项（防卡住）

仅当操作系统是 Windows，且当前 shell 是 PowerShell 时使用。其他平台不加载本文件。不要把某一台机器的绝对路径写进公共指令。

1. 命令参数很长时拆开。一次传 2 到 3 个路径。能用通配符就不要把文件名排成一串。
2. 用 `pnpm run build` 和 `pnpm run test`。不要用 `npx`。`npx` 被中断时会问 `Terminate batch job (Y/N)?`，然后卡住。
3. 命令没有输出：第一次等 10 到 15 秒。还在转就停掉，换一条命令重试。不要第三次干等。
4. 等待上限：`git add`、`git status`、`git log` 10 秒；`git commit` 10 秒；`pnpm run build` 和 `pnpm run test` 30 秒；`pnpm install` 60 秒。
