# Common Tools - Claude Code Plugin

阮喵喵开发时常用的一些通用工具集合，提供命令、代理、技能和钩子功能。

## 版本

**当前版本**: `19.6.0`

⚠️ **use-memorix 3.0.0 破坏性变更**：

- 旧 Memorix 初始化技能已硬切为 `use-memorix` 并从 `low-frequency-skill` 迁入本插件；旧名称、目录与 registry id 一并删除，不保留兼容壳。
- `use-memorix` 是 Memorix 日常权威入口：七域渐进路由、读自动写确认、归档硬门、health/WAL/CodeGraph、黄金集与检索捕获。
- 官方七个 `memorix-*` skills 保持可见，安装与升级仍由 Memorix 官方 setup/升级负责。

⚠️ **init-ai-md 26.0.0 破坏性变更**：

- 仍是一个技能入口，按意图选择全局、项目或迁移。只问答时不写文件。
- 项目模式只按仓库里能核对的事实维护根目录 `AGENTS.md`。没有事实时可以零新增。
- 不再无条件安装技能、补写通用模板或整节覆盖。`CLAUDE.md` / `GEMINI.md` 不再默认清空成重定向；旧入口有独有内容时先预览，确认后才改。
- 编号模板 `01`、`02`、`03`、`04`、`06`、`07`、`08`、`10` 已退役。公共正文在 `instructions/`，项目产物在 `templates/project-*.md`。本插件版本不因此发布。

## Codex 插件市场

Codex 通过 `.codex-plugin/plugin.json` 只加载本插件的 `skills/`。现有 `commands/`、`agents/` 和 `hooks/` 保持为 Claude Code 专用能力，不会被 Codex manifest 声明或加载。

安装、更新与卸载命令见 [`../../.agents/plugins/README.md`](../../.agents/plugins/README.md)。

⚠️ **init-prettier-git-hooks 3.0.0 破坏性纠偏**:

- 技能继续由 AI 审计目标项目后逐文件定点合并；不引入迁移 CLI 或运行时代码，并新增 `references/` 保存错误历史与验证剧本。
- `prettier-plugin-lint-md` 必须精确锁定 `1.0.1`，同时核验依赖声明、lockfile 与运行时解析版本；禁止 `^1.0.1` 漂移。
- Prettier 顶层必须使用 `plugins: ["prettier-plugin-lint-md"]`。v2 的对象插件和仅 Markdown override 方案已废弃。
- experimental CLI 与 lint-staged 默认只保留 `--no-parallel`；显式 `--plugin` 仅用于解析故障的诊断 A/B，不是更健壮的生产命令。
- AI 必须保护已有改动；依赖安装、Hook 安装和 Git 行尾归一化等副作用须先获得用户明确授权。

⚠️ **v8.3.2 init-ai-md 模板与报告规范**:

- `init-ai-md` 新增 `11.文档读取策略.md` 模板，要求首次只读标题结构，再按任务读取相关章节。
- 结构化文件按顶层键和相关字段渐进式读取，更新文档时使用精准替换，避免全文读取后整体重写。
- `03.报告编写规范.md` 新增 agent 工具与 AI 模型说明要求。
- 版本号与 marketplace 主版本同步至 `8.3.2`。

⚠️ **v8.0.2 Codex 市场与技能卸载治理**:

- 新增 Codex 插件 manifest 与 `ruan-cat-tools` marketplace；Codex 仅分发共享的 `skills/`。
- `install-skills` 新增全局 skills 卸载 SOP：`skills remove` 为主路径，同步器后置执行，文件系统处理仅限已确认残留。
- 卸载验收同时覆盖 CLI 注册表、规范源目录与已验证同步目标，并要求按同义词识别系列技能。
- 根级 marketplace 与 `common-tools` / `dev-skills` 三平台 `plugin.json` 统一提升至 `8.0.2`。

⚠️ **v8.0.1 非 OpenAI Agent 简单安装任务防偏治理**:

