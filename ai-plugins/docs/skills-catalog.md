---
title: 正式分发技能目录
owner: release-ai-plugins
source: ai-plugins/{common-tools,dev-skills,low-frequency-skill}/skills/*/SKILL.md
dependencies: SKILL.md metadata.dependencies
generate: node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --apply
check: node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --check
---

# 正式分发技能目录

本页由 `release-ai-plugins` 根据三个正式插件组的技能入口 `SKILL.md` 及其必要依赖生成，请勿手改。

## common-tools

- [`add-favicon`](../common-tools/skills/add-favicon/SKILL.md) · 版本 `1.2.0` · 必要依赖 无

  用途 为文档站、前端站点或 monorepo 内多个站点补全或重做 favicon.svg。用户提到 favicon、浏览器标签页图标、Iconify、Lucide 风格、VitePress/VuePress 文档站、 public/favicon.svg、head link icon、图标太丑/一团浆糊/不要背景块时必须使用； 尤其适合批量为多个 VitePress 站点设计本地 SVG favicon，并显式配置 head。 也处理没有 HTML 页面的纯 Nitro v3 API 服务的 /favicon.ico 重定向和 /favicon.svg 静态资源。单独替换菜单或组件图标不触发。

- [`cleanup-agent-resources`](../common-tools/skills/cleanup-agent-resources/SKILL.md) · 版本 `5.0.0` · 必要依赖 无

  用途 Use when auditing agent-created temporary projects or reclaiming disposable builds on Windows or Linux. 用于 Agent 临时文件、构建副本和任务结束清理，旧名 cleanup-agent-team-node-processes。 Use when Windows or PowerShell agent-team sessions leave suspected stale node, npx, Windows command processor, agent-browser browser or CLI processes, stale MCP or dev-server children provably owned by the current run, lingering listeners, unclear process ownership after multi-agent automation, or unexplained WorkBuddy prewarm pools, MCP subtrees, native agent-browser workers, or shell-snapshot bash processes. 当 Windows 或 PowerShell 的 agent team 会话结束后，出现疑似残留 node / npx / Windows 命令处理程序 / agent browser 浏览器或 CLI 进程、可证明归属当前 run 的残留 MCP 或开发服务器子进程、残留监听器、多代理自动化后的进程归属不清，或无法解释的 WorkBuddy prewarm 池、MCP 子树、原生 agent-browser worker、shell snapshot bash 进程时使用。 也用于 Linux 云任务和本机 Windows 清理当前仓库已登记的 git worktree。显式 --apply 批量处理主检出同级的仓库名-分支与 -pr-base；.worktrees/ 与 worktrees/ 必须点名。不使用 --force，不执行 git worktree prune，不删除远程分支。 用于审计和清理 Git 项目内 .use-agent-browser 与 .use-other-model 中已到期的任务产物。

- [`do-long-task`](../common-tools/skills/do-long-task/SKILL.md) · 版本 `1.7.0` · 必要依赖 无

  用途 大工程、多阶段或留给新线程、其他 Agent 的工件，即使不实施也准备交接。Prepare handoff before coding. 当用户要执行、续跑、交接或验收同目录含 spec.md、plan.md、handoff.md 的任务包时使用，包括任务包、交接文档、 docs/plan、docs/prompts、docs/one-use、简易长任务，以及大约 30 分钟到 1.5 小时、通常一次上下文就能做完的实施计划。 当复杂开发、修复、重构、迁移、验证或 OpenSpec change 需要跨 checkpoint 持续推进、上下文恢复，或需要把进度与失败记录 存放在具体 OpenSpec change 或 archive 目录内时也使用。当用户要求生成 Claude Code \`/goal\`、Codex \`/goal\` 或 do-long-task 长任务提示词时也使用。不要用于一次性短改、问答、简单格式化、changeset、发版日志，或尚未开始执行的纯计划讨论。 Use when executing, resuming, handing off, or accepting a task package that contains sibling spec.md, plan.md, and handoff.md, including docs/plan, docs/prompts, docs/one-use, and 30-minute to 1.5-hour implementation packages. Also use when an OpenSpec change must advance across checkpoints or keep progress inside a concrete change or archive directory. Also use when asked to generate a Claude Code \`/goal\`, Codex \`/goal\`, or do-long-task prompt. Skip one-off edits, Q&amp;A, formatting, changesets, release notes and discussion without deliverables. Prepare a requested handoff even before implementation. 中断后从 OpenSpec 的 tasks.md 继续执行剩余检查点（checkpoint）时，用本技能恢复进度和推进实施。

- [`git-commit`](../common-tools/skills/git-commit/SKILL.md) · 版本 `5.0.0` · 必要依赖 `git-worktree`

  用途 创建高质量的 git 提交：审查/暂存预期的变更，拆分为逻辑提交，并编写清晰的提交信息 （遵循 Conventional Commits 规范，支持 Emoji）。当用户要求提交代码、编写提交信息、 暂存变更或将工作拆分为多个提交时使用此技能。每组主动判断旧用法能否继续工作， 不依赖用户提示。确有不兼容变化时同时写 ! 和 BREAKING CHANGE: 迁移说明。 优先针对 git 暂存区（staged）中的文件进行提交，只有当暂存区为空时才考虑整个工作树。 当用户提及【分门别类】关键词时，必须按照本技能的多提交拆分规范， 从文件类型、业务模块、修改类型、修改范围四个维度认真拆分多个提交。 本技能只追加 Assisted-by，不再生成、审核或拦截 Co-authored-by。 emoji/type 只读取本技能 references/commit-types.ts，不要联网查询。 多个 agent 共用同一工作副本时，按 references/shared-worktree-race.md 用 git stash 保存、排序、弹出并清掉自己的提交；提交失败先看状态和 HEAD， 禁止盲目重试或强推。

- [`git-worktree`](../common-tools/skills/git-worktree/SKILL.md) · 版本 `3.3.0` · 必要依赖 `cleanup-agent-resources`、`use-pnpm`

  用途 独立新增或修改文件前隔离任务，包括临时插单、SQL、文档、提示词、多会话并发。 创建或复用 Git Worktree，查看任务进度、远端任务分支、旧对话归档后续接、跨线程交接、跨机接力、合入 dev、线性整合与回收。 Use for isolated edits, parallel worktrees, task handoff, delivery and cleanup. 只读咨询、给现有改动拟提交信息、原地操作不新建工作树。

- [`init-ai-md`](../common-tools/skills/init-ai-md/SKILL.md) · 版本 `31.2.0` · 必要依赖 无

  用途 按意图维护 AI 记忆。全局模式只改已授权的指令源，项目模式按事实维护项目根或明确指定的局部 AGENTS.md， 迁移模式先预览再逐项确认。只问答时不写文件。 触发：初始化记忆文件、更新 AGENTS.md、迁移 CLAUDE.md/GEMINI.md、同步 AI 记忆、init-ai-md。 Use when initializing or updating project AI memory, editing an authorized instruction source, or previewing a migration. Read-only questions do not write.

- [`init-linux-cloud-agent-env`](../common-tools/skills/init-linux-cloud-agent-env/SKILL.md) · 版本 `0.2.1` · 必要依赖 无

  用途 当用户需要在云 linux 环境内初始化 AI agent 的基础环境时使用本技能：安装 Anthropic Python MCP cli 客户端， 按 templates/mcp.json 安装并验证 github、skill-router-mcp、vercel、Neon 四款 http 类型 MCP， 安装 gh cli 与 vercel cli，并落地基于 github pr 的云任务执行规范（连接器优先级、备份降级、 pr 稿进度工件与阶段收尾汇报）。只要用户提到初始化云 linux 环境、云端 agent 环境、云任务自测自检、 MCP 客户端安装、github MCP 连接失败、skill-router-mcp 等场景，都应该使用本技能。 Use when initializing an AI agent environment on a cloud Linux host: installing the Anthropic Python MCP CLI client, installing and verifying the four HTTP MCP servers (github, skill-router-mcp, vercel, Neon) from templates/mcp.json, installing the gh and vercel CLIs, and following GitHub-PR-based cloud task conventions such as connector priority, fallback ordering, PR-body progress artifacts and stage-close reporting.

- [`init-prettier-git-hooks`](../common-tools/skills/init-prettier-git-hooks/SKILL.md) · 版本 `6.0.0` · 必要依赖 无

  用途 Use when 初始化或纠偏 Node.js 项目的 Prettier、lint-staged、simple-git-hooks、LF 行尾配置，或需要在 GitHub PR 云端任务中安装 Node/pnpm 环境并安全格式化 PR 改动；适用于 prettier-plugin-lint-md 版本漂移、插件加载失败、git hooks、EOL、CRLF/LF 和幽灵修改问题， 也适用于修复任意目标仓库里已有的危险 post-commit。 支持迁移至 Oxfmt，配合 rumdl MD089 保留 Markdown 中英文与数字间距。 也用于排查 Nuxt MDC 文档格式化后表格与组件闭合位置错乱、组件层级变化，保留 content 目录的格式检查。

- [`init-vscode`](../common-tools/skills/init-vscode/SKILL.md) · 版本 `3.1.1` · 必要依赖 无

  用途 初始化或更新 VSCode 配置文件（.vscode/extensions.json 和 .vscode/settings.json）， 治理扩展推荐的生命周期与已知替代关系，并在 JSONC 安全迁移、工作区/用户级 scope、 preflight/postflight 和可回滚验收之间建立明确边界；同时把 \`files.eol\` 收敛为 \`\"\\n\"\`， 配合 \`.gitattributes\`、\`.editorconfig\`、Prettier 解决 Windows 上的 CRLF/LF 漂移与 git 幽灵修改问题， 并补齐大型 monorepo 的 VSCode 启动慢、文件监听、搜索索引与 TypeScript Server 性能优化默认值。 只要用户提到初始化 vscode、编辑器配置、工作区设置、扩展替换/弃用迁移、行尾统一、EOL、CRLF/LF、 幽灵修改、团队规范、VSCode 启动慢、大仓库性能、文件监听降噪、搜索索引优化，都应该使用本技能。 也适用于 Oxfmt 和 rumdl 保存配置、配置文件折叠及文件嵌套。 也处理 Vite+ 项目的编辑器首次保存问题，包括同版本 vp fmt 和 Oxfmt 产生不同的末尾换行。

- [`install-mcp`](../common-tools/skills/install-mcp/SKILL.md) · 版本 `1.5.0` · 必要依赖 无

  用途 Use when 用户需要盘点、规划或批量安装 MCP 配置，确认各 agent 的配置目标、JSON 或 TOML 形态、合并策略、dry-run、备份或第三方 server entry 时。

- [`install-skills`](../common-tools/skills/install-skills/SKILL.md) · 版本 `1.6.2` · 必要依赖 `init-ai-md`、`sync-local-global-agents-skills`

  用途 Use when 用户需要安装、卸载、盘点、规划或分发 AI agent skills，确认全局 skills 来源、目录级链接目标、项目级候选目录或特殊安装策略，或排查清除 Kimi Desktop（Daimon）等第三方供应器对全局技能目录的污染时。 也用于接入 MiniMax Code、Kimi Code 等新客户端的全局技能和 Magpie 公共指令。

- [`pr-ruancat-repo`](../common-tools/skills/pr-ruancat-repo/SKILL.md) · 版本 `4.0.3` · 必要依赖 无

  用途 对已克隆的 ruan-cat 仓库做批量修改。默认路由是当前分支 local-commit：用户授权改文件后，同一轮只暂存目标路径并提交，不新建分支，不开 GitHub PR。 调用本技能、技能名里的 pr、写出 spec 或 plan，都不等于要求开 PR。 只有用户原文写明开 PR、发 PR、批量 PR 时才走 pull-request，并在开 PR 后跟踪 GitHub Actions、Cloudflare Worker 和 Vercel。 交付方式没写清时先 grill-me；计划里不写来源分支、worktree 和 gh pr create。 授权执行后禁止停在工件、禁止等用户再催一次提交。 本技能是仓库名到本机目录的唯一登记处，允许写入会过期的 Windows 绝对路径；use-memorix 跨项目检索只读 references/target-repos.md，不另抄地址。 触发关键词：pr-ruancat-repo、批量改仓库、本地提交、当前分支提交、仓库本地路径、克隆目录。

- [`rebase2main`](../common-tools/skills/rebase2main/SKILL.md) · 版本 `0.6.0` · 必要依赖 无

  用途 将已审阅的开发分支提交同步到 main。默认只快进，不切分支、不收走工作区。遇到竞态或分叉交回模型。 暂存区非空、stash 里已有 git-commit 的 gcq 队列、或已有未弹回的 rebase2main 条目时停止。 当用户提及「同步到 main」「rebase 到 main」「更新 main」 「推送到主分支」「把 dev 合到 main」等关键词时使用此技能。 即使用户没有明确说 rebase，只要意图是把开发分支内容同步到 main，就应触发此技能。

- [`record-bug-fix-memory`](../common-tools/skills/record-bug-fix-memory/SKILL.md) · 版本 `1.0.0` · 必要依赖 无

  用途 当用户要求在 bug 已经定位并修复后，记录排错经验、事故结论、AI 记忆更新、 复盘摘要或本地 MCP 记忆时使用。这个技能只负责沉淀 \"发生了什么、为什么会发生、如何修好、以后要记住什么\"， 不要把它用于实际修复 bug。 也用于只读查询项目历史事故、预览或按授权迁移旧事故记录。仅安装技能或提炼规则时不触发。

- [`release-ai-plugins`](../common-tools/skills/release-ai-plugins/SKILL.md) · 版本 `5.1.2` · 必要依赖 `git-commit`、`git-worktree`、`rebase2main`、`init-ai-md`

  用途 Use when releasing or upgrading the common-tools, dev-skills, or low-frequency-skill plugins, synchronizing Claude/Cursor/Codex manifests and marketplaces, updating CHANGELOG files, validating README and installation-document consistency, or generating/checking the skill-registry.json discovery manifest for Skill Router MCP. 当用户要求插件发布、版本升级、更新日志、manifest、marketplace、README 一致性、 skill-registry.json、MCP skill registry 或 registry stale 校验时使用。 完整技能迭代发布涵盖校验、提交、推送、CI、双机更新、同步 main，成功后主动核查仍使用旧规则的活动线程并定向提醒重读。

- [`ruancat-skill-creator`](../common-tools/skills/ruancat-skill-creator/SKILL.md) · 版本 `1.7.0` · 必要依赖 `https://github.com/oil-oil/oil-skill-creator`

  用途 技能漏选、误触发、选中仍跳步、多技能协作失灵、题目答案可疑、入口臃肿或下游接手失败时主动复核。 在任意 Git 项目创建、审查和重构全局或局部 Agent Skills，维护 YAML、保护历史能力、划分脚本与 AI 职责，设计低成本模型评测。仅执行业务技能或安装、发布已有技能时不触发。

- [`sync-local-global-agents-skills`](../common-tools/skills/sync-local-global-agents-skills/SKILL.md) · 版本 `2.0.0` · 必要依赖 无

  用途 Use when 已完成全局 skills 安装后，需要把 \`\~/.agents/skills\` 后置同步到 WorkBuddy、QoderWork、Kimi Work、CodeBuddy、Qoder 等本地平台，或显式修复本地 skills 链接。 这是后置同步、显式同步和链接修复工具，不是 \`skills add\` 的替代安装器。 支持 dry-run、自动备份、错误链接替换，并可按需刷新 memorix 内部 skills。 触发关键词：sync-local-global-agents-skills、同步 skills、全局 skills 同步。

- [`use-bilibili`](../common-tools/skills/use-bilibili/SKILL.md) · 版本 `1.1.0` · 必要依赖 无

  用途 B 站/Bilibili 视频（BV 号、b23.tv）查找比较、字幕转写、看懂总结、学习笔记、画面与评论分析。

- [`use-cloud-harness`](../common-tools/skills/use-cloud-harness/SKILL.md) · 版本 `1.3.0` · 必要依赖 无

  用途 当 deepseek-harness 自动化任务、PR 与 Release 谓词、醒来先 git fetch、收尾开 PR、dsh-admin-dm 私聊时使用。 也用于 dsh-pr-release-predicate、dsh-schedule、任务包 ops/ 里的一次性 root 命令，以及有人要用人工放行、对调 compare、未发版的默认分支、watch.yaml、n8n、停掉定时任务或手写 schedule 文件来绕过不成立的谓词。

- [`use-cloud-task`](../common-tools/skills/use-cloud-task/SKILL.md) · 版本 `0.2.0` · 必要依赖 `https://raw.githubusercontent.com/antfu/skills/main/skills/antfu-create-pr/references/pr-body.md`、`https://raw.githubusercontent.com/antfu/skills/main/skills/antfu-create-pr/references/visual-evidence.md`

  用途 当人在云端 deepseek-harness 面板里手开长任务，需要将会话标题改成 ct- 开头、用 git worktree 做隔离、向 GitHub 新开 PR，并在 PR 打开后删除这一份 worktree 时使用。 会话名、从工作目录取日期分支、gh pr create 也走本技能。 开 PR 前直接读这两条原文 URL，不要求本机或云端安装 antfu-create-pr。任一 URL 读不到就停。 用户要求收紧当前 diff 时再读 antfu-simplify。using-git-worktrees 与 finishing-a-development-branch 不是本技能的依赖。 监听已有 PR、Release 是否包含合并、dsh-schedule、私聊管理员，走 use-cloud-harness，不走本技能。

- [`use-memorix`](../common-tools/skills/use-memorix/SKILL.md) · 版本 `4.7.0` · 必要依赖 `pr-ruancat-repo`、`use-other-model`

  用途 Use when 用户要在日常开发中真正用起 Memorix：用中文原问找历史决策、跨项目沿用个人偏好、读写记忆、恢复会话与交接、准备归档或清理、检查 health 与存储、 全量覆盖旧结论、记忆清洁、单条物理删除及残留向量验收，排查 CodeGraph / dashboard / embedding、初始化项目黄金集、审核或捕获检索候选、精简 Memorix hooks， 以及（仅在用户明确要求时）校准已安装的 MCP、mode 选择、Node ABI、shim 劫持、WorkBuddy 启动链、 跨仓库核对记忆落点、多个 agent 并发写同一实体，或 filesModified 混入未改文件。 跨项目找 observation 时，必须先读取依赖技能 pr-ruancat-repo 的 references/target-repos.md，不在本技能写克隆路径。 日常 search 第一跳不带 --quality（balanced）。原问或指定检索词为零、只有 fuzzy 或详情均不相关时，必须再跑 --quality thorough，然后才能说找不到。禁止把 --quality fast 当作第一跳或当作已经尽力。 云端 Memorix 写入中断、回执丢失或要跨 Agent 交接时也使用。Agent 托管操作号，用户无需记编号。

- [`use-mermaid`](../common-tools/skills/use-mermaid/SKILL.md) · 版本 `1.1.0` · 必要依赖 无

  用途 在聊天里按问题选 Mermaid 图种，把结构、顺序、调用、状态或时间画清楚。用户说看不懂、理清结构、流程图、时序图、状态图、mermaid， 或回答里出现多步顺序、分支、调用链、状态变化、多个模块的职责时，先判断该用哪种图，再输出一张可读的图，然后写细节。 Use when an explanation has ordered steps, branches, a call sequence, state changes, a schema, or a timeline, and when the user cannot follow the prose. 一句话能说清、用户只要代码、用户说不要图时不要画。独立 HTML 图交给 archify，不要在这个技能里做。

- [`use-other-model`](../common-tools/skills/use-other-model/SKILL.md) · 版本 `4.1.1` · 必要依赖 无

  用途 Use when the user or agent asks to delegate work to another model/provider such as OpenCode, Claude Code, MiniMax, Gemini, or an independent reviewer; when the goal is token savings, batch or multi-file work, a task expected to run longer than 5 minutes, independent verification or security audit, model-tier routing, provider/model identity checks, OpenCode default/headless model checks, or choosing between MCP tools, a host-native subagent, an independent Claude Code session, OpenCode provider mode, and OpenCode default/internal-model mode. 当用户或代理要求“使用其他模型/Provider”、节省 token、批量或多文件处理、预计超过 5 分钟的长任务、 独立验证/安全审计、模型分层、provider/model 身份检查、OpenCode 默认/无头模型检查， 或需要在 MCP、宿主原生子代理、独立 Claude Code、OpenCode provider 模式与默认内部模型之间选择时使用。 Cursor 里委托 Task 子代理、选择可传递的模型 slug、或核对当前会话模型清单时也使用。 从 Codex 或其他宿主向 Cursor / Grok Build 派任务时，默认调用 Grok Build CLI（grok）。 用户要求安排子代理时，先核对代理数量和模型层级，重复任务禁止继承高价父模型。 用户点名 Pi SDK 纯文本快速委托、DeepSeek Harness、dsh headless、pi print，或要把喜鹊接到这两条 CLI 时也使用。 单个独立支线或后台委托先走固定委托流程。分批并行或喜鹊模型快速选型读独立支线规则。其他未指定路径的任务仍走方案 B。点名 dsh 或 pi 时按已验证的喜鹊地址拼法启动，密钥只来自当次环境。 方案 B 下，至少两路结果必须互相质疑且窗口可见时，主代理主动开可见的交互式 Claude Code 队伍，走喜鹊旗舰。单独的 claude -p 仍是工人。 On route B, when two or more results must challenge each other and a person can see the window, the main agent opens an interactive Claude Code team on a Magpie flagship model. A standalone claude -p stays a worker. 仅要求拟定只读执行任务包、暂不启动代理时也用本技能，只交付任务包，不启动执行。

- [`use-pnpm`](../common-tools/skills/use-pnpm/SKILL.md) · 版本 `1.2.0` · 必要依赖 无

  用途 Use when 需要处理 pnpm 包管理、workspace 命令、npm/npx/yarn 到 pnpm 的替换、pnpm 12 断代差异（allowBuilds、blockExoticSubdeps、ERR\_PNPM\_IGNORED\_BUILDS、.npmrc 设置迁移）、Windows 或 PowerShell pnpm 故障、Corepack 管理的 pnpm 或 corepack 退役与 shim 复活、pnpm self-update 升级不生效或假成功（双行为分支、PNPM 布局迁移残留、Windows PATH 优先级竞争）、pnpm ls -g 空列表假象、manage-package-manager-versions 自动切换与 cwd 祖先链钉住、全局命令 shim 被历史坏 shim 劫持、包管理器迁移后第三方命令或 MCP 启动失败、全局 CLI 双安装遮蔽、NVM Desktop 切换 Node 后的路径错位、全局包更新、ERR\_PNPM\_UNEXPECTED\_VIRTUAL\_STORE、virtual-store-dir 混淆、PNPM\_HOME/global-dir/store-dir 诊断，或 pnpm install/update/rebuild 排障；English: handling pnpm package management, workspace commands, npm/npx/yarn replacement, pnpm 12 migration gaps (allowBuilds, blockExoticSubdeps, ERR\_PNPM\_IGNORED\_BUILDS, .npmrc settings migration), Windows or PowerShell pnpm failures, Corepack-managed pnpm or corepack deprecation and shim resurrection, pnpm self-update upgrade-not-effective or false success (dual behavior branches, layout migration residue, Windows PATH priority competition), pnpm ls -g empty-list illusion, manage-package-manager-versions auto-switching and cwd ancestor-chain pinning, global command shims hijacked by stale shims, third-party command or MCP startup failures after package-manager migration, dual-install version shadowing, NVM Desktop Node switches, global package updates, ERR\_PNPM\_UNEXPECTED\_VIRTUAL\_STORE, virtual-store-dir confusion, PNPM\_HOME/global-dir/store-dir diagnosis, or pnpm install/update/rebuild troubleshooting.

## dev-skills

- [`init-pure-admin-iconify`](../dev-skills/skills/init-pure-admin-iconify/SKILL.md) · 版本 `0.6.0` · 必要依赖 无

  用途 初始化 vite+vue3 项目的 pure-admin 风格 iconify 图标渲染体系 （离线 + 在线 + useRenderIcon 统一渲染）。当用户提及\"初始化 iconify\" \"pure-admin 图标方案\"\"ReIcon/useRenderIcon\"\"离线图标接入\" \"后台项目图标基础设施\"时使用此技能。 也适用于给已有 ReIcon 图标添加渐变呼吸动效，或统一暂停、恢复多个图标。仅用于图标体系，普通页面或卡片背景动画不适用。

- [`init-release-base-relizy-and-bumpp`](../dev-skills/skills/init-release-base-relizy-and-bumpp/SKILL.md) · 版本 `3.2.0` · 必要依赖 无

  用途 Use when 需要为 pnpm monorepo 从零接入 relizy + bumpp 组合发版方案，或处理 init relizy、init bumpp、接入发版、monorepo 发版初始化、relizy + bumpp、 relizy.config、bump.config、changelog.config、独立版本、GitHub Release 自动化。 也用于单应用或私有站点的轻量发版接入。仅部署或只讨论版本时跳过。

- [`init-shadcn-docs-nuxt`](../dev-skills/skills/init-shadcn-docs-nuxt/SKILL.md) · 版本 `1.10.0` · 必要依赖 无

  用途 Use when initializing or rebuilding any component-library/project documentation site based on \`shadcn-docs-nuxt\`, or troubleshooting its Nuxt Content/H3, \`nuxt-og-image\` Nuxt-generation drift, prerender, SSR externalization, module-compatibility, MDC syntax, or Windows build issues; also for Nuxt 3 → 4 generation upgrades and deployment-channel adjudication. 适用于初始化或重构任意组件库/项目的 \`shadcn-docs-nuxt\` 文档站，快速建立可运行、可构建、可维护的 Nuxt 文档底座，或排查配置复杂化、 模块兼容、Nuxt Content/H3 版本漂移、prerender、SSR externalization、MDC 语法错误、 Windows 构建假卡死等故障；也适用于 Nuxt 3 → 4 世代升级与部署通道裁决。触发词包括“搭建组件库文档”“接入 shadcn-docs-nuxt”“重做 Nuxt 文档站”、 “迁移文档模板”“Nuxt 4 升级”以及 Content cache/search API 500、\`contents: \[\]\`、\`ERR\_INVALID\_URL\`、\`sendError\` 导出缺失、 \`entities/decode\`、\`FUNCTION\_INVOCATION\_FAILED\`、\`\[unstorage\] Invalid key\`、Vercel \`READY\` 但请求失败、\`rolldown@nightly\` 解析失败、 \`@vueuse/core\`、\`registerMessageResolver\`、\`prerender:routes\`、\`ERR\_MODULE\_NOT\_FOUND\`、\`UNLOADABLE\_DEPENDENCY\`、 \`stream did not contain valid UTF-8\`、\`/\_ipx\` logo 404、prebuilt workflow 过度设计、Cloudflare Worker、\`NITRO\_PRESET\`、\`custom\_domain\` 等错误信号与场景。

- [`nitro-api-development`](../dev-skills/skills/nitro-api-development/SKILL.md) · 版本 `1.4.0` · 必要依赖 `https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/SKILL.md`

  用途 使用 Nitro v3 框架和 H3 编写服务端 API 的技能。适用于初始化纯后端 Nitro 项目、 为 Vite 项目赋予全栈能力、编写符合规范的 CRUD 接口、以及使用 Drizzle ORM 进行数据库交互。当需要开发新的 Nitro 接口、初始化 Nitro 配置、 咨询 Nitro 开发规范，或需要读取 GitHub 上 antfu/skills 的 nitro 原文时使用。 也用于排查独立 Nitro v3 API 的 H3 v2 依赖、nitro/h3 类型导出、跨包 TS2883 及与 Nuxt 文档站共存时的版本冲突。仅文档站的 Content/H3 故障交给 init-shadcn-docs-nuxt。 也用于诊断 Nuxt / Nitro 预渲染慢、SSG 缺页、Nuxt Content 重复查询、 SSR 侧栏复用和 prerender workers 多线程构建，评估预计算及静态产物一致性。

- [`use-agent-browser`](../dev-skills/skills/use-agent-browser/SKILL.md) · 版本 `1.11.0` · 必要依赖 无

  用途 规范化使用 agent-browser（AI 浏览器自动化 CLI/MCP）完成页面打开、元素交互、截图取证与 Web 调试： 安装与 doctor 诊断、open/snapshot/@ref 工作流、等待与视口策略、Windows 启动失败降级链 （--no-sandbox、CDP 接管、headless 连接）、MCP 传输层故障三岔口分流（只读取证 → CLI 探活 → CDP 兜底）、 四层超时模型、并发会话与 namespace 隔离、浏览器复用与版本核查、截图证据规范与进程收口、 默认静默探测本机 Chrome 9222，后台复用或自动无头启动，显式可见时保留展示、仿人指针 --input-mode human、highlight 元素高亮、 tab 聚合（--pin-tab 单窗口多 tab / session=窗口）、Linux 容器内的剪贴板验收（Xvfb）与沙箱/headed 判定。 当需要打开网页、浏览器自我验收、视觉验证、E2E 冒烟、前端页面调试、登录态操作、 想让 agent 的浏览器「可见、光标会动、元素高亮、标签聚合」， 或用户提到 agent-browser、agent browser、浏览器自动化、snapshot 截图取证、可视化有头浏览器， 或遇到 MCP 浏览器工具全线超时、agent-browser 连接失败时使用。 Use when driving the agent-browser CLI/MCP for browser acceptance, visual verification, silent background Chrome reuse, isolated headless fallback, opt-in visible sessions, human-like pointer movement, tab aggregation, web debugging, Windows startup-failure fallbacks, or MCP transport-failure triage. Also use on Linux containers for clipboard verification (Xvfb), --no-sandbox config, and headed/DISPLAY checks.

- [`use-openspec`](../dev-skills/skills/use-openspec/SKILL.md) · 版本 `2.1.0` · 必要依赖 无

  用途 创建 OpenSpec proposal、新建变更、编写或修订工件、执行 apply 等实际操作时主动配合官方 openspec，含语音误写 OpenSpaces、OpenSpacy 且语境明确指向 OpenSpec 的请求。 只写提案也适用。跨线程交接或多检查点规划时联动 do-long-task 准备交接。 重新打开、接手或继续搁置的 OpenSpec change 时，先自检历史、实际进度、验收和停止条件，判断任务是否过期、还值不值得做。 本仓库对 OpenSpec 的补充规则。官方工作流交给已安装的 openspec 路由 （Codex 用 $openspec，其他代理用 /openspec）。本技能还负责中文任务写法、 变更拆分与命名、文件级任务、试点批次、动态补全、工件与验收条件的合理性复核， 以及删除项目里 OpenSpec 局部技能前先询问。 单个或批量归档 OpenSpec 变更、同步增量规格（archive / bulk archive / sync specs）前，主动判断哪些行为应长期保留。 不要用它替代官方路由去创建 proposal、执行 apply 或归档。只聊概念或明确排除个人补充规则时不触发。 仅询问 OpenSpec CLI 用法、命令参数或帮助文本时不要选用本技能；实际归档或同步规格前仍需复核应保留的行为。

- [`use-vercel-deploy-in-monorepo`](../dev-skills/skills/use-vercel-deploy-in-monorepo/SKILL.md) · 版本 `2.3.0` · 必要依赖 无

  用途 用于将 pnpm monorepo 或独立仓库部署到一个或多个 Vercel Project，处理 Vercel Git Integration、 本地 link、Project Settings 漂移、Shared Environment Variables、Node 22.x/24.x、 Turbo 任务链、Nitro 产物和 Vercel 部署日志诊断。 Use when deploying pnpm monorepos or standalone repositories to one or more Vercel Projects, including Vercel Git Integration, local linking, Project Settings drift, Shared Environment Variables, Node 22.x/24.x, Turbo task chains, Nitro artifacts, or Vercel deployment-log diagnosis.

## low-frequency-skill

- [`clean-vercel-deployment-storage`](../low-frequency-skill/skills/clean-vercel-deployment-storage/SKILL.md) · 版本 `2.0.0` · 必要依赖 无

  用途 使用时机：当 Vercel Deployment Storage 部署存储额度将满或已满、需要批量删除历史部署、需要为 Vercel 项目配置 Deployment Retention 自动清理、或删除部署时遇到 vercel api 要求确认、CLI 凭据失效等问题时使用。

- [`cleanup-alibaba-protect`](../low-frequency-skill/skills/cleanup-alibaba-protect/SKILL.md) · 版本 `1.0.0` · 必要依赖 无

  用途 Windows 上识别、清理 Alibaba PC Safe Service（AlibabaProtect）、AliPaladin，检查淘宝桌面版或阿里旺旺更新后服务复发，维护或撤销 AliGuard 防护。仅在明确关联这些组件时使用。普通淘宝登录、通用杀毒、临时文件清理和 IDE 重置不触发。

- [`clone-ruancat-repo`](../low-frequency-skill/skills/clone-ruancat-repo/SKILL.md) · 版本 `0.3.0` · 必要依赖 无

  用途 按固定清单快速克隆 GitHub 用户 ruan-cat 的常用仓库（及 tocque/h5mota-web）到约定目录名， 支持浅克隆与多分支抓取等参数组合。在用户提及「克隆 ruan-cat 仓库」「拉常用仓库」 「clone-ruan-cat」「初始化本地多仓」「同步阮喵喵 GitHub 仓库」或需要一键复现本机仓库存量时使用。 命令清单以 references/clone-commands.md 为唯一真实来源。

- [`factory-reset-vscode-fork-ide`](../low-frequency-skill/skills/factory-reset-vscode-fork-ide/SKILL.md) · 版本 `1.1.0` · 必要依赖 无

  用途 将基于 VSCode 二次开发的 IDE（如 Qoder CN IDE、Trae、Cursor、Windsurf、Cline 类）还原到出厂状态：强制卸载全部导入/内置的 vscode 插件、删除扩展残留文件夹、重置用户级 settings.json / keybindings.json / snippets。当用户提到「还原出厂」「清空插件」「删除导入的 vscode 扩展」「重置 IDE 配置」「二次开发 IDE 清理」「factory reset」「uninstall all extensions」，或给出某个 IDE 安装目录要求删光其插件与个人配置时使用。内置 CLI 选错入口、built-in 扩展拦截、目录找错时的主动探索方案。

- [`get-git-branch`](../low-frequency-skill/skills/get-git-branch/SKILL.md) · 版本 `0.2.0` · 必要依赖 无

  用途 诊断并修复 Git 仓库无法看到所有远程分支的问题，将受限的 fetch refspec 恢复为通配符模式， 使 git fetch 能拉取全部远程分支。当用户提及「看不到远程分支」「分支不全」 「只有 master/main」「fetch 所有分支」「shallow clone 补全分支」 「--single-branch 修复」「远程分支丢失」「获取全部分支」等关键词时使用此技能。 即使用户没有明确提到 refspec 或 shallow clone，只要意图是让仓库能看到并拉取所有远程分支， 就应触发此技能。

- [`init-claude-code-statusline`](../low-frequency-skill/skills/init-claude-code-statusline/SKILL.md) · 版本 `0.16.0` · 必要依赖 无

  用途 初始化、更新或覆盖 Claude Code 状态栏配置文件（.claude/settings.json 和 .claude/statusline.sh）。用于在任何项目中快速搭建 Claude Code 状态栏显示功能， 展示目录、Git 分支、模型、版本和上下文窗口使用情况。

- [`init-playwright`](../low-frequency-skill/skills/init-playwright/SKILL.md) · 版本 `1.2.0` · 必要依赖 无

  用途 在 pnpm monorepo 初始化 Playwright 三件套（@playwright/test + @playwright/cli + playwright-mcp），含 e2e/视觉测试骨架、MCP 配置、AI skills 生成、AI 记忆更新。 内置无头浏览器 CPU 过载事故复盘与故障排查指南：可排查 headless 模式下的 高 CPU 占用（100%）、浏览器卡死、Chromium 进程残留无法退出、 大屏 3D WebGL 渲染性能问题；提供紧急止损步骤和长期回归检查清单。 当用户提及 playwright 初始化、大屏视觉测试、e2e 测试搭建、 playwright monorepo 配置、pw\_core/pw\_visual MCP 等时触发。 也适用于无头浏览器性能故障排查、headless CPU 100% 诊断、 Chromium 进程残留清理、浏览器进程无法退出处理、 大屏 3D 渲染性能调优等排查场景。

- [`init-tsconfig`](../low-frequency-skill/skills/init-tsconfig/SKILL.md) · 版本 `1.1.0` · 必要依赖 无

  用途 通过 tsconfig.json 的合理配置降低 VSCode tsserver 的运行时内存占用，附 14 仓库实证策略矩阵与批量落地流程。当用户要求降低 tsserver 或 TypeScript 内存、优化 VSCode/IDE 内存占用、批量治理项目 tsconfig 时使用。
