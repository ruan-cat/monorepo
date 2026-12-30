# 项目事故索引

按日期、主题或错误信息查找，打开命中项阅读根因、修复和复验证据。无需安装技能或连接记忆库。下列摘要保留事故发生时的判断和做法，操作前请核对 [本仓现行指令](../../AGENTS.md) 与当前环境。

## 案例

- [2026-03-01 · Windows 行尾循环变更](./26-0301-crlf-loop-phantom-modified.md) — Windows CRLF 残留导致「循环幽灵 modified」
- [2026-03-01 · Cursor 幽灵修改](./26-0301-git-phantom-modifications-cursor.md) — 本 monorepo 的 Git 状态与 Cursor「幽灵修改」
- [2026-04-01 · Memorix MCP 启动失败](./26-0401-codex-memorix-mcp-startup.md) — Windows 下 Codex 无法拉起 Memorix MCP
- [2026-04-01 · Memorix 的 roots/list 兼容性](./26-0401-codex-memorix-roots-list.md) — Codex 与 Memorix 的 roots/list 兼容问题
- [2026-06-30 · automd 入口崩溃](./26-0630-consola-node24-esm-resolve.md) — consola@3.4.2 在 Node.js 24 CI 下导致 automd 崩溃；前期尝试 pnpm patch 与运行时 index.js 垫片，最终通过 CJS wrapper 绕过 automd CLI 入口彻底规避
- [2026-07-02 · 文件移动被拆成两次提交](./26-0702-git-commit-broken-rename.md) — AI agent 在执行 git-commit 分门别类拆分时将文件移动误判为删除+新增两个独立提交，导致 rename 追踪断裂；修复方式为 soft reset + 合并暂存重提交
- [2026-07-02 · 提交类型与发版文件遗漏](./26-0702-git-commit-skill-violation.md) — AI agent 在 git-commit 分门别类拆分时连续违反技能规范：emoji 错误（style 用 💅 而非 🌈）、publish 发版遗漏 6 个版本文件、反复 reset 补救导致 rebase 冲突；修复方式为先读本地 `references/commit-types.ts` 再提交、同步全部版本文件、stash 无关文件后 rebase。约束按提交类型、publish 版本、提交顺序分开写
- [2026-07-02 · 技能安装路径混用](./26-0702-sync-local-global-agents-skills-design-pitfalls.md) — 新建 sync-local-global-agents-skills 通用 skill 时把仓库源码路径与安装后路径混用，脚本位置、SKILL.md 示例、测试文件引用均出现偏差；修复方式为脚本迁入 skill 目录、文档使用相对路径、删除 monorepo 专属引用、重写计划与代码一致
- [2026-07-02 · Vercel 部署技能返工](./26-0702-use-vercel-deploy-skill-pitfalls.md) — 新建 use-vercel-deploy-in-monorepo skill 时因未先验证 Git 仓库连接、未追溯 bin 来源、通用 skill 写死 AI 客户端名称、模板形态与脚本不一致导致多次返工；修复方式为 Vercel CLI/API 实锤核对、按部署形态分层、明确依赖来源、删除硬编码、统一模板逻辑
- [2026-08-10 · Git 钩子过度设计](./26-0810-init-prettier-git-hooks-overengineering.md) — 升级分发技能时把 AI 操作流程误做成迁移器产品，导致脚本、测试和复核过度膨胀；修复方式为先判定交付模型、用户要求收缩即废止旧架构，并以最小契约验证收口
- [2026-08-11 · VitePress 入口解析与声明丢失](./26-0811-vitepress-node24-pnpm-entrypoint.md) — Node.js 24 CI 中 VitePress 宽 barrel 间接加载 `consola`，且 utils 多组 tsup 配置并行清理 `dist` 会删除声明；修复方式为真实窄子路径出口、一次性清理构建目录、删除全局 patch，并用最新远端入口测试确定 `consola`、`tinyglobby`、`pnpm-workspace-yaml` 的最小 ESM 内联边界，同时让 `yaml` 保持外部依赖。
- [2026-08-12 · Turbo 缓存越界](./26-0812-turbo-cache-output-and-package-closure.md) — Turbo 的 `**/dist/**` 宽缓存输出会越过任务自身产物边界，掩盖并放大工作区依赖布局问题；收紧为 `dist/**` / `.output/**` 后，用全新 CI 继续暴露并补齐每个发布包自己的构建工具与运行时依赖闭包。
- [2026-08-23 · Nuxt 文档模板生产边界](./26-0823-init-shadcn-docs-nuxt-production-boundaries.md) — `shadcn-docs-nuxt` 分发模板泄漏、production source alias、Element Plus npm alias 与 Turbo cache 误导的边界加固。
- [2026-08-31 · 双会话 CPU 饱和](./26-0831-dual-qoder-session-cpu-saturation.md) — 双 Qoder 会话并行重载把机器 CPU 打满；等待会话选择保持 turn 的内联阻塞等待，放大了并行负载；修复方式为立即静默并改为用户触发式交接，等对方完成后再合并发布，且禁止在批量文件变更中途杀对方进程。
- [2026-09-01 · 项目指令修改过度](./26-0901-init-ai-md-over-modification.md) — init-ai-md 升级时把必要的行为迁移误做成整份技能重写，导致正常章节和标点被改动；修复方式为恢复 HEAD 基线后做最小定点 patch，并用 staged/unstaged diff 与验证命令收口。
- [2026-09-01 · Vercel 函数缺少运行依赖](./26-0901-init-shadcn-docs-nuxt-vercel-runtime-closure.md) — shadcn-docs-nuxt 在 Vercel Function 的 `entities/decode` runtime closure、Nuxt 世代漂移与错误 READY 口径；修复方式为 manifest/override/构建边收敛，生产移除 Nitro externals 常驻配置，并用 Vercel HTTP、日志与可见浏览器证据闭环。
- [2026-11-15 · 跨模型委托提交冲突](./26-1115-use-other-model-git-commit-conflict.md) — use-other-model 与 git-commit 组合委托提交时的四处条款真空与两处技能缺陷；修复为提示词模板重写 + git-commit 1.1.0（终止条件修正/委托执行节）+ use-other-model 0.10.0（A-E 路由/git_commit_plan 对齐/异步验收条款）。
- [2026-11-24 · 共享工作副本暂存区竞态](./26-1124-git-commit-shared-worktree-race.md) — 多个 agent 共用同一工作副本时，暂存区在 git add 与 git commit 之间会被并行提交清空。失败先看 status 和 HEAD。队列步骤留在 git-commit 的 `shared-worktree-race.md`，不写入根级 AGENTS.md 正文。
- [2026-12-02 · 共享钩子覆盖未暂存内容](./26-1202-post-commit-worktree-shared-hooks.md) — post-commit 无条件 restore 会盖掉同一文件的未暂存内容；simple-git-hooks 2.13+ 在 linked worktree 安装时改写共享钩子。修复是只在行尾判断通过后写回 index blob，并禁止 worktree 默认安装。
- [2026-12-11 · Claude Code 启动弹窗](./26-1211-use-other-model-claude-console-window.md) — use-other-model 在无控制台宿主里用 `Start-Process` 启动 `claude.exe` 且不带 `-WindowStyle Hidden`，每个进程一扇空黑窗。修复是两套 PowerShell 模板补上 `Hidden`，并用 `scripts/smoke-claude-no-window.ps1` 锁住。
- [2026-12-20 · docs-enhance 放大表格后焦点框被裁切](./26-1220-docs-enhance-table-focus-clipping.md) — 跨框架抽取前逐项对照原站。弹窗关闭后核对焦点、滚动容器裁切和四边实拍，避免只检查焦点归属而漏掉视觉退化。
- [2026-12-26 · 单款技能升版漏同步注册表和目录导致 CI 连续失败](./26-1226-skill-registry-drift.md) — 遇到 version-coherence 失败，核对 SKILL.md、skill-registry.json 和 skills-catalog.md，分别复验工作区与提交索引。
- [2026-12-26 · UI/UX 验收漏掉首次退出查看器后的焦点丢失](./26-1226-vitepress-viewer-focus-remount.md) — VitePress 同页退栈替换画布。对照四个交互状态，区分节点替换、焦点丢失和轮廓裁切。
- [2026-12-27 · 工具链迁移过度工程化与 Nitro 接口语义退化](./26-1227-toolchain-migration-overengineering.md) — 对照包级检查与根声明生成定位 TS2883，恢复路由推断，简化 tsdown 配置并核对压缩包内的许可文件。追溯 OpenSpec 初版要求、试点加码和复核遗漏，附人机协作预演、装包正反例与 TS2383 的取舍依据。
- [2026-12-28 · 两个 Nitro Worker 重复参与声明生成导致 TS2883](./26-1228-nitro-tsconfig-boundaries.md) — 先核对 tsconfig 项目边界、文件覆盖和声明输出，避免补丁、额外钉版及改写框架入口。用第三个 Worker 和故意注入的错误验证退役路径项目后仍能发现问题。
- [2026-12-30 · Vercel 贡献接口运行时缺包](./26-1230-contributions-runtime-closure.md) — Octokit 分页插件和 dotenvx 传递依赖相继失效。应用已恢复，隐藏源目录复现了默认搬运破坏相对链接的问题，公共工具待修。