- `install-skills` 补充完整 `skills add` 命令优先执行规则，避免安装任务先进入清单治理或同步规划。
- `sync-local-global-agents-skills` 明确全局安装成功或用户要求同步后才进入同步器，fallback 只作为失败后的降级路径。
- `release-ai-plugins` 补充普通安装 URL 不触发发布流程的反触发边界。
- `use-other-model` 明确完整命令型简单任务不委托，外部模型只可按用户明确要求做只读复核。
- `init-ai-md` 同步更新简单任务模板，避免新项目初始化后缺失完整命令型简单任务优先级。
- 版本号与 marketplace 主版本同步至 `8.0.1`。

⚠️ **v6.11.0 do-long-task Claude Code `/goal` 与 Codex `/goal` 提示词生成与长文拆分增强**:

- `do-long-task` 新增 Claude Code `/goal` 与 Codex `/goal` 提示词生成模式，可生成 1500 字以内的长任务执行提示词。
- 生成提示词时只输出可复制 prompt，不执行任务、不修改 OpenSpec 工件、不创建进度文件。
- 补充缺少 OpenSpec change 路径时的占位模板策略，避免臆造 `tasks.md` 路径。
- `AGENT_LONGTASK.md` 拆为入口路由，详细执行纪律下沉到 `references/`，降低单次加载上下文。
- 增强 eval 覆盖明确 change、缺少路径、从 `AGENT_LONGTASK.md` 裁剪和自定义字数限制场景。

⚠️ **v6.9.0 init-ai-md Karpathy 编码行为准则模板**:

- `init-ai-md` 新增 `09.Karpathy Guidelines.md` 记忆模板。
- 新增「编码前思考、简洁优先、精准修改与目标驱动执行」记忆项。
- 模板整合 Karpathy 编码行为准则，并补充 AI agent 的假设暴露、最小改动、逐步验证和 diff 自检规则。
- 版本号与 marketplace 主版本同步至 `6.9.0`。

⚠️ **v6.8.0 do-long-task 动态任务补全增强**:

- `do-long-task` 增强 OpenSpec 协作声明，以 `openspec/changes/<change>/tasks.md` 为唯一任务源。
- 新增动态补全纪律：发现遗漏任务先补写 `tasks.md`，再继续执行。
- 补充子代理协作边界：子代理只提出候选，主代理负责合并、验证和勾选。
- 增强 eval 覆盖动态补全、重复候选去重和上下文恢复场景。
- 版本号与 marketplace 主版本同步至 `6.8.0`。

⚠️ **v6.7.0 批量 PR 策略增强**:

- `pr-ruancat-repo` 新增仓库复杂度评估、本地仓库路径收集与 `remote-api` / `local-git` / `hybrid` 执行模式。
- 批量跨仓库 PR 默认推荐本地 Bash 循环 + GitHub API/MCP 混合策略。
- 新增线性合并与分支清理要求：GitHub 优先 rebase，本地优先 `git merge --ff-only`，合并后清理远程和本地来源分支。
- 版本号与 marketplace 主版本同步至 `6.7.0`。

⚠️ **v6.6.0 新增长任务执行技能**:

- 新增 `do-long-task`：面向 OpenSpec 长任务、上下文恢复和测试失败重试的可恢复执行纪律。
- 新增 `AGENT_LONGTASK.md` 与触发评估样例，明确唯一任务源、进度日志、失败记忆和验证后完成规则。
- 版本号与 marketplace 主版本同步至 `6.6.0`。

⚠️ **v6.3.2 JSONC 配置加固**:

- `init-vscode` 修复 `extensions.json` 模板顶部块注释隐患，改用 JSONC 行注释保留说明、分组和扩展用途注释，并在本仓库中显式按 JSONC 识别模板文件。
- `init-vscode` 与 `init-prettier-git-hooks` 补充带注释 `.json` 配置文件的 Prettier `parser: "jsonc"` 精确 override 判断与验证命令。
- 版本号与 marketplace 主版本同步至 `6.3.2`。

