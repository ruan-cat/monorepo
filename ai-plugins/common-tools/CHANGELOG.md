# Changelog

`common-tools` Claude Code 插件的所有重要变更都将记录在此文件中。

本文档格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
项目遵循 [语义化版本规范](https://semver.org/lang/zh-CN/)。

## [Unreleased]

### Added

- **init-linux-cloud-agent-env**：新增技能（`metadata.version` 0.1.0），提供云 linux agent 环境初始化（MCP 客户端与配置、gh/vercel cli）与基于 github pr 的云任务执行规范；`skill-registry.json` 已同步收录。

### Changed

- **use-other-model**：`metadata.version` `0.14.4` -> `0.14.5`。当前会话的主代理在三条同时成立时主动开可见的交互式 Claude Code 队伍，走喜鹊旗舰档，不等用户写出功能名。单独的 `claude -p` 仍是工人，默认 `group/super`。后台模板的隐藏窗口不用于这场 lead。主代理不绑定某一种 harness。方案 B 旧合同在三条成立时让路给可见 lead。密钥留到这次执行结束。队伍路径自己请求喜鹊模型目录。Windows DeepSeek Flash 快照改放到 `references/reports/`，`technical-reports.md` 只留索引。
- **use-other-model**：`metadata.version` `0.14.3` -> `0.14.4`。Windows 无控制台宿主里，方案 B 的 `Start-Process` 不带 `-WindowStyle Hidden` 时，每个 `claude.exe` 弹出一扇空黑窗。两套 PowerShell 模板补上该参数。验收脚本 `scripts/smoke-claude-no-window.ps1`。
- **cleanup-agent-team-node-processes**：`metadata.version` `2.0.0` -> `2.1.0`。Linux 云任务和本机 Windows 增加 git worktree 两段式清洁。候选只来自当前仓库的 `git worktree list`。显式 `--apply` 批量处理主检出同级的 `<仓库名>-<分支>` 与 `-pr-base`；`.worktrees/` 与 `worktrees/` 必须点名。只停止 cwd 落在目标里的孤儿进程。目录删除不用 `--force`，不跑 `git worktree prune`。本地分支在相对 upstream 没有独有提交时用 `git branch -d` 删除，否则改名为 `leftover/<原名>-<短sha>`。不删除远程分支。原有 Windows 进程清理脚本不变。
- **use-other-model**：`metadata.version` `0.14.2` -> `0.14.3`。shell 分叉扩到找命令、临时目录、传参、停进程和读 JSON，并补上方案 B 的嵌套标记清除、方案 C/D 的 bash 启动。不再只在硬门开头写一句选 shell。
- **use-other-model**：`metadata.version` `0.14.1` -> `0.14.2`。dsh 与 pi 的喜鹊硬门按当前 shell 分叉：Windows PowerShell 用 `$env:`，云端 Linux bash 用 `export`。旗标和源站两边相同。Windows 桌面实机请求仍未验收。
- **use-other-model**：`metadata.version` `0.14.0` -> `0.14.1`。Linux 上用 `auto/minimax-m3.1-flash` 验收 Claude Code、pi、dsh headless。喜鹊源站不带 `/v1`。dsh `0.2.2-rc.5` 把提供方写在 `llm-pi-ai.providers`，不使用未导出的 `/provider` 子路径。
- **use-other-model**：`metadata.version` `0.13.0` -> `0.14.0`。用户点名 dsh headless 或 pi print 时进入硬门。没有同一条命令的冒烟记录就不启动，也不编造喜鹊地址。没点名时默认仍是方案 B。
- **use-cloud-task**：`metadata.version` `0.1.5` -> `0.1.6`。写明会话标题由 `@ruan-cat/dsh-tool-set-session-title` 的 `set_session_title` 调用 harness 的 `rename()`。单次任务只检查工具在不在；升级包和重启 harness 不在任务里做。
- **init-prettier-git-hooks**：`metadata.version` `4.4.0` -> `4.5.0`。安装和 post-commit 判别改为技能自带的 `scripts/install-simple-git-hooks.mjs` 与 `scripts/verify-post-commit-hook.mjs`。目标项目不要再复制这两份脚本。
- **init-prettier-git-hooks**：`metadata.version` `4.3.0` -> `4.4.0`。跨仓库修复合同写入 `references/post-commit-repair.md`。修其他项目的 `simple-git-hooks.mjs` 时执行该合同，不依赖某一个仓库的本地脚本。
- **init-prettier-git-hooks**：`metadata.version` `4.2.0` -> `4.3.0`。可选 post-commit 改为只还原行尾幽灵；无条件 `git restore --worktree` 不再作为安全示例。linked worktree 安装会写共享钩子，默认不在 worktree 里安装。
- **init-ai-md 26.0.0（破坏性变更）**：单入口按意图选择全局、项目或迁移。项目模式只按事实维护根目录 `AGENTS.md`，允许零新增。不再默认清空 `CLAUDE.md` / `GEMINI.md`，不再无条件安装 `record-bug-fix-memory`，不再整节覆盖。公共正文在 `instructions/`。插件市场版本不因此发布。
- 22.0.0 曾把旧入口清空成重定向，并在事故技能缺失时无条件安装。该行为已由 26.0.0 取代，不再作为待发布行为执行。

## [22.13.0] - 2027-01-02

### Changed

- **git-worktree**：`metadata.version` `3.8.0` -> `3.9.0`。
- **init-ai-md**：`metadata.version` `31.2.0` -> `32.0.0`。
- 工作树新增只读临时目录快查和分组告警。全局指令不再默认把工程测试副本放入系统临时目录，依赖旧位置的任务请显式指定路径。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.13.0`。

## [22.12.0] - 2027-01-01

### Changed

- **git-worktree**：`metadata.version` `3.7.0` -> `3.8.0`。
- git-worktree 统一工作树登记诊断与修正，status 只读显示新旧路径和分支。获准维护时用 reconcile 预演并备份已核实停用的旧空任务登记，保留实际检出和 Git 引用。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.12.0`。

## [22.11.0] - 2027-01-01

### Changed

- **git-commit**：`metadata.version` `5.0.0` -> `5.1.0`。
- **git-worktree**：`metadata.version` `3.6.0` -> `3.7.0`。
- **pr-ruancat-repo**：`metadata.version` `4.1.0` -> `4.1.1`。
- **ruancat-skill-creator**：`metadata.version` `1.9.0` -> `1.9.1`。
- **use-other-model**：`metadata.version` `6.0.0` -> `6.0.1`。
- 提交说明支持标准输入，任务发布预警遗留文件。统一上游贡献必读入口，区分策略拒绝与工具不支持，按执行证据排查漏步。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.11.0`。

## [22.10.0] - 2027-01-01

### Changed

- **use-other-model**：`metadata.version` `5.1.0` -> `6.0.0`。
- **cleanup-agent-resources**：`metadata.version` `5.0.0` -> `5.1.0`。
- **git-worktree**：`metadata.version` `3.5.0` -> `3.6.0`。
- 链接工作树中的 use-other-model 委派证据由当前检出改存同仓主检出，旧脚本请改用 create 返回的 dir 和 project。支持逐项预演迁移已完成的旧证据并保留原到期时间。清理审计分开显示两处记录，工作树收尾区分缓存与证据，未登记远端分支按原 SHA 核验。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.10.0`。

## [22.9.0] - 2027-01-01

### Changed

- **pr-ruancat-repo**：`metadata.version` `4.0.3` -> `4.1.0`。
- 为第三方上游贡献增加查重、性能七问、跨设备验证和退化测试要求，保留自有仓库提交与批量 PR 路由
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.9.0`。

## [22.8.0] - 2027-01-01

### Changed

- **use-other-model**：`metadata.version` `5.0.0` -> `5.1.0`。
- 委托优先使用获准的喜鹊低成本模型，喜鹊不适用、过慢或效果不佳时优先选择 Codex Luna max
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.8.0`。

## [22.7.1] - 2026-12-31

### Changed

- **use-pnpm**：`metadata.version` `1.3.0` -> `1.3.1`。
- 全局升级单独保护 Memorix 四包安装布局并验证扩展与本地推理
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.7.1`。

## [22.7.0] - 2026-12-31

### Changed

- **git-worktree**：`metadata.version` `3.4.0` -> `3.5.0`。
- Git Worktree 按实际独占关系和剩余提交范围交付长期任务，支持分段重放、复验和授权回收。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.7.0`。

## [22.6.0] - 2026-12-31

### Changed

- **use-memorix**：`metadata.version` 从 `4.8.0` 升至 `4.9.0`。
- use-memorix 复用本机 LanceDB 读取已有向量，支持 2.7.1 只读检查和已确认单条存储延后回填。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.6.0`。

## [22.5.0] - 2026-12-31

### Changed

- **release-ai-plugins**：`metadata.version` `6.0.0` -> `6.0.1`。
- **git-worktree**：`metadata.version` `3.3.1` -> `3.4.0`。
- 支持人工审阅后追加发布提交的工作树回收，复核调整路径、发布链与原授权，支持按回执续办
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.5.0`。

## [22.4.0] - 2026-12-31

### Changed

- **ruancat-skill-creator**：`metadata.version` `1.8.0` -> `1.9.0`。
- 补充个人习惯与顺带任务的设计原则，用 Vite+ 案例验证长期约定、临时例外和重构保留
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.4.0`。

## [22.3.0] - 2026-12-31

### Changed

- **use-pnpm**：`metadata.version` `1.2.0` -> `1.3.0`。
- 按个人约定在全局包整体验收后独立升级 Vite+，仅升级指定包或只读检查时跳过
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.3.0`。

## [22.2.0] - 2026-12-31

### Changed

- **use-memorix**：`metadata.version` 从 `4.7.0` 升至 `4.8.0`。
- use-memorix 在本机串行执行向量查询，写入前检查跨项目回填积压，写入后分别核对回执和后台状态。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.2.0`。

## [22.1.0] - 2026-12-31

### Changed

- **use-other-model**：`metadata.version` `4.1.2` -> `5.0.0`。
- use-other-model 停用 Claude Code 与 claude -p。原用户请改用 Pi CLI 执行单个外部委托，双向互评使用两个独立会话。Claude 模型仅在明确点名时可用。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.1.0`。

## [22.0.1] - 2026-12-31

### Changed

- **git-worktree**：`metadata.version` `3.3.0` -> `3.3.1`。
- git-worktree 明确克制创建、主动复用、合理隔离和及时回收，按实际交付需要判断是否新建工作树
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.0.1`。

## [22.0.0] - 2026-12-31

### Changed

- **release-ai-plugins**：`metadata.version` `5.2.0` -> `6.0.0`。
- **use-other-model**：`metadata.version` `4.1.1` -> `4.1.2`。
- 破坏性变更：移除 skill-registry.json、生成命令和旧检查。发布客户端先升级至 6.0.0，改用 read-skill-sources.mjs --check 校验入口，程序发现改用 Skill Router MCP 或直接读取 SKILL.md。技能目录可独立补生成，双机安装和 Magpie 保留。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.0.0`。

## [21.19.0] - 2026-12-31

### Changed

- **release-ai-plugins**：`metadata.version` `5.1.2` -> `5.2.0`。
- **ruancat-skill-creator**：`metadata.version` `1.7.0` -> `1.8.0`。
- 从技能源码直接生成人读目录，Creator 支持显式检查三处分发根及缺失依赖
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.19.0`。

## [21.18.1] - 2026-12-30

### Changed

- **pr-ruancat-repo**：`metadata.version` 保持 `4.0.3`。
- pr-ruancat-repo 逐仓核对 PR 正文中的验证证据和限制，保留英文自然段及 Markdown 结构，区分拟稿、编辑与新建授权。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.18.1`。

## [21.18.0] - 2026-12-30

### Changed

- **git-worktree**：`metadata.version` `3.2.0` -> `3.3.0`。
- **ruancat-skill-creator**：`metadata.version` `1.6.0` -> `1.7.0`。
- 支持按实际 PR 交付与跨任务依赖分步回收，基线退役后凭已验证回执续推，补充陌生场景的自主规划与盲测验收
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.18.0`。

## [21.17.1] - 2026-12-29

### Changed

- **use-other-model**：`metadata.version` `4.1.0` -> `4.1.1`。
- **release-ai-plugins**：`metadata.version` `5.1.1` -> `5.1.2`。
- 修复一句话共用动词时多项核对漏派，收齐回执后对照原始记录纠正漏报和错值。发布验收覆盖真实口语场景，变更的消息钩子需重新审阅。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.17.1`。

## [21.17.0] - 2026-12-29

### Changed

- **cleanup-agent-resources**：`metadata.version` `4.0.0` -> `5.0.0`。
- **git-worktree**：`metadata.version` `3.1.0` -> `3.2.0`。
- git-worktree 可以在受管检出测试前登记范围，交付后复核并自动回收缓存、链接本身和空目录。cleanup-agent-resources 不再按 node_modules 名称放行，依赖旧清理行为的调用方请在生成产物前使用 artifacts --before，完成后用 --record 精确登记，再按原授权收尾。未知数据和外部链接目标保留。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.17.0`。

## [21.16.1] - 2026-12-29

### Changed

- **release-ai-plugins**：`metadata.version` `5.1.0` -> `5.1.1`。
- 修复 Codex 插件提前升级或安装中断后无法恢复消息钩子的问题。仅在本机记录、宿主保留的信任和已审阅脚本一致时续审，版本一致无需重装。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.16.1`。

## [21.16.0] - 2026-12-29

### Changed

- **init-ai-md**：`metadata.version` `31.1.0` -> `31.2.0`。
- **release-ai-plugins**：`metadata.version` `5.0.0` -> `5.1.0`。
- **git-worktree**：`metadata.version` `3.0.1` -> `3.1.0`。
- 完整发布首推前核对回收授权，验收双分支后回读临时资源，支持显式保留与中断续办
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.16.0`。

## [21.15.0] - 2026-12-29

### Changed

- **release-ai-plugins**：`metadata.version` `4.6.0` -> `5.0.0`。
- 完整发布会更新本机正式市场已启用的 Codex 插件，核对原有信任、脚本和缓存，并按实际事件验收。需保留旧插件时先禁用对应插件或仅做本地版本准备。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.15.0`。

## [21.14.0] - 2026-12-29

### Changed

- **ruancat-skill-creator**：`metadata.version` `1.5.0` -> `1.6.0`。
- Creator 按需诊断多技能协作与宿主差异，反查评测答案，用独立接手验证产物并回应共因提醒
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.14.0`。

## [21.13.1] - 2026-12-29

### Changed

- **git-worktree**：`metadata.version` `3.0.0` -> `3.0.1`。
- git-worktree 修复普通交付清理中断后登记停留在 CHECK 的问题，按原 SHA 复核交付和远端后补齐完成回执，不重复删除任务分支。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.13.1`。

## [21.13.0] - 2026-12-29

### Changed

- **do-long-task**：`metadata.version` `1.6.1` -> `1.7.0`。
- **init-ai-md**：`metadata.version` `31.0.0` -> `31.1.0`。
- 新建 OpenSpec 提案主动复核范围和验收，跨线程规划准备可独立接手的工件，公共指令增加短路由
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.13.0`。

## [21.12.0] - 2026-12-29

### Changed

- **init-ai-md**：`metadata.version` `30.0.5` -> `31.0.0`。
- **git-commit**：`metadata.version` `4.0.0` -> `5.0.0`。
- **git-worktree**：`metadata.version` `2.6.0` -> `3.0.0`。
- 已授权提交纯文档和 OpenSpec 时，原来缺工具或清单漂移就停止。现在优先零安装，必要时由 Agent 在可信 pnpm 工作树按原锁自动准备最小门禁依赖并复验。需要严格零安装时明确禁止安装依赖。共享钩子不变，无需逐仓重装。发布时识别首笔任务提交前有证据的基线快进。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.12.0`。

## [21.11.0] - 2026-12-29

### Changed

- **use-other-model**：`metadata.version` `4.0.4` -> `4.1.0`。
- **init-ai-md**：`metadata.version` `30.0.4` -> `30.0.5`。
- **release-ai-plugins**：`metadata.version` `4.5.0` -> `4.6.0`。
- Codex 的 common-tools 插件新增可审阅的消息提交钩子。本地识别多项核对后请求原生分工，不回传原文。分离 Claude 钩子，补充分发验收和禁派测试。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.11.0`。

## [21.10.2] - 2026-12-29

### Changed

- **use-other-model**：`metadata.version` `4.0.3` -> `4.0.4`。
- **init-ai-md**：`metadata.version` `30.0.3` -> `30.0.4`。
- 修复日常问法中漏掉第二项核对的问题。两项可各自核对时按对象和规则分工，主代理用原始数据复算差额并核对回执。简单查询和遗留资源盘点仍直接处理。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.10.2`。

## [21.10.1] - 2026-12-29

### Changed

- **use-other-model**：`metadata.version` `4.0.2` -> `4.0.3`。
- **init-ai-md**：`metadata.version` `30.0.2` -> `30.0.3`。
- 多项核验派出后，主代理先查现成证据，再逐项收回对照。修复子目录查到空结果时误报通过的问题，明确负责人交接、单次等待超时和真实截止的处理。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.10.1`。

## [21.10.0] - 2026-12-29

### Changed

- **use-memorix**：`metadata.version` `4.6.0` -> `4.7.0`。
- use-memorix 支持全量订正、跨会话清查、单条硬删除和多模型向量残留验收
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.10.0`。

## [21.9.2] - 2026-12-29

### Changed

- **use-other-model**：`metadata.version` `4.0.1` -> `4.0.2`。
- **init-ai-md**：`metadata.version` `30.0.1` -> `30.0.2`。
- 修复完整指令下遗漏独立核验分工的问题。开工时先读取调度规则，连续派出两项后分别验收。补充固定提交的取值示例和空等待回执判断，保留只读盘点与禁派例外。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.9.2`。

## [21.9.1] - 2026-12-29

### Changed

- **use-other-model**：`metadata.version` `4.0.0` -> `4.0.1`。
- **init-ai-md**：`metadata.version` `30.0.0` -> `30.0.1`。
- 修复只读验收指定提交时遗漏调度的问题。区分现行技能与历史材料，核实低成本型号、实际派单数量和主代理逐项复核的证据。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.9.1`。

## [21.9.0] - 2026-12-29

### Changed

- **use-other-model**：`metadata.version` `3.0.0` -> `4.0.0`。
- **init-ai-md**：`metadata.version` `29.0.0` -> `30.0.0`。
- 两项独立多步核验从自行判断是否分工改为按可用名额主动派单、分别回收并复验。需要限制人数的用户请指定只派一个或禁止委托。只读遗留盘点不新增资源。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.9.0`。

## [21.8.0] - 2026-12-29

### Changed

- **release-ai-plugins**：`metadata.version` `4.4.0` -> `4.5.0`。
- 完整发布成功后列出变更技能，由主代理核实仍在使用旧规则的活动线程，按授权定向提醒重读，跳过已完成或已处理的事项。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.8.0`。

## [21.7.0] - 2026-12-29

### Changed

- **git-worktree**：`metadata.version` `2.5.0` -> `2.6.0`。
- 经审阅的等价交付或方案取代，明确授权后可一并回收检出和两端分支，支持按回执续办。默认归档仍保留两端分支。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.7.0`。

## [21.6.0] - 2026-12-29

### Changed

- **use-other-model**：`metadata.version` `2.2.2` -> `3.0.0`。
- **init-ai-md**：`metadata.version` `28.1.0` -> `29.0.0`。
- use-other-model 3.0.0 和 init-ai-md 29.0.0 将原先可选的委托和单代理发布调整为按业务目标主动调度。符合条件的核验可并行，正式写入仍由一人负责。需要原有行为的用户可指定只派一个或禁止委托。只读盘点默认不新增资源。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.6.0`。

## [21.5.0] - 2026-12-29

### Changed

- **git-worktree** 的 `metadata.version` 从 `2.3.0` 升至 `2.5.0`。原负责人可逐笔核验等价交付和被取代的方案。收尾回执记录保留的远端分支及复查负责人。
- 完整技能发布遇到任务分叉时，用 `prepare-release` 逐笔重放，验收后用 `finish --released` 核对原任务和发布提交。
- **cleanup-agent-resources** 的 `metadata.version` 从 `3.1.3` 升至 `4.0.0`。受管工作树的通用预览由 `would-remove` 改为 `blocked`，含未交付提交的检出也会保留。
- 依赖旧预览的调用方须同步更新两款技能。遇到 `managed-task` 时，由原负责人按任务编号使用 `wrap` 或 `finish`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.5.0`。

## [21.4.0] - 2026-12-29

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.4.0`。

## [21.3.0] - 2026-12-29

### Changed

- **init-prettier-git-hooks**：`metadata.version` `5.4.0` -> `6.0.0`。
- Lychee 改用 Git 清单检查已跟踪文档和非忽略草稿，按字面处理方括号路径。使用旧通配符模板的项目请将 templates/check-links.mjs 复制到 scripts/check-links.mjs，在原有钩子和已有 CI 中同步新入口，确保具备 Node.js、Git 和支持 --files-from 的 Lychee。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.3.0`。

## [21.2.0] - 2026-12-28

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.2.0`。

## [21.1.0] - 2026-12-28

### Changed

- **git-worktree**：`metadata.version` `2.0.0` -> `2.1.0`。
- **init-ai-md**：`metadata.version` `28.0.0` -> `28.1.0`。
- 本线程独占的任务分支可隔离重放并逐笔核对，支持验收后按授权回收。公共指令同步交付流程，补充复杂任务的方案预演和验收复核。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.1.0`。

## [21.0.0] - 2026-12-28

### Changed

- **cleanup-agent-resources**：`metadata.version` `3.1.2` -> `3.1.3`。
- **pr-ruancat-repo**：`metadata.version` `4.0.1` -> `4.0.2`。
- **init-ai-md**：`metadata.version` `27.11.0` -> `28.0.0`。
- **ruancat-skill-creator**：`metadata.version` `1.4.2` -> `1.5.0`。
- **git-commit**：`metadata.version` `3.8.0` -> `4.0.0`。
- **release-ai-plugins**：`metadata.version` `4.3.1` -> `4.4.0`。
- **git-worktree**：`metadata.version` `1.0.0` -> `2.0.0`。
- `release-ai-plugins` 升版前复核累计影响，`ruancat-skill-creator` 增加不提示答案的兼容性对照题。
- `git-worktree`、`cleanup-agent-resources` 和 `pr-ruancat-repo` 沿用同一任务已明确的清理范围，回收未登记工作树前核实归属、交付和占用。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.0.0`。

### 不兼容变更与迁移

- 原提交 `632f6b32`（重放为 `8c52403f`）漏标了默认推送的变化。使用 `init-ai-md` 公共指令的本地独立工作树，以前可等全部分组完成再交付，现在 `git-worktree` 与 `git-commit` 会按授权逐组提交并立即推送同名任务分支。需要保留本地提交时，请在任务开始前明确写「仅本地提交，不推送」。需要保留草稿时写「不提交」。
- `git-commit` 以前会根据关键词或不确定性标记破坏性变更，现在须确认旧用法失效或出现不兼容副作用。依赖旧判断的流程请提供旧调用、变更后的实际结果和迁移步骤，在引入变化的提交中同时使用 `!` 和 `BREAKING CHANGE:`。

## [20.4.0] - 2026-12-28

### Added

- **git-worktree**：`metadata.version` 保持 `1.0.0`。
- **git-commit**：`metadata.version` `3.7.0` -> `3.8.0`。
- **init-ai-md**：`metadata.version` `27.10.0` -> `27.11.0`。
- **release-ai-plugins**：`metadata.version` `4.3.0` -> `4.3.1`。
- **cleanup-agent-resources**：`metadata.version` `3.1.1` -> `3.1.2`。
- **pr-ruancat-repo**：`metadata.version` `4.0.0` -> `4.0.1`。
- 新增 git-worktree，支持跨对话接力、同名上游绑定及安全回收，联动提交、全局指令、PR 与多提交发布流程。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.4.0`。

## [20.3.0] - 2026-12-27

### Changed

- **git-commit**：`metadata.version` `3.6.0` -> `3.7.0`。
- **init-ai-md**：`metadata.version` `27.9.0` -> `27.10.0`。
- **release-ai-plugins**：`metadata.version` `4.2.3` -> `4.3.0`。
- 短任务分组后一次交付并回收。短期远端检查点在交付核验后按创建记录安全删除，未交付成果、共享分支和跨机接力保留。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.3.0`。

## [20.2.0] - 2026-12-27

### Changed

- **git-commit**：`metadata.version` `3.5.0` -> `3.6.0`。
- **init-ai-md**：`metadata.version` `27.8.0` -> `27.9.0`。
- **release-ai-plugins**：`metadata.version` `4.2.2` -> `4.2.3`。
- 工作树按业务短名显示，已授权的阶段提交可推送至独立远端任务分支并在另一台电脑接力。保护共享历史，收尾保留远端分支。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.2.0`。

## [20.1.0] - 2026-12-27

### Changed

- **git-commit**：`metadata.version` `3.4.0` -> `3.5.0`。
- **init-ai-md**：`metadata.version` `27.7.0` -> `27.8.0`。
- **release-ai-plugins**：`metadata.version` `4.2.1` -> `4.2.2`。
- git-commit 内置任务工作树创建、带锁线性整合与安全回收。全局指令从宿主加载入口，完整发版复用专用整合流程。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.1.0`。

## [20.0.0] - 2026-12-27

### Changed

- **git-commit**：`metadata.version` `3.3.0` -> `3.4.0`。
- **init-ai-md**：`metadata.version` `27.6.0` -> `27.7.0`。
- **pr-ruancat-repo**：`metadata.version` `3.0.1` -> `4.0.0`。
- **rebase2main**：`metadata.version` `0.5.0` -> `0.6.0`。
- **release-ai-plugins**：`metadata.version` `4.2.0` -> `4.2.1`。
- 默认核验新增历史线性并安全回收本任务临时本地分支。批量 PR 模板合并须在各仓配置 reviewedPR（number、head、base），停止默认删除来源分支。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.0.0`。

## [19.14.0] - 2026-12-27

### Changed

- **git-commit**：`metadata.version` `3.2.0` -> `3.3.0`。
- **init-ai-md**：`metadata.version` `27.5.0` -> `27.6.0`。
- **init-prettier-git-hooks**：`metadata.version` `5.3.0` -> `5.4.0`。
- **release-ai-plugins**：`metadata.version` `4.1.0` -> `4.2.0`。
- **use-pnpm**：`metadata.version` `1.1.1` -> `1.2.0`。
- **ruancat-skill-creator**：`metadata.version` `1.4.1` -> `1.4.2`。
- 轻量工作树复用提交工具，不隐式安装依赖。可信 pnpm 工作树确需依赖时默认按进程共享虚拟存储，支持逐笔核对已授权的本地发版历史。Creator 检查脚本在两种存储布局下生成相同字节。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.14.0`。

## [19.13.0] - 2026-12-27

### Changed

- **init-ai-md**：`metadata.version` `27.4.0` -> `27.5.0`。
- **git-commit**：`metadata.version` `3.1.0` -> `3.2.0`。
- **release-ai-plugins**：`metadata.version` `4.0.0` -> `4.1.0`。
- 独立写入任务默认使用 Git Worktree，复用已有检出并按交付状态回收。技能发布支持在主检出持锁核对基线并快进 dev。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.13.0`。

## [19.12.0] - 2026-12-27

### Changed

- **release-ai-plugins**：`metadata.version` `3.0.1` -> `4.0.0`。
- **rebase2main**：`metadata.version` `0.4.0` -> `0.5.0`。
- 完整发布按已审阅提交校验技能目录并等待发布锁，允许其他会话保留暂存内容和后续提交，保护共享版本文件并按指定提交快进 main。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.12.0`。

## [19.11.0] - 2026-12-27

### Changed

- **use-memorix**：`metadata.version` `4.5.0` -> `4.6.0`。
- use-memorix 按正文反馈补查并核实撤销记录，支持授权后通过 use-other-model 辅助改写和候选初筛
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.11.0`。

## [19.10.0] - 2026-12-27

### Changed

- **init-ai-md**：`metadata.version` `27.3.0` -> `27.4.0`。
- init-ai-md 明确 Git 里程碑标签的建议、确认、推送与验收边界
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.10.0`。

## [19.9.1] - 2026-12-26

### Changed

- **pr-ruancat-repo**：`metadata.version` `3.0.0` -> `3.0.1`。
- 补齐 common 和 qq-bot-task 本地检索目录，默认禁用两仓批量 PR
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.9.1`。

## [19.9.0] - 2026-12-26

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.9.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.9.0`。

## [19.8.0] - 2026-12-26

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.8.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.8.0`。

## [19.7.0] - 2026-12-25

### Changed

- **use-memorix**：`metadata.version` `4.2.3` -> `4.3.0`。支持用中文原问查找历史决策，跨项目读取并核实个人偏好。区分长期记忆与项目记录，写入仍需逐次确认。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.7.0`。

## [19.6.2] - 2026-12-23

### Changed

- **use-other-model**：`metadata.version` `2.2.1` -> `2.2.2`。
- Windows 下分开执行 Pi CLI 配置、调用和清理，清理失败单独报告并保留原调用结果
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.6.2`。

## [19.6.1] - 2026-12-23

### Changed

- **use-other-model**：`metadata.version` `2.2.0` -> `2.2.1`。
- 补充 Pi CLI 版本和环境变量检查，避免将旧版解析失败误判为喜鹊密钥失效
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.6.1`。

## [19.6.0] - 2026-12-20

### Changed

- **use-other-model**：`metadata.version` 保持 `2.2.0`。
- 显式选择 Pi SDK 时，支持纯文本批量委托。每题使用独立会话，连续批次可复用进程，空闲 5 分钟退出。默认委托仍走 Claude Code。
- **init-prettier-git-hooks**：随本版发布既有变更，`metadata.version` 保持 `5.3.0`。对齐 Git 忽略与暂存范围并精确回写 PR，并补充 MDC 闭合与更新日志和构建回归验收。
- **init-vscode**：随本版发布既有变更，`metadata.version` 保持 `3.1.1`。核对保存动作与显式用户设置的继承关系，隔离无关重复键对保存动作继承检查的影响，并校准 Vite+ 工作区 Oxfmt 入口。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.6.0`。

## [19.5.0] - 2026-12-19

### Changed

- **use-bilibili** 从 `1.0.0` 升至 `1.1.0`，支持长视频分窗识别、紧凑证据、受限并发、断点续跑和笔记引用校验。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.5.0`。

## [19.4.0] - 2026-12-19

### Added

- **use-bilibili**：`metadata.version` 保持 `1.0.0`。
- 新增 use-bilibili，支持 B 站字幕采集、本地转写、长视频分块、离线复用和评论分析
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.4.0`。

## [19.3.0] - 2026-12-18

### Changed

- **use-other-model**：`metadata.version` `2.0.0` -> `2.1.0`。
- 按额度启用 Grok 4.7 Fast 和 xhigh
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.3.0`。

## [19.2.0] - 2026-12-18

### Changed

- **init-prettier-git-hooks**：`metadata.version` 从 `5.2.2` 升至 `5.3.0`。
- Oxfmt 默认整理 package.json 字段，保留 scripts 手写顺序，复用 format 入口
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.2.0`。

## [19.1.2] - 2026-12-18

### Changed

- **init-prettier-git-hooks**：`metadata.version` `5.2.1` -> `5.2.2`。
- 批量格式化前先用样本验证页面和提取结果，识别 Markdown 链接前的空格变化对下游匹配的影响。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.1.2`。

## [19.1.1] - 2026-12-18

### Changed

- **init-prettier-git-hooks**：`metadata.version` `5.2.0` -> `5.2.1`。
- **init-vscode**：`metadata.version` `3.1.0` -> `3.1.1`。
- 明确 Oxfmt 和 rumdl 的项目依赖与平台包发现规则，核验提示词一次保存的排版效果与工具来源
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.1.1`。

## [19.1.0] - 2026-12-17

### Changed

- **cleanup-agent-resources**：`metadata.version` `3.1.0` -> `3.1.1`。
- 支持 Linux 浏览器任务的项目级运行隔离并保护遗留产物
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.1.0`。

## [19.0.0] - 2026-12-17

### Changed

- **use-other-model**：`metadata.version` `1.2.1` -> `2.0.0`。
- **cleanup-agent-resources**：`metadata.version` `3.0.0` -> `3.1.0`。
- 浏览器新增任务包装器，默认将产物存入项目内已忽略的任务目录，保留原生 CLI。OpenCode 启动时须将 artifact-marker.mjs create 返回的 dir 传给 -TaskDir。支持审计并按授权清理到期产物。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.0.0`。

## [18.3.0] - 2026-12-17

### Added

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `18.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `18.3.0`。

## [18.2.0] - 2026-12-17

### Changed

- **init-ai-md**：`metadata.version` `27.2.0` -> `27.3.0`。
- 排障时用现场证据检验历史假设，扩大高成本调查前说明开销并征得同意
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `18.2.0`。

## [18.1.0] - 2026-12-16

### Changed

- **init-ai-md**：`metadata.version` `27.1.0` -> `27.2.0`。
- **ruancat-skill-creator**：`metadata.version` `1.3.0` -> `1.4.0`。
- 新增按需工程实践指南和版本漂移排障规则，补充下游指令精简的能力保留审查与回归题
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `18.1.0`。

## [18.0.0] - 2026-12-16

### Changed

- **cleanup-agent-resources**：`metadata.version` `2.2.0` -> `3.0.0`。
- **init-ai-md**：`metadata.version` `27.0.0` -> `27.1.0`。
- **release-ai-plugins**：`metadata.version` `3.0.0` -> `3.0.1`。
- **ruancat-skill-creator**：`metadata.version` `1.2.0` -> `1.3.0`。
- **use-other-model**：`metadata.version` `1.2.0` -> `1.2.1`。
- **use-pnpm**：`metadata.version` `1.1.0` -> `1.1.1`。
- **cleanup-agent-resources**：由 `cleanup-agent-team-node-processes`（`common-tools`）重命名迁入，`metadata.version` 固定 `3.0.0`。
- **cleanup-agent-team-node-processes**：硬切迁出并停止发布，目录与 registry id 一并删除，不保留兼容壳。
- 清理技能更名为 cleanup-agent-resources，支持一次性任务回收和历史目录审计，统一 Node 24.24.0 与跨客户端临时资源规则，补充改名验证、pnpm 链接保护和关联变更命名
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `18.0.0`。

## [17.0.0] - 2026-12-16

### Added

- **record-bug-fix-memory** `1.0.0` 首发。独立技能负责查阅项目事故和记录已验证的修复，案例和索引保存在项目的 `docs/incidents/`。旧项目可原位读取，迁移时先按 [迁移说明](skills/record-bug-fix-memory/references/migration.md) 预览来源、落点和回退方法，再按授权执行。

### Changed

- **init-ai-md** `26.4.0` → `27.0.0`（破坏性变更）。退役内置的 `templates/record-bug-fix-memory/`。旧复制流程改为从 `common-tools` 安装独立技能，按项目指向读取事故索引。初始化项目指令时保留已有事故入口。
- **release-ai-plugins** `2.6.0` → `3.0.0`（破坏性变更）。发布预检要求 [技能目录](../docs/skills-catalog.md) 和 Registry 都与源文件一致。原先只维护 Registry 的自动化需在生成 Registry 后用 `generate-skill-catalog.mjs --apply` 生成目录并一起提交，预检用 `generate-skill-catalog.mjs --check`。
- **git-commit** `3.0.0` → `3.1.0`。启用 `skillScopes` 的项目按实际暂存文件校验技能原名。新增封包和同仓临时索引核验，保留完整旧封包和原 `--expect` 调用。
- **use-other-model** `1.1.0` → `1.2.0`。提交委托分别核对 `allowedPaths` 文件授权和 `commitScopes` 标题范围。完整旧封包仍可按映射读取。
- **init-prettier-git-hooks** `5.1.0` → `5.2.0`。Prettier 和 Oxfmt 共用条件式提交校验模板，接入时保留项目已配置的校验规则和 PR 格式化逻辑。
- **ruancat-skill-creator** `1.1.0` → `1.2.0`。依赖检查支持比较改动前后的快照，追踪技能及资源变动影响到的直接和间接调用方。
- **init-linux-cloud-agent-env** `0.2.0` → `0.2.1`。云端初始化按项目指向读取事故索引，保留旧项目只读回退。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `17.0.0`。

## [16.2.0] - 2026-12-15

### Changed

- **init-ai-md**：`metadata.version` `26.3.0` -> `26.4.0`。
- 为 Codex 增加按需加载的 AI 团队设计模板，支持独立换版与分发前完整性校验
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `16.2.0`。

## [16.1.0] - 2026-12-15

### Changed

- **init-prettier-git-hooks**：`metadata.version` `5.0.0` -> `5.1.0`。
- **init-vscode**：`metadata.version` `3.0.0` -> `3.1.0`。
- 支持 Prettier 和 Oxfmt 双方案选型与回退，补充 rumdl 中文间距、VS Code 保存和文件折叠配置
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `16.1.0`。

## [16.0.1] - 2026-12-15

### Changed

- **use-memorix**：`metadata.version` `4.2.2` -> `4.2.3`。
- 修正 use-memorix 全局记忆保存流程，验证通过即结束，仅在用户主动明确要求时处理晋升
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `16.0.1`。

## [16.0.0] - 2026-12-15

### Changed

- **ruancat-skill-creator**：`metadata.version` `1.0.0` -> `1.1.0`。
- **cleanup-agent-team-node-processes**：`metadata.version` `2.1.0` -> `2.2.0`。
- **install-mcp**：`metadata.version` `1.4.3` -> `1.5.0`。
- **init-linux-cloud-agent-env**：`metadata.version` `0.1.2` -> `0.2.0`。
- **use-cloud-harness**：`metadata.version` `1.2.1` -> `1.3.0`。
- **use-other-model**：`metadata.version` `1.0.0` -> `1.1.0`。
- **add-favicon**：`metadata.version` `1.1.0` -> `1.2.0`。
- **use-cloud-task**：`metadata.version` `0.1.7` -> `0.2.0`。
- **release-ai-plugins**：`metadata.version` `2.5.0` -> `2.6.0`。
- **rebase2main**：`metadata.version` `0.3.0` -> `0.4.0`。
- **use-mermaid**：`metadata.version` `1.0.0` -> `1.1.0`。
- `ruancat-skill-creator` 新增自身维护判断和回归用例。维护技能时区分产品特例、共性失误与高风险漏判，保留原有触发描述。
- 补充云任务、安装、发布和进程清理的分支验证，区分只读诊断、已获授权的操作及逐项回执。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `16.0.0`。

## [15.1.0] - 2026-12-14

### Changed

- **init-ai-md**：`metadata.version` `26.2.2` -> `26.3.0`。
- **release-ai-plugins**：`metadata.version` `2.4.0` -> `2.5.0`。
- 补充局部指令与共享工作副本规范，完整发布后按需同步 Windows Magpie 已分配指令
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `15.1.0`。

## [15.0.0] - 2026-12-14

### Changed

- **ruancat-skill-creator**：`metadata.version` 保持 `1.0.0`。
- **do-long-task**：`metadata.version` `1.6.0` -> `1.6.1`。
- **init-vscode**：`metadata.version` `2.1.0` -> `3.0.0`。
- **use-pnpm**：`metadata.version` `1.0.0` -> `1.1.0`。
- **init-prettier-git-hooks**：`metadata.version` `4.5.2` -> `5.0.0`。
- **git-commit**：`metadata.version` `2.0.1` -> `3.0.0`。
- **pr-ruancat-repo**：`metadata.version` `2.3.0` -> `3.0.0`。
- **use-other-model**：`metadata.version` `0.17.0` -> `1.0.0`。
- **install-skills**：`metadata.version` `1.6.1` -> `1.6.2`。
- **sync-local-global-agents-skills**：`metadata.version` `1.0.0` -> `2.0.0`。
- **init-ai-md**：`metadata.version` `26.2.1` -> `26.2.2`。
- **use-memorix**：`metadata.version` `4.2.1` -> `4.2.2`。
- 新增 ruancat-skill-creator 与技能内置评测，完善低成本模型执行、只读核验和历史能力保护。破坏性变更：VS Code 可选插件改为显式选择；提交与跨仓操作遇到范围漂移即停止；Hook 安装改走受保护入口；目录同步部分失败返回非零并停用强制刷新；本机喜鹊优先读取用户环境变量。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `15.0.0`。

## [14.11.0] - 2026-12-14

### Changed

- **use-other-model**：`metadata.version` `0.16.0` -> `0.17.0`。
- **release-ai-plugins**：`metadata.version` `2.3.0` -> `2.4.0`。
- **rebase2main**：`metadata.version` `0.2.1` -> `0.3.0`。
- **use-cloud-task**：`metadata.version` `0.1.6` -> `0.1.7`。
- **use-memorix**：`metadata.version` `4.2.0` -> `4.2.1`。
- 新增固定委托和完整发布脚本，支持共享工作区安全快进 main，统一技能依赖声明
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.11.0`。

## [14.10.0] - 2026-12-14

### Changed

- **use-other-model**：`metadata.version` `0.15.0` -> `0.16.0`。
- **release-ai-plugins**：`metadata.version` `2.2.2` -> `2.3.0`。
- 新增独立支线委托、喜鹊模型快速选型和完整技能迭代发布流程
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.10.0`。

## [14.9.0] - 2026-12-13

### Changed

- **use-other-model**：`metadata.version` 保持 `0.15.0`。
- 新增 Grok Build High 无头委托及权限、超限恢复和安装验收
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.9.0`。

## [14.8.15] - 2026-12-11

### Changed

- **use-cloud-harness**：`metadata.version` `1.2.0` -> `1.2.1`。
- use-cloud-harness 建任务后回读目录，create 之后必须 list 再宣布面板已有
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.15`。

## [14.8.14] - 2026-12-11

### Changed

- **use-other-model**：`metadata.version` 保持 `0.14.5`。
- 交互式 Claude 队伍按三条门槛走喜鹊旗舰，报告收进 references/reports
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.14`。

## [14.8.13] - 2026-12-11

### Changed

- **use-other-model**：`metadata.version` 保持 `0.14.4`。
- Windows 无控制台宿主里 Start-Process 不带 -WindowStyle Hidden 时，每个 claude.exe 弹出一扇空黑窗。模板已补上该参数，技能版本保持 0.14.4。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.13`。

## [14.8.12] - 2026-12-11

### Changed

- **release-ai-plugins**：`metadata.version` `2.2.1` -> `2.2.2`。
- powershell -File 下多技能只用逗号，不要重复写同一个参数
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.12`。

## [14.8.11] - 2026-12-11

### Changed

- **rebase2main**：`metadata.version` 保持 `0.2.1`。
- **git-commit**：`metadata.version` 保持 `2.0.1`。
- 未暂存修改可同步 main，暂存区和提交队列让路
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.11`。

## [14.8.10] - 2026-12-11

### Changed

- **use-memorix**：`metadata.version` `4.1.0` -> `4.2.0`。
- 找不到就升到 memorix search --quality thorough
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.10`。

## [14.8.9] - 2026-12-11

### Changed

- **use-memorix**：`metadata.version` 保持 `4.1.0`。
- **pr-ruancat-repo**：`metadata.version` 保持 `2.3.0`。
- use-memorix 跨项目检索改读 pr-ruancat-repo 的本机路径清单
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.9`。

## [14.8.8] - 2026-12-10

### Changed

- **pr-ruancat-repo**：`metadata.version` 保持 `2.2.1`。
- 默认先判定 local-commit，只有用户写明开 PR 才进入批量 PR
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.8`。

## [14.8.7] - 2026-12-10

### Changed

- nitro-api-development 执行前读取 antfu nitro 技能原文，冲突以本技能为准
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.7`。

## [14.8.6] - 2026-12-09

### Changed

- **cleanup-agent-team-node-processes**：`metadata.version` 保持 `2.1.0`。
- Linux 与 Windows 用同一套门禁清洁已登记的 git worktree。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.6`。

## [14.8.5] - 2026-12-09

### Changed

- **init-prettier-git-hooks**：`metadata.version` `4.5.1` -> `4.5.2`。
- 云端 PR 格式化不再在每次推送时安装依赖并写回，只在草稿变为可评审或手动填写 PR 编号时跑一次。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.5`。

## [14.8.4] - 2026-12-09

### Changed

- **release-ai-plugins**：`metadata.version` `2.2.0` -> `2.2.1`。
- 版本相同的技能仍记入所属插件 CHANGELOG，并保留本次摘要。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.4`。

## [14.8.3] - 2026-12-09

### Changed

- **use-other-model**：`metadata.version` 保持 `0.14.3`。
- 发布 use-other-model 0.14.3 的 dsh/pi 喜鹊硬门，以及 init-shadcn-docs-nuxt 1.9.6 的 Tailwind 4 容器居中说明。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.3`。

## [14.8.2] - 2026-12-08

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.2`。

## [14.8.1] - 2026-12-06

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.1`。

## [14.8.0] - 2026-12-05

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.0`。

## [14.7.0] - 2026-12-05

### Added

- **use-cloud-task**：`metadata.version` `0.1.3` -> `0.1.4`。
- 新增 use-cloud-task：云端手开长任务时改会话名、用 worktree 隔离、开普通 PR，并在拿到 PR URL 后删除该 worktree。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.7.0`。

## [14.6.0] - 2026-12-04

### Added

- **use-mermaid**：新增技能，`metadata.version` `1.0.0`。按问题选择 Mermaid 图种，并在真实边界上加背景框。产物是聊天里的围栏图。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.6.0`。

## [14.5.10] - 2026-12-03

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.10`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.10`。

## [14.5.9] - 2026-12-03

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.9`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.9`。

## [14.5.8] - 2026-12-03

### Changed

- **use-memorix**：`metadata.version` `4.0.4` -> `4.0.5`。
- 路由兜底：保留「一律路由官方」，并补 `references/long-term.md`。
- 假失效修正：long-term 写入后不走 search，改 `long-term list` 读回。
- 生命周期：`qualified` 是缓刑，显式 `approve` 后才是 `approved`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.8`。

## [14.5.7] - 2026-12-03

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.7`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.7`。

## [14.5.6] - 2026-12-02

### Changed

- **init-prettier-git-hooks**：`metadata.version` `4.5.0` -> `4.5.1`。
- 修正模板安装入口，分发测试接受技能自带的两支判别脚本。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.6`。

## [14.5.5] - 2026-12-02

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.5`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.5`。

## [14.5.4] - 2026-11-29

### Changed

- **use-other-model**：`metadata.version` `0.12.0` -> `0.12.1`。
- 方案 B 默认模型改为 group/super 超级组，不绑死单一渠道（0.12.0→0.12.1）
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.4`。

## [14.5.3] - 2026-11-29

### Changed

- **use-memorix**：`metadata.version` `4.0.3` -> `4.0.4`。
- 作废本机 Lance 旧行的现行分区诊断
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.3`。

## [14.5.2] - 2026-11-29

### Changed

- **use-other-model**：`metadata.version` `0.11.0` -> `0.12.0`。
- 方案 B 默认改为 Claude Code 走喜鹊，写入 2.1.326/2.1.332 双版本启动模板、用户设置覆盖规避、PID 进程树清理与云上 QQ 私聊交互索取 key
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.2`。

## [14.5.1] - 2026-11-29

### Changed

- **use-memorix**：`metadata.version` `4.0.2` -> `4.0.3`。
- context 与 resume 的日常读取改为前台执行，并固定任务原句、--refresh never 和 --brief-json
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.1`。

## [14.5.0] - 2026-11-27

### Changed

- **use-cloud-harness**：`metadata.version` `1.0.1` -> `1.1.0`。
- 定时任务在私聊成功后由技能删除，任务包不再写调度 id
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.0`。

## [14.4.0] - 2026-11-27

### Changed

- **use-cloud-harness**：`metadata.version` `1.0.0` -> `1.0.1`。
- 新增 use-cloud-harness，云上谓词、调度和收尾随技能发布
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.4.0`。

## [14.3.7] - 2026-11-26

### Changed

- **use-memorix**：`metadata.version` `4.0.1` -> `4.0.2`。
- 收尾漏检进入黄金集草案，检索不到不再视为收尾完成
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.7`。

## [14.3.6] - 2026-11-25

### Changed

- **use-memorix**：`metadata.version` `4.0.0` -> `4.0.1`。
- use-memorix 把项目 id 覆盖记为会过期的反面教材，正文项目与向量行不一致时不要写黄金集
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.6`。

## [14.3.5] - 2026-11-24

### Changed

- **use-other-model**：`metadata.version` `0.10.0` -> `0.11.0`。
- use-other-model 补上触发路由，并写明 Cursor 可委托的模型清单。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.5`。

## [14.3.4] - 2026-11-24

### Changed

- **git-commit**：`metadata.version` `1.1.0` -> `2.0.0`。
- git-commit 改为只读本地 commit-types，并补上共享工作副本的 stash 提交队列。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.4`。

## [14.3.3] - 2026-11-24

### Changed

- **use-memorix**：`metadata.version` `3.1.0` -> `4.0.0`。
- 日常记忆改走 CLI，默认不再安装或打开 Memorix MCP
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.3`。

## [14.3.2] - 2026-11-24

### Changed

- **use-memorix**：`metadata.version` `3.0.2` -> `3.1.0`。
- 记忆分区改为显式路径：CLI 必须带 --cwd，MCP 用相同路径的 projectRoot；没有 MCP 时不另开会话
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.2`。

## [14.3.1] - 2026-11-22

### Changed

- **init-ai-md**：`metadata.version` `25.2.0` -> `25.0.1`。
- init-ai-md 问询与阅读规则收短，并补回关键动作
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.1`。

## [14.3.0] - 2026-11-21

### Changed

- **init-prettier-git-hooks**：`metadata.version` `4.1.0` -> `4.2.0`。
- 合并 simple-git-hooks 时保留带 init-prettier:keep 的钩子，禁止整文件覆盖，并禁止替换已保留的 post-commit
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.0`。

## [14.2.0] - 2026-11-21

### Changed

- **install-skills**：`metadata.version` `1.3.0` -> `1.4.0`。
- install-skills 新增 TRAE CN 双形态与工作区信任知识
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.2.0`。

## [14.1.0] - 2026-11-20

### Changed

- **do-long-task**：`metadata.version` `1.4.0` -> `1.5.1`。
- 新增同目录 spec.md、plan.md、handoff.md 简易任务包，以 plan.md 为任务源、handoff.md 为状态文件，并同步 goal 提示词与校验。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.1.0`。

## [14.0.1] - 2026-11-20

### Changed

- **use-memorix**：`metadata.version` `3.0.0` -> `3.0.1`。
- 补上 MCP 工具链要等 session_start 成功才暴露，已有本项目活动会话则复用。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.0.1`。

## [14.0.0] - 2026-11-19

### Changed

- **release-ai-plugins**：`metadata.version` `2.1.1` -> `2.2.0`。
- **init-ai-md**：`metadata.version` `24.0.0` -> `25.0.0`。
- **sync-local-global-agents-skills**：`metadata.version` `0.4.0` -> `1.0.0`。
- **install-mcp**：`metadata.version` `1.4.1` -> `1.4.2`。
- **use-memorix**：由 `use-memorix`（`low-frequency-skill`）重命名迁入，`metadata.version` 固定 `3.0.0`。
- 硬切 use-memorix 3.0 并收口 Memorix 治理
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.0.0`。

## [13.4.0] - 2026-11-15

### Changed

- **git-commit**：`metadata.version` `1.0.0` -> `1.1.0`。
- **use-other-model**：`metadata.version` `0.9.0` -> `0.10.0`。
- git-commit 步骤 10 终止条件由「直到工作树干净」修正为「直到封包 groups 全部提交完成」并新增「委托执行（配合 use-other-model）」小节；use-other-model 路由 A-D 扩为 A-E（新增宿主原生子代理）并新增异步委托不减少验收义务硬规则
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.4.0`。

## [13.3.0] - 2026-11-14

### Changed

- **init-prettier-git-hooks**：`metadata.version` `4.0.0` -> `4.1.0`。
- **init-vscode**：`metadata.version` `2.0.0` -> `2.1.0`。
- init-prettier-git-hooks 新增 lychee 链接门禁条件注入模板；init-vscode 文件嵌套新增 lychee.toml
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.3.0`。

## [13.2.3] - 2026-11-14

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.2.3`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.2.3`。

## [13.2.2] - 2026-11-14

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.2.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.2.2`。

## [13.2.1] - 2026-11-14

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.2.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.2.1`。

## [13.2.0] - 2026-11-12

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.2.0`。

## [13.1.0] - 2026-11-09

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.1.0`。

## [13.0.0] - 2026-11-07

### Changed

- **init-ai-md**：`metadata.version` `23.0.0` -> `24.0.0`。
- **init-linux-cloud-agent-env**：`metadata.version` `0.1.1` -> `0.1.2`。
- init-ai-md 将 record-bug-fix-memory 项目级技能部署到扁平路径 .agents/skills/record-bug-fix-memory；嵌套旧目录搬迁不再因 template-version 拦截整篇替换。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.0.0`。

## [12.0.0] - 2026-11-07

### Changed

- **git-commit** `metadata.version` `0.7.0` -> `1.0.0`。
- 提交时只主动追加一条 `Assisted-by: AGENT_NAME / MODEL_VERSION`。
- 技能不再生成、审核、拦截或改写 `Co-authored-by`。
- 正文中的邮箱对照表和 allowlist 判定已删除。
- `references/co-authored-by-blacklist.md` 保留为历史记录，退出提交流程。
- 根级 Claude / Cursor marketplace 与三个插件的九份三平台 `plugin.json` 提升至 `12.0.0`。

## [11.6.0] - 2026-11-02

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.6.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.6.0`。

## [11.5.0] - 2026-10-31

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.5.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.5.0`。

## [11.4.0] - 2026-10-31

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.4.0`。

## [11.3.0] - 2026-10-31

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.3.0`。

## [11.2.0] - 2026-10-31

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.2.0`。

## [11.1.0] - 2026-10-31

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.1.0`。

## [11.0.0] - 2026-10-15

### Changed

- **cleanup-agent-team-node-processes**：`metadata.version` `1.4.2` -> `2.0.0`。
- **init-vscode**：`metadata.version` `1.0.0` -> `2.0.0`。
- **pr-ruancat-repo**：`metadata.version` `1.0.0` -> `2.0.0`。
- **init-ai-md**：`metadata.version` `22.0.0` -> `23.0.0`。
- **use-pnpm**：`metadata.version` `0.6.0` -> `1.0.0`。
- 六个技能 references 下沉重构：自包含参考块逐字搬移至 references/ 并加执行指针，正文保留全部 CRITICAL 指令
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.0.0`。

## [10.25.1] - 2026-10-13

### Changed

- **install-mcp**：`metadata.version` `1.4.0` -> `1.4.1`。
- 订正 MiniMax Code MCP 生效路径为 ~/.minimax/mcp.json 并补充 env 字段保留提示
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.25.1`。

## [10.25.0] - 2026-10-13

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.25.0`。
- use-memorix memorix MCP 目标 mode 由 full 改为 micro，并修正 ZCode / Codex / Qoder 平台 server 键路径与写回保真
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.25.0`。

## [10.24.0] - 2026-10-01

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.24.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.24.0`。

## [10.23.0] - 2026-09-30

### Changed

- **install-mcp**：`metadata.version` `1.3.0` -> `1.4.0`。
- **install-skills**：`metadata.version` `1.2.0` -> `1.3.0`。
- **sync-local-global-agents-skills**：`metadata.version` `0.3.0` -> `0.4.0`。
- 新增 TRAE Work CN 平台支持（MCP 配置路径、skills 同步目录、默认平台清单）
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.23.0`。

## [10.22.0] - 2026-09-30

### Changed

- **install-mcp**：`metadata.version` `1.2.0` -> `1.3.0`。
- install-mcp 补充 WorkBuddy MCP 信任审批门：审批文件位置、sha256 键口径、配置变更失效与未连接诊断方法
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.22.0`。

## [10.21.0] - 2026-09-30

### Changed

- **install-mcp**：`metadata.version` `1.1.0` -> `1.2.0`。
- **install-skills**：`metadata.version` `1.1.1` -> `1.2.0`。
- **sync-local-global-agents-skills**：`metadata.version` `0.2.0` -> `0.3.0`。
- 三个技能补齐 WorkBuddy 国际版（~/.workbuddy-ai）的 MCP 配置目标与 skills 目录，并统一国内版 / 国际版双目录辨识说明
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.21.0`。

## [10.20.0] - 2026-09-30

### Changed

- **use-pnpm**：`metadata.version` `0.5.0` -> `0.6.0`。
- use-pnpm 与 use-memorix 事故知识加固：布局迁移外溢、shim 劫持与解析链劫持分流
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.20.0`。

## [10.19.0] - 2026-09-29

### Changed

- **use-pnpm**：`metadata.version` `0.4.0` -> `0.5.0`。
- use-pnpm 新增 self-update 双行为分支、布局迁移残留与 PATH 优先级治理参考章节，升级至 0.5.0
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.19.0`。

## [10.18.0] - 2026-09-15

### Changed

- **use-pnpm**：`metadata.version` `0.3.1` -> `0.4.0`。
- 沉淀 pnpm 12 断代差异与 corepack 退役知识
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.18.0`。

## [10.17.1] - 2026-09-09

### Changed

- **release-ai-plugins**：`metadata.version` `2.1.0` -> `2.1.1`。
- release-ai-plugins 技能补充 -NewSkill 强制 patch 升级 metadata.version 的行为说明与规避路径
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.17.1`。

## [10.17.0] - 2026-09-09

### Added

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.17.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.17.0`。

## [10.16.0] - 2026-09-08

### Added

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.16.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.16.0`。

## [10.15.1] - 2026-09-05

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.15.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.15.1`。

## [10.15.0] - 2026-09-05

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.15.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.15.0`。

## [10.14.1] - 2026-09-04

### Changed

- **init-linux-cloud-agent-env**：`metadata.version` `0.1.0` -> `0.1.1`。
- 补充云 Linux agent 平台实测参考文档
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.14.1`。

## [10.14.0] - 2026-09-03

### Added

- **init-linux-cloud-agent-env**：新增技能，`metadata.version` 保持 `0.1.0`。
- 新增 init-linux-cloud-agent-env：云 linux agent 环境初始化与基于 github pr 的云任务执行规范，skill-registry.json 同步收录
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.14.0`。

## [10.13.0] - 2026-09-01

### Changed

- **add-favicon**：`metadata.version` `1.0.0` -> `1.1.0`。
- 补充纯 Nitro v3 API 的 favicon fallback 路由、测试与构建验收指导
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.13.0`。

## [10.12.0] - 2026-09-01

### Changed

- **init-vscode**：`metadata.version` `0.5.0` -> `1.0.0`。
- init-vscode 1.0.0：将文件嵌套根节点从 CLAUDE.md 切换为 AGENTS.md，并增加旧映射迁移与验收规则。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.12.0`。

## [10.11.0] - 2026-09-01

### Changed

- **init-prettier-git-hooks**：`metadata.version` `3.2.0` -> `4.0.0`。
- init-prettier-git-hooks 4.0.0：云端 PR Prettier 工作流模板改为无条件安装依赖。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.11.0`。

## [10.10.0] - 2026-09-01

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.10.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.10.0`。

## [10.9.1] - 2026-08-31

### Changed

- **install-skills**：`metadata.version` `1.1.0` -> `1.1.1`。
- 目录级链接策略加固：明确符号链接为默认唯一同步策略、禁止实体副本，补充链接穿透预期形态说明与判别方法
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.9.1`。

## [10.9.0] - 2026-08-31

### Changed

- **install-mcp**：`metadata.version` `1.0.0` -> `1.1.0`。
- install-mcp 新增 MiniMax Code 与 Qoder 配置目标。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.9.0`。

## [10.8.0] - 2026-08-31

### Changed

- **install-skills**：`metadata.version` `1.0.4` -> `1.1.0`。
- **sync-local-global-agents-skills**：`metadata.version` `0.1.2` -> `0.2.0`。
- install-skills 与 sync-local-global-agents-skills 新增 Qoder 已验证目录级同步目标及 qoder 系目录消歧约束。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.8.0`。

## [10.7.0] - 2026-08-27

### Changed

- **git-commit**：`metadata.version` `0.6.0` -> `0.7.0`。
- 新增 `Assisted-by: AGENT_NAME / MODEL_VERSION` AI 协助归因，直接复用现有 Agent 与 Model 识别结果。
- 保留原有 `Co-authored-by` allowlist、GitHub 账号/邮箱与 blacklist 处理行为，两套 trailer 独立并可同时存在。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.7.0`。

## [10.6.3] - 2026-08-27

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.6.3`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.6.3`。

## [10.6.2] - 2026-08-26

### Changed

- **use-pnpm**：`metadata.version` `0.3.0` -> `0.3.1`。
- 强化 use-pnpm 全局升级、审批与低模型执行护栏
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.6.2`。

## [10.6.1] - 2026-08-26

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.6.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.6.1`。

## [10.6.0] - 2026-08-23

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.6.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.6.0`。

## [10.5.0] - 2026-08-20

### Changed

- **init-prettier-git-hooks**：`metadata.version` `3.1.0` -> `3.2.0`。
- 新增 sxzz GitHub PR 工作流直导与安全格式化能力
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.5.0`。

## [10.4.0] - 2026-08-18

### Changed

- **init-vscode**：`metadata.version` `0.4.0` -> `0.5.0`。
- 加固扩展 replacement 生命周期、JSONC 安全迁移、scope 授权边界、preflight/postflight 与可回滚运行验收，并将 Todo Tree 推荐迁移到 Better Todo Tree。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.4.0`。

## [10.3.2] - 2026-08-18

### Changed

- **use-other-model**：`metadata.version` `0.8.0` -> `0.9.0`。
- 加固多模型委托的 preflight、provider/model 身份、原始证据与独立 verifier，避免仅凭退出码或执行者自报判定成功。
- 新增 Weak Executor Contract，以 `DECISION_BUDGET: 0`、`EXACT_ACTIONS` 和 `STOP_IF` 收紧低能力执行模型边界。
- 补齐独立分发自包含与 `design-memory.md`，确保全新项目无需源 monorepo 的 `.agents/` 或内部报告即可恢复当前执行与维护依据。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.3.2`。

## [10.3.1] - 2026-08-13

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.3.1`。
- 统一使用 Node generator 生成并严格校验 Skill Registry JSON，补全跨平台 canonical 输出与 CI 检查契约
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.3.1`。

## [10.3.0] - 2026-08-13

### Changed

- **do-long-task**：`metadata.version` `1.3.3` -> `1.4.0`。
- 为 agent-progress.md 与 agent-findings.md 增加快照、去重、状态和软上限 harness，避免长任务状态文件膨胀为流水账噪音
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.3.0`。

## [10.2.0] - 2026-08-13

### Changed

- `common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.2.0`。

## [10.1.0] - 2026-08-13

### Changed

- **release-ai-plugins**：`metadata.version` `0.17.4` -> `1.0.0`。
- 增加确定性 Skill Registry 与 MCP stale 校验
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.1.0`。

## [10.0.0] - 2026-08-13

### Changed

- **init-prettier-git-hooks**：`metadata.version` `2.0.0` -> `3.0.0`。
- 废弃 lint-md 顶层对象插件和仅 Markdown override 方案，唯一生效的 Prettier 配置改为顶层字符串声明。
- `prettier-plugin-lint-md` 必须精确锁定 `1.0.1`，并核验依赖声明、lockfile 与运行时解析版本。
- 新增 `references/`，记录版本漂移、三条加载链路、pnpm 严格隔离、CRLF、worker 与 Hook 事故，以及验证剧本。
- `prettier.config.mjs` 模板将完整 JSDoc 设为受保护知识块，避免对象、override 与版本误区再次回归。
- 默认活动命令撤回未经 A/B 证明的显式 `--plugin`；它仅保留为解析故障的诊断和隔离手段。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.0.0`。

## [9.0.2] - 2026-08-12

### Changed

- **install-skills**：`metadata.version` `1.0.3` -> `1.0.4`。
- 将完整 skills add 命令提升为即时执行决策门，避免目录同步规则干扰 CLI 安装。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `9.0.2`。

## [9.0.1] - 2026-08-10

### Changed

- **init-prettier-git-hooks**：`metadata.version` `1.1.4` -> `2.0.0`。
- 将 Prettier Git Hooks 升级为 AI 审计式迁移流程，固定 lint-md 对象插件与串行 experimental CLI 规则
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `9.0.1`。

## [9.0.0] - 2026-08-10

### Changed

`common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `9.0.0`。

- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `9.0.0`。

## [8.3.7] - 2026-08-09

### Changed

- **cleanup-agent-team-node-processes**：`metadata.version` `1.4.1` -> `1.4.2`。
- 补强 Agent Team 进程清理的无副作用审计、WorkBuddy 归属门禁与模块化实现
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.7`。

## [8.3.6] - 2026-08-09

### Changed

`common-tools` 技能树本身无内容变更，插件主版本随发布链路同步至 `8.3.6`。

- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.6`。

## [8.3.5] - 2026-08-09

### Changed

- **git-commit**：`metadata.version` `0.5.0` -> `0.6.0`。
- **use-other-model**：`metadata.version` `0.7.0` -> `0.8.0`。
- 强化 Git 提交委托与临时任务目录约束
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.5`。

## [8.3.4] - 2026-08-09

### Changed

- **init-ai-md**：`metadata.version` `0.21.5` -> `0.21.6`。
- 补充全局技能目录越权修改限制
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.4`。

## [8.3.3] - 2026-08-09

### Changed

- **release-ai-plugins**：`metadata.version` `0.17.2` -> `0.17.3`。
- 强化 release-ai-plugins 发布流程，补齐自动发现、安装文档和 Codex manifest 校验
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.3`。

## [8.3.2] - 2026-08-09

### Changed

- **init-ai-md**：`metadata.version` 从 `0.21.4` 提升至 `0.21.5`。
- **init-ai-md**：新增 `templates/11.文档读取策略.md`，让初始化项目学习渐进式读取和精准编辑规则。
- **init-ai-md**：更新 `templates/03.报告编写规范.md`，要求报告开头说明所使用的 agent 工具和 AI 模型。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.2`。

## [8.3.1] - 2026-08-09

### Changed

- **init-ai-md**：`metadata.version` `0.21.2` -> `0.21.3`。
- **init-ai-md**：新增「文档读取策略」，要求首次只读标题结构、按章节读取相关内容，并使用精准替换更新文档。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.1`。

## [8.3.0] - 2026-08-07

### Added

- **use-other-model**：新增 OpenCode 直连 provider 的启动参考、环境变量说明与 provider smoke 脚本。
- **use-other-model**：新增 OpenCode 裸启动模式，直接调用 OpenCode 自带内部默认模型，并补充 headless 启动参考与脚本。

### Changed

- **use-other-model**：方案从三种扩展为四种，保留原有 Claude Code 独立会话方案，并同时支持 OpenCode 直连 provider 与裸启动内部模型。
- **use-other-model**：明确 `ANTHROPIC_MODEL` 为可选变量，补充 shell 环境传播、最小 smoke check 和启动器职责边界要求。
- **use-other-model**：保留技术报告并通过渐进式参考文档加载，避免技能升级后丢失历史方案依据。
- 根级 marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.0`。

## [8.2.0] - 2026-08-04

### Added

- **sync-local-global-agents-skills**：新增已验证的 CodeBuddy 同步目标，使用 `~/.codebuddy/skills` 接收全局 skills 目录级链接。
- **sync-local-global-agents-skills**：Node.js、PowerShell 和 Bash 三种同步入口均支持 CodeBuddy，并补充平台注册表回归测试。

### Changed

- **install-skills**（`metadata.version` `1.0.2` -> `1.0.3`）：在上一版本确立的全局 `skills remove` 主路径和卸载后同步流程基础上，补充 CodeBuddy 已验证目标。
- **sync-local-global-agents-skills**（`metadata.version` `0.1.1` -> `0.1.2`）：同步说明与平台清单扩展至 CodeBuddy，并保持安装后从 `~/.agents/skills` 分发的模型。
- 本次 `dev-skills` 技能树同步包含 **init-shadcn-docs-nuxt** 的 Nuxt Content 事故排错与兼容基线加固，详见 `ai-plugins/dev-skills/CHANGELOG.md`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.2.0`。

### Fixed

- **sync-local-global-agents-skills**：修正 PowerShell 5.1 兜底脚本帮助输出的兼容性，并补齐 UTF-8 BOM，降低脚本解析失败风险。

## [8.1.0] - 2026-07-31

### Changed

- **cleanup-agent-team-node-processes**（`metadata.version` `1.2.0` -> `1.3.0`）：新增受显式开关保护的卡死一次性 Node CLI 恢复门禁。仅当精确任务范围、父子命令特征、CPU 增量、无监听端口和既有安全检查同时满足时，才停止 Node 子进程；不自动终止父 `cmd.exe`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 统一提升至 `8.1.0`。

## [8.0.2] - 2026-07-31

### Added

- 新增 Codex 插件 manifest 与 `ruan-cat-tools` marketplace；Codex 仅分发共享的 `skills/`。
- 补充 Codex 市场和两个插件的中文展示名称、完整中文介绍、默认提示、官网与品牌色。
- **release-ai-plugins**：`metadata.version` `0.16.1` -> `0.16.2`，将 Codex marketplace、manifest 与 CLI smoke test 纳入发版清单。
- **init-ai-md**：`metadata.version` `0.21.1` -> `0.21.2`，模板补充多平台插件市场同步与真实安装验证规则。

### Changed

- **install-skills**（`metadata.version` `1.0.1` -> `1.0.2`）：全局 skills 卸载以 `skills remove` 为主路径，目录处理仅限 CLI 无法管理的已确认残留。
- **install-skills**：卸载后才调度已验证平台同步，并以 CLI 注册表和实际目录的双重检查作为完成条件。
- **install-skills**：按产品名、别名、description 与用户范围词识别系列技能，避免只按名称前缀遗漏同义目标。
- 根级 marketplace 与 `common-tools` / `dev-skills` 三平台 `plugin.json` 统一提升至 `8.0.2`。

## [8.0.1] - 2026-07-29

### Changed

- **install-skills**（`metadata.version` `1.0.0` -> `1.0.1`）：补充完整 `skills add` 命令优先执行规则，避免安装任务先进入清单治理或同步规划。
- **sync-local-global-agents-skills**（`metadata.version` `0.1.0` -> `0.1.1`）：明确全局安装成功或用户要求同步后才进入同步器，fallback 只作为失败后的降级路径。
- **release-ai-plugins**（`metadata.version` `0.16.0` -> `0.16.1`）：补充普通安装 URL 不触发发布流程的反触发边界。
- **use-other-model**（`metadata.version` `0.4.0` -> `0.4.1`）：明确完整命令型简单任务不委托，外部模型只可按用户明确要求做只读复核。
- **init-ai-md**（`metadata.version` `0.21.0` -> `0.21.1`）：同步更新 `07.简单任务的高效执行原则.md` 模板，避免新项目初始化后缺失完整命令型简单任务优先级。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 统一提升至 `8.0.1`。

## [8.0.0] - 2026-07-27

### Changed

- **do-long-task**（`metadata.version` `1.3.2` -> `1.3.3`，破坏性存储契约调整）。
- `agent-progress.md` 和 `agent-findings.md` 只能位于具体 active OpenSpec change 或 archive change 目录。
- 新建固定产物前必须先确定唯一 `openspec/changes/<change-name>` 或 `openspec/changes/archive/**/<change-name>` 根目录。
- 启动、恢复、上下文压缩后、创建前和完成前必须扫描错位固定产物并警告用户。
- 可唯一归属时迁移或合并错位文件；无法唯一归属时停止询问，禁止继续累积到全局文件。
- `/goal` 模板与 reference 文档同步补齐固定产物位置门禁。
- `evals/evals.json` 从 18 条扩展到 22 条，覆盖仓库根、`.agent/`、普通 reports、archive 和多候选场景。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 统一提升至 `8.0.0`。

## [7.16.0] - 2026-07-26

### Changed

- **cleanup-agent-team-node-processes**（`metadata.version` `1.1.0` -> `1.2.0`，agent team 残留进程清理增强）：
- 默认审计范围从 `node.exe` 扩展到 `node.exe`、`npx.exe`、Windows 命令处理程序、agent browser 浏览器进程和 agent browser CLI。
- 台账新增 `ProcessFamily`、`AgentBrowserEvidence`、`Summary.TargetProcessCount` 与 `Summary.ProcessNameCounts`。
- 浏览器进程缺少 agent browser / Playwright / profile / run / session / workspace 等归属证据时，默认保持 `audit-only`。
- `-Apply` 新增宽泛 include 拒绝规则，避免按进程名、通配 regex 或通用 agent 关键词批量清理。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.16.0`。

## [7.15.0] - 2026-07-22

### Added

- **install-mcp**（新技能，`metadata.version` `1.0.0`）：
- 新增面向 Codex、Claude Code、Cursor、WorkBuddy、ZCode、Qoder、Kiro 等 agent 的 MCP 配置清单入口。
- 覆盖 JSON 与 TOML 形态的 `mcpServers` 合并边界，要求保留未知字段和其他 server entries。
- 明确 dry-run、备份、解析失败停止写入，以及 WorkBuddy `NODE_OPTIONS` 隔离建议。
- Memorix full mode 的实际安装与校验继续调度 `use-memorix`。
- 第三方 MCP server entry 必须先确认 schema、`command`、`args`、`env` 与信任审批影响。
- **install-skills**（新技能，`metadata.version` `1.0.0`）：
- 新增面向 AI agent skills 目录的清单与调度入口。
- 已验证可执行目标以已安装 `sync-local-global-agents-skills` 的 `src/platforms.ts` 为运行时权威。
- `DEFAULT_PLATFORMS` 仍是可执行目标清单来源，文档表格只作为发布时快照。
- 找不到已安装同步技能或其 `src/platforms.ts` 时，不得继续宣称“已验证可执行目标”。
- 项目级 `.agents/skills`、`.claude/skills`、`.agent/skills` 只作为候选目录，需逐项目确认授权与目录语义。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.15.0`。

## [7.14.1] - 2026-07-13

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.14.1`。
- 本次 `common-tools` 技能树无内容变更；功能更新集中在 `dev-skills` 的 **init-release-base-relizy-and-bumpp** 技能。

## [7.14.0] - 2026-07-11

### Added

- **cleanup-agent-team-node-processes**（新技能，`metadata.version` `1.0.0`）：
- 新增 Windows / PowerShell 下 agent team 执行后的孤儿 `node.exe` 进程审计与清理流程。
- 默认使用 dry-run 输出 JSON 进程归属台账，避免按进程名或单一关键词批量清理。
- `-Apply` 必须同时提供 `-IncludePattern` 与 `-OutputPath`，确保真实清理前范围已收窄且证据可复核。
- `-Force` 只能配合 `-Apply` 使用，并作为普通停止失败后的第二道门。
- 监听 TCP 端口的 Node 进程默认阻断自动清理，避免误杀开发服务器或 MCP transport。

### Changed

- **cleanup-agent-team-node-processes**（`metadata.version` `1.0.0` -> `1.1.0`，规则补强）：
- 新增资源来源先诊断规则，要求区分 VSCode、搜索、TS Server、文件监听、AI 索引器、Defender、构建产物和缓存目录，避免把非孤儿 Node 问题误判为清理任务。
- 新增 agent run 归属证据要求，覆盖 runId、sessionId、父 agent、任务、checkpoint、日志、trace、失败重试、人工确认、端口、PPID 和命令行。
- 新增长期服务保护清单，默认保护 MCP gateway、工具市场、记忆服务、监控、定时任务、queue worker、SSE / chat session、RAG / vector 服务、IDE / 编辑器扩展宿主和明确保留的开发服务器。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.14.0`。

## [7.13.0] - 2026-07-11

### Added

- **use-pnpm**（新技能，`metadata.version` `0.1.0`）：
- 新增 pnpm 包管理、workspace 命令和 npm/npx/yarn 到 pnpm 的替换场景。
- 覆盖 Windows/PowerShell 下 `ERR_PNPM_UNEXPECTED_VIRTUAL_STORE`、Corepack 管理 pnpm 与 NVM Desktop 切换 Node 后的路径错位排障。
- 明确区分 `PNPM_HOME`、`pnpm root -g`、`pnpm bin -g`、`store-dir` 与 `virtual-store-dir`，避免全局区和虚拟 store 混淆。
- 新增全局依赖树恢复、workspace 依赖安装边界、验证清单与未来 `references/` / `scripts/` 扩展策略。

### Changed

- **do-long-task**（`metadata.version` `1.3.1` -> `1.3.2`，OpenSpec 长任务纪律加固）：
- `description` 改为中文在前、英文保留的双语触发说明。
- 执行纪律新增项目级 OpenSpec skills 发现和读取规则，确保项目规则优先于外部分发 skill 默认规则。
- 明确 `proposal.md`、`design.md`、`tasks.md`、`specs/*/spec.md`、`agent-progress.md`、`agent-findings.md` 不得移动、重命名或日期化。
- 过程报告、进度文档、调研文档和验证证据必须写入 `tasks.md` 或项目 OpenSpec 规范定义的 `YYYY-MM-DD-*.md` 子目录。
- `agent-progress.md` / `agent-findings.md` 收敛为摘要、checkpoint、核心痛点、待办和证据索引，避免承载超长执行流水。
- `/goal` 提示词模板同步补齐项目级 OpenSpec skill、固定工件保护、文档落点和摘要索引纪律。
- `evals/evals.json` 新增过程文档落点、固定产物保护、根目录散乱 markdown 与超长流水的触发测试场景。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.13.0`。

## [7.12.0] - 2026-07-10

### Added

- **init-ai-md**（`metadata.version` `0.20.0` -> `0.21.0`，superpower 个人偏好模板增强）：
- `templates/10.使用superpower技能的个人偏好.md` 新增「superpower 产物不要擅自标记完成」偏好。
- `templates/10.使用superpower技能的个人偏好.md` 新增「superpower 流程不要擅自 git commit」偏好。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.12.0`。

## [7.11.0] - 2026-07-10

### Changed

- **init-vscode**（`metadata.version` `0.3.0` -> `0.4.0`，大型 monorepo 性能默认值）：
- 触发条件新增 VSCode 启动慢、大仓库性能、文件监听降噪、搜索索引优化与 tsserver 高占用场景。
- 工作区配置合并新增 `files.exclude`、`files.watcherExclude`、`search.exclude` 三层排除规则同步要求。
- `templates/settings.json` 补齐依赖、构建产物、缓存、日志、测试报告和 sourcemap 等常见高噪音目录。
- `search.indexing.maxFileSize` 默认收敛为 `1048576`，避免大文件进入搜索索引。
- TypeScript Server 默认补齐 `maxTsServerMemory`、`disableAutomaticTypeAcquisition`、`watchOptions` 与项目内 `typescript.tsdk`。
- 新增高风险项目加固建议，覆盖 AI 扩展索引、Windows Defender、根 `tsconfig.json` 范围和开发期路径污染边界。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.11.0`。

## [7.10.0] - 2026-07-06

### Added

- **use-memorix**（`metadata.version` `2.3.0` -> `2.4.0`，新增 ZCode 项目级 hooks 模板）：
- 新增 `templates/zcode.config.json`，可用于项目根目录 `.zcode/config.json` 或 `zcode.json`。
- ZCode lifecycle 模板只保留 `SessionStart`、`UserPromptSubmit`、`Stop`，避免加入不支持的 `PreCompact`。
- ZCode 配置文档明确使用 `hooks.enabled: true`、`hooks.timeoutMs` 与 `hooks.events` 结构。

### Changed

- **use-memorix** 在 hooks 快速参考与 `references/hooks-reference.md` 中补充 ZCode 事件、模板格式与合并策略。
- **use-memorix** 将 WorkBuddy 项目级 hooks 目标和模板标注为实验性、待运行时验证。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.10.0`。

## [7.9.1] - 2026-07-06

### Added

- **use-memorix**（`metadata.version` `2.1.0` -> `2.3.0`，补强参考文档分层）：
- 新增 `references/hooks-reference.md`，承接 hooks 作用域、噪音事件、生命周期事件、模板格式与合并策略细节。
- 新增 `references/workbuddy-mcp-notes.md`，记录 WorkBuddy MCP 连接、信任审批、`NODE_OPTIONS`、Node ABI 与日志检查规则。
- 新增 `references/memorix-setup-notes.md`，说明 `memorix setup` / 插件升级后的全局配置影响与重新精简策略。

### Changed

- **use-memorix** 主技能正文新增 `Reference Routing`，按 hooks 噪音、WorkBuddy MCP、setup / 升级三类场景按需加载参考文件。
- **use-memorix** 主技能正文继续保持分发视角，只使用技能安装目录内相对路径，避免把开发期报告、测试路径或仓库源码路径写入用户分发文档。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.9.1`。

### Fixed

- **use-memorix** 修正 Windows PowerShell 兜底脚本在 PowerShell 5.1 下的 UTF-8 注释解析风险。
- `fallback/install-mcp.ps1` 的帮助文本与注释改为 ASCII，并修正 here-string 与 hashtable 写法以提升解析兼容性。

## [7.9.0] - 2026-07-04

### Added

- **use-memorix**（`metadata.version` `2.0.0` -> `2.1.0`，新增 MCP 配置维护能力）：
- 新增「Memorix MCP 配置维护」章节，覆盖 7 个 AI agent 平台（Claude Code、Cursor、Codex、WorkBuddy、ZCode、Qoder、Kiro）。
- 新增 `src/platforms.ts`：MCP 平台注册表，定义各 agent 的配置文件路径与格式（JSON / TOML）。
- 新增 `src/install-mcp.ts`：核心 MCP 安装逻辑，支持 JSON 和 TOML 双格式，零外部依赖。
- 新增 `scripts/install-mcp.ts`：CLI 入口，支持 `--dry-run` 预览模式与 `--config` 自定义配置文件。
- 新增 `fallback/install-mcp.ps1`：Windows PowerShell 兜底脚本。
- 新增 `fallback/install-mcp.sh`：Bash 兜底脚本（macOS / Linux / WSL）。
- 执行行为：配置文件不存在则创建，存在但非 full 模式则更新，已是 full 模式则跳过，保留其他 server 配置不删除。
- 目标启动参数统一收敛为 `memorix serve --mode full`，确保暴露完整 26 个工具集（含 `memorix_promote` 等高级工具）。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.9.0`。

## [7.8.0] - 2026-07-02

### Added

- **sync-local-global-agents-skills**（新技能，`metadata.version` `0.1.0`）：
- 将本机全局 agent skills（`~/.agents/skills`）作为唯一数据源，批量同步到多个本地 agent 平台。
- 已内置 WorkBuddy、QoderWork、Kimi Work 三个平台目标目录，注册表硬编码于 `src/platforms.ts`。
- 提供 TypeScript 主脚本 `scripts/sync.ts`（推荐通过 `tsx` 运行）与 PowerShell / Bash 兜底脚本。
- 采用目录级符号链接分发：Windows 优先原生目录软链接，权限不足时自动 fallback 到 junction。
- 支持 `--dry-run` 预览、`--source` 自定义源目录、`--no-backup` 关闭备份。
- 重复执行幂等；遇到真实目录自动备份为 `skills.bak.<timestamp>-<uuid>`；遇到错误链接直接替换。
- 在 monorepo `tests/sync-local-global-agents-skills/` 下提供 vitest 单元测试，覆盖创建、幂等、备份、错误链接、dry-run、源目录缺失等场景。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.8.0`。

## [7.7.0] - 2026-07-02

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.7.0`。
- 本次 `common-tools` 技能树无内容变更；功能更新集中在 `dev-skills` 的 **use-vercel-deploy-in-monorepo** 新技能。

## [7.6.0] - 2026-07-02

### Added

- **use-memorix**（`metadata.version` `1.2.0` -> `2.0.0`，重大升级）：
- 新增全局级 hooks 模板体系，覆盖 `templates-global/` 目录下 4 个全局模板文件。
- `templates-global/claude.hooks.json`：结构 A，保留 SessionStart / UserPromptSubmit / PreCompact / Stop，移除 PostToolUse。
- `templates-global/codex.hooks.json`：结构 A，保留 SessionStart / UserPromptSubmit / Stop，带 `--agent codex` 参数。
- `templates-global/cursor.hooks.json`：结构 B，保留 sessionStart / beforeSubmitPrompt / preCompact / stop，移除 afterFileEdit / beforeShellExecution / afterMCPExecution。
- `templates-global/antigravity.hooks.json`：结构 C，顶层 `"memorix"` key，保留 PreInvocation / PostInvocation / Stop，移除 PreToolUse / PostToolUse。
- 新增项目级 `templates/antigravity.hooks.json`，目标路径 `.agents/hooks.json`。
- 新增 Codex 和 Antigravity 两个 Agent 的项目级与全局级覆盖，补齐原有 8 个缺口。
- 新增「作用域」章节：定义项目级 / 全局级双模式，通过 `--global` 参数切换，明确双作用域执行模型。
- 新增「与 memorix setup 的配合」章节：推荐先 `memorix setup --global` 再 `use-memorix --global` 的协作工作流。
- 新增「升级覆盖风险」章节：说明 Claude 缓存路径含版本号、memorix 升级后需重新精简。
- 扩展触发场景：新增 `memorix setup 后处理`、`全局 memorix hooks`、`memorix 噪音全局`、`setup 完以后精简`、`升级后重新精简` 5 个关键词。
- 扩展自检清单：新增全局级 4 项检查（Claude / Codex / Cursor / Antigravity 全局无噪音 hooks）。

### Changed

- **use-memorix** SKILL.md 文档结构重组：
- 将「配置模板」拆分为「项目级模板」和「全局级模板」两个子章节。
- 执行流程从 4 步扩展为 8 步（步骤 0 作用域判断 + 全局模式 1-4 步 + 项目模式 5-8 步），项目模式标注「现有逻辑，不变」。
- 生命周期 hooks 表格从 5 列扩展为 7 列（新增 Codex / Antigravity）。
- 模板格式说明重新归类为结构 A（Claude Code / Codex）、结构 A+（WorkBuddy）、结构 B（Cursor）、结构 C（Antigravity）。
- 原有 5 个项目级模板文件缩进从 TAB 统一为 2 空格，与 SKILL.md 规范一致。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.6.0`。

## [7.5.0] - 2026-07-02

### Changed

- **init-vscode**（`metadata.version` `0.2.1` -> `0.3.0`）：
- 新增「2.5 配置检查」步骤：在合并模板前扫描现有 `.vscode/settings.json` 中的过时配置。
- 参照 `init-ai-md` 的迁移检测机制，对问题配置分类标记（`[需移除 markdown]`、`[需收敛为 LF]`）并提示用户。
- 将 `vue.server.includeLanguages` 纳入策略键例外，要求必须收敛为 `["vue"]`。

### Fixed

- **init-vscode**：
- `templates/settings.json` 中 `vue.server.includeLanguages` 从 `["vue", "markdown"]` 收敛为 `["vue"]`，避免 Vue 语言服务器错误处理 Markdown 文件。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.5.0`。

## [7.4.0] - 2026-07-02

### Changed

- **init-ai-md**（`metadata.version` `0.19.1` -> `0.20.0`，破坏性变更）：
- 项目技能路径从 `.claude/skills/` 迁移至 `.agents/skills/`，所有路径引用全局替换。
- 步骤 5 新增「检测旧格式遗留」子步骤：检测 `.claude/skills/` 残留并标记 `[旧格式可迁移]`。
- 步骤 5 新增「情况 D」：完整的旧格式迁移流程（创建 `.agents/`、移动文件、删除旧目录）。
- 步骤 6 新增回退检查：`.agents/skills/` 不存在时回退检查 `.claude/skills/` 并提示用户先执行迁移。
- 模板文件 `templates/08.本项目的技能表.md` 与 `templates/record-bug-fix-memory/SKILL.md` 同步替换。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.4.0`。
- **git-commit**（`metadata.version` `0.4.0` -> `0.5.0`）：
- 「分门别类拆分提交规范」新增「文件移动（rename）检测」子章节。
- 文件移动视为最高优先级拆分约束，高于 type/模块/文件类型维度。
- 强制检测流程：`git status --short` 中 `D` 行与 `??` 行 basename 交叉比对，命中则合并为单一 rename 提交。
- 明确识别 signal：`git diff --cached` 大量纯删除 + `git status` 同名 `??` 行 → 必然是文件移动。

## [7.1.1] - 2026-06-30

### Fixed

- **init-prettier-git-hooks**（`metadata.version` `1.1.3` -> `1.1.4`）：
- `templates/lint-staged.config.js` 中 prettier 命令增加 `--no-parallel`，避免 Prettier 3.6+ experimental-cli 的并行 worker pool 在 lint-staged / pre-commit 场景中因 worker 崩溃抛出 `WorkTankWorkerError`。
- `SKILL.md` 同步补充 `--no-parallel` 的原理说明与使用边界：提交钩子优先稳定性，全量 `format` 脚本可保留并行。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.1.1`。

## [7.1.0] - 2026-06-30

### Changed

- **pr-ruancat-repo**（`metadata.version` `0.4.0` -> `1.0.0`，重大架构重构）：
- 新增**脚本自动化模式**：AI 生成自包含 `batch-pr.ts` 脚本，用户本地执行替代 AI 逐仓库调用，节省约 80–90% token 消耗。
- 新增**阶段 2β 范围探索**：扫描仓库文件结构、计数、识别特殊模式，产出 `scopeAnalysis` JSON。
- 新增**阶段 2γ 设计规格生成**：产出 `spec.md` 完整设计文档，含替换策略、风险表、验收清单。
- 新增 **inline 转换引擎**：`pr-transform.json` 定义搜索替换规则（glob + regex），脚本内建自实现 glob 匹配器，零外部依赖。
- 新增 **per-repo 差异化**：`commit-message--<safe>.txt` / `pr-body--<safe>.md` / `changes/<safe>/` 覆盖统一文件。
- 新增 `--workdir` CLI 参数，默认 `process.cwd()`，工作目录 `batch-pr-<date>/` 强制规范。
- 新增阶段 3c 工作目录清理步骤。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.1.0`。

## [7.0.0] - 2026-06-30

### Changed

- **git-commit**（`metadata.version` `0.3.6` -> `0.4.0`，重大重构）：
- 步骤 6 的"暂不执行提交"导致 AI 只写文本不执行命令——改为明确"不要在此步骤结束流程"，强制闭环。
- Co-authored-by 在 WorkBuddy 环境静默跳过——改为必输检测日志（客户端/模型/结论），即使不追加也告知用户。
- emoji/type 获取改为远程 raw 优先 + 本地 `references/commit-types.ts` fallback，消除单点故障。
- 步骤 4 敏感信息检查增加"通过后直接继续"，减少不必要的停顿。
- 步骤 9 末尾增加"🛑 不要推送"约束，防御 AI 自动推送。
- 破坏性变更增加主动评估矩阵（6 维判断表格），从等待关键词改为每次提交前主动评估。

### Added

- **git-commit** 新增提交类型选择指南章节：
- 核心/辅助/特殊 3 级分类 + 边界判断流程 + 类型选择禁忌（18 个 type 的适用场景与边界说明）。
- skill 本地 `references/` 目录新增 7 个参考文件（提交拆分示例、暂存区说明、平台命令、黑名单、输入确认、破坏性示例、commit 类型数据），采用渐进式加载模式。
- 提交信息语言选择规则：默认中文，检查上游仓库使用英文时自动切换。

### Removed

- **git-commit** 移除"来源说明"（技能来源翻译信息，对执行无价值）。
- 主 SKILL.md 冗余段落：平台命令参考、优先处理暂存区、分门别类详细示例——均已外迁到 `references/`。
- 步骤 6 重复的 3 个"不得猜测/停止"警告合并为 1 个。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.0.0`。

## [6.14.0] - 2026-06-30

### Added

- **use-memorix**（`metadata.version` `1.0.0` -> `1.2.0`）：
- 新增 WorkBuddy agent 支持，基于 matcher 嵌套 + description 字段的 hooks 配置模板。
- 新增 `templates/workbuddy.hooks.json` 模板，覆盖 SessionStart、UserPromptSubmit、PreCompact、Stop 四个会话生命周期事件。

### Changed

- **use-memorix**（`metadata.version` `1.1.0` -> `1.2.0`）：
- 将所有内联 hooks 配置模板提取到 `templates/` 目录，SKILL.md 从 441 行缩减至 232 行（-47%）。
- **common-tools / dev-skills 对外分发 SKILL.md**（共 18 个文件）：
- YAML `description` 字段格式从单行/双引号统一为 `>-` folded block scalar 多行分段格式。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.14.0`。

## [6.12.0] - 2026-06-25

### Added

- **git-commit**（`metadata.version` `0.3.5` -> `0.3.6`）：
- 新增 MiniMax（`model@minimax.io`）和 MIMO（`mimo@xiaomi.com`）组织邮箱 Co-authored-by。
- 上述组织邮箱条目已标注「图标显示不确定」，待厂商提供官方 bot 账号后替换。
- 黑名单新增 `kimi-bot`（id:85515654），2021 年创建、0 个公开仓库，不在 `MoonshotAI` 组织。
- 黑名单新增 `Mimo-BOT`（id:68919994），2020 年创建、0 个公开仓库，不在 `XiaomiMiMo` 组织。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.12.0`。

## [6.11.0] - 2026-06-19

### Added

- **do-long-task**（`metadata.version` `1.1.0` -> `1.3.0`）：新增 Claude Code `/goal` 与 Codex `/goal` 提示词生成模式，可生成 1500 字以内的长任务执行提示词。
- **do-long-task**：明确生成提示词时不执行任务、不修改 OpenSpec 工件、不创建进度文件。
- **do-long-task**：补充缺少 OpenSpec change 路径时的占位模板策略，避免臆造 `tasks.md`。
- **do-long-task**：将 `AGENT_LONGTASK.md` 拆为入口路由，详细执行纪律下沉到 `references/`，保留核心规范并降低单次加载上下文。
- **do-long-task**：增强 `evals/evals.json`，覆盖明确 change、缺少路径、模板裁剪和自定义字数限制场景。

### Changed

- **do-long-task**（`metadata.version` `1.3.0` -> `1.3.1`）：修正 `/goal` 提示词生成模式的表述，明确同时适用于 Claude Code 与 Codex。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.11.0`。

## [6.10.0] - 2026-06-06

### Added

- **init-ai-md**（`metadata.version` `0.18.0` -> `0.19.0`）：新增 `10.使用superpower技能的个人偏好.md` AI 记忆模板。
- **init-ai-md**：新增 superpower Markdown 产物中文化偏好，要求 `docs\superpowers\specs` 与 `docs\superpowers\plans` 使用简体中文。
- **init-ai-md**：新增 `executing-plans` 分支执行偏好，默认不使用 git worktree。
- **init-ai-md**：明确当前在 `dev` 分支时直接开发，当前在 `main` 分支时优先检查并切换到 `dev`。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.10.0`。

## [6.9.0] - 2026-05-25

### Added

- **init-ai-md**（`metadata.version` `0.17.0` -> `0.18.0`）：新增 `09.Karpathy Guidelines.md` AI 记忆模板。
- **init-ai-md**：新增「编码前思考、简洁优先、精准修改与目标驱动执行」记忆项。
- **init-ai-md**：模板内容整合 Karpathy 编码行为准则，覆盖错误假设、过度工程、无关改动和验证不足等常见 LLM 编码问题。
- **init-ai-md**：新增面向 AI agent 的实践补充，强调显式假设、最小必要改动、逐步验证、保护用户改动和完成前 diff 自检。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.9.0`。

## [6.8.0] - 2026-05-24

### Changed

- **do-long-task**（`metadata.version` `1.0.0` -> `1.1.0`）：新增 OpenSpec 协作声明。
- **do-long-task**：执行 `openspec/changes/<change>` 时，以 OpenSpec 工件链和 `tasks.md` 为唯一任务源。
- **do-long-task**：新增动态任务补全纪律，发现遗漏任务先补写 `tasks.md`，再继续执行。
- **do-long-task**：新增子代理协作规则，子代理只提出补全候选，主代理负责去重、合并、排序和验证。
- **do-long-task**：增强 `evals/evals.json`，覆盖动态补全、重复候选合并、上下文恢复和子代理候选边界。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.8.0`。

## [6.7.0] - 2026-05-20

### Changed

- **pr-ruancat-repo**（`metadata.version` `0.3.5` -> `0.4.0`）：
- 新增仓库复杂度评估流程，要求在选择 PR 手段前先判断 `low` / `medium` / `high`。
- 新增本地仓库路径收集要求，优先使用用户已克隆的 GitHub 仓库提升规模识别和批量修改效率。
- 新增 `remote-api` / `local-git` / `hybrid` 三种执行模式，并将本地 Bash 循环 + GitHub API/MCP 设为批量跨仓库 PR 的默认推荐策略。
- 新增线性合并策略，GitHub PR 页面优先 rebase，本地合并优先 `git merge --ff-only`。
- 新增 PR 合并后的远程来源分支与本地来源分支清理要求。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.7.0`。

## [6.6.0] - 2026-05-19

### Added

- **do-long-task**（`metadata.version` `1.0.0`）：新增长任务可恢复执行纪律技能，面向 OpenSpec 长任务、上下文恢复、测试失败重试和文件化 checkpoint 推进。
- **do-long-task**：新增 `AGENT_LONGTASK.md`，沉淀唯一任务源、进度日志、失败记忆、验证后完成和中断恢复等长任务执行规范。
- **do-long-task**：新增 `evals/evals.json`，覆盖 OpenSpec 断点续跑、连续验证失败处理和短任务不触发三类触发边界。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.6.0`。

## [6.5.0] - 2026-05-14

### Changed

- **record-bug-fix-memory 模板**（`template-version` 新增，值为 `2.0.0`，重大架构升级）：
  - 从旧版单层架构升级为**双层存储架构**：SKILL.md 只放流程指导 + 摘要索引，详细案例拆为独立 `YYYY-MM-DD-{slug}.md` 文件。
  - 新增 `metadata.template-version: "2.0.0"` 字段，支持版本检测与升级判断。
  - 所有章节添加编号前缀（`## 1. 概述` → `## 14. 本仓库落点覆盖`），提升可引用性。
  - 新增「存储架构」章节（§2），含目录结构、案例文件命名规范、必填结构、摘要索引格式。
  - 新增「案例索引」章节（§13），初始为空，随项目积累补充。
  - 新增「本仓库落点覆盖」章节（§14），明确默认落点为技能目录。
  - 重写「写到哪里」章节（§5），改为四级优先级：独立案例 > 摘要索引 > Memorix > 根级 AI 记忆。
  - 重写「记录流程」章节（§6），新增 Memorix 工具可用性核对步骤。
  - 移除旧版「记录什么」「记忆模板」「仓库级经验库」章节，功能由双层架构替代。
  - 「常见错误」新增两条：Memorix 可用性假设、事故正文误写入 SKILL.md。
- **init-ai-md**（`metadata.version` `0.16.0` -> `0.17.0`）：
  - 步骤 5 标题从「初始化本地技能」改为「初始化或升级本地技能」，支持升级流程。
  - 新增旧版检测逻辑：读取 `template-version` 字段，区分 `[可部署]`、`[需升级]`、`[需升级 + 需拆分]`、`[已是最新]` 四种状态。
  - 新增「情况 B：升级骨架」和「情况 C：升级 + 拆分」两种升级路径。
  - 步骤 6 新增 `record-bug-fix-memory` 技能表条目的特殊格式要求（双层存储架构说明）。
  - 「内置技能部署详细说明」章节全面重写，补充双层架构描述、部署注意事项、技能表条目要求。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.5.0`。

## [6.4.1] - 2026-05-13

### Changed

- **pr-ruancat-repo**（`metadata.version` `0.3.4` -> `0.3.5`）：
- `references/target-repos.md` 新增私有仓库 `ruan-cat/hzx10`，优先级排在 `ruan-cat/stars-list` 之后。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.4.1`。

## [6.4.0] - 2026-05-11

### Added

- **use-memorix**（`metadata.version` `1.0.0`）：新增 Memorix hooks 精简配置技能。
- 移除高频噪音触发器（`PostToolUse`、`PreToolUse`、`afterFileEdit` 等），仅保留会话生命周期事件。
- 支持 Claude Code、Cursor、Windsurf、Gemini CLI、Kiro 等多种 AI IDE 的 hooks 配置文件。
- 提供完整的配置模板和自检清单。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.4.0`。

## [6.3.2] - 2026-04-21

### Changed

- **init-vscode**（`metadata.version` `0.2.0` -> `0.2.1`）：修复 `templates/extensions.json` 顶部块注释隐患，改用 JSONC 行注释保留说明、分组和扩展用途注释。
- **init-vscode**：本仓库 `.vscode/settings.json` 将模板文件显式关联为 `jsonc`，不再把模板降级为纯文本。
- **init-vscode**：补充 `.vscode/extensions.json` / `.vscode/settings.json` 的 JSONC 识别、Prettier `parser: "jsonc"` 精确 override 判断与验证命令。
- **init-prettier-git-hooks**（`metadata.version` `1.1.2` -> `1.1.3`）：新增带注释 `.json` 配置文件的 JSONC override 检查流程。
- **init-prettier-git-hooks**：在 `templates/prettier.config.mjs` 预留精确文件匹配示例，明确禁止把 `**/*.json` 全部改成 JSONC。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.3.2`。

## [6.3.1] - 2026-04-21

### Changed

- 版本号与根级 marketplace、`common-tools` / `dev-skills` 双平台 `plugin.json` 同步至 `6.3.1`。
- 本次 `common-tools` 技能树无内容变更；功能更新集中在 `dev-skills` 的 **init-release-base-relizy-and-bumpp**。

## [6.3.0] - 2026-04-21

### Added

- **add-favicon**（`metadata.version` `1.0.0`）：新增文档站 favicon 设计与配置技能，沉淀 Iconify-first、Lucide 风格、透明背景、本地 SVG、显式 `head` 配置和 VitePress public 目录确认流程。
- **add-favicon**：附带 `evals/evals.json`，覆盖批量 VitePress 站点、public 目录确认和去除深色背景块三类高频提示。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.3.0`。

## [6.2.0] - 2026-04-19

### Changed

- **release-ai-plugins**（`metadata.version` `0.15.1` → `0.16.0`）：从仓库局部 skill 源目录剪切迁移到 `ai-plugins/common-tools/skills/release-ai-plugins/`，将 `common-tools` 设为唯一真实来源。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.2.0`。

## [6.1.0] - 2026-04-19

### Changed

- **git-commit**（`metadata.version` `0.3.4` → `0.3.5`）：补充“规则来源优先级”，明确用户要求、本地 commit / commitlint 规则、远程 raw `commit-types.ts` 与模板 reference 的覆盖关系。
- **git-commit**：将 emoji / type 解析加硬为读取远程 raw 全文后定位，并要求复述 `selected type`、`resolved emoji` 与命中的原始片段；抓取失败或定位不可靠时直接阻塞提交流程。
- **git-commit**：在正式 `git commit` 前新增本地 `commitlint` 预校验、最小有效校验矩阵，以及提交后 `git log -1 --format=%B` / `git status --short --branch` 复核要求。
- **git-commit**：收紧 Co-authored-by 为客户端 / 模型逐项 allowlist 判定，补充 PowerShell / POSIX 命令参考，并将 `references/commit-message-template.md` 收口为模板而非 emoji 真值来源。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.1.0`。

## [6.0.0] - 2026-04-17

### Changed

- 版本号与根级 marketplace、`common-tools` / `dev-skills` 双平台 `plugin.json` 统一同步至 `6.0.0`。
- 本次 `common-tools` 技能树无内容变更；重大破坏性变更集中在 `dev-skills` 的 **init-release-base-relizy-and-bumpp**（`metadata.version` `2.0.0` → `3.0.0`）。

## [5.1.0] - 2026-04-15

### Changed

- **use-other-model**（`metadata.version` `0.3.0` -> `0.4.0`）：将方案 B 加硬为无人值守编码代理流程，默认命令收敛为 `claude -p`、`--permission-mode bypassPermissions`、`--tools default`、`--output-format json` 与 `--append-system-prompt`，并要求主代理在子会话完成后重新复核 `diff`、关键命令与前端验收结果。
- **use-other-model**：新增 `references/claude-code-launch-templates.md`、`references/context-packet-template.md`、`references/frontend-browser-verification-template.md`、`references/failure-routing.md`，把启动模板、任务封包、浏览器验收和失败分流拆成独立文档。
- **use-other-model**：回补 `method-b-independent-session.md`、`references/README.md`、`code-templates.md` 与 `case-study-git-commits.md` 中仍有信息密度的图例、导航、模板骨架和实践说明，避免说明层被过度压缩。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一同步至 `5.1.0`。

## [5.0.0] - 2026-04-15

### Changed

- 版本号与 marketplace 主版本同步至 `5.0.0`（本次 `common-tools` 技能树无内容变更；`dev-skills` 中 **init-release-base-relizy-and-bumpp** 的重大调整与 `metadata.version` `2.0.0` 升级见该插件 CHANGELOG）。

## [4.3.0] - 2026-04-15

### Changed

- 版本号与 marketplace 主版本同步至 `4.3.0`（本次 `common-tools` 技能树无内容变更；`dev-skills` 中 **init-release-base-relizy-and-bumpp** 的 `release.yaml` 模板增强见该插件 CHANGELOG）。

## [4.2.1] - 2026-04-10

### Changed

- **clone-ruancat-repo**（`metadata.version` `0.2.0` → `0.2.1`）：`references/clone-commands.md` 增加 `ruan-cat/eams-component-lib` 浅克隆命令（`--depth=1 --no-single-branch`）。
- **pr-ruancat-repo**（`metadata.version` `0.3.3` → `0.3.4`）：`references/target-repos.md` 默认批量 PR 清单新增 `ruan-cat/resume`，补登记 `ruan-cat/eams-component-lib`，并将优先级序号重排为连续 1–17；同步将 `common-tools` 双平台 `plugin.json` 与 marketplace 对齐至 **4.2.1**（修复此前 manifest 滞留在 `4.1.0` 的版本漂移）。

## [4.1.0] - 2026-04-02

### Added

- **clone-ruancat-repo**（`metadata.version` `0.2.0`）：新增「按固定清单克隆 ruan-cat 常用仓库」技能；克隆命令以 `references/clone-commands.md` 为唯一来源，支持浅克隆与 `--no-single-branch` 等参数组合，并说明与 **get-git-branch** 的衔接。技能目录与 YAML `name` 统一为 `clone-ruancat-repo`（若仍引用旧路径 `clone-ruan-cat-repo` 需迁移）。

### Changed

- **pr-ruancat-repo**（`metadata.version` `0.3.2` → `0.3.3`）：默认批量 PR 仓库清单更新：`references/target-repos.md` 将第 8 项调整为 `ruan-cat/08mes`，补登记 `ruan-cat/dfsw-assets-admin`，并将「优先级序号」列重排为连续 1–15。

## [4.0.1] - 2026-03-30

### Added

- **init-prettier-git-hooks**（`metadata.version` `1.1.1` → `1.1.2`）：`templates/simple-git-hooks.mjs` 增加可选、默认注释掉的 `post-commit` 钩子模板，使用 `git diff -z` 与 `xargs -0` 在 Windows / macOS / Linux 上把本次提交涉及的文件从 index（LF）写回工作区，用于缓解 AI 编辑器在 Windows 写入 CRLF 后的「幽灵 git modified」；附完整启用说明与已知限制（git ≥ 2.23、混合暂存/未暂存场景等）。

## [4.0.0] - 2026-03-29

### Changed

- **hooks.json**：两条 hook 命令格式由直接执行 `.sh` 路径改为 `bash "..."` 显式调用 bash 解释器。原格式 `"${CLAUDE_PLUGIN_ROOT}/scripts/xxx.sh"` 在 Windows 上会触发操作系统文件关联机制，导致每次 hook 触发时 Cursor 自动打开 `.sh` 文件；新格式 `bash "${CLAUDE_PLUGIN_ROOT}/scripts/xxx.sh"` 强制指定解释器，彻底解决 Windows 下 Cursor 反复打开脚本文件的问题。

- **`user-prompt-logger.sh`**：重写错误处理与 JSON 响应保障机制，与 `task-complete-notifier.sh` 保持一致：
  1. 移除 `set -euo pipefail`，改为容错模式，避免中间步骤失败时脚本提前退出、无法输出 JSON 响应。
  2. 新增 `trap EXIT` 兜底机制，确保无论脚本是否正常执行完毕都能输出 `{}` 响应，符合 Claude Code hooks 官方规范要求所有钩子必须返回标准 JSON。
  3. `HOOK_DATA=$(cat)` 补充防护改为 `$(cat 2>/dev/null || echo "")`，与 `task-complete-notifier.sh` 一致。
  4. `session_id` 与 `transcript_path` 的提取从 `node -e` 改为 `grep -oP`，消除两次 Node 进程启动开销，在 3 秒超时限制内更从容。
  5. `prompt` 字段的管道输入从 `echo "$HOOK_DATA"` 改为 `printf '%s\n' "$HOOK_DATA"`，避免 prompt 内容以 `-e`/`-n` 开头时被 echo 误解释为 flag。

## [3.2.2] - 2026-03-29

### Changed

- **pr-ruancat-repo**（`metadata.version` `0.3.1` → `0.3.2`）：`references/target-repos.md` 默认批量 PR 列表将 `nwt-q/001-Smart-Community` 替换为 `ruan-cat/11comm-app`（序号 4 不变）。

## [3.2.1] - 2026-03-28

### Changed

- **init-prettier-git-hooks**（`metadata.version` `1.1.0` → `1.1.1`）：§4 行尾归一化补充「只改 `.gitattributes` 不重算索引仍会幽灵脏」的根因、须单独提交 `git add --renormalize .`、多分支各自处理；交叉引用 [阮喵喵笔记 #025 — `.gitattributes` 与 renormalize](https://notes.ruan-cat.com/bug/025-gitattributes-must-use-renormalize/)。

## [3.2.0] - 2026-03-25

### Changed

- 版本号与 marketplace 主版本同步至 `3.2.0`（本次 `common-tools` 技能树无内容变更，与 `dev-skills` 发版保持一致）。

## [3.1.0] - 2026-03-25

### Changed

- **init-prettier-git-hooks**（`metadata.version` `1.0.0` → `1.1.0`）：从“初始化模板”升级为“依赖检查 + 合并现有配置 + 收敛 LF 行尾策略 + git 归一化”的技能；新增 `templates/.gitattributes` 与 `templates/.editorconfig`，明确要求将全局文本规则收敛为 `* text=auto eol=lf`、将 `[*]` 区块的 `end_of_line` 收敛为 `lf`，并把 `git add --renormalize .` 纳入必做链路。
- **init-vscode**（`metadata.version` `0.1.0` → `0.2.0`）：把 `.vscode/settings.json` 中的 `files.eol` 提升为必须覆盖的策略键，模板新增 `"files.eol": "\n"`，技能正文明确该键不再遵循普通简单值的“用户优先”逻辑。

## [3.0.0] - 2026-03-25

### Breaking Changes

- **init-prettier-git-hooks**（`metadata.version` `0.14.0` → `1.0.0`）：模板 `templates/prettier.config.mjs` 将 **`endOfLine` 由 `"auto"` 改为 `"lf"`**。在 Windows 上，通过本技能初始化或覆盖 Prettier 配置后，保存/格式化会**统一写成 LF**，与保留 CRLF 的旧行为不兼容；若项目仍依赖 CRLF，需在生成后自行改回或配合 `.gitattributes` / EditorConfig 策略评估后再升级。

## [2.16.1] - 2026-03-24

### Changed

- 版本号与 marketplace 主版本同步至 2.16.1（本次无 `common-tools` 功能变更）。

## [2.16.0] - 2026-03-24

### Changed

- 版本号与 marketplace 主版本同步至 2.16.0（本次无 `common-tools` 功能变更）。

## [2.15.1] - 2026-03-23

### Changed

- **pr-ruancat-repo**（`metadata.version` `0.3.0` → `0.3.1`）：精简 `references/target-repos.md` 仓库表，移除与 `SKILL.md`「阶段 3」全局分支探测重复的「默认目标分支优先级」列；文首说明目标分支不按仓库配置；维护约定与「给自动化助手」指引同步调整。

## [2.15.0] - 2026-03-22

### Added

- **新增技能**: `pr-ruancat-repo`（`metadata.version` `0.3.0`）— 面向多仓库批量 PR 的工作流技能；仓库清单与汇总模板拆分为 `references/target-repos.md`、`references/workflow-and-template.md`；统一内容生成需先通过 `git-commit` 技能协助产出 `commitMessage`。

## [2.14.0] - 2026-03-22

### Changed

- 版本号与 marketplace 主版本同步至 2.14.0（本次无 common-tools 功能变更）。

## [2.12.1] - 2026-03-16

### Added

- **📝 技能增强**: `init-ai-md` - 新增技能表管理和内置技能部署能力 （v0.15.0 → v0.16.0）
  - **技能表管理**：新增步骤 6「生成/更新本项目的技能表」，自动扫描项目 `.claude/skills/` 目录下的所有技能，在 CLAUDE.md 中创建并维护「本项目的技能表」章节，确保 agent 读取 CLAUDE.md 时能快速了解可用技能清单
  - **内置技能初始化**：新增步骤 5「初始化本地技能」，支持将 `record-bug-fix-memory` 内置技能模板部署到项目的 `.agents/skills/record-bug-fix-memory/` 目录中，通过交互式询问用户确认后执行部署
  - **新增模板文件** `08.本项目的技能表.md`：技能表章节模板，定义技能条目的标准格式（名称、路径、用途、触发时机、参考作用、约束）
  - **新增内置技能模板** `record-bug-fix-memory/SKILL.md`：从两个实际项目（01s-11comm、eams-frontend-monorepo）中提取通用化的 bug 修复记忆技能模板，去除项目特有事故记录，保留框架结构供新项目逐步积累
  - **新增文档章节**：技能表管理详细说明、内置技能部署详细说明、内置技能模板规范、场景 4/5 执行示例
  - **执行流程调整**：原步骤 5（同步其他 AI 记忆文件）改为步骤 7，新插入步骤 5（初始化本地技能）和步骤 6（生成/更新技能表）

## [2.12.0] - 2026-03-10

### Added

- **🎉 新增技能**: `init-vscode` - VSCode 配置初始化技能 （v0.1.0）
  - **核心功能**：初始化或更新项目的 VSCode 配置文件（.vscode/extensions.json 和 .vscode/settings.json）
  - **智能合并策略**：数组去重合并，对象深度合并，用户配置优先
  - **项目支持**：适用于 monorepo 和单体项目
  - **可选插件配置**：
    - git-graph - 自定义分支筛选模式
    - cursor - 将 .cursorignore 识别为 ignore 文件类型
    - i18n-ally - 国际化工具配置（智能识别项目 i18n 路径）
  - **触发场景**：明确提及 VSCode 配置、项目初始化、开发环境设置
  - **工作流程**：确认目录 → 处理 extensions.json → 处理 settings.json → 可选插件配置 → 验证反馈

## [2.11.0] - 2026-03-10

### Changed

- **✨ 技能增强**: `init-claude-code-statusline` - 优化状态栏路径显示 （v0.14.1 → v0.15.0）
  - **核心功能**：添加路径缩短显示，仅显示最后 2 级目录
  - **跨平台支持**：统一处理 Unix 路径（`/`）和 Windows 路径（`\`）
  - **显示格式**：超过 2 级目录时显示为 `📁 .../parent/current`
  - **实现细节**：使用 `awk` 提取路径，确保在各种 shell 环境下的可靠性
  - **用户体验**：避免状态栏显示过长路径，提升可读性

## [2.10.1] - 2026-03-09

### Fixed

- **🐞 技能修复**: `git-commit` - 添加 Claude Code 官方邮箱到 Co-authored-by 对照表 （v0.3.3 → v0.3.4）
  - **核心变更**：将 `Co-authored-by: Claude <noreply@anthropic.com>` 添加到已验证账号表
  - **来源验证**：通过 Claude Code 官方文档（https://code.claude.com/docs/en/settings）确认
  - **文档更新**：
    - 从"无官方账号"列表中移除 Claude Code
    - 在黑名单中添加说明，明确 `anthropics-claude` 是假冒账号，应使用官方邮箱
  - **影响范围**：使用 Claude Code 的用户现在可以正确添加 Co-authored-by 信息

## [2.10.0] - 2026-03-09

### Added

- **✨ 新增技能**: `get-git-branch` (v0.1.0) - 诊断并修复 Git 仓库无法看到所有远程分支的问题
  - **核心功能**：将受限的 fetch refspec（`--single-branch` 或 `--depth=1` 导致）恢复为通配符模式，使 `git fetch` 能拉取全部远程分支
  - **诊断流程**：自动检测 `remote.origin.fetch` 配置，对比本地与远程分支差异，定位问题根因
  - **修复方案**：修改 fetch refspec 为 `+refs/heads/*:refs/remotes/origin/*`，并执行 `git fetch --all` 补全分支引用
  - **可选深度补全**：支持 `git fetch --unshallow` 补全浅克隆的完整提交历史
  - **触发关键词**：看不到远程分支、分支不全、只有 master/main、fetch 所有分支、shallow clone 补全分支、remote 分支丢失等

## [2.9.5] - 2026-03-07

### Fixed

- **🐞 技能修复**: `git-commit` - 移除 Co-authored-by 对照表中的错误账号归属 （v0.3.2 → v0.3.3）

  **背景**：上一版本（v0.3.2）在补全 Co-authored-by 对照表时，存在多处严重的账号错误归属问题。错误的 `Co-authored-by` 会导致 GitHub 将提交归属到**完全无关的陌生人**，污染仓库的贡献者列表。本次修复通过 GitHub API（`https://api.github.com/user/:id`）逐一验证了所有条目后，删除了无法核实为官方账号的条目。

  **错误条目一：VS Code (`62039782+vscode-triage-bot`)**
  - **错误原因**：该 ID 对应的账号是 VS Code 仓库专用的 **Issue 分流机器人**（"VS Code Issue Triage Bot"），隶属于 Microsoft，用于自动化处理 GitHub Issues，与"使用 VS Code 编写代码"这一语义**完全无关**。
  - **处理方式**：删除 VS Code 条目。VS Code 作为 IDE 没有对应的官方 Co-authored-by bot 账号。

  **错误条目二：OpenAI GPT 系列模型 (`208188539+codex-cli`)**
  - **错误原因**：v0.3.2 将 GPT-4.5、GPT-5.2、GPT-5.3、GPT-5.4 全部挂在 `codex-cli`（ID: `208188539`）账号下。经验证，该账号是**抢注账号**：OpenAI 于 2025-04-13 发布了官方 `openai/codex` 仓库，5 天后（2025-04-18）即有人注册了同名个人账号 `codex-cli`，该账号无 bio、无 company、0 个公开仓库、仅 2 个关注者。真正的 Codex CLI 归属于 `openai` 组织（ID: `14957082`），而非任何个人 bot 账号。
  - **处理方式**：删除所有 OpenAI GPT 系列条目，同时删除 Codex CLI 条目。OpenAI 没有为 GPT 模型或 Codex CLI 设立专属的 Co-authored-by bot 账号。

  **错误条目三：GLM-5 (`178361551+zhipuch`)**
  - **错误原因**：该 ID 对应的是一个**普通个人用户** `zhipuch`，与智谱 AI（Zhipu AI）官方毫无关联。这是最严重的错误——会直接将一个无辜的普通 GitHub 用户添加为仓库贡献者。
  - **处理方式**：删除 GLM-5 条目。智谱 AI 没有可验证的官方 Co-authored-by bot 账号。

  **新增防错规则**：
  - 在工作流步骤 8 中增加了明确警告：若在对照表中找不到对应的已验证 GitHub 账号，**必须跳过，禁止编造或猜测账号**。
  - 在对照表说明中补充了验证方式（GitHub API）和禁止猜测的原则。
  - 对照表新增 "GitHub 账号"列，方便在 github.com 上直接核验账号的真实性。

## [2.9.4] - 2026-03-07

### Changed

- **🔧 技能更新**: `git-commit` - 补全并修正 Co-authored-by 模型与邮箱映射 （v0.3.1 → v0.3.2）
  - **GitHub 账号归属修正**：将多组 `Co-authored-by` 邮箱从厂商域名邮箱调整为可被 GitHub 正确识别的 `users.noreply.github.com` 地址，减少提交后无法关联到正确用户名的问题
  - **OpenAI 模型补全**：在技能文档中补充 `OpenAI GPT-5.2`、`OpenAI GPT-5.3`、`OpenAI GPT-5.4` 的模型识别示例与 Co-authored-by 对照项
  - **文档说明增强**：明确说明 GitHub 对 Co-authored-by 的识别依赖邮箱归属账号，避免后续继续误用无法归属的外部邮箱

## [2.9.3] - 2026-03-05

### Fixed

- **🐞 技能修复**: `git-commit` - 修复技能执行顺序问题 （v0.3.0 → v0.3.1）
  - **问题背景**：原流程中步骤 6 直接执行提交，但后续步骤 7/8 又涉及验证和 Co-authored-by，导致逻辑混乱
  - **修复方案**：调整执行顺序
    - 步骤 6：只创建临时提交信息文件（不提交）
    - 步骤 7：验证代码
    - 步骤 8：获取 Co-authored-by → 执行提交 → 删除临时文件 → 验证提交成功
  - **保留细节**：恢复了对 Cursor IDE Shell 工具编码问题的说明

## [2.9.2] - 2026-03-05

### Added

- **✨ 技能增强**: `git-commit` - 新增 Co-authored-by 协同提交能力 （v0.2.0 → v0.3.0）
  - **核心功能**：在 git 提交时自动追加 AI 客户端和模型的 Co-authored-by 信息
  - **获取方式**：从当前系统提示词（system prompt）内解析 AI 客户端型号和模型型号，无需专门查询
  - **完整对照表**：涵盖主流 AI IDE（Cursor、Trae 等）、CLI 工具（Claude Code、Gemini CLI 等）、大模型系列（Claude、OpenAI、Gemini、MiniMax、GLM）
  - **使用方式**：通过 `--trailer` 参数追加 Co-authored-by 信息，如：
    ```bash
    git commit -F commit-message.txt \
      --trailer "Co-authored-by: Claude-Code <cli@anthropic.com>" \
      --trailer "Co-authored-by: MiniMax-M2.5 <ai@minimaxi.com>"
    ```

## [2.9.1] - 2026-03-05

### Changed

- **🔧 技能迭代**: `init-claude-code-statusline` - 优化状态栏布局为两行显示 （v0.14.0 → v0.14.1）
  - **问题背景**：原状态栏将目录、Git 分支、模型信息都放在同一行，当目录地址或模型信息过长时导致显示不清楚
  - **优化方案**：将状态栏拆分为两行显示
    - 第一行：仅显示目录路径
    - 第二行：显示 Git 分支、模型名称、版本号、上下文窗口使用情况
    - 第三行：成本和使用信息（条件显示）
  - **用户体验提升**：解决了目录地址过长和模型信息过长导致显示不清的问题

## [2.9.0] - 2026-03-04

### Added

- **✨ 新增技能**: `use-other-model` - 驱动其他 AI 模型完成任务，实现 50-80% token 节省 （v0.2.0）
  - **核心功能**：智能评估任务复杂度，选择最优方案（MCP 工具 vs 独立会话）驱动 MiniMax/Gemini 等模型
  - **两种方案**：
    - 方案 A(MCP 工具）：适合简单任务、单次调用，token 节省 20-40%
    - 方案 B（独立会话）：适合复杂任务、批量操作，token 节省 50-80%
  - **关键技术**：绕过嵌套检查（`unset CLAUDECODE`)、Bash 后台任务、Heredoc 任务传递、文件通信机制
  - **完整文档**：包含决策流程、环境变量识别、代码模板、实战案例（批量 Git 提交）、10 个常见问题解答
  - **渐进式加载**：主 SKILL.md 297 行，详细内容分散在 7 个参考文档中（references/ 目录）
  - **README 更新**：在 `.claude-plugin/README.md` 可用技能列表中新增 `use-other-model` 安装入口

## [2.8.0] - 2026-02-28

### Added

- **✨ 新增技能**: `rebase2main` - 将开发分支通过 rebase 同步到 main 分支 （v0.1.0）
  - **核心功能**：记录当前分支 → 切换到 main → `git rebase <原分支>` → `git push origin main` → 切回原分支
  - **安全约束**：不使用 `--force` 推送；工作树必须干净；rebase 冲突时立即停止并告知用户
  - **触发关键词**：「同步到 main」「rebase 到 main」「更新 main」「推送到主分支」
  - **README 更新**：在 `.claude-plugin/README.md` 可用技能列表中新增 `rebase2main` 安装入口

## [2.7.0] - 2026-02-28

### Changed

- **🔧 技能迭代**: `git-commit` - 规范增强与提交流程优化 （v0.0.3 → v0.2.0）
  - **优先处理暂存区机制**：新增明确的指令约束（`CRITICAL`），要求在收集工作树变更前，优先通过 `git diff --cached --stat` 探查暂存区是否已有被手动 `add` 的文件。若存在则**只提交**暂存区文件，避免因过度自动化抹杀了用户手动预设的提交意图。
  - **分门别类的拆分规范**：当在工作树上发现混合变更时，强制基于「**四个维度**」进行分析与分门别类的梳理（按文件类型、业务功能模块、修改类型、修改范围拆分）。不再容忍粗暴无脑的 `git add .`。附带详细流程和拆分全景样例。
  - **规范化破坏性变更格式**：对特殊场景明确提出了 `Conventional Commits` 下唯一的「感叹号位置控制法」（`type(scope)!: summary`）。用正误判例清单对过去「随便把感叹号插在任意位置」的模糊习惯进行了根治性修正。通过更新 `commit-message-template.md`，也同时清晰隔离了普通与破坏性提交的双模版。

### Technical Details

#### git-commit 技能更新

- **版本**: v0.0.3 → v0.2.0
- **变更思路**: 防止 AI 操作在代码库提交上的过度膨胀，约束操作粒度，增加精确命中用户意图的行为检查锚点（暂存区判别与四维拆解）。

## [2.6.0] - 2026-02-28

### Changed

- **🔧 技能迭代**: `nitro-api-development` - 从 11comm 项目提取技能并重构为通用版本 （v0.13.4 -> v0.13.4）
  - **文档结构重组**：彻底移除了原来的 `reference.md` 和 `templates.md`，替换为更结构化的 `references/` 和 `templates/` 子目录，极大增强了可读性和专项针对性。
  - **核心规范增强**：重写 `SKILL.md`，融入 11comm 中沉淀的核心原则、响应返回值类型约束规范、时间字段格式化建议、类型回填方案、以及多平台数据库连接等宝贵实践经验。
  - **类型系统泛化**：新增 `templates/types.ts` 和 `templates/format-date.ts`。原 11comm 专有的 `@01s-11comm/type`（如 `JsonVO` / `PageDTO`）全部被替换为可直接复用的通用形态 `ApiResponse<T>` 和 `PageData<T>`。
  - **多平台配置与避坑经验**：新增 `references/cloudflare-env-database.md`，详细记录了在 Nitro v3 环境下如何适配 Cloudflare Worker 与 Vercel 环境变量及 Drizzle ORM，规避全局变量缓存等深水区大坑（源自真实排错经验）。
  - **Mock 模式迁移至真实数据库指南**：编写了专门的 `references/mock-to-database-migration.md`，介绍如何从弃用的 Mock 方法快速丝滑迁移至诸如 Neon 这类的真实 Postgres 配置，并将旧版 Mock 模式隔离为 Legacy（`references/mock-mode.md`）。
  - **增补全方位技术指导**：增补和梳理出 API 语法速查（`api-reference.md`）、完整 CRUD 样例（`examples.md`）、严谨的参数清洗与 Zod 校验（`request-params-handling.md`）及 Vitest 测试指南（`vitest-testing.md`）。

### Technical Details

#### nitro-api-development 技能更新

- **版本变化**: 文件结构和架构重组，功能定位及版本号沿用 0.13.4，作为其完全体。
- **变更说明**: 从 11comm 中实施提取，清除了所有特殊挂件、本地路径限制（如 apps/admin 等）及私有环境变量（如 comm*admin*\*），变身为适用于任意架构的纯白盒插件技能。

## [2.5.0] - 2026-02-28

### Changed

- **🔧 技能迭代**: `init-prettier-git-hooks` - 新增严谨的开发依赖检查步骤 （v0.13.4 → v0.14.0）
  - **功能增强**：在初始化格式化流程前，新增了「定位根 package.json 并检查依赖」的核心步骤
  - **Monorepo 支持**：能够智能识别 pnpm 和 npm/yarn 的 workspaces 项目架构，并确保在正确的 monorepo 根目录下执行依赖检查和安装
  - **精准查漏补缺**：要求逐一扫描并核对 6 个必需的 Node.js 开发依赖包（`prettier`, `@prettier/plugin-oxc`, `prettier-plugin-lint-md`, `lint-staged`, `simple-git-hooks`, `commitlint`）是否已经存在
  - **安装策略优化**：仅安装报告中缺失的依赖，不再盲目执行全量依赖安装，确保不过度污染项目环境与覆盖版本

### Technical Details

#### init-prettier-git-hooks 技能版本变更

- **版本号**: 0.13.4 → 0.14.0
- **变更说明**: 从单纯的「提供安装命令」升级至了具备环境感知、执行依赖检查、以及智能缺失补全的完整初始化流

## [2.4.0] - 2026-02-28

### Changed

- **🔧 技能迭代**: `openspec` - 拓展细化任务清单质量规范并重构技能文件结构 （v1.1.0 → v1.2.0）

  #### 功能增强：补充 tasks.md 编写规范（v1.1.0）

  针对长任务执行时 `tasks.md` 质量不足的问题，新增两项强制性规范：
  1. **任务必须落实到单文件级别**：每个任务条目必须同时包含 `[操作类型]`、文件完整相对路径、具体改动描述三要素。禁止编写无法定位到具体文件的模糊任务（如「更新配置」、「处理相关文件」）
  2. **试点任务分层机制**：任务总数 ≥ 5 时，必须在主体任务前设计「试点批次（Pilot Batch）」。试点任务满足：代表性（覆盖核心变更模式）、最小化（1-3 个）、低风险（避免基础设施文件）、可验证（构建/测试可验证）。验证通过后才推进主体任务

  **正确格式示例**：

  ```markdown
  - [ ] [修改] `packages/utils/src/index.ts` - 在 exports 列表末尾新增 `export * from "./foo"`
  ```

  #### 技能文件重构：按渐进式加载规范拆分（v1.2.0）

  按照 skill-creator 的 Progressive Disclosure 规范，对 openspec 技能文件进行分层重构：
  - **SKILL.md 主体精简**：从 450 行压缩至 166 行（↓ 63%），保留核心工作流和两条最关键的 tasks 规范
  - **新增 `references/` 目录**，将详细文档按需加载：
    - `references/tasks-writing-guide.md`：tasks.md 完整编写规范（文件级粒度详解 + 试点批次结构模板）
    - `references/delta-specs-format.md`：Delta Specs 完整格式规范
    - `references/configuration.md`：config.yaml 配置、自定义 Schema、故障排除
  - **description 字段增强**：将触发场景和适用范围移入 frontmatter description，提升技能触发准确性

### Technical Details

#### openspec 技能版本变更

| 变更               | 版本          | 详情                                                   |
| ------------------ | ------------- | ------------------------------------------------------ |
| 补充 tasks.md 规范 | 1.0.0 → 1.1.0 | 新增文件级粒度要求 + 试点批次规范                      |
| 渐进式加载重构     | 1.1.0 → 1.2.0 | 拆分 references/ 目录，SKILL.md 从 450 行精简至 166 行 |

#### 新增文件

- `ai-plugins/common-tools/skills/openspec/references/tasks-writing-guide.md`
- `ai-plugins/common-tools/skills/openspec/references/delta-specs-format.md`
- `ai-plugins/common-tools/skills/openspec/references/configuration.md`

## [2.3.0] - 2026-02-28

### Added

- **📝 新增模板文件**: `init-ai-md` 技能新增 `07.简单任务的高效执行原则.md`
  - **内容概要**：
    1. 判断任务规模的决策表（@文件引用/简单任务 → 直接行动；多包架构 → 先侦察）
    2. 禁止行为清单：禁止对简单任务连续执行超过 3 次 `git log`、禁止扫描整个目录等
    3. 用户纠偏信号识别与响应机制（"太复杂了"、"不要反复查询"等）
    4. 简单任务的标准执行路径示例（以"写 changeset" 任务为例，3 步完成）
  - **变更原因**：AI 在处理明确范围的简单任务时，容易陷入过度侦察模式，浪费大量 token 和时间。本模板旨在从根源上约束该行为
  - **效果**：项目内的 AI 在处理简单任务时能够快速识别任务规模，优先利用用户提供的上下文，避免不必要的大范围查询

### Technical Details

#### init-ai-md 技能版本更新

- **版本号**: 0.14.0 → 0.15.0
- **变更说明**: 新增 `07.简单任务的高效执行原则.md` 模板文件

## [2.2.0] - 2026-02-27

### Added

- **📝 新增模板文件**: `init-ai-md` 技能新增 `06.终端操作注意事项（防卡住）.md`
  - **内容概要**:
    1. 避免超长单行命令（PowerShell 可能挂起）
    2. 优先使用 `pnpm run` 而非 `npx`（避免交互提示卡住）
    3. 及时止损，不要反复轮询
    4. 合理的等待超时设置建议
  - **变更原因**: 帮助用户在 Windows PowerShell 环境下正确执行终端命令，减少因命令卡住导致的浪费时间
  - **效果**: 用户在使用本技能时能获得 Windows 终端操作的最佳实践指导

### Technical Details

#### init-ai-md 技能版本更新

- **版本号**: 0.13.4 → 0.14.0
- **变更说明**: 本次新增模板文件，通过版本号记录此次变更

## [2.1.0] - 2026-02-16

### Changed

- **🦄 技能文档重构**: `init-claude-code-statusline` - 优化 SKILL.md 文档写法
  - **变更类型**: 技能文档重构，未增加新功能
  - **变更内容**:
    1. 参考 `init-prettier-git-hooks` 的结构，明确列出需要创建的配置文件模板
    2. 使用编号层级组织文档结构（1. 必须创建/修改的配置文件 → 1.1 / 1.2）
    3. 在每个配置文件章节明确标注模板来源：`从模板复制：参见 [templates/xxx](./templates/xxx)`
    4. 展示关键模板内容（settings.json 的 JSON 结构、statusline.sh 的功能列表）
    5. 优化目录结构展示，更清晰地呈现模板文件位置
  - **变更原因**: 原文档模板文件引用不够明确，执行步骤与具体模板文件未一一对应，用户难以快速理解需要复制哪些文件
  - **效果**: 用户现在可以更清晰地了解每个配置文件的模板来源和用途，文档结构与 `init-prettier-git-hooks` 保持一致

### Technical Details

#### 变更前后对比

| 变更项       | 变更前                                          | 变更后                                                                           |
| ------------ | ----------------------------------------------- | -------------------------------------------------------------------------------- |
| 文档结构     | 核心功能 → 执行流程 → 注意事项                  | 状态栏功能 → 技能目录结构 → 配置文件 → 执行流程 → 自检清单 → 注意事项 → 触发场景 |
| 模板引用方式 | 末尾笼统提及「详细的模板内容请查看 templates/」 | 在具体配置章节明确标注「从模板复制：参见 [templates/xxx]」                       |
| 模板内容展示 | 无                                              | 展示关键 JSON 结构和功能列表                                                     |
| 章节层级     | 使用多级标题（H2 → H3 → H4）                    | 使用编号层级（1. → 1.1. → 1.2.）                                                 |

#### init-claude-code-statusline 技能版本更新

- **版本号**: 0.13.4 → 0.14.0
- **变更说明**: 本次文档重构通过版本号记录此次变更

## [2.0.3] - 2026-02-15

### Fixed

- **🐞 修复 git-commit 技能在 Windows/PowerShell 环境下中文乱码问题**
  - **问题原因**: Cursor IDE 的 Shell 工具在通过 `-m` 参数传递中文时存在编码问题，导致中文提交信息出现乱码
  - **修复方案**: 增加使用 `-F` 参数文件方式提交的备选方案
    - 创建临时提交信息文件（如 `commit-message.txt`）
    - 使用 `git commit -F commit-message.txt` 提交
    - 提交完成后删除临时文件
  - **效果**: 用户现在可以选择文件方式提交，解决 Windows/PowerShell 环境下的中文乱码问题
  - **相关文件**: `skills/git-commit/SKILL.md`

### Changed

- **git-commit 技能版本更新**: 0.0.2 → 0.0.3
  - 本次修复通过版本号记录此次变更

## [2.0.2] - 2026-02-13

### Fixed

- **🐞 修复 task-complete-notifier 后台进程阻塞 Claude Code hook 导致通知无法弹出的问题**
  - **根因分析**: 后台进程继承了父进程的 stdout 文件描述符，Claude Code 的 hook 执行器会等待所有 stdout 关闭后才认为 hook 完毕。但 `claude-notifier` 需要 ~15 秒完成，导致 hook 超时，Claude Code 强制终止整个进程组，通知进程被杀死。
  - **修复方案**:
    1. 后台子 shell 完全关闭继承的 FD：`</dev/null >>"$LOG_FILE" 2>&1 &`
       - `</dev/null`：关闭对父进程 stdin 的继承
       - `>>"$LOG_FILE" 2>&1`：stdout/stderr 重定向到日志文件，不再持有父进程的 stdout
       - Claude Code 可立即读取 JSON 响应并结束 hook，无需等待后台进程
    2. 移除 `set -euo pipefail`，防止任何命令失败导致脚本在输出 JSON 前意外退出
    3. 新增 `trap EXIT` 安全保障，确保无论脚本在何处退出都一定输出 JSON 响应
    4. `log()` 函数只写文件不输出 stdout，保持 stdout 干净只包含 JSON
    5. 移除不可靠的 Windows/Unix 平台分支（`start //b cmd //c`），改用跨平台统一的 `( ... ) &` 模式
    6. 新增 `command -v claude-notifier` 检测，日志记录 notifier 是否可用及路径
    7. 后台进程输出完整记录到日志（`[NOTIFIER START]` → 输出 → `[NOTIFIER DONE]`），便于排查问题
  - **效果**: 通知进程完全脱离 hook 生命周期，Claude Code 立即收到 JSON 响应并结束 hook，通知在后台正常弹出
  - **相关文件**: `scripts/task-complete-notifier.sh`

### Technical Details

#### 根因：后台进程 FD 继承导致 hook 超时

**问题机制**：

```plain
Claude Code Hook 执行器
    ↓ 启动脚本，等待 stdout 关闭
task-complete-notifier.sh
    ├─ (claude-notifier ...) &     ← 后台进程继承了父进程的 stdout
    ├─ echo '{"continue": true}'   ← JSON 写入 stdout
    └─ exit 0                      ← 脚本退出，但 stdout 仍被后台进程持有
    ↓
Claude Code 继续等待 stdout 关闭...
    ↓ ~15 秒后（notifier 完成）或 45 秒超时
Claude Code 终止整个进程组 → 通知被杀死
```

**修复后**：

```plain
Claude Code Hook 执行器
    ↓ 启动脚本，等待 stdout 关闭
task-complete-notifier.sh
    ├─ (claude-notifier ...) </dev/null >>"$LOG_FILE" 2>&1 &
    │                         ↑ stdin/stdout/stderr 全部重定向
    │                         ↑ 不再持有父进程的 stdout
    ├─ exit 0 → trap EXIT → echo '{"continue": true}'
    └─ stdout 立即关闭 ✅
    ↓
Claude Code 立即读取 JSON，hook 完成 ✅
后台 claude-notifier 独立运行 → 通知正常弹出 ✅
```

#### 脚本架构重构

| 对比项        | v2.0.1                                      | v2.0.2                                         |
| ------------- | ------------------------------------------- | ---------------------------------------------- |
| 错误处理      | `set -euo pipefail`（脆弱）                 | 无 `set -e` + `trap EXIT`（健壮）              |
| 平台分支      | Windows（`start //b cmd`）/ Unix（`nohup`） | 统一 `( ... ) </dev/null >>"$LOG_FILE" 2>&1 &` |
| stdout 输出   | log 函数同时写文件和 stdout                 | log 只写文件，stdout 干净                      |
| JSON 响应保障 | 仅在末尾 echo                               | `trap EXIT` 保障一定输出                       |
| FD 继承       | 后台进程继承父 stdout（阻塞 hook）          | 完全关闭 FD 继承（不阻塞）                     |
| notifier 诊断 | 无检测                                      | `command -v` + 路径日志 + 完整输出日志         |
| 脚本行数      | 99 行                                       | 119 行                                         |

### References

- 修复的脚本：`scripts/task-complete-notifier.sh`
- 诊断依据：`%TEMP%/claude-code-task-complete-notifier-logs/` 日志文件分析

## [2.0.1] - 2026-02-13

### Fixed

- **🐞 修复 task-complete-notifier 在 Windows 下异步调用 claude-notifier 无法触发的问题**
  - **问题原因**: 原实现仅针对 Unix 使用后台进程，在 Git Bash/MSYS2 等 Windows 环境下无法正确异步执行
  - **修复方案**:
    1. 新增 Windows/Unix 环境检测逻辑（检测 `Msys`、`WINDIR`、`MSYSTEM` 环境变量）
    2. Windows 分支：使用 `cygpath -w` 转换路径格式，通过 `start //b cmd //c` 启动独立进程
    3. Unix 分支：使用 `nohup` 双 fork 模式（`( nohup ... & ) &`），确保子进程完全脱离父进程
    4. 移除冗余的 cleanup trap，简化错误处理逻辑
  - **效果**: Windows 环境下 claude-notifier 现在能够正确异步触发，不再阻塞 Stop hooks 执行
  - **相关文件**: `scripts/task-complete-notifier.sh`

### Technical Details

#### 修复前的问题

```bash
# 仅支持 Unix 后台执行
(
  cd "$PROJECT_DIR" 2>/dev/null || cd /
  claude-notifier task-complete --message "任务已完成" 2>&1 || {
    log "Notifier failed with exit code: $?"
  }
) &
```

**问题**：在 Windows Git Bash/MSYS2 环境下，后台进程管理不可靠，可能导致通知无法触发。

#### 修复后的实现

**Windows 分支**（新增）：

```bash
# 将项目路径转换为 Windows 格式
PROJECT_DIR_WIN=$(cygpath -w "$PROJECT_DIR" 2>/dev/null || echo "$PROJECT_DIR")

# 使用 start 命令异步启动通知（完全独立进程，不等待）
start //b cmd //c "cd /d \"$PROJECT_DIR_WIN\" && claude-notifier task-complete --message \"任务已完成\""
```

**Unix 分支**（改进）：

```bash
# 使用 nohup + 双 fork 确保进程完全独立
(
  cd "$PROJECT_DIR" 2>/dev/null || cd /
  nohup claude-notifier task-complete --message "任务已完成" >> "$LOG_FILE" 2>&1 &
) &
```

#### 跨平台兼容性

| 环境            | 检测方式                                    | 执行方式            |
| --------------- | ------------------------------------------- | ------------------- |
| Git Bash (MSYS) | `uname -o` 返回 "Msys" 或存在 `WINDIR` 变量 | `start //b cmd //c` |
| MSYS2           | 存在 `MSYSTEM` 环境变量                     | `start //b cmd //c` |
| Cygwin          | 存在 `WINDIR` 环境变量                      | `start //b cmd //c` |
| WSL             | `uname -o` 返回 "GNU/Linux"，无 `WINDIR`    | `nohup` + 双 fork   |
| macOS/Linux     | 不满足 Windows 检测条件                     | `nohup` + 双 fork   |

### References

- 修复的脚本：`scripts/task-complete-notifier.sh`（第 60-89 行）
- 相关 Commit：`9d28019`

## [2.0.0] - 2026-02-13

### Breaking Changes

⚠️ **重大变更**: 完全移除 Gemini AI 智能总结功能

本版本完全移除了 Gemini AI 智能总结相关代码，这是一个破坏性变更。

**变更原因**：

- 同步调用 `claude-notifier` 导致 Stop hooks 阻塞其他并行钩子
- 出现重复通知问题（调用 2 次 `claude-notifier`）
- 复杂的代码逻辑导致维护困难
- 简化通知流程，只需在任务完成时发送简单通知

**移除的功能**：

- Gemini AI 总结生成逻辑（`gemini-2.5-flash`、`gemini-2.5-pro` 调用）
- transcript-reader.ts 对话上下文提取
- parse-hook-data.ts 钩子数据解析
- remove-task.ts 任务删除逻辑
- 重复的立即通知逻辑

**迁移指南**：

- 如果你需要 Gemini 智能总结功能，请继续使用 v1.0.0 版本
- v2.0.0 版本只发送简单的"任务已完成"通知
- 不再支持通过 `GEMINI_SUMMARY_ENABLED=true` 环境变量启用 Gemini 总结

### Changed

- **通知调用优化**: 从同步阻塞改为异步非阻塞
  - 修改前：同步调用 `claude-notifier`，需等待通知关闭才能继续
  - 修改后：使用后台进程 `&` 异步调用，脚本立即返回
  - 效果：不再阻塞其他 Stop hooks 执行

- **重复通知修复**: 从 2 次调用改为 1 次
  - 修改前：先发送"立即通知"，再发送"总结通知"（2 次弹框）
  - 修改后：只发送 1 次"任务已完成"通知
  - 效果：消除重复弹框打扰

- **脚本精简**: 代码量大幅减少
  - 修改前：451 行
  - 修改后：85 行
  - 减少：366 行（-81%）

### Technical Details

#### 修复前后对比

| 场景            | v1.0.0                      | v2.0.0     |
| --------------- | --------------------------- | ---------- |
| 通知调用次数    | 2 次（立即通知 + 总结通知） | 1 次       |
| 调用方式        | 同步阻塞                    | 异步非阻塞 |
| Gemini 总结     | 可通过环境变量启用          | 已移除     |
| 脚本行数        | 451 行                      | 85 行      |
| Stop hooks 阻塞 | 是（需手动关闭通知框）      | 否         |

#### 新架构

```bash
# 使用后台进程异步调用，不阻塞
(
  cd "$PROJECT_DIR" 2>/dev/null || cd /
  claude-notifier task-complete --message "任务已完成" 2>&1 || {
    log "Notifier failed with exit code: $?"
  }
) &

NOTIFIER_PID=$!
log "Notifier started with PID: $NOTIFIER_PID"

# 立即返回，不等待通知关闭
echo '{"continue": true, "stopReason": "任务完成通知已发送"}'
exit 0
```

### References

- 相关脚本：`scripts/task-complete-notifier.sh`
- 关联 Issue：修复 Stop hooks 阻塞问题

## [1.0.0] - 2026-02-03

### Breaking Changes

⚠️ **重大变更**: Gemini 智能总结功能现默认关闭

本版本将 Gemini AI 智能总结功能从默认启用改为默认禁用，这是一个破坏性变更。

**变更原因**：

- 减少对外部 API 的依赖
- 提升任务完成通知的响应速度
- 降低网络请求失败导致的通知延迟

**迁移指南**：

如需继续使用 Gemini 智能总结功能，请设置环境变量：

```bash
export GEMINI_SUMMARY_ENABLED=true
```

### Changed

- **Gemini 总结功能开关**: 新增 `ENABLE_GEMINI_SUMMARY` 配置开关
  - 默认值：`false`（关闭 Gemini 总结）
  - 可通过环境变量 `GEMINI_SUMMARY_ENABLED=true` 启用
  - 开关位置：`scripts/task-complete-notifier.sh:8-11`

- **通知消息优化**: 简化任务完成通知的消息内容
  - 修改前：`非gemini总结：任务完成`
  - 修改后：`已完成任务`
  - 更简洁、更专业的通知文案

### Technical Details

#### 开关实现机制

```bash
# scripts/task-complete-notifier.sh

# ====== Gemini 总结功能开关 ======
# 设置为 true 启用 Gemini AI 智能总结，设置为 false 禁用
# 可通过环境变量 GEMINI_SUMMARY_ENABLED 覆盖此设置
ENABLE_GEMINI_SUMMARY="${GEMINI_SUMMARY_ENABLED:-false}"
```

#### 行为对比

| 场景        | v0.15.0                      | v1.0.0                               |
| ----------- | ---------------------------- | ------------------------------------ |
| 默认行为    | 调用 Gemini API 生成智能摘要 | 直接显示"已完成任务"                 |
| 立即通知    | "非 gemini 总结：任务完成"   | "已完成任务"                         |
| 启用 Gemini | 默认启用                     | 需设置 `GEMINI_SUMMARY_ENABLED=true` |
| 禁用 Gemini | 需修改脚本                   | 默认禁用                             |

### References

- 相关脚本：`scripts/task-complete-notifier.sh`
- 相关配置：环境变量 `GEMINI_SUMMARY_ENABLED`

## [0.15.0] - 2026-02-03

### Changed

- **Skill 重做**: `openspec` - OpenSpec 规范驱动开发助手技能 （v1.0.0）
  - **完全重写技能文档**，从 `@org-hex/openspec-chinese` 工具文档升级为基于 OPSX 工作流的 AI 辅助编程框架
  - **核心理念变更**：从工具使用指南转变为规范驱动开发框架
  - **新增核心原则**：
    - 流动而非僵化 - 随时处理任何工件，无阶段门控
    - 迭代而非瀑布 - 边构建边完善理解
    - 简单而非复杂 - 最小化设置和仪式
    - 棕地优先 - Delta 方式修改现有系统
  - **新增工作流模式**：
    - 快速功能流：`/opsx:new → /opsx:ff → /opsx:apply → /opsx:verify → /opsx:archive`
    - 探索式流程：`/opsx:explore → /opsx:new → /opsx:continue → ... → /opsx:apply`
    - 增量式流程：`/opsx:new → /opsx:continue (重复) → /opsx:apply → /opsx:archive`
  - **新增工件系统说明**：
    - 默认 Schema: spec-driven
    - 工件依赖关系：proposal → specs → design → tasks → implement
    - 工件状态转换：BLOCKED → READY → DONE
  - **新增 Delta Specs 格式规范**：ADDED/MODIFIED/REMOVED 标记系统
  - **新增项目配置说明**：config.yaml 配置项和 Schema 优先级
  - **新增自定义 Schema 创建指南**
  - **新增验证命令说明**：Completeness/Correctness/Coherence 三维度检查
  - **新增执行长任务注意事项**：主从代理调度、并行子代理等
  - **新增故障排除指南**
  - **更新斜杠命令列表**：完整的 `/opsx:*` 命令速查表
  - **更新 CLI 命令参考**

### Technical Details

#### openspec 技能 v1.0.0 主要变更

**v0.9.0 版本**（旧版）：

- 面向 `@org-hex/openspec-chinese` CLI 工具的使用指南
- 侧重于命令行操作和规格文档格式

**v1.0.0 版本**（新版）：

- 完整的规范驱动开发框架文档
- 包含工作流、工件系统、配置和自定义 Schema
- 更强调开发理念和最佳实践
- 与 OpenSpec 官方 OPSX 工作流保持一致

### References

- OpenSpec 仓库： https://github.com/Fission-AI/OpenSpec
- OPSX 工作流文档： https://github.com/Fission-AI/OpenSpec/blob/main/docs/opsx.md

## [0.14.0] - 2026-02-01

### Added

- **新增 Skill**: `git-commit` - Git 提交助手技能
  - 位置：`skills/git-commit/`
  - 核心功能：
    - 创建高质量的 git 提交，引导用户审查、暂存和拆分变更
    - 强制使用 Conventional Commits 规范，并支持 Emoji
    - 提交信息必须使用中文编写
    - 自动查阅项目级 `commit-types.ts` 配置，确保 Emoji 和 Type 规范一致
  - 包含文件：
    - `SKILL.md` - 技能主文件，定义工作流程和规范
    - `references/commit-message-template.md` - 提交信息模板和 Emoji 对照表
  - 来源说明：该技能是 `agent-toolkit/skills/commit-work` 的中文改写版，适应本地化需求

### References

- Agent Skills 规范文档： https://agentskills.io/specification#metadata-field
- Claude Code Skills 文档： https://code.claude.com/docs/zh-CN/skills

## [0.13.4] - 2026-02-01

### Added

- **Skills 文档版本管理**: 为所有 skills 文档添加 `metadata.version` 字段
  - 遵循 Agent Skills 规范（https://agentskills.io/specification#metadata-field）
  - 版本号与插件商城版本保持同步
  - 涉及的 skills 文档：
    - `skills/openspec/SKILL.md`
    - `skills/init-prettier-git-hooks/SKILL.md`
    - `skills/init-claude-code-statusline/SKILL.md`
    - `skills/init-ai-md/SKILL.md`
    - `skills/nitro-api-development/SKILL.md`

### Changed

- **版本升级操作规范增强**: 更新 `ai-plugins` 项目级别技能文档
  - 新增 "Skills 文档的 metadata.version 字段"章节，明确需要更新的 skills 文档列表
  - 更新"升级流程步骤"，增加同步更新 skills 文档版本号的要求
  - 更新"验证一致性"步骤，增加 skills 文档版本号一致性检查
  - 更新示例，展示完整的版本升级流程
  - 更新注意事项，强调 skills 文档同步的重要性

### References

- Agent Skills 规范文档： https://agentskills.io/specification#metadata-field
- Claude Code Skills 文档： https://code.claude.com/docs/zh-CN/skills

## [0.13.3] - 2026-01-28

### Changed

- **Hooks 优化**: 进一步精简钩子配置
  - 移除了 `UserPromptSubmit` 中的 `claude-notifier check-and-notify` 调用
  - **原因**: 深度分析日志发现，在 Gemini 等模型下，`UserPromptSubmit` 与 `Stop` 事件之间存在竞态条件。当用户高频交互时，任务清理脚本尚未执行完毕，下一次交互的 `UserPromptSubmit` 就会触发 `check-and-notify`，导致其读取到旧的任务文件并误报"长任务已运行"。移除此检查点彻底解决了"时长计数错误"和"频繁通知"的问题，仅保留 `SessionStart` 和 `SessionEnd` 作为必要的定时检查点。

## [0.13.2] - 2026-01-28

### Changed

- **Hooks 优化**: 移除了 `PreToolUse` 钩子
  - 移除了在每次工具调用前执行 `claude-notifier check-and-notify` 的配置
  - **原因**: 在使用 Gemini 等模型时，高频的工具调用会导致钩子被频繁触发，产生大量干扰性的 "Running PreToolUse hooks..." 提示，且该检查在 `UserPromptSubmit` 和 `SessionStart` 中已有覆盖，移除后不影响定时提醒功能，但能显著提升交互体验。

### Fixed

- **任务清理逻辑增强**: 优化 `task-complete-notifier.sh` 中的任务删除逻辑
  - 改进了 Monorepo 根目录的查找算法，优先使用 `CLAUDE_PROJECT_DIR` 环境变量
  - 增加了更详细的调试日志，帮助排查任务无法删除导致的 "时长计数错误" 问题
  - 解决了在 Gemini 模型下可能因路径解析失败导致任务文件残留，进而引发通知混乱的问题

## [0.13.1] - 2026-01-28

### Added

- **状态栏增强**: 状态栏脚本增加了新的计费字段统计
  - 在 `init-claude-code-statusline` 技能的 `statusline.sh` 模板中
  - 新增计费统计显示块，帮助用户更直观地监控 API 使用成本

## [0.13.0] - 2026-01-27

### Added

- **新增 Skill**: `nitro-api-development` - Nitro v3 接口开发技能规范
  - 位置：`skills/nitro-api-development/`
  - 用于指导使用 Nitro v3 框架编写服务端接口，包括项目初始化、配置、接口编写规范等完整流程
  - 适用场景：
    - 纯后端 Nitro 项目初始化
    - Vite 项目全栈化（赋予 Vite 项目服务端能力）
    - 接口开发与维护
  - 核心规范：
    - 导入来源必须是 `nitro/h3` 而非 `h3`
    - 使用 `defineHandler` 而非 `defineEventHandler`
    - 统一的响应格式 `{ success, message, data }`
  - 包含三个文档：
    - `SKILL.md` - 主技能规范文档，包含完整的开发规范和检查清单
    - `templates.md` - 项目初始化代码模板集合
    - `reference.md` - 函数速查、配置选项和常用类型参考手册

### References

- Nitro v3 官方文档： https://v3.nitro.build/

## [0.12.0] - 2026-01-27

### Changed

- **Skill 重大增强**: `init-ai-md` - AI 记忆文件初始化和增量更新技能
  - **新增交互选择功能**：
    - 新增步骤 2「扫描分析」：扫描目标文件的二级标题，建立现存记忆项清单；扫描 templates 目录，建立可用记忆项清单
    - 新增步骤 3「交互选择」：使用 `AskUserQuestion` 工具的 `multiSelect: true` 模式，让用户选择需要处理的记忆项
    - 选项状态标注：`[缺失]`（目标文件中不存在）、`[需更新]`（存在但内容不完整）、`[已完整]`（内容一致）
  - **改进差异对比策略**：
    - 将原来的「智能合并策略」改为「差异对比与增量补全」
    - 逐行对比原则：深度阅读并逐行/逐段落对比文本差异
    - 识别差异类型：缺失行、缺失段落、缺失子标题、内容差异
    - 增量补全策略：仅补全缺失内容，保持用户自定义内容不变
  - **新增核心原则**：
    - 交互优先：处理前必须与用户交互确认，不得自动全量处理
    - 增量补全：仅补全缺失内容，不全量替换
    - 保护自定义：用户自定义内容不得被覆盖
    - 禁止脚本：不得使用任何脚本进行批处理
  - **新增禁止事项清单**：
    - 禁止未经用户选择直接处理所有记忆项
    - 禁止使用 Python/TypeScript/Shell 等脚本批量处理
    - 禁止一股脑复制粘贴整个模板文件内容
    - 禁止覆盖用户在 CLAUDE.md 中的自定义内容
    - 禁止跳过交互选择步骤直接执行更新
  - **新增执行示例**：场景 3「差异对比补全示例」，演示完整的差异识别和补全流程
  - **新增详细说明**：AskUserQuestion 调用规范、选项状态标注规则、用户选择后的处理

### Technical Details

#### init-ai-md 技能执行流程变更

**v0.11.0 流程**（4 步骤）：

1. 检查 CLAUDE.md 文件
2. 读取模板文件
3. 智能合并策略（相似度检测 + 替换/插入）
4. 同步其他 AI 记忆文件

**v0.12.0 流程**（5 步骤）：

1. 检查 CLAUDE.md 文件
2. **扫描分析**（新增）：扫描目标文件和模板目录，对比分析
3. **交互选择**（新增）：使用 AskUserQuestion 让用户选择
4. **差异对比与增量补全**（改进）：逐行对比，仅补全缺失
5. 同步其他 AI 记忆文件

#### 差异对比示例

假设目标文件 `CLAUDE.md` 中「获取技术栈对应的上下文」章节缺少部分内容：

```markdown
## 获取技术栈对应的上下文

### claude code skill

- 编写语法与格式： https://code.claude.com/docs/zh-CN/skills
- 最佳实践： https://platform.claude.com/docs/zh-CN/agents-and-tools/agent-skills/best-practices
```

模板文件包含完整内容：

```markdown
## 获取技术栈对应的上下文

在处理特定技术栈相关的问题时，你应该主动获取对应的上下文文档和最佳实践。

### claude code skill

- 编写语法与格式： https://code.claude.com/docs/zh-CN/skills
- 最佳实践： https://platform.claude.com/docs/zh-CN/agents-and-tools/agent-skills/best-practices
- 规范文档： https://agentskills.io/home
```

**正确处理方式**：识别并补全缺失的描述段落和「规范文档」链接，而非全量替换整个章节。

### References

- Claude Code Skills 文档： https://code.claude.com/docs/zh-CN/skills
- 技能最佳实践： https://platform.claude.com/docs/zh-CN/agents-and-tools/agent-skills/best-practices
- Agent Skills 规范： https://agentskills.io/home

## [0.11.0] - 2026-01-22

### Added

- **新增 Skill**: `init-claude-code-statusline` - Claude Code 状态栏配置初始化技能
  - 位置：`skills/init-claude-code-statusline/SKILL.md`
  - 用于在任何项目中快速初始化、更新或覆盖 Claude Code 状态栏配置
  - 配置文件：`.claude/settings.json` 和 `.claude/statusline.sh`
  - 状态栏显示内容：当前目录、Git 分支（🌿）、模型名称（🤖）、版本号、上下文窗口剩余百分比（🧠）
  - 上下文窗口颜色编码：绿色（>40%）、黄色（20%-40%）、红色（<20%）
  - 支持 jq 可用性检测和优雅降级
  - 当用户提及初始化状态栏、配置 Claude Code 状态栏等关键词时自动激活

- **新增 Skill**: `init-prettier-git-hooks` - Prettier + Git Hooks 格式化流程初始化技能
  - 位置：`skills/init-prettier-git-hooks/SKILL.md`
  - 用于在任何 Node.js 项目中快速搭建代码格式化和 git 钩子配置
  - 集成：`lint-staged` + `simple-git-hooks` + `prettier`
  - 模板文件：
    - `templates/prettier.config.mjs` - Prettier 配置（含 @prettier/plugin-oxc 和 prettier-plugin-lint-md）
    - `templates/lint-staged.config.js` - lint-staged 配置
    - `templates/simple-git-hooks.mjs` - git hooks 配置（pre-commit 和 commit-msg）
  - 提供完整的自检清单和工作流程说明

- **新增模板文件**: `skills/init-claude-code-statusline/templates/` 目录
  - `settings.json` - Claude Code 状态栏设置模板
  - `statusline.sh` - 状态栏 Bash 脚本模板（100 行，功能丰富）

### Changed

- **Skill 配置更新**: `init-ai-md` 技能启用用户主动调用
  - 添加 `user-invocable: true` 配置项
  - 用户现在可以通过 `/init-ai-md` 命令直接调用此技能

- **状态栏脚本优化**: 更新 `.claude/statusline.sh` 配置
  - 改进颜色代码定义，使用更清晰的 ANSI 256 色
  - 优化上下文窗口计算逻辑

### Technical Details

#### init-claude-code-statusline 技能执行流程

1. **检查目标目录**：确保 `.claude/` 目录存在
2. **处理 settings.json**：支持合并配置、全量覆盖或跳过
3. **处理 statusline.sh**：询问用户是否覆盖现有脚本
4. **验证配置**：确认文件格式正确

#### init-prettier-git-hooks 技能执行流程

1. **安装依赖**：`pnpm add -D prettier @prettier/plugin-oxc prettier-plugin-lint-md lint-staged simple-git-hooks commitlint`
2. **创建配置文件**：复制模板到项目根目录
3. **更新 package.json**：添加 `format` 和 `prepare` scripts
4. **初始化 Git Hooks**：运行 `npx simple-git-hooks`

#### 状态栏脚本功能

|  显示项目  | 图标 |              说明               |
| :--------: | :--: | :-----------------------------: |
|  当前目录  |  无  | 工作目录路径（~替换用户主目录） |
|  Git 分支  |  🌿  |        当前 Git 分支名称        |
|  模型名称  |  🤖  |     当前使用的 Claude 模型      |
|   版本号   |  v   |        Claude Code 版本         |
| 上下文窗口 |  🧠  |      剩余上下文窗口百分比       |

### References

- Claude Code Skills 文档： https://code.claude.com/docs/zh-CN/skills
- 技能最佳实践： https://platform.claude.com/docs/zh-CN/agents-and-tools/agent-skills/best-practices
- Agent Skills 规范： https://agentskills.io/home

## [0.10.0] - 2026-01-20

### Added

- **新增 Skill**: `init-ai-md` - AI 记忆文件初始化和增量更新技能
  - 位置：`skills/init-ai-md/SKILL.md`
  - 用于在项目中快速初始化和增量更新 AI 记忆文件（CLAUDE.md、AGENTS.md、GEMINI.md）
  - 将预设的通用提示词模板按顺序插入到记忆文件中
  - 支持检测现有内容相似度，智能合并或替换
  - 支持同步更新 AGENTS.md 和 GEMINI.md（需用户确认）
  - 当用户提及初始化记忆文件、更新 CLAUDE.md、同步 AI 记忆等关键词时自动激活

- **新增模板文件**: `skills/init-ai-md/templates/` 目录
  - `01.主动问询实施细节.md` - 引导 AI 主动询问用户实施细节
  - `02.编写测试用例规范.md` - Vitest 测试用例编写规范
  - `03.报告编写规范.md` - Markdown 报告编写规范
  - `04.生成发版日志的操作规范.md` - Changeset 发版日志规范及术语说明
  - `05.沟通协作要求.md` - 计划模式等协作要求
  - `99.获取技术栈对应的上下文.md` - 技术栈文档链接

### Technical Details

#### init-ai-md 技能执行流程

1. **检查 CLAUDE.md**：检测项目根目录是否存在，如无则先执行 `/init` 命令
2. **读取模板**：按数字前缀顺序（01→99）读取 templates 目录下的模板文件
3. **智能合并**：检测相似内容，决定替换或在现有二级目录之前插入
4. **同步确认**：检测 AGENTS.md/GEMINI.md，询问用户是否同步替换

#### 模板文件规范

- 模板文件只包含二级目录，不包含一级目录
- 文件命名格式：`XX.描述名称.md`（XX 为两位数字）
- 内容使用简体中文编写
- 便于直接插入到记忆文件中

### References

- Claude Code Skills 文档： https://code.claude.com/docs/zh-CN/skills
- 技能最佳实践： https://platform.claude.com/docs/zh-CN/agents-and-tools/agent-skills/best-practices

## [0.9.2] - 2026-01-05

### Fixed

- **🐞 Windows + WSL 环境下的 Hook 路径解析错误**: 修复了插件 hooks 在 Windows + WSL/Git Bash 环境下无法正确执行的关键问题
  - **问题原因**: hooks.json 中的命令使用了 `bash` 前缀，导致路径解析错误
    - 命令格式：`bash ${CLAUDE_PLUGIN_ROOT}/scripts/task-complete-notifier.sh`
    - `bash` 被解释为 `/usr/bin/bash`（WSL 或 Git Bash 的 bash）
    - `${CLAUDE_PLUGIN_ROOT}` 展开为 Windows 路径（`C:\Users\pc\.claude\plugins\cache\...`）
    - WSL bash 无法正确处理 Windows 路径与 Unix 路径的混用
  - **错误表现**:
    - `Plugin hook error: /usr/bin/bash: C:\Users\pc\.claude\plugins\cache\ruan-cat-tools\common-tools\0.9.1/scripts/task-complete-notifier.sh: No such file or directory`
    - Stop hook 和 UserPromptSubmit hook 完全无法执行
    - 插件的通知功能失效
  - **修复方案**: 移除 hooks 命令中的 `bash` 前缀
    - 修复前：`"command": "bash ${CLAUDE_PLUGIN_ROOT}/scripts/task-complete-notifier.sh"`
    - 修复后：`"command": "${CLAUDE_PLUGIN_ROOT}/scripts/task-complete-notifier.sh"`
    - 脚本文件已有正确的 shebang (`#!/bin/bash`)，系统会自动使用正确的解释器
    - Claude Code 会正确处理 `${CLAUDE_PLUGIN_ROOT}` 环境变量的展开和路径转换
  - **影响的文件**:
    - `hooks/hooks.json:9` - Stop hook 的 task-complete-notifier.sh 调用
    - `hooks/hooks.json:20` - UserPromptSubmit hook 的 user-prompt-logger.sh 调用

### Technical Details

#### 路径解析问题分析

在 Windows + WSL/Git Bash 环境下，直接在命令中使用 `bash` 前缀会导致：

1. **解释器选择错误**：`bash` 被解析为 `/usr/bin/bash`，这是 WSL 或 Git Bash 的 bash，而不是 Windows 原生的 shell
2. **路径格式冲突**：`${CLAUDE_PLUGIN_ROOT}` 展开为 Windows 路径格式（`C:\...`），但 WSL bash 期望 Unix 路径格式（`/mnt/c/...` 或 `/c/...`）
3. **斜杠混用**：错误信息显示路径混用了反斜杠和正斜杠：`C:\Users\pc\.claude\plugins\cache\ruan-cat-tools\common-tools\0.9.1/scripts/...`

#### 为什么移除 bash 前缀能解决问题？

1. **系统自动选择解释器**：脚本文件以 `#!/bin/bash` 开头，当直接执行时，系统会根据 shebang 自动选择正确的解释器
2. **Claude Code 处理路径转换**：移除 `bash` 前缀后，Claude Code 会正确处理 `${CLAUDE_PLUGIN_ROOT}` 的展开，并根据当前环境自动转换路径格式
3. **跨平台兼容性**：这种方式在 Windows、macOS 和 Linux 上都能正常工作，无需特殊处理

#### Claude Code 环境变量说明

根据 Claude Code 官方文档，`${CLAUDE_PLUGIN_ROOT}` 是标准的环境变量：

- **Windows**: `C:\Users\<username>\.claude\plugins\cache\<marketplace>_<plugin-name>\<version>`
- **macOS/Linux**: `~/.claude/plugins/cache/<marketplace>_<plugin-name>/<version>`

这是获取插件根目录的**唯一正确方式**，在 hooks 和 MCP 配置中都应该使用此变量。

### References

- Claude Code Plugins Reference: https://code.claude.com/docs/en/plugins-reference.md#environment-variables
- Claude Code Hooks Reference: https://code.claude.com/docs/en/hooks.md#plugin-hooks
- 修复的文件：`hooks/hooks.json`（第 9 行和第 20 行）

## [0.9.1] - 2025-12-20

### Changed

- **SubagentStop 钩子移除**: 删除了 SubagentStop 钩子配置
  - 移除了 `claude-notifier check-and-notify` 在 SubagentStop 事件中的执行
  - 简化了钩子配置，避免潜在的重复通知
  - 相关文件：`hooks/hooks.json`（第 64-76 行）

## [0.9.0] - 2025-12-11

### Added

- **新增 Skill**: `openspec` - OpenSpec 中文版规范助手技能
  - 位置：`skills/openspec/SKILL.md`
  - 帮助用户使用 OpenSpec 中文版（`@org-hex/openspec-chinese`）工具
  - 提供项目初始化、创建提案、编写规格文档的完整指导
  - 包含规格文档格式要求（Delta 分区、Requirement 语句、Scenario 场景）
  - 提供常用命令速查和问题排查指南
  - 支持规格全生命周期流程管理
  - 当用户提及 `openspec`、规范文档、需求管理等关键词时自动激活

### Changed

- **插件结构优化**: 新增 `skills/` 目录用于存放技能文件
- **文档优化**: 在 README.md 中新增 Skills 部分，说明 OpenSpec 规范助手技能

## [0.8.4] - 2025-11-28

### Added

- **新增 Agent**: `add-git-mcp` - 用于在 `.mcp.json` 文件内配置满足 git-mcp 格式的 MCP 服务器
  - 支持通过 GitHub 仓库地址自动生成 git-mcp 配置
  - 实现对 GitHub 仓库源码和文件的精准索引，避免代码幻觉
  - 提供标准化的 MCP 服务器命名格式：`gitmcp__{repo}__{owner}`
  - 支持命令行和手动配置两种添加方式

### Changed

- **插件配置更新**: 在 `plugin.json` 中新增 `add-git-mcp.md` agent 引用
- **文档优化**: 更新 README.md 中的 agents 列表，包含新增的 git-mcp 配置代理

## [0.8.3] - 2025-11-20

### Changed

- **项目根目录检测逻辑优化**: 优化了 `task-complete-notifier.sh` 脚本中的项目根目录检测逻辑
  - 将项目根目录检测逻辑移动到脚本前面，在立即通知阶段就完成检测
  - 避免了在脚本末尾重复执行相同的检测逻辑
  - 添加了 `Detected project directory: $PROJECT_DIR` 日志记录，便于调试
  - 提升了脚本执行效率，减少了重复代码

## [0.8.2] - 2025-11-20

### Changed

- **通知超时时间优化**: 调整通知弹框的超时时间以确保完整显示
  - 立即通知超时：1s → 8s（`task-complete-notifier.sh:90`）
  - Gemini 总结后通知超时：2s → 8s（`task-complete-notifier.sh:301`）
  - Stop 钩子总超时：20s → 45s（`hooks.json:10`）
  - 脚本全局超时：18s → 43s（`task-complete-notifier.sh:11`）
  - **原因**: 通知弹框从打开到完全关闭至少需要 8 秒
  - **效果**: 确保通知有足够时间完整显示，不会被过早中断

## [0.8.1] - 2025-11-20

### Fixed

- **🐞 修复 Stop hooks 的 stdin 超时中止问题**: 彻底解决了 `● Stop hook failed: The operation was aborted` 的持续性故障
  - **核心问题**: Stop hooks 中第二个钩子 `claude-notifier task-complete` 与第一个钩子存在 stdin 竞争
    - 第一个钩子（`task-complete-notifier.sh`）已经消费了所有 stdin 数据
    - 第二个钩子虽然不需要 stdin，但在某些情况下等待超时
    - 两个钩子串行执行，总耗时接近或超过 Claude Code 的容忍范围
  - **解决方案**:
    1. 将第二个钩子的通知功能整合到 `task-complete-notifier.sh` 开头
    2. 添加立即通知（1 秒超时），在 Gemini 总结前发送
    3. 删除 hooks.json 中多余的第二个钩子
  - **修复效果**:
    - ✅ 消除 stdin 竞争，不再有多个钩子争抢输入流
    - ✅ 避免重复通知（原第二个钩子会导致双重通知）
    - ✅ 缩短总执行时间，不再超时中止
    - ✅ 保留双重通知体验（立即通知 + Gemini 智能总结）
  - **相关文件**:
    - 修改：`scripts/task-complete-notifier.sh`（新增立即通知逻辑）
    - 修改：`hooks/hooks.json`（删除第二个 Stop 钩子）

### Changed

- **Stop hooks 通知机制优化**: 重新设计通知流程，提升用户体验
  - 立即通知（~1 秒内）: "非 gemini 总结：任务完成"（快速反馈）
  - Gemini 总结（~5-15 秒后）: 智能生成的任务摘要（详细描述）
  - 单一钩子内完成所有通知逻辑，避免进程间竞争

### Technical Details

#### 问题机制分析

**修复前的配置**（存在 stdin 竞争）：

```json
"Stop": [
  {
    "hooks": [
      {"command": "bash .../task-complete-notifier.sh", "timeout": 20},  // 消费 stdin
      {"command": "claude-notifier task-complete ...", "timeout": 5}     // stdin 已空，可能超时
    ]
  }
]
```

**修复后的配置**（单一钩子，无竞争）：

```json
"Stop": [
  {
    "hooks": [
      {"command": "bash .../task-complete-notifier.sh", "timeout": 20}  // 内部完成所有通知
    ]
  }
]
```

#### 新增的立即通知逻辑

在 `task-complete-notifier.sh` 第 81-104 行新增：

```bash
# ====== 立即发送初始通知（无需等待 Gemini） ======
log "====== Sending Immediate Notification ======"
log "发送立即通知: 非gemini总结：任务完成"

IMMEDIATE_START=$(date +%s)

# 同步调用，1 秒超时
(
  cd "$PROJECT_DIR" 2>/dev/null || cd /
  timeout 1s claude-notifier task-complete --message "非gemini总结：任务完成" 2>&1 || {
    EXIT_CODE=$?
    if [ $EXIT_CODE -eq 124 ]; then
      echo "⚠️ Immediate notifier timed out (1s)"
    else
      echo "⚠️ Immediate notifier failed with exit code $EXIT_CODE"
    fi
  }
) >> "$LOG_FILE"

IMMEDIATE_END=$(date +%s)
IMMEDIATE_DURATION=$((IMMEDIATE_END - IMMEDIATE_START))

log "立即通知已发送，耗时: ${IMMEDIATE_DURATION}s"
```

#### 执行流程对比

**修复前**（双钩子，存在竞争）：

```plain
Stop Event
    ↓
Hook 1: task-complete-notifier.sh (读取 stdin)
    ├─ 读取 stdin ✅
    ├─ Gemini 总结 (~5-15s)
    └─ 发送通知
    ↓
Hook 2: claude-notifier task-complete
    ├─ 尝试读取 stdin ❌（已空）
    ├─ 可能等待超时
    └─ 发送通知（重复！）
    ↓
总耗时: 20+ 秒，可能超时中止
```

**修复后**（单钩子，无竞争）：

```plain
Stop Event
    ↓
Hook 1: task-complete-notifier.sh
    ├─ 读取 stdin ✅
    ├─ 立即通知 (~1s) ✅
    ├─ Gemini 总结 (~5-15s)
    └─ Gemini 通知 ✅
    ↓
总耗时: ~6-16 秒，稳定完成
```

### References

- 问题分析：本次对话中的详细排查
- 修复脚本：
  - `scripts/task-complete-notifier.sh`（第 81-104 行：新增立即通知）
  - `hooks/hooks.json`（第 4-14 行：删除第二个钩子）

## [0.8.0] - 2025-11-19

### Fixed

- **🔧 修复 Stop hooks 的 stdin 竞争问题**: 解决了任务删除失败和重复通知的根本原因
  - **核心问题**: 多个钩子竞争读取单一 stdin 流，导致 `check-and-notify` 无法获取事件数据
  - **解决方案**:
    1. 创建 `remove-task.ts` 脚本用于直接删除任务（不依赖 stdin）
    2. 在 `task-complete-notifier.sh` 中添加任务删除逻辑
    3. 从 Stop hooks 中移除 `check-and-notify`（避免 stdin 竞争）
  - **修复文件**:
    - 新增：`packages/claude-notifier/src/scripts/remove-task.ts`
    - 修改：`scripts/task-complete-notifier.sh`（添加删除任务逻辑）
    - 修改：`hooks/hooks.json`（移除 Stop 中的 check-and-notify）
  - **效果**:
    - ✅ 任务完成后正确删除，不再产生误报通知
    - ✅ Stop hooks 不再超时或失败
    - ✅ 避免 6 分钟、10 分钟的错误长任务提醒

### Changed

- **Stop hooks 架构优化**: 重新设计 Stop hooks 的钩子组成
  - 移除：`claude-notifier check-and-notify`（避免 stdin 竞争）
  - 保留：`task-complete-notifier.sh`（读取 stdin，生成总结，删除任务）
  - 保留：`claude-notifier task-complete`（发送独立通知）
  - 环境变量支持：`check-and-notify` 新增环境变量降级策略（`CLAUDE_CWD`, `CLAUDE_HOOK_EVENT`）

### Breaking Changes

⚠️ **重要变更**: Stop hooks 配置方式变更

**旧配置**（v0.7.3 及之前）：

```json
"Stop": [
  {
    "hooks": [
      {"command": "bash .../task-complete-notifier.sh", "timeout": 20},
      {"command": "claude-notifier task-complete ...", "timeout": 5},
      {"command": "claude-notifier check-and-notify", "timeout": 5}  // ❌ 已移除
    ]
  }
]
```

**新配置**（v0.8.0）：

```json
"Stop": [
  {
    "hooks": [
      {"command": "bash .../task-complete-notifier.sh", "timeout": 20},
      {"command": "claude-notifier task-complete ...", "timeout": 5}
    ]
  }
]
```

**迁移指南**:

- 如果你自定义了 Stop hooks 配置，请**移除** `claude-notifier check-and-notify`
- `task-complete-notifier.sh` 现在会自动删除任务，无需额外配置
- 其他 hooks（UserPromptSubmit, PreToolUse 等）仍保留 `check-and-notify`

### Technical Details

#### stdin 竞争问题分析

**问题机制**：

1. Claude Code 向每个钩子传递相同的 stdin 数据
2. Node.js stdin 流只能被消费一次（流式读取特性）
3. 第一个钩子（`task-complete-notifier.sh`）读取 stdin 成功
4. 第三个钩子（`check-and-notify`）尝试读取 stdin，但流已被消费
5. `readHookInput()` 500ms 超时后返回 `null`
6. `check-and-notify` 提前返回，删除任务的代码永远不会执行

**新架构**：

```plain
Stop Event
    ↓
┌─────────────────────────────────────────────────────┐
│ Hook 1: task-complete-notifier.sh                  │
│   ✅ 读取 stdin（Session ID, Transcript Path）       │
│   ✅ 提取对话上下文（transcript-reader.ts）          │
│   ✅ 生成 Gemini 总结                                │
│   ✅ 删除任务（tsx remove-task.ts）                  │
├─────────────────────────────────────────────────────┤
│ Hook 2: claude-notifier task-complete              │
│   ✅ 发送独立通知（不依赖 stdin）                    │
└─────────────────────────────────────────────────────┘
```

**对比旧架构**：

- ❌ 第三个钩子无法读取 stdin → 任务无法删除 → 误报通知
- ✅ 现在只有一个钩子读取 stdin → 避免竞争 → 任务正确删除

### References

- 详细分析：`docs/reports/25-1119-stop-hooks-failure-analysis.md`
- 修复脚本：
  - `packages/claude-notifier/src/scripts/remove-task.ts`（新增）
  - `scripts/task-complete-notifier.sh`（修改）
  - `hooks/hooks.json`（修改）

## [0.7.3] - 2025-11-19

### Fixed

- **🐞 修复 Stop hooks 超时导致的中止错误**: 解决了 `● Stop hook failed: The operation was aborted` 的核心问题
  - **问题原因**:
    - `task-complete-notifier.sh` 中的 `claude-notifier` 以后台进程运行（`&`）
    - 在 Windows 环境下，后台子进程未被完全清理
    - 脚本退出时遗留的进程导致 Claude Code 钩子系统超时
  - **修复方案**:
    1. **改为同步调用**: 移除后台运行 `&`，直接执行并等待完成
    2. **新增进程清理函数**: `cleanup_processes()` 强制终止所有子进程
       - 使用 `pgrep -P $$` 查找子进程，`kill -9` 强制终止
       - Windows 特定：使用 `pkill -9 -f "claude-notifier"` 清理残留
    3. **三重清理保障**:
       - 执行后立即清理（notifier 运行完毕）
       - 脚本退出前再次清理（确保无残留）
       - 错误捕获时清理（trap ERR EXIT）
    4. **优化超时时间**: notifier timeout 从 3s 降到 2s（更激进）
  - **效果**: Stop hooks 不再超时，所有 3 个钩子都能正常完成
  - **相关文件**: `scripts/task-complete-notifier.sh:50-65, 260-297, 304-307`

### Changed

- **进程管理策略优化** (`task-complete-notifier.sh`):
  - 后台进程 `(timeout 3s claude-notifier ...) &` → 同步调用 `(timeout 2s claude-notifier ...)`
  - 移除复杂的进程等待逻辑（不再需要 wait、kill -0 检查）
  - 简化脚本结构，提升可靠性

### Technical Details

#### 修复前的问题

**后台进程管理**（第 253-307 行）：

```bash
# 后台运行
(timeout 3s claude-notifier ...) &
NOTIFIER_PID=$!

# 尝试等待 4 秒，检查进程状态
for i in $(seq 1 20); do
  if ! kill -0 $NOTIFIER_PID 2>/dev/null; then
    break
  fi
  sleep 0.2
done

# 非阻塞等待（可能遗留子进程）
wait $NOTIFIER_PID 2>/dev/null || true
```

**问题**：

- Windows Git Bash 环境下，`wait` 可能无法正确等待子进程
- `timeout` 命令的子进程清理不彻底
- 脚本退出时，后台进程可能仍在运行

#### 修复后的实现

**同步调用 + 强制清理**：

```bash
# 1. 新增清理函数
cleanup_processes() {
  # 清理所有子进程
  if command -v pgrep &> /dev/null; then
    CHILD_PIDS=$(pgrep -P $$ 2>/dev/null || true)
    if [ -n "$CHILD_PIDS" ]; then
      kill -9 $CHILD_PIDS 2>/dev/null || true
    fi
  fi

  # Windows 特定清理
  if [ "$(uname -o 2>/dev/null || echo '')" = "Msys" ] || [ -n "${WINDIR:-}" ]; then
    pkill -9 -f "claude-notifier" 2>/dev/null || true
  fi
}

# 2. 错误捕获
trap 'cleanup_processes; log "Script interrupted..."; exit 0' ERR EXIT

# 3. 同步调用（不用 &）
(timeout 2s claude-notifier ...) >> "$LOG_FILE"

# 4. 立即清理
cleanup_processes

# 5. 退出前再次清理
cleanup_processes
echo "$OUTPUT_JSON"
exit 0
```

#### 清理保障机制

| 清理时机     | 触发条件          | 代码位置                  |
| ------------ | ----------------- | ------------------------- |
| 执行后清理   | notifier 运行完毕 | 第 295 行                 |
| 退出前清理   | 脚本正常退出      | 第 306 行                 |
| 错误捕获清理 | 脚本异常/中断     | trap ERR EXIT（第 67 行） |

#### Windows 环境特殊处理

Windows Git Bash （MSYS） 环境下的进程管理问题：

- 子进程可能不会被父进程的 `wait` 正确回收
- `timeout` 命令的实现与 Linux 不同
- 需要额外使用 `pkill -f` 按名称强制清理

**检测逻辑**：

```bash
if [ "$(uname -o 2>/dev/null || echo '')" = "Msys" ] || [ -n "${WINDIR:-}" ]; then
  pkill -9 -f "claude-notifier" 2>/dev/null || true
fi
```

### Testing

验证修复效果的方法：

1. **观察钩子执行**：不应再出现 `running stop hooks… 3/4` 卡住
2. **检查日志**：查看 `/tmp/claude-code-task-complete-notifier-logs/` 最新日志
   - 应该看到 `Cleanup verified` 和 `All child processes terminated`
   - notifier 应该在 2 秒内完成
3. **检查进程残留**：
   ```bash
   ps aux | grep claude-notifier  # 应该无残留进程
   ```

### References

- 问题排查：本次对话中的详细分析
- 修复脚本：`scripts/task-complete-notifier.sh`
- 相关日志：`/tmp/claude-code-task-complete-notifier-logs/2025-11-19__21-42-27__*.log`（旧版本）

## [0.7.2] - 2025-11-19

### Fixed

- **🐞 修复 `check-and-notify` 在 Stop 事件的逻辑错误**
  - **问题**: 当 hookInput 为 null 时，仍然执行后续逻辑，导致不必要的处理
  - **修复**: 添加提前返回逻辑，当 hookInput 为 null 时立即返回，避免执行无效操作
  - **效果**: 提升 Stop hooks 的执行性能和稳定性
  - **相关包**: `@ruan-cat/claude-notifier@0.8.2`

### Changed

- **Stop hooks 配置优化** (`hooks.json`):
  - 调整钩子执行顺序：`check-and-notify` 现在在 `task-complete-notifier.sh` 之前执行
  - 移除 `cleanup-orphan-processes.sh`（已不再需要）

### Removed

- **移除进程清理脚本**: 删除 `cleanup-orphan-processes.sh`
  - `@ruan-cat/claude-notifier` 的改进已解决进程清理问题
  - 简化 Stop hooks 配置，减少不必要的复杂性

## [0.7.1] - 2025-11-19

### Fixed

- **🐞 修复 Stop hooks 超时和逻辑错误**
  - **问题 1**: `check-and-notify` 在 Stop 事件时执行了错误的逻辑
    - **原因**: 代码要求 `stop_hook_active === true`，但 Claude Code 传递的值总是 `false`
    - **影响**: Stop 事件时没有删除任务，反而执行了"清理和通知"逻辑
    - **修复**: 移除对 `stop_hook_active === true` 的判断，只要是 Stop/SubagentStop 事件就删除任务
    - **相关包**: `@ruan-cat/claude-notifier@0.8.1`

  - **问题 2**: `cleanup-orphan-processes.sh` 执行超时（14 秒 > 10 秒 timeout）
    - **原因**: PowerShell 查找到 52 个长时间运行的 npx 进程，逐个尝试杀死，每次失败都耗费时间
    - **优化**:
      1. 限制最多处理 10 个进程（`Select-Object -First 10`）
      2. 使用后台并行执行 `taskkill`，不等待每个命令输出
      3. 只等待 1 秒让 taskkill 完成
    - **效果**: 执行时间从 14 秒降低到 3-5 秒
    - **配置**: timeout 从 10 秒增加到 15 秒（保险起见）

### Changed

- **Stop hooks 配置调整** (`hooks.json`):
  - `cleanup-orphan-processes.sh` 的 timeout: `10` → `15` 秒

- **性能优化** (`cleanup-orphan-processes.sh`):
  - 预期清理时间： `8` → `6` 秒
  - 批量并行处理进程，显著提升效率

## [0.7.0] - 2025-11-19

### Fixed

- **🐞 进程堆积问题**: 修复了高强度使用钩子后导致大量 node/npx 进程堆积的严重性能问题
  - **问题原因**:
    1. `PostToolUse` 钩子触发频率过高，每次工具调用都会启动新进程
    2. 所有钩子使用 `pnpm dlx` 每次都下载包，创建多个进程链
    3. 后台进程管理使用强制 `kill`，导致子进程变成孤儿进程
    4. Windows 平台的 `timeout` 命令无法正确清理进程树
  - **影响范围**:
    - 使用 100 次工具 = ~200 次 `pnpm dlx` 调用
    - 任务管理器显示大量僵尸 node.exe/npx.exe 进程
    - 系统性能下降，内存占用增加
  - **修复方案**:
    1. ✅ 移除 `PostToolUse` 钩子（保留 `PreToolUse`）
    2. ✅ 所有钩子改用预安装的全局包 `claude-notifier`
    3. ✅ 改进后台进程管理，不再强制 kill
    4. ✅ 新增进程清理脚本 `cleanup-orphan-processes.sh`

### Added

- **进程清理脚本**: 新增 `cleanup-orphan-processes.sh`
  - 自动检测并清理孤儿 node/npx 进程
  - 支持 Windows 和 Unix-like 系统
  - 针对性清理 claude-notifier、gemini、长时间运行的 npx 进程
  - 在 Stop 钩子中自动调用，确保进程不堆积

### Changed

- **钩子配置优化**:
  - ❌ 移除 `PostToolUse` 钩子（触发频率过高）
  - ✅ 保留 `PreToolUse` 钩子
  - 🔄 所有钩子命令从 `pnpm dlx @ruan-cat/claude-notifier@latest` 改为 `claude-notifier`
  - ➕ Stop 钩子新增清理脚本调用

- **后台进程管理改进** (`task-complete-notifier.sh`):
  - 使用预安装的 `claude-notifier` 而非 `pnpm dlx`
  - 不再强制 kill 进程，让 `timeout` 命令自然处理超时
  - 优化超时时间：5 秒 → 3 秒
  - 改进的等待策略，避免创建孤儿进程

### Breaking Changes

⚠️ **需要手动安装全局依赖**

本版本改用预安装的全局包，使用前必须安装：

```bash
# 必需：安装 claude-notifier
pnpm add -g @ruan-cat/claude-notifier
# 或使用 npm
npm install -g @ruan-cat/claude-notifier

# 必需：安装 tsx
pnpm add -g tsx

# 可选：安装 gemini（用于 AI 摘要）
npm install -g @google/generative-ai-cli
```

验证安装：

```bash
claude-notifier --version
tsx --version
gemini --version  # 可选
```

### Performance

**性能提升**:

- 进程创建减少 ~50%（移除 PostToolUse）
- 僵尸进程几乎为 0（自动清理）
- 响应速度更快（使用预安装包）

### Technical Details

#### 修复前后对比

**修复前** (hooks.json):

```json
{
	"PostToolUse": [{ "command": "pnpm dlx @ruan-cat/claude-notifier@latest ..." }],
	"PreToolUse": [{ "command": "pnpm dlx @ruan-cat/claude-notifier@latest ..." }]
}
```

- 每次工具调用 = 2 次 `pnpm dlx` = ~4-6 个进程

**修复后**:

```json
{
	"PreToolUse": [{ "command": "claude-notifier ..." }],
	"Stop": [{ "command": "bash .../task-complete-notifier.sh" }, { "command": "bash .../cleanup-orphan-processes.sh" }]
}
```

- PreToolUse: 1 次轻量级调用
- Stop: 自动清理孤儿进程

#### 进程管理改进

**修复前** (task-complete-notifier.sh:248-274):

```bash
# 后台运行，然后强制 kill
pnpm dlx ... &
NOTIFIER_PID=$!
# 6 秒后
kill $NOTIFIER_PID  # ❌ 只杀父进程，子进程变孤儿
```

**修复后**:

```bash
# 使用预安装包 + timeout 自然超时
timeout 3s claude-notifier ... &
# 不再强制 kill，让 timeout 处理
# cleanup-orphan-processes.sh 会清理残留
```

### References

- 问题分析：`.github/prompts/index.md` （任务截图和排查过程）
- 修复的脚本：
  - `hooks/hooks.json` （移除 PostToolUse，改用全局包）
  - `scripts/task-complete-notifier.sh` （改进进程管理）
  - `scripts/cleanup-orphan-processes.sh` （新增）

## [0.6.7] - 2025-11-19

### Fixed

- **🐞 Plugin Hooks 重复加载错误**: 修复了 `Duplicate hooks file detected` 错误
  - **问题原因**: Claude Code 会自动加载标准位置的 `hooks/hooks.json`，无需在 `plugin.json` 中显式引用
  - **错误表现**:
    - `Hook load failed: Duplicate hooks file detected`
    - 插件加载失败，所有 hooks 功能无法使用
  - **修复方案**: 删除 `plugin.json` 中的 `"hooks": "./hooks/hooks.json"` 配置
  - **技术说明**:
    - Claude Code 插件系统会**自动加载** `hooks/hooks.json`
    - `plugin.json` 的 `hooks` 字段仅用于引用**额外的** hooks 文件（非标准位置）
    - 引用标准位置的 hooks 文件会导致重复加载

## [0.6.6] - 2025-11-17

### Added

- **新增 Agent**: `migrate-iconify-use-pure-admin` - 用于将 pure-admin 的 iconify 图标方案迁移到任意 vite+vue3 项目
  - 帮助项目快速集成在线和离线的 iconify 图标系统
  - 提供完整的迁移指南和最佳实践建议
  - 支持离线图标预加载、在线图标和 useRenderIcon Hook

## [0.6.5] - 2025-11-17

### Fixed

- **🐞 Hook 输出格式兼容性问题**: 修复了 Claude Code 版本升级后导致的 `● Stop hook failed: The operation was aborted` 错误
  - **问题原因**: Claude Code 新版本改变了 Hook 输出格式规范
    - **旧格式**: 使用 `{"decision": "approve"}` 表示允许继续
    - **新规范**: `decision` 字段只接受 `"block"` 或不设置（undefined）
    - **结果**: 使用 `"approve"` 导致 hook 被中止并报错
  - **影响范围**:
    - `task-complete-notifier.sh` (Stop hook): 2 处返回格式错误
    - `user-prompt-logger.sh` (UserPromptSubmit hook): 1 处返回格式错误
    - 所有使用这些 hooks 的功能都会失败
  - **修复方案**: 更新为符合新规范的输出格式
    - 错误陷阱： `{"decision": "approve"}` → `{}`（空 JSON）
    - 正常输出： `{"decision": "approve", "additionalContext": "..."}` → `{"continue": true, "stopReason": "..."}`
    - UserPromptSubmit: `{"decision": "approve"}` → `{}`

### Technical Details

#### Hook 输出格式规范变更

根据 Claude Code 最新文档（https://code.claude.com/docs/en/hooks.md）：

**Stop/SubagentStop 事件**:

```json
{
  "decision": "block" | undefined,  // 只接受 "block" 或不设置
  "reason": "阻塞原因"               // decision 为 "block" 时必需
}
```

**通用字段**（所有事件适用）:

```json
{
	"continue": true, // 明确指示是否继续执行
	"stopReason": "string" // 可选的停止原因说明
}
```

**要点**:

- ❌ `"approve"` 和 `"proceed"` 不再是有效的 decision 值
- ✅ 允许继续时应该不设置 `decision` 字段，或使用 `{"continue": true}`
- ✅ 返回空 JSON `{}` 或 exit code 0 也表示允许继续

#### 修复前后对比

**修复前** (task-complete-notifier.sh:48, 259):

```bash
# 错误陷阱
trap 'echo "{\"decision\": \"approve\"}"; exit 0' ERR EXIT  # ❌

# 正常输出
OUTPUT_JSON="{\"decision\": \"approve\", \"additionalContext\": \"✅ 任务总结: ${SUMMARY}\"}"  # ❌
```

**修复后**:

```bash
# 错误陷阱
trap 'echo "{}"; exit 0' ERR EXIT  # ✅ 返回空 JSON

# 正常输出
OUTPUT_JSON="{\"continue\": true, \"stopReason\": \"✅ 任务总结: ${SUMMARY}\"}"  # ✅ 使用新格式
```

**修复前** (user-prompt-logger.sh:60):

```bash
echo "{\"decision\": \"approve\"}"  # ❌
```

**修复后**:

```bash
echo "{}"  # ✅ 返回空 JSON，允许继续处理
```

### Testing

修复后应该验证：

1. Stop hook 正常执行，不再出现 "operation was aborted" 错误
2. UserPromptSubmit hook 正常执行
3. 任务完成通知功能正常工作
4. Gemini 总结功能正常工作
5. 日志正常记录

### References

- Claude Code Hooks 文档： https://code.claude.com/docs/en/hooks.md
- 修复的脚本：
  - `scripts/task-complete-notifier.sh` (2 处修复）
  - `scripts/user-prompt-logger.sh` (1 处修复）

## [0.6.4] - 2025-11-07

### Changed

- **任务总结提示词优化**: 新增强制中文输出要求，确保 Gemini 生成的任务摘要始终使用中文，避免出现英文或其他语言

## [0.6.3] - 2025-11-07

### Fixed

- **🐞 对话历史解析格式错误**: 修复了 transcript-reader.ts 无法正确解析 Claude Code transcript.jsonl 文件格式的关键问题
  - **问题原因**: 解析逻辑期望的消息格式与 Claude Code 实际生成的格式不匹配
    - **期望格式**: 每行直接是 `{role: "user", content: "..."}`
    - **实际格式**: 每行是 `{type: "user", message: {role: "user", content: "..."}}`
  - **影响范围**:
    - `analyzeConversation` 函数无法找到任何有效消息
    - `userMessages` 和 `assistantMessages` 数组始终为空
    - `generateSummary` 总是返回默认值 "任务处理完成"
    - 钩子无法提取有效的对话上下文供 Gemini 使用
  - **修复方案**:
    1. 新增 `TranscriptLine` 接口定义真实的 JSONL 格式
    2. 修改 `readTranscript` 函数正确解析嵌套的消息结构
    3. 只提取 `type === "user"` 或 `type === "assistant"` 的行
    4. 从 `transcriptLine.message` 中获取真正的消息对象

### Technical Details

#### 修复前的解析逻辑

```typescript
// 错误：直接解析为 Message，期望顶层就有 role 字段
const msg = JSON.parse(line) as Message;
messages.push(msg);

// analyzeConversation 检查
if (msg.role === "user") { ... }  // ❌ role 不在顶层
```

#### 修复后的解析逻辑

```typescript
// 正确：先解析为 TranscriptLine，再提取嵌套的 message
const transcriptLine = JSON.parse(line) as TranscriptLine;

if ((transcriptLine.type === "user" || transcriptLine.type === "assistant") && transcriptLine.message) {
	messages.push(transcriptLine.message); // ✅ 提取真正的消息对象
}
```

#### Claude Code 实际的 transcript.jsonl 格式

```json
{
  "type": "user",
  "message": {
    "role": "user",
    "content": "你好？你是什么模型啊？"
  },
  "uuid": "3c37859f-a9f2-40aa-a98c-9edc831847d9",
  "timestamp": "2025-11-06T21:06:26.835Z"
}

{
  "type": "assistant",
  "message": {
    "role": "assistant",
    "content": [
      {"type": "text", "text": "你好！我是 Claude Code..."}
    ],
    "model": "kimi-k2-turbo-preview"
  },
  "uuid": "5ff8f34b-b284-4229-970b-bab98195825a"
}
```

### Testing

测试结果确认修复成功：

**测试文件 1**: `d2de3058-8439-4374-803c-0db866cb1ede.jsonl`

```plain
✅ 修复前: "任务处理完成" (6 字符)
✅ 修复后: "你好？你是什么模型啊？\n\n我是 Claude Code，使用的是 Claude 3.5 Sonnet 模型。"
```

**测试文件 2**: `300b35d9-f468-4005-9811-2f6edf73b351.jsonl`

```plain
✅ 修复前: "任务处理完成" (6 字符)
✅ 修复后: "运行 vue-tsc --build 命令...\n\n已完成类型检查，发现 403 个类型错误..."
```

**关键词提取测试**:

```bash
tsx transcript-reader.ts <file> --format=keywords
✅ 输出: "Claude, 你好, 我是, Code, Sonnet, 模型, ..."
```

### References

- 修复的脚本：`scripts/transcript-reader.ts:43-48, 186-213`
- 相关日志分析：
  - `C:\Users\pc\AppData\Local\Temp\claude-code-task-complete-notifier-logs\2025-11-07__00-03-46__*.log`
  - 所有日志显示 "Extracted Context Length: 6 characters" （仅包含默认文本）

## [0.6.2] - 2025-11-06

### Fixed

- **🐞 钩子上下文读取失败**: 修复了 transcript-reader.js 因 ES Module 错误无法读取对话上下文的问题
  - **问题原因**: `transcript-reader.js` 使用 CommonJS 的 `require()` 语法，但父级 package.json 设置了 `"type": "module"`
  - **错误信息**: `ReferenceError: require is not defined in ES module scope`
  - **影响范围**:
    - `task-complete-notifier.sh`: 无法提取对话上下文，导致 Gemini 总结失败
    - 所有日志显示错误信息而非有效的任务摘要
  - **修复方案**:
    1. 将 `transcript-reader.js` 改为 `transcript-reader.ts`，使用 TypeScript + ES Module
    2. 创建 `parse-hook-data.ts` 解析钩子 JSON 输入（支持 Windows 路径转义）
    3. 使用全局 `tsx` 命令运行 TypeScript 文件
    4. 添加降级机制：tsx 不存在时使用 grep/sed 提取

### Changed

- **脚本迁移至 TypeScript**:
  - `transcript-reader.js` → `transcript-reader.ts`
  - 新增 `parse-hook-data.ts` 用于 JSON 解析
  - 添加完整的 TypeScript 类型定义
  - 改进错误处理和日志记录

- **Windows 路径支持增强**:
  - 修复 JSON 解析器无法处理 Windows 路径中的反斜杠问题
  - 实现智能转义：自动将单反斜杠转为双反斜杠
  - 兼容 Git Bash 和 PowerShell 环境

### Technical Details

#### 修复前的错误

日志显示的错误信息：

```plain
file:///C:/Users/pc/.claude/plugins/.../transcript-reader.js:15
const fs = require("fs");
           ^
ReferenceError: require is not defined in ES module scope
```

Gemini 收到的是错误信息而非上下文，导致总结失败。

#### 修复后的实现

**新文件结构**：

- `transcript-reader.ts` - TypeScript 版本，使用 `import` 语法
- `parse-hook-data.ts` - JSON 解析器，处理 Windows 路径转义

**运行方式**：

```bash
# 使用 tsx 运行 TypeScript 文件
tsx transcript-reader.ts "$TRANSCRIPT_PATH" --format=summary
tsx parse-hook-data.ts session_id < hook-data.json
```

**降级策略**：

```bash
# 检查 tsx 是否可用
if command -v tsx &> /dev/null; then
  # 使用 TypeScript 版本
  tsx transcript-reader.ts "$TRANSCRIPT_PATH" --format=summary
else
  # 记录 tsx 不存在的情况到日志
  log "WARNING: tsx not available, using default summary"
  SUMMARY="任务处理完成"
fi
```

#### Windows 路径转义问题

**问题**：钩子传入的 JSON 包含未转义的反斜杠

```json
{ "transcript_path": "C:\Users\pc\.claude\projects\..." }
```

**解决方案**：智能转义算法

```typescript
// 1. 暂存已转义的双反斜杠
input = input.replace(/\\\\/g, "\x00");
// 2. 将所有单反斜杠转为双反斜杠
input = input.replace(/\\/g, "\\\\");
// 3. 恢复双反斜杠
input = input.replace(/\x00/g, "\\\\");
```

### Testing

测试结果确认修复成功：

- ✅ JSON 解析正常（Session ID、Transcript Path 正确提取）
- ✅ transcript-reader.ts 成功执行
- ✅ 对话上下文正确提取
- ✅ Gemini 总结功能恢复正常
- ✅ Windows 路径正确处理

### References

- 修复的脚本：
  - `scripts/transcript-reader.ts` （新）
  - `scripts/parse-hook-data.ts` （新）
  - `scripts/task-complete-notifier.sh` （更新）
- 删除的文件：
  - `scripts/transcript-reader.js` （已废弃）

## [0.6.1] - 2025-11-04

### Fixed

- **🐞 钩子决策类型错误**: 修复了钩子返回值导致 Claude Code 内部故障的严重问题
  - **问题原因**: 钩子脚本返回了 `{"decision": "proceed"}`，但 Claude Code 只接受 `approve` 或 `block` 两种决策类型
  - **错误信息**: `Error: Unknown hook decision type: proceed. Valid types are: approve, block`
  - **影响范围**:
    - `user-prompt-logger.sh`: UserPromptSubmit 钩子无法正常工作
    - `task-complete-notifier.sh`: Stop 钩子导致 Claude Code 崩溃
  - **修复方案**: 将所有钩子脚本的返回值从 `"proceed"` 改为 `"approve"`
    - `user-prompt-logger.sh:60`: 快速返回时的决策类型
    - `task-complete-notifier.sh:48`: 错误陷阱中的决策类型
    - `task-complete-notifier.sh:247`: 正常输出时的决策类型

### Technical Details

#### 修复前的代码（导致崩溃）

```bash
# user-prompt-logger.sh:60
echo "{\"decision\": \"proceed\"}"  # ❌ 错误的决策类型

# task-complete-notifier.sh:48
trap 'echo "{\"decision\": \"proceed\"}"; exit 0' ERR EXIT  # ❌ 错误的决策类型

# task-complete-notifier.sh:247
OUTPUT_JSON="{\"decision\": \"proceed\", ...}"  # ❌ 错误的决策类型
```

#### 修复后的代码（正常工作）

```bash
# user-prompt-logger.sh:60
echo "{\"decision\": \"approve\"}"  # ✅ 正确的决策类型

# task-complete-notifier.sh:48
trap 'echo "{\"decision\": \"approve\"}"; exit 0' ERR EXIT  # ✅ 正确的决策类型

# task-complete-notifier.sh:247
OUTPUT_JSON="{\"decision\": \"approve\", ...}"  # ✅ 正确的决策类型
```

#### 钩子决策类型规范

根据 Claude Code 官方文档，钩子返回的 JSON 必须包含 `decision` 字段，且只支持两种值：

| 决策类型  | 说明                       | 使用场景                     |
| --------- | -------------------------- | ---------------------------- |
| `approve` | 允许操作继续               | 正常执行，不阻塞 Claude Code |
| `block`   | 阻止操作继续，显示阻塞消息 | 需要用户确认或满足特定条件   |

**重要**: `proceed` 不是有效的决策类型，会导致 Claude Code 抛出异常并崩溃。

### References

- 修复的脚本：
  - `scripts/user-prompt-logger.sh`
  - `scripts/task-complete-notifier.sh`
- 官方文档：[Claude Code Hooks Reference](https://docs.claude.com/en/docs/claude-code/hooks)

## [0.6.0] - 2025-11-04

### Added

- **完整对话历史读取**: 新增 `transcript-reader.js` JSONL 解析器
  - 读取完整的对话历史，不再限制消息数量
  - 支持三种输出格式：summary（摘要）、full（完整）、keywords（关键词）
  - 智能提取用户消息、Agent 响应、工具调用信息
  - 智能截断长文本，避免超过 Gemini token 限制

- **双钩子协作机制**: 实现 UserPromptSubmit 和 Stop 钩子协作
  - `user-prompt-logger.sh`: 在 UserPromptSubmit 钩子中初始化会话日志，记录用户输入
  - `task-complete-notifier.sh`: 在 Stop 钩子中读取完整上下文，生成总结
  - 快速返回（UserPromptSubmit < 1s，Stop < 15s），不阻塞 Claude Code

- **增强的总结生成**: 改进 Gemini 总结策略
  - 基于完整对话历史生成上下文（不再只读取最后 5 条）
  - 三级降级策略：gemini-2.5-flash → gemini-2.5-pro → 关键词提取
  - 提取第一个用户请求、最近交互、最后响应，构建结构化上下文
  - 更准确的总结结果，显著减少"任务处理完成"的空洞摘要

### Changed

- **上下文提取优化**: 从"读取最后 5 条，每条 500 字符"改为"读取全部，智能截断"
  - 旧实现：`lines.slice(-5)` + `substring(0, 500)`
  - 新实现：读取所有消息，按重要性智能截断（第一个请求 800 字符，最近交互 600 字符，最后响应 800 字符）
  - 总上下文限制：3000 字符（可配置）

- **日志记录增强**: 更详细的日志信息
  - 记录提取的上下文长度
  - 记录 Gemini 原始输出（便于调试）
  - 记录每次尝试的结果和耗时

- **钩子配置更新**: 在 hooks.json 中添加 UserPromptSubmit 钩子
  - 保留原有的所有钩子配置
  - 添加 `user-prompt-logger.sh` 到 UserPromptSubmit
  - 更新 Stop 钩子超时时间为 15 秒

### Fixed

- **上下文缺失问题**: 修复 Gemini 总结总是生成"任务处理完成"的根本原因
  - 问题原因：只读取最后 5 条消息且每条只截取 500 字符，导致上下文不足
  - 解决方案：读取完整对话历史，智能提取关键部分
  - 结果：Gemini 现在能基于完整上下文生成有意义的总结

- **关键词提取改进**: 优化降级策略中的关键词提取
  - 移除常见停用词（中文和英文）
  - 统计词频，返回前 10 个高频关键词
  - 作为 Gemini 失败时的兜底方案

### Technical Details

#### 新增文件

1. **transcript-reader.js** - 对话历史解析器

   ```javascript
   // 使用方式
   node transcript-reader.js /path/to/transcript.jsonl --format=summary
   ```

2. **user-prompt-logger.sh** - UserPromptSubmit 钩子
   ```bash
   # 记录到会话日志
   session_{SESSION_ID}_{TIMESTAMP}.log
   ```

#### 核心改进对比

| 对比项     | v0.5.1                   | v0.6.0                          |
| ---------- | ------------------------ | ------------------------------- |
| 上下文读取 | 最后 5 条，每条 500 字符 | 完整历史，智能截断 3000 字符    |
| 钩子数量   | 1 个（Stop）             | 2 个（UserPromptSubmit + Stop） |
| 解析方式   | 内联 Node.js 脚本        | 独立 transcript-reader.js       |
| 总结质量   | 经常返回"任务处理完成"   | 基于完整上下文的有意义总结      |

#### 架构设计

```plain
UserPromptSubmit  ──→  user-prompt-logger.sh
                        ├─ 初始化会话日志
                        └─ 记录用户输入

[Claude Code 处理中...]

Stop              ──→  task-complete-notifier.sh
                        ├─ 调用 transcript-reader.js
                        ├─ 生成 Gemini 总结
                        └─ 发送桌面通知
```

### Migration Guide

无需手动迁移。更新到 0.6.0 后，所有改进将自动生效：

1. UserPromptSubmit 钩子会自动开始记录用户输入
2. Stop 钩子会自动使用新的解析器读取完整上下文
3. Gemini 总结质量将显著提升

### References

- 设计文档：`docs/reports/25-1104-claude-code-conversation-context-improvement.md`
- 核心脚本：`scripts/transcript-reader.js`, `scripts/user-prompt-logger.sh`
- 改进的 Stop 钩子：`scripts/task-complete-notifier.sh`

## [0.5.1] - 2025-11-03

### Fixed

- **🐞 Stop hook 阻塞问题**: 修复了 `● Stop hook prevented continuation` 导致 Claude Code 无法继续执行的严重问题
  - **问题原因 1**：`tee` 命令导致 I/O 管道阻塞
    - 在 Gemini API 调用中使用 `2>&1 | tee -a "$LOG_FILE"` 同时记录日志和捕获输出
    - 管道操作在 Windows Git Bash 环境中可能挂起
  - **问题原因 2**：`pnpm dlx` 调用挂起
    - 通知器使用 `pnpm dlx` 可能需要下载包，时间不可控
    - Windows 环境下 `timeout` 命令对进程组的控制不可靠
  - **问题原因 3**：缺少全局错误处理
    - 没有错误陷阱确保脚本总是返回成功
    - 异常情况下会阻塞 Claude Code

- **修复方案**：
  1. 移除 `tee` 命令，改用分离的日志记录方式
     - 先捕获完整输出到变量
     - 再分别写入日志文件和提取结果
     - 避免管道阻塞
  2. 通知器后台运行
     - 使用子进程 `(...)&` 在后台执行
     - 不等待通知器完成，主脚本立即继续
     - 添加 8 秒超时保护
  3. 添加错误陷阱
     - 使用 `trap` 捕获 `ERR` 和 `EXIT` 信号
     - 确保脚本总是返回 `{"decision": "proceed"}`
     - 防止异常导致 hook 阻塞
  4. 优化超时时间
     - Gemini flash: 5s（快速响应）
     - Gemini pro: 5s（从 8s 优化）
     - Default model: 4s（更短超时）
     - 通知器： 8s（后台运行）

- **测试结果**：
  - ✅ 脚本在约 17 秒内完成（包括 3 次 Gemini 调用）
  - ✅ 返回有效的 JSON 输出：`{"decision": "proceed", "additionalContext": "..."}`
  - ✅ 即使 Gemini 和通知器失败，也能正常返回
  - ✅ 不再阻塞 Claude Code

### Technical Details

#### 修复前的代码（会阻塞）

```bash
# 问题 1: tee 命令导致管道阻塞
SUMMARY=$(timeout 5s gemini ... 2>&1 | tee -a "$LOG_FILE" | head -n 1)

# 问题 2: pnpm dlx 可能挂起，且等待完成
NOTIFIER_OUTPUT=$(pnpm dlx @ruan-cat/claude-notifier@latest task-complete --message "$SUMMARY" 2>&1)

# 问题 3: 缺少错误处理
# 如果任何步骤失败，脚本就会挂起或返回错误
```

#### 修复后的代码（不阻塞）

```bash
# 修复 1: 分离日志记录和输出捕获
GEMINI_OUTPUT=$(timeout 5s gemini ... 2>&1 || echo "")
echo "$GEMINI_OUTPUT" >> "$LOG_FILE" 2>/dev/null || true
SUMMARY=$(echo "$GEMINI_OUTPUT" | head -n 1 | tr -d '\n')

# 修复 2: 通知器后台运行
(
  cd "$PROJECT_DIR" 2>/dev/null || cd /
  timeout 8s pnpm dlx @ruan-cat/claude-notifier@latest task-complete --message "$SUMMARY" >> "$LOG_FILE" 2>&1
) &
log "Notifier started in background (PID: $!)"

# 修复 3: 错误陷阱确保总是成功返回
trap 'log "Script interrupted, returning success"; echo "{\"decision\": \"proceed\"}"; exit 0' ERR EXIT
```

### References

- 问题分析：参见 `.github/prompts/index.md` 第 86-151 行
- 修复代码：`scripts/task-complete-notifier.sh`

## [0.5.0] - 2025-11-03

### Added

- **完整日志记录机制**: 新增自动日志记录系统
  - 日志位置：`%TEMP%\claude-code-task-complete-notifier-logs\`（Windows）或 `/tmp/claude-code-task-complete-notifier-logs/`（Linux/Mac）
  - 日志文件命名：`YYYY-MM-DD__HH-mm-ss__工作目录.log`
  - 记录内容：Hook 输入数据、对话上下文、Gemini prompt、响应、执行时间统计
  - 日志函数：`log()` 函数同时输出到控制台和日志文件

- **对话历史解析功能**: 从 `transcript_path` 读取对话历史
  - 支持 JSONL 格式解析（每行一个 JSON 对象）
  - 提取最近 5 条消息的用户和助手内容
  - 限制每条消息 500 字符，避免 prompt 过长
  - 智能组合成有意义的上下文摘要

- **多模型降级策略**: 实现三级模型选择机制
  - 级别 1：`gemini-2.5-flash`（5 秒超时，快速响应）
  - 级别 2：`gemini-2.5-pro`（8 秒超时，高质量总结）
  - 级别 3：默认模型（5 秒超时）
  - 降级策略：使用对话上下文前 50 字符

- **执行时间统计**: 记录每个 Gemini 调用的执行时间
  - 帮助分析和优化模型选择
  - 监控性能表现

- **详细功能文档**: 新增 `TASK_COMPLETE_NOTIFIER_README.md`
  - 完整的问题分析和解决方案说明
  - 模型选择建议和性能对比
  - 使用方法和调试指南
  - 示例日志展示

### Fixed

- **🐞 核心问题修复**: 修复了 Gemini 总结总是返回"任务已完成"的根本问题
  - **问题原因**：Stop 钩子不包含 `tool_input` 字段
  - **原始代码**：错误地尝试从 `data.tool_input?.description` 提取任务描述
  - **导致结果**：`TASK_DESCRIPTION` 始终为默认值"任务"，Gemini 收到的 prompt 过于简单
  - **解决方案**：从 `transcript_path` 读取完整对话历史并提取有意义的上下文

- **对话上下文提取**: 实现正确的数据提取逻辑
  - 使用 Node.js 解析 JSONL 格式的会话历史
  - 提取用户消息和助手响应的文本内容
  - 支持数组和字符串两种内容格式
  - 过滤空消息和无效数据

- **Gemini Prompt 优化**: 改进发送给 Gemini 的 prompt
  - 提供实际的对话内容而非空洞的"任务"
  - 包含明确的输出格式要求和示例
  - 清晰的字数限制（5-20 字）
  - 增强的上下文描述

### Changed

- **摘要长度调整**: 将最大长度从 20 字符扩展到 50 字符
  - 允许更详细的任务描述
  - 超过 50 字符时自动截断并添加 `...`

- **错误处理增强**: 改进 Gemini 调用的错误处理
  - 使用 `2>&1` 捕获错误输出并记录到日志
  - 使用 `tee` 同时输出到控制台和日志文件
  - 检查结果长度判断是否需要重试

- **超时策略优化**: 调整不同模型的超时时间
  - flash 模型：5 秒（符合快速响应需求）
  - pro 模型：8 秒（留出更多时间保证质量）
  - 默认模型：5 秒

### Technical Details

#### Stop 钩子的实际数据格式

```json
{
	"session_id": "abc123",
	"transcript_path": "~/.claude/projects/.../session.jsonl",
	"permission_mode": "default",
	"hook_event_name": "Stop",
	"stop_hook_active": true
}
```

**重要发现**：Stop 钩子**不包含** `tool_input`、`cwd` 或 `conversationMessages` 字段。

#### 对话历史文件格式

transcript_path 指向的 JSONL 文件格式：

```jsonl
{"role":"user","content":[{"type":"text","text":"用户消息"}]}
{"role":"assistant","content":[{"type":"text","text":"助手响应"}]}
```

#### 模型性能对比

| 模型             | 平均响应时间 | 总结质量 | 推荐场景               |
| ---------------- | ------------ | -------- | ---------------------- |
| gemini-2.5-flash | 1-3 秒       | 良好     | 快速通知，简单任务     |
| gemini-2.5-pro   | 3-6 秒       | 优秀     | 复杂任务，需要精准表达 |

**实施策略**：优先使用 flash（速度），失败时切换 pro（质量），确保在 5-8 秒内完成。

### Breaking Changes

无破坏性变更。所有改进都向后兼容。

### Migration Guide

无需迁移。现有用户更新到 0.5.0 后将自动享受改进的总结功能。

### Debugging

如果遇到总结问题，可以查看详细日志：

```powershell
# Windows
cd $env:TEMP\claude-code-task-complete-notifier-logs
Get-Content (Get-ChildItem | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName

# Linux/Mac
tail -f /tmp/claude-code-task-complete-notifier-logs/$(ls -t /tmp/claude-code-task-complete-notifier-logs | head -1)
```

日志包含：

1. Hook 输入数据（完整 JSON）
2. 提取的对话上下文
3. 发送给 Gemini 的 prompt
4. Gemini 的原始响应
5. 执行时间统计
6. 最终通知结果

### References

- 详细说明：[scripts/TASK_COMPLETE_NOTIFIER_README.md](../../docs/reports/TASK_COMPLETE_NOTIFIER_README.md)
- 官方文档：[Claude Code Hooks Reference](https://docs.claude.com/en/docs/claude-code/hooks)

## [0.4.1] - 2025-11-03

### Fixed

- **钩子重复执行问题**: 修复了插件钩子重复运行两次的严重 bug
  - 问题原因：`plugin.json` 中 `hooks` 字段使用了不受支持的数组格式 `["./hooks/hooks.json"]`
  - 修复方案：将 `hooks` 字段改为官方支持的字符串格式 `"./hooks/hooks.json"`
  - 影响范围：所有钩子事件（SessionStart、UserPromptSubmit、PreToolUse、PostToolUse、Stop、SessionEnd、SubagentStop）
  - 参考文档：[Claude Code 插件参考文档 - hooks 字段定义](https://docs.claude.com/en/docs/claude-code/plugins-reference.md)
  - 详细分析：参见 `docs/reports/claude-code-hooks-duplicate-execution-issue.md`

### Technical Details

修复前的配置：

```json
{
	"hooks": ["./hooks/hooks.json"] // ❌ 不支持的数组格式
}
```

修复后的配置：

```json
{
	"hooks": "./hooks/hooks.json" // ✅ 正确的字符串格式
}
```

**影响**：修复后，每个钩子事件只会执行一次，解决了之前出现的 `Running PostToolUse hooks… (1/2 done)` 的问题。

## [0.4.0] - 2025-11-03

### Added

- **完整钩子系统**: 实现了基于 Claude Code 各个钩子事件的通知系统
  - `Stop`: 任务完成时触发通知，支持 Gemini AI 智能生成任务摘要
  - `SessionStart`: 会话开始时的定时检查通知
  - `SessionEnd`: 会话结束时的定时检查通知
  - `UserPromptSubmit`: 用户提交消息时的定时检查通知
  - `PreToolUse`: 工具使用前的定时检查通知
  - `PostToolUse`: 工具使用后的定时检查通知
  - `SubagentStop`: 子代理停止时的定时检查通知

- **通知功能**: 集成 `@ruan-cat/claude-notifier` 包提供通知能力
  - `task-complete`: 任务完成通知
  - `check-and-notify`: 定时检查并发送通知
  - 支持 Gemini AI 智能总结任务内容

- **脚本支持**: 新增 `task-complete-notifier.sh` 脚本
  - 使用环境变量 `CLAUDE_PLUGIN_ROOT` 定位插件目录
  - 提供更灵活的通知触发机制

### Changed

- 将所有通知钩子整合到 `Stop` 事件中，统一管理

### Fixed

- 修复了 `task-complete-notifier.sh` 脚本缺失 `CLAUDE_PROJECT_DIR` 环境变量的问题

## Previous Versions

### [0.3.x] - 2025-10-22 ~ 2025-11-01

早期版本包含了以下核心功能：

- **Commands**:
  - `markdown-title-order`: 设置并维护 Markdown 文档的标题序号
  - `close-window-port`: 关闭指定端口的窗口进程

- **Agents**:
  - `format-markdown`: 格式化 Markdown 文档的专用子代理

- **插件架构**: 基于 `ai-plugins` 的代码结构设计

---

## 维护说明

### 报告问题

如果您在使用插件时遇到问题，请：

1. 查看详细的问题分析报告：`docs/reports/claude-code-hooks-duplicate-execution-issue.md`
2. 在 GitHub 仓库提交 Issue：[ruan-cat/monorepo](https://github.com/ruan-cat/monorepo/issues)

### 版本升级

本插件遵循语义化版本规范：

- **Major (x.0.0)**: 破坏性变更
- **Minor (0.x.0)**: 新增功能，向后兼容
- **Patch (0.0.x)**: Bug 修复，向后兼容

### 更新插件

如果您已安装此插件，请使用以下命令更新到最新版本：

```bash
# 更新插件市场
/plugin marketplace update ruan-cat/monorepo

# 或重新安装插件
/plugin uninstall common-tools
/plugin install common-tools@ruan-cat-tools
```

---

**维护者**: ruan-cat (1219043956@qq.com)

**仓库**: [https://github.com/ruan-cat/monorepo](https://github.com/ruan-cat/monorepo)

**许可证**: MIT