## 项目例外与证据

- 写清是否打破用户已确认稳定的基线，列明禁止改动的配置。记录误导性假象，以及最先推翻假设的可信信号来自终端、浏览器控制台、网络请求还是构建输出。
- 说明修复机制和类别，例如统一依赖实例、清理废弃 API、修正导入路径、补齐类型断言、补构建配置、兼容依赖入口、覆盖模板、补样式或准备启动条件。
- 用新进程、新日志或新页面复验，排除历史缓存。写出复现动作、环境、观察值和后续约束，例如重跑类型检查后相关错误为零。明确仍未验证的部分。

## 新增与中断恢复

只记录根因、有效修复和复验结果均已确认的事故。获准记录后先脱敏，按 `YY-MMDD-短名.md` 新建独立案例。文件头包含 `date`、`status: resolved`、`tags` 和 `related_skills`。旧文保留原貌，无需补头部。

回读案例后按日期升序插入一条相对链接和摘要，同日按文件名升序。已收录则复用，已有同文但漏链时只补索引。同名不同文、摘要不一致或发现并行改动时，保留现场并报告差异。仅查询时不写入。

## 旧入口与授权

旧项目可从局部 `record-bug-fix-memory` 的「案例索引」原位查阅。新旧并存时以项目当前指向为准，核对文件、摘要和定制后再按授权切换。本仓保留原文件名与摘要，仅将 2026-08-12 案例中原本多退一层的报告链接改为从本目录访问 `../reports/`。

旧版要求同步三份根指令并写入 Memorix，已由 [本仓记忆写入边界](../agent-maintenance.md#memorix) 和独立授权取代。记录授权只覆盖案例和索引。维护根指令须保留客户端重定向。包级 prompts、plans、reports、技能规则以及 Memorix 写入均需另行授权。