⚠️ **v6.3.1 版本同步**:

- 版本号与 marketplace 主版本同步至 `6.3.1`（本次 `common-tools` 技能树无内容变更；`dev-skills` 更新 **init-release-base-relizy-and-bumpp** 的 GitHub workflow 模板）。

⚠️ **v6.3.0 新增技能**:

- 新增 `add-favicon`：为文档站和 monorepo 批量站点补全本地 `favicon.svg`，沉淀 Iconify-first、Lucide 风格、透明背景、显式 `head` 配置与 VitePress public 目录确认流程。
- 版本号与 marketplace 主版本同步至 `6.3.0`。

⚠️ **v6.0.0 版本同步**:

- 版本号与 marketplace 主版本同步至 `6.0.0`（本次 `common-tools` 技能树无内容变更；`dev-skills` 中 **init-release-base-relizy-and-bumpp** 的重大破坏性调整与 `metadata.version` `3.0.0` 升级见该插件 CHANGELOG）。

⚠️ **v5.0.0 版本同步**:

- 版本号与 marketplace 主版本同步至 `5.0.0`（本次 `common-tools` 技能树无内容变更；`dev-skills` 中 **init-release-base-relizy-and-bumpp** 的重大调整与 `metadata.version` `2.0.0` 升级见该插件 CHANGELOG）。

⚠️ **v2.16.1 版本同步**:

- 版本号与 marketplace 主版本同步至 2.16.1（本次无 `common-tools` 功能变更）

⚠️ **v2.16.0 版本同步**:

- 版本号与 marketplace 主版本同步至 2.16.0（本次无 `common-tools` 功能变更）

⚠️ **v2.15.1 技能调整**:

- `pr-ruancat-repo`（`0.3.1`）：精简 `references/target-repos.md` 仓库表（移除冗余分支列），目标分支策略以 `SKILL.md`「阶段 3」为准

⚠️ **v2.15.0 新增技能**:

- 新增 `pr-ruancat-repo`：多仓库批量 PR 工作流（仓库清单与模板见 `skills/pr-ruancat-repo/references/`），统一 commit 文案需先通过 `git-commit` 技能协助生成

⚠️ **v2.14.0 版本同步**:

- 版本号与 marketplace 主版本同步至 2.14.0（本次无 common-tools 功能变更）

⚠️ **v2.12.1 技能增强**:

- `init-ai-md` 新增技能表管理（步骤 6）和内置技能部署（步骤 5）能力
- 新增 `record-bug-fix-memory` 内置技能模板，支持 bug 修复经验沉淀
- 新增 `08.本项目的技能表.md` 模板文件

⚠️ **v2.12.0 新增技能**:

- 新增 `init-vscode` 技能，支持 monorepo 与单体项目的 VSCode 配置初始化

⚠️ **v2.10.1 技能修复**:

- `git-commit` 添加 Claude Code 官方邮箱到 Co-authored-by 对照表

查看完整的更新历史，请参阅 [CHANGELOG.md](./CHANGELOG.md)

## 功能特性

### Commands （命令）

- **markdown-title-order**: 设置并维护 Markdown 文档的标题序号
- **close-window-port**: 关闭指定端口的窗口进程

### Agents （代理）

- **format-markdown**: 格式化 Markdown 文档的专用子代理
- **migrate-iconify-use-pure-admin**: 将 pure-admin 的 iconify 图标方案迁移到 vite+vue3 项目
- **add-git-mcp**: 在 `.mcp.json` 文件中配置 git-mcp 服务器，实现对 GitHub 仓库的精准索引

### Skills （技能）

通用开发辅助技能，覆盖 Git 工作流、项目初始化、AI 记忆管理等高频场景：

- **git-worktree**: 隔离并行任务，按业务名称跟踪工作树，支持跨对话交接、远端检查点与安全回收。
- **git-commit**: 创建高质量 Git 提交，支持 Conventional Commits 规范、Emoji、破坏性变更格式、暂存区优先与多提交拆分；只追加 `Assisted-by`，不再生成或审核 `Co-authored-by`
- **add-favicon**: 为文档站或 monorepo 批量站点补全本地 `favicon.svg`，优先参考 Iconify/Lucide 风格，保持透明背景、简洁线性和显式 `head` 配置
- **do-long-task**: 面向两类长任务。OpenSpec change 仍以 `tasks.md` 为任务源，并维护该 change 的 `agent-progress.md` / `agent-findings.md`。同目录 `spec.md`、`plan.md`、`handoff.md` 的简易任务包以 `plan.md` 为任务源、以 `handoff.md` 为状态文件，不另建 OpenSpec 进度文件。也支持为这两类工件生成 1500 字以内的 Claude Code `/goal` 与 Codex `/goal` 提示词
- **init-ai-md**: 按意图维护 AI 记忆。全局模式只改已授权指令源，项目模式只按事实维护根目录 `AGENTS.md`，迁移模式先预览再逐项确认。只问答时不写文件
- **init-linux-cloud-agent-env**: 初始化云 linux 环境的 AI agent 基础设施：安装 Anthropic Python MCP cli、按模板安装并验证 github/skill-router-mcp/vercel/Neon 四款 MCP、安装 gh cli 与 vercel cli，并提供基于 github pr 的云任务执行规范
- **init-prettier-git-hooks**: 初始化基于 lint-staged + simple-git-hooks + prettier 的 Git 提交前代码格式化流程
- **init-vscode**: 初始化或更新 VSCode 配置文件（`extensions.json`、`settings.json`），支持 monorepo 和单体项目，智能合并现有配置
- **install-mcp**: 维护常见与非常见 AI agent 的 MCP 配置目标清单、格式差异、合并/备份策略与安装调度边界
- **install-skills**: 维护常见与非常见 AI agent 的 skills 源目录、目标目录、软链接适配性与项目级候选目录清单
- **pr-ruancat-repo**: 对固定清单内的多个 GitHub 仓库批量发起统一内容 PR（协调者 + 多子代理；仓库清单见 `references/target-repos.md`）
- **rebase2main**: 将当前开发分支通过 git rebase 同步到 main 分支，推送后切回原分支
- **[record-bug-fix-memory](skills/record-bug-fix-memory/SKILL.md)** 可查阅项目事故、记录已验证的修复。独立索引和案例保存在项目的 `docs/incidents/`。旧项目可原位读取，需搬迁时先看 [旧版迁移说明](skills/record-bug-fix-memory/references/migration.md)。
- **release-ai-plugins**: 管理 `ai-plugins` 多插件与多平台（Claude/Cursor）插件商城版本与文档链接，负责版本同步、清单校验、更新日志与安装文档一致性
- **ruancat-skill-creator**: [创建、审查与迭代项目局部或分发技能](skills/ruancat-skill-creator/SKILL.md)，依赖 [oil-skill-creator](https://github.com/oil-oil/oil-skill-creator)，保留历史能力并设计内置评测。
- **use-cloud-harness**: 规定 deepseek-harness 的执行位置、PR 与 Release 谓词、醒来对齐、收尾 PR 基线和私聊；调度与谓词脚本在技能目录的 scripts/ 下
- **use-bilibili**: 获取 B 站字幕、分块转写与评论证据，按需整理学习笔记。
- **use-cloud-task**: 在云端 deepseek-harness 手开长任务时，将会话标题改为 ct- 开头，用 git worktree 隔离，向 GitHub 开普通 PR，并在拿到 PR URL 后删除这一份 worktree
- [cleanup-agent-resources](skills/cleanup-agent-resources/SKILL.md) 管理 Agent 临时工程、Windows 残留进程及 Git 工作树。旧名 cleanup-agent-team-node-processes 仍可用于描述请求，安装与命令请改用新名称。
- **use-other-model**: 委托到其他模型。没点名时走既定默认路径。用户点名 dsh headless 或 pi print 时先过硬门，没有冒烟记录不启动。显式选择 Pi SDK 1.8.0 纯文本时见 [Pi SDK 纯文本快速委托](./skills/use-other-model/references/pi-batch.md)，默认路径不变。
- **use-memorix**: Memorix 日常权威入口，按 setup / platform / memory / session / retention / health / retrieval 七域渐进路由；读自动、写确认，归档有硬门，并治理项目黄金集、ZCode 检索候选与联邦导出
- **use-mermaid**: 在聊天里按问题选择 Mermaid 图种，并在真实边界上加背景框。产物是围栏图，不生成 HTML 页面

### Hooks （钩子）

提供基于 Claude Code 各个生命周期事件的通知系统。

> 当前 `hooks/hooks.json` 的 Stop 钩子通过 `task-complete-notifier.sh` 调用 `claude-notifier task-complete --message "任务已完成"`；UserPromptSubmit 钩子通过 `user-prompt-logger.sh` 使用 grep 和 Node.js 解析输入。这两个实现目前不调用 `parse-hook-data.ts`、`transcript-reader.ts`、tsx 或 Gemini 自动摘要。下方涉及自动摘要、过往事件和 v0.7/v0.8 架构的说明保留为历史背景；两份 TypeScript 辅助脚本仍可手动执行。

历史功能：

- `Stop`: 任务完成时触发通知，支持 Gemini AI 智能生成任务摘要
  - ✨ **智能总结**: 从对话历史中提取上下文，生成有意义的任务摘要
  - 📝 **完整日志**: 自动记录所有输入、处理过程和输出结果
  - 🚀 **多模型策略**: 优先使用 gemini-2.5-flash（快速），备用 gemini-2.5-pro（高质量）
  - 🔍 **调试支持**: 详细日志存储在 `%TEMP%\claude-code-task-complete-notifier-logs\`
  - 🔧 **自动任务清理**: v0.8.0+ 自动删除已完成任务，避免误报通知
- `SessionStart` / `SessionEnd`: 会话开始/结束时的定时检查通知
- `UserPromptSubmit`: 用户提交消息时的定时检查通知
- `PreToolUse`: 工具使用前的定时检查通知
- `SubagentStop`: 子代理停止时的定时检查通知

通知功能由 [`@ruan-cat/claude-notifier`](../../packages/claude-notifier) 包提供支持。

⚠️ **v0.8.0 架构变更**: Stop 钩子不再使用 `check-and-notify`，改为在 `task-complete-notifier.sh` 中直接删除任务，避免 stdin 竞争问题。

#### 任务总结功能详情（历史架构）

**钩子系统架构**（v0.8.0）：

```plain
UserPromptSubmit  ──→  user-prompt-logger.sh
                        ├─ 初始化会话日志
                        └─ 记录用户输入

[Claude Code 处理中...]

Stop              ──→  task-complete-notifier.sh
                        ├─ 读取完整对话历史 (transcript-reader.ts)
                        ├─ 生成 Gemini 总结
                        ├─ 删除已完成任务 (remove-task.ts) [NEW in v0.8.0]
                        └─ 发送桌面通知
```

**关键改进**（v0.8.0）：

- ✅ Stop 钩子现在直接删除任务，不再依赖 `check-and-notify`
- ✅ 避免了 stdin 流竞争问题
- ✅ 消除了任务删除失败导致的误报通知

**核心脚本**：

1. **transcript-reader.ts** - JSONL 对话历史解析器（TypeScript）
   - 完整读取 Claude Code 的对话历史
   - 提取用户消息、Agent 响应、工具调用
   - 支持三种输出格式：summary（摘要）、full（完整）、keywords（关键词）
   - 手动运行继续支持原 `tsx` 用法；也可显式使用已安装的 `vpx`

2. **parse-hook-data.ts** - JSON 钩子数据解析器
   - 解析 Claude Code 钩子传入的 JSON 数据
   - 支持 Windows 路径自动转义
   - 提取 session_id、transcript_path、cwd 等字段；手动执行时使用 `tsx` 或已明确安装的 `vpx`

3. **user-prompt-logger.sh** - UserPromptSubmit 钩子
   - 初始化会话日志
   - 记录用户输入和会话信息
   - 快速返回（< 1 秒），不阻塞

4. **task-complete-notifier.sh** - Stop 钩子
   - 调用 transcript-reader.ts 读取完整上下文
   - 三级降级策略：gemini-2.5-flash → gemini-2.5-pro → 关键词提取
   - 后台发送通知，避免阻塞
   - 详细日志记录

**功能特性**：

- **完整上下文读取**: 读取完整的 JSONL 对话历史，不再只截取最后几条消息
- **智能总结生成**: 优先使用 Gemini AI，失败时降级到关键词提取
- **双钩子协作**: UserPromptSubmit 记录输入，Stop 生成总结
- **详细日志记录**: 所有操作都记录到日志文件，方便调试
- **快速返回**: 不阻塞 Claude Code 执行（15 秒超时保护）

## 安装

### 安装要求

⚠️ **从 v0.7.0 开始，插件需要预安装全局依赖**（解决进程堆积问题）

**当前钩子与手动辅助脚本的依赖**：

```bash
# 1. 安装 claude-notifier（必需）
pnpm add -g @ruan-cat/claude-notifier
# 或使用 npm
npm install -g @ruan-cat/claude-notifier

# 2. 如需手动运行独立 TypeScript 辅助脚本，可安装 tsx（当前 Bash 钩子不依赖它）
pnpm add -g tsx
# 或使用 npm
npm install -g tsx
```

**可选依赖**：

```bash
# 安装 gemini CLI（历史 AI 智能摘要用法，可选；当前 Stop 钩子不调用）
npm install -g @google/generative-ai-cli
```

**验证安装**：

```bash
claude-notifier --version
tsx --version
gemini --version  # 如果安装了 gemini
```

### 手动运行两个 TypeScript 辅助脚本

从插件目录执行，使用自己已安装的运行器。原有 `tsx` 命令保持兼容；若已安装 Vite+ 1.12.0，也可以手动使用 `vpx`。该版本支持 Node.js `^22.18.0 || ^24.11.0 || >=26.0.0`，不要求独立插件用户为了现有 `tsx` 用法升级 Node.js。缺少对应运行器时不会自动下载；无需仅为当前 Bash 钩子额外安装 Vite+。

离线验证可使用自己创建的合成 JSON/JSONL 文件，例如：

```sh
printf '%s\n' '{"session_id":"synthetic-001"}' | vpx scripts/parse-hook-data.ts session_id
vpx scripts/transcript-reader.ts ./synthetic-transcript.jsonl --format=full
```

第二条需要先在插件目录准备自己的 JSONL 文件。解析器保留原有容错：`parse-hook-data.ts` 遇到无效 JSON 会在 stderr 报错并输出空行（退出 0）；`transcript-reader.ts` 会跳过无法解析的行并报告错误，路径不存在时退出 1。其他技能的运行依赖仍以各自说明为准。

### 通过插件市场安装

1. 添加插件市场（如果尚未添加）：

   ```bash
   /plugin marketplace add ruan-cat/monorepo
   ```

2. 安装插件：
   ```bash
   /plugin install common-tools@ruan-cat-tools
   ```

### 更新插件

```bash
# 更新插件市场
/plugin marketplace update ruan-cat/monorepo

# 或重新安装插件
/plugin uninstall common-tools
/plugin install common-tools@ruan-cat-tools
```

### 从旧版本升级

如果从 v0.6.x 升级到 v0.7.0，请按照以下步骤：

1. 安装全局依赖（见上方 [安装要求](#安装要求)）
2. 更新插件到最新版本
3. 重启 Claude Code
4. （可选）手动清理现有僵尸进程：
   ```bash
   # Windows 任务管理器：结束包含 "claude-notifier" 或 "gemini" 的 node.exe/npx.exe 进程
   # 或运行清理脚本（如果已安装插件）
   bash ai-plugins/common-tools/scripts/cleanup-orphan-processes.sh
   ```

## 使用方法

### 使用命令

在 Claude Code 中输入斜杠命令：

```bash
/markdown-title-order
/close-window-port
```

### 使用代理

```bash
/format-markdown
```

### 钩子自动运行

钩子会在对应的事件触发时自动运行，无需手动调用。例如：

- 当你提交消息时，`UserPromptSubmit` 钩子会自动检查并发送通知
- 当任务完成时，`Stop` 钩子会生成任务摘要并发送通知

## 配置

### 环境变量

插件使用以下环境变量（由 Claude Code 自动提供）：

- `CLAUDE_PLUGIN_ROOT`: 插件根目录路径
- `CLAUDE_PROJECT_DIR`: 项目目录路径

### 通知配置

通知功能依赖 `@ruan-cat/claude-notifier` 包。要配置通知行为，请参考：

- [通知包文档](../../packages/claude-notifier/README.md)
- [通知包配置指南](../../packages/claude-notifier/src/docs/use/cli.md)

### 日志查看

任务总结功能会生成详细的日志文件，位于：

**Windows**: `C:\Users\<用户名>\AppData\Local\Temp\claude-code-task-complete-notifier-logs\`
**Linux/Mac**: `/tmp/claude-code-task-complete-notifier-logs/`

日志文件命名格式：`YY-MMDD__HH-mm-ss__工作目录.log`，会话日志使用 `session_<会话前八位>_YY-MMDD__HH-mm-ss.log`

查看最新日志：

```powershell
# Windows PowerShell
Get-Content (Get-ChildItem "$env:TEMP\claude-code-task-complete-notifier-logs" | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName

# Linux/Mac
tail -f /tmp/claude-code-task-complete-notifier-logs/$(ls -t /tmp/claude-code-task-complete-notifier-logs | head -1)
```

### 调试指南

#### 问题：Gemini 调用失败

**排查步骤**：

1. 检查 Gemini CLI 是否安装：

   ```bash
   which gemini
   gemini --version
   ```

2. 检查 API Key 是否配置：

   ```bash
   echo $GEMINI_API_KEY
   ```

3. 手动测试 Gemini 调用：

   ```bash
   gemini --model "gemini-2.5-flash" --output-format text "测试总结"
   ```

4. 查看详细错误日志：
   ```bash
   grep "Gemini" $TEMP/claude-code-task-complete-notifier-logs/*.log
   ```

#### 问题：手动提取上下文为空（或排查历史自动摘要）

**排查步骤**：

1. 检查 tsx 是否已安装：

   ```bash
   which tsx
   tsx --version
   ```

2. 手动运行 transcript-reader.ts：

   ```bash
   tsx scripts/transcript-reader.ts "$TRANSCRIPT_PATH" --format=full
   ```

3. 检查 JSONL 格式是否正确：
   ```bash
   head -1 "$TRANSCRIPT_PATH" | jq .
   ```

#### 问题：tsx 未安装

**解决方案**：

安装全局 tsx 包：

```bash
npm install -g tsx
# 或使用 pnpm
pnpm add -g tsx
```

当前 Bash 钩子直接使用 grep/sed 或 Node.js，不经这两个辅助脚本。手动调用 `tsx` 时如果找不到命令，应先安装或改用已安装的兼容 `vpx`；辅助脚本本身不会自动切换运行器。

## 问题报告

如果您在使用插件时遇到问题：

1. 查看详细的问题分析报告：[docs/reports](../../docs/reports/)
2. 在 GitHub 仓库提交 Issue：[ruan-cat/monorepo/issues](https://github.com/ruan-cat/monorepo/issues)

## 开发

### 目录结构

```plain
common-tools/
├── .claude-plugin/
│   └── plugin.json                          # 插件配置清单（Claude）
├── .cursor-plugin/
│   └── plugin.json                          # 插件配置清单（Cursor）
├── agents/                                  # 代理定义
│   ├── add-git-mcp.md
│   ├── format-markdown.md
│   └── migrate-iconify-use-pure-admin.md
├── commands/                                # 命令定义
│   ├── close-window-port.md
│   └── markdown-title-order.md
├── hooks/                                   # 钩子配置
│   ├── hooks.json
│   └── README.md
├── scripts/                                 # 辅助脚本
│   ├── parse-hook-data.ts                   # JSON 钩子数据解析器
│   ├── task-complete-notifier.sh            # 任务完成通知脚本（Stop 钩子）
│   ├── transcript-reader.ts                 # JSONL 对话历史解析器
│   └── user-prompt-logger.sh               # 用户消息记录脚本（UserPromptSubmit 钩子）
├── skills/                                  # 技能定义
│   ├── add-favicon/                         # 文档站 favicon 设计与配置
│   │   ├── SKILL.md
│   │   └── evals/
│   ├── do-long-task/                        # 长任务可恢复执行纪律
│   │   ├── SKILL.md
│   │   ├── AGENT_LONGTASK.md
│   │   ├── references/                      # 长任务细则：执行纪律、OpenSpec、子代理、验证、/goal 提示词
│   │   └── evals/
│   ├── git-commit/SKILL.md                 # 高质量 Git 提交
│   ├── init-ai-md/                          # 按意图维护 AI 记忆
│   │   ├── SKILL.md
│   │   ├── instructions/                    # 七份可选择的公共正文
│   │   │   ├── common/
│   │   │   ├── capabilities/
│   │   │   ├── harnesses/
│   │   │   └── platforms/
│   │   ├── references/
│   │   └── templates/                       # 项目事实模板
│   ├── init-prettier-git-hooks/SKILL.md    # Prettier + Git Hooks 初始化
│   ├── init-vscode/SKILL.md                # VSCode 配置初始化
│   ├── install-mcp/SKILL.md                # AI agent MCP 配置清单与调度
│   ├── install-skills/SKILL.md             # AI agent skills 目录清单与调度
│   ├── pr-ruancat-repo/                     # 多仓库批量 PR
│   │   ├── SKILL.md
│   │   └── references/                      # 目标仓库清单与执行模板
│   ├── rebase2main/SKILL.md                # dev → main rebase 同步
│   ├── record-bug-fix-memory/               # 记录和查阅项目事故
│   │   ├── SKILL.md
│   │   ├── references/                      # 查询、记录、旧版迁移与授权
│   │   ├── templates/                       # 独立索引和案例模板
│   │   └── evals/
│   ├── release-ai-plugins/SKILL.md         # AI 插件多平台发版与文档同步
│   ├── ruancat-skill-creator/SKILL.md       # 跨项目技能设计与评测
│   ├── use-bilibili/SKILL.md               # B 站视频学习与分析
│   ├── use-cloud-task/SKILL.md             # 云端手开长任务的会话名、worktree 与 PR
│   ├── use-mermaid/SKILL.md                # 按问题选择 Mermaid 图种
│   └── use-other-model/                     # 驱动其他 AI 模型
│       ├── SKILL.md
│       └── references/                      # 方案参考文档
├── CHANGELOG.md                             # 版本更新日志
└── README.md                                # 本文件
```

### 参考资源

- [Claude Code 官方文档](https://docs.claude.com/en/docs/claude-code)
- [插件开发指南](https://docs.claude.com/en/docs/claude-code/plugins)
- [钩子系统参考](https://docs.claude.com/en/docs/claude-code/hooks)

## 许可证

MIT License

## 作者

**ruan-cat** （阮喵喵）

- Email: 1219043956@qq.com
- GitHub: [@ruan-cat](https://github.com/ruan-cat)

## 仓库

[https://github.com/ruan-cat/monorepo](https://github.com/ruan-cat/monorepo)
