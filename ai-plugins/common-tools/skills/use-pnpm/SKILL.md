---
name: use-pnpm
description: >-
  Use when 需要处理 pnpm 包管理、workspace 命令、npm/npx/yarn 到 pnpm 的替换、pnpm 12 断代差异（allowBuilds、blockExoticSubdeps、ERR_PNPM_IGNORED_BUILDS、.npmrc 设置迁移）、Windows 或 PowerShell pnpm 故障、Corepack 管理的 pnpm 或 corepack 退役与 shim 复活、pnpm self-update 升级不生效或假成功（双行为分支、PNPM 布局迁移残留、Windows PATH 优先级竞争）、pnpm ls -g 空列表假象、manage-package-manager-versions 自动切换与 cwd 祖先链钉住、全局命令 shim 被历史坏 shim 劫持、包管理器迁移后第三方命令或 MCP 启动失败、全局 CLI 双安装遮蔽、NVM Desktop 切换 Node 后的路径错位、全局包更新、Memorix 全局安装与扩展验收、ERR_PNPM_UNEXPECTED_VIRTUAL_STORE、virtual-store-dir 混淆、PNPM_HOME/global-dir/store-dir 诊断，或 pnpm install/update/rebuild 排障；English: handling pnpm package management, workspace commands, npm/npx/yarn replacement, pnpm 12 migration gaps (allowBuilds, blockExoticSubdeps, ERR_PNPM_IGNORED_BUILDS, .npmrc settings migration), Windows or PowerShell pnpm failures, Corepack-managed pnpm or corepack deprecation and shim resurrection, pnpm self-update upgrade-not-effective or false success (dual behavior branches, layout migration residue, Windows PATH priority competition), pnpm ls -g empty-list illusion, manage-package-manager-versions auto-switching and cwd ancestor-chain pinning, global command shims hijacked by stale shims, third-party command or MCP startup failures after package-manager migration, dual-install version shadowing, NVM Desktop Node switches, global package updates, ERR_PNPM_UNEXPECTED_VIRTUAL_STORE, virtual-store-dir confusion, PNPM_HOME/global-dir/store-dir diagnosis, or pnpm install/update/rebuild troubleshooting.
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "1.3.1"
---

# use-pnpm

## 先确定操作范围

轻量 Worktree 修改 SQL、Markdown 或提示词时默认不调用包管理器，直接使用已有工具。不要因发现 package.json、缺 node_modules 或进入新检出就安装。先看宿主初始化和 Git Hooks，避免在提交时才触发自动安装。

pnpm 12 的 `run` 和 `exec` 可能因依赖检查启动安装。必须调用且已确认工具可用时，只给本次子进程传 `PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false`，不修改用户配置。该设置不阻止显式安装、脚本内安装或版本管理器写锁文件。缺工具时停止定位，不回退到 dlx、npx 或全量安装。需要业务依赖时先核实包、锁文件、生命周期脚本和真实测试范围。

**独立 Worktree 确需安装**。可信 pnpm 项目默认通过 [任务入口](scripts/worktree-pnpm.mjs) 使用 Global Virtual Store。进入有 pnpm-lock.yaml 的任务仓库根，替换技能路径，沿用项目要求的参数。只需要部分工作区时在 install 后添加合适的 `--filter`。不替用户改写指定的完整命令。

```sh
node "<use-pnpm技能目录>/scripts/worktree-pnpm.mjs" install --frozen-lockfile
node "<use-pnpm技能目录>/scripts/worktree-pnpm.mjs" run test
```

- 入口仅对 pnpm 子进程及其后代生效。pnpm 12 及以上使用 `PNPM_CONFIG_VIRTUAL_STORE_TYPE=global`，11 使用 `PNPM_CONFIG_ENABLE_GLOBAL_VIRTUAL_STORE=true`。安装和后续命令都走同一入口，不往 shell 配置、全局或项目配置写入。主检出、其他包管理器、低版本、无锁文件或有特殊布局的项目保留原流程。
- 安装前确认共享存储可信、项目未固定不同布局、没有需保留的旧依赖树。先检查 preinstall、prepare、postinstall 是否写共享钩子或执行外部安装。必要时按项目约定隔离生命周期脚本，再显式完成必要的构建和验证。不能假设忽略安装脚本后原生模块、Nuxt 等已经就绪。
- 核对 `node_modules/.modules.yaml` 和实际依赖路径，跑与任务相关的模块解析、类型或构建检查。布局不匹配时先查原因，禁止用强制安装覆盖。回收只处理任务检出，不删除链接目标，不执行 store prune。

1. **只问写法**：读 [命令映射](references/command-mapping.md)，返回对应命令。需要执行时，先核对用户指定的项目、包和脚本。
2. **普通项目或 workspace 操作**：先读目标包的 `package.json` 与 workspace 清单，按 [Workspace Rules](#workspace-rules) 选择工作目录或过滤范围。执行用户要求的命令，核对退出码，按操作查目标脚本结果、清单或锁文件差异。普通项目操作到这里结束。
3. **项目安装、构建或 CI 报错**：保留原命令、工作目录、退出码和错误原文，按 [Decision Path](#decision-path) 缩小问题范围。遇到 pnpm 12 的构建审批、依赖完整性或配置迁移问题，查 [迁移说明](references/pnpm12-migration.md)。
4. **全局包、全局审批或全局依赖树**：明确有全局目标后，按 [执行约束](#low-model-execution-contract) 及专项手册处理。用户要求查询或诊断时，止于相关证据和结论。
5. **pnpm 本体、Corepack 或 shim**：先定位活动路径与运行目录。自身升级或 PATH 竞争读 [self-update 手册](references/self-update-and-path-governance.md)，Corepack 或 Node 切换读 [Corepack 手册](references/corepack-eol-and-shim.md)，第三方命令启动失败、全局清单为空或同一命令随目录变化读 [布局迁移手册](references/layout-migration-fallout.md)。

依赖更新、脚本执行和项目配置修改的授权只覆盖所请求的项目和包。进入全局写入流程前，核对用户授权的目标及动作。

## 收集目录证据

排查版本随目录变化、全局清单异常或选择全局升级目录时，先检查实际命令工作目录及其祖先。可以从技能根运行（将参数替换成实际绝对路径）：

```text
node scripts/inspect-context.mjs "<实际命令的绝对工作目录>"
```

输出按由近到远列出找到的 `pnpm-workspace.yaml` 位置、`package.json` 中的 `packageManager` 和 `devEngines.packageManager` 字段及读取问题。该检查只读取目录和文件。查到声明或读失败时，先核实对应文件，再判断实际运行版本和执行范围。workspace 文件位置用于定位候选根，目标包归属仍按清单及包名确认。Node 不可用时，手工逐级核对这些文件和字段。

## Overview

本技能用于处理 pnpm 相关的安装、更新、工作区命令替换、Windows/PowerShell 故障和全局包恢复。重点覆盖 `ERR_PNPM_UNEXPECTED_VIRTUAL_STORE`、`PNPM_HOME` 与全局依赖树错位、Corepack 管理 pnpm、NVM Desktop 切换 Node 后的 pnpm 运行时混乱。

目标不是复述事故过程，而是给 future-agent 一套可执行判断路径：先识别 pnpm 由谁管理、全局区在哪里、store 在哪里、虚拟 store 指向哪里，再决定是重建依赖树、修配置，还是切回正确的 Node/pnpm 管理链路。

**pnpm 12 断代前提**：pnpm 12（Rust 原生版）对配置读取位置、构建审批、供应链校验有四处语义收紧，且 corepack 从此无法安装 pnpm。凡涉及 pnpm 版本判定、升级、CI 安装，先读 [`references/pnpm12-migration.md`](references/pnpm12-migration.md) 与 [`references/corepack-eol-and-shim.md`](references/corepack-eol-and-shim.md)。

**布局迁移外溢前提**：pnpm 11+ 把全局 bin 从 `PNPM_HOME` 根迁到 `<PNPM_HOME>\bin`，pnpm 12 默认开启 `manage-package-manager-versions` 自管切换——两者的故障表象经常出现在 pnpm 之外：第三方全局命令（含 MCP/hooks 配置里的裸命令）被历史坏 shim 劫持、`pnpm ls -g` 空列表假象。凡涉及包管理器迁移后的连带故障、裸命令失灵但数据完好、同一命令不同目录行为不同，先读 [`references/layout-migration-fallout.md`](references/layout-migration-fallout.md)。

**self-update 前提**：`pnpm self-update` 有两个行为分支（pin 项目只改 pin / 项目外才装全局），且 pnpm 11+ 布局迁移残留会让旧二进制继续占据 PATH——"报告成功"不等于"全局生效"。凡涉及 pnpm 自身升级、升级后版本不变化、PATH 多来源竞争，先读 [`references/self-update-and-path-governance.md`](references/self-update-and-path-governance.md)。

## Low-Model Execution Contract

执行全局升级/审批任务时，按“逐步清单”执行，不得凭标题或记忆跳步。相关具体命令只从 [`references/global-upgrade-checklist.md`](references/global-upgrade-checklist.md) 复制，并遵守以下硬门：

1. 先完成运行时盘点；任一命令退出非零、路径为空或结果矛盾，立即 `STOP`，不得继续升级。
2. 一次只执行一个清单步骤；每步记录命令、退出码、关键输出和下一步。不得把多个升级批次、rebuild 或验证命令拼成一条。
3. 遇到交互审批时，只选择清单中“已确认用途”的包；不确定就保持未批准并 `STOP`。禁止把 `--all` 当快捷修复。
4. 出现 `MSB8040`、node-gyp、MSBuild、超时或无输出时，立即停止当前包，保留已写入策略和日志，不扩大审批范围、不重试整批。
5. 只有四项结论都有证据，才能报告完成：包升级、审批策略写入、构建脚本执行、CLI 可运行。缺任何一项都只能报告“部分完成/待处理”。

全局写操作还必须满足两道授权门：

- 用户未明确授权全局升级、审批、rebuild 或删除时，只执行参考清单第 1 节只读盘点，然后停下并请求授权。
- 每一节开始前确认上一节账本退出码为 `0`；上一节失败、被中断或未执行时，不得跳到后续章节。

## When to Use

- 用户要求安装、更新、删除、重建 pnpm 依赖或全局包。
- 用户想把 `npm`、`npx`、`yarn` 命令替换为 pnpm 写法。
- pnpm 报错包含 `ERR_PNPM_UNEXPECTED_VIRTUAL_STORE`、`virtual-store-dir`、`store-dir`、`PNPM_HOME`、global root、global bin 等关键词。
- Windows 或 PowerShell 下 pnpm 命令异常、全局命令找不到、全局包升级失败。
- Corepack 管理 pnpm，或 NVM Desktop 切换 Node 后 pnpm 版本、路径、全局区不一致。
- 升级到 pnpm 12 后遇到 `ERR_PNPM_IGNORED_BUILDS`、`allowBuilds`、`blockExoticSubdeps`、`ERR_PNPM_MISSING_TARBALL_INTEGRITY`、`.npmrc` 设置不生效、`pnpm.overrides` 被忽略，或需要迁移 workflow 里的 corepack 步骤。
- `pnpm self-update` 报告成功但 `pnpm --version` 没变、升级后裸命令版本与预期不符、`where.exe pnpm` 出现多个来源，或需要治理 Windows 系统级/用户级 PATH 中 pnpm 入口的优先级。
- 包管理器迁移（npm→pnpm、pnpm 布局变更、corepack 切换）之后，某个第三方全局命令或 MCP server 突然启动失败，但该包本体与数据完好；或需要在迁移后检查新旧 bin 目录的 shim 交集。
- `pnpm ls -g` 输出空列表（exit 0 无报错）、同一 pnpm 命令在不同目录表现不同、或怀疑 cwd 祖先链上的流浪 `packageManager` 钉触发了自动版本切换。
- 某个全局 CLI 存在两套安装（如原生安装器与 pnpm 全局并存），实际生效版本与包管理器清单显示的版本背离。
- pnpm workspace 中需要判断命令应该在根目录、子包目录，还是通过 `--filter` 执行。

## When Not to Use

- 任务与 pnpm 无关，只是通用 Node.js、TypeScript、Git 或框架问题。
- 用户明确要求使用其他包管理器，并且没有迁移到 pnpm 的上下文。
- 当前项目没有 pnpm 配置，也没有用户要求引入 pnpm。不要主动改包管理器。
- 只是解释 JavaScript 语法、Node API 或业务代码逻辑，不涉及依赖管理。

## Core Model

处理 pnpm 故障前必须区分这些概念：

- `PNPM_HOME`：pnpm 放置全局可执行入口的位置，通常应出现在 `PATH` 中。它不是全局依赖真实安装树，也不是 store。
- `pnpm root -g`：全局包的 `node_modules` 根目录，即全局依赖树所在位置，可称为 `<pnpm-global-node-modules>`；它的父目录才是全局区目录，通常包含 global `package.json` 和 `pnpm-lock.yaml`。
- `pnpm bin -g`：全局命令 shim/bin 所在目录，可能等于或接近 `PNPM_HOME`，但必须用命令确认。
- `store-dir` / `pnpm store path`：pnpm 内容寻址 store，保存包内容缓存，可称为 `<store-dir>`。
- `virtual-store-dir`：项目或全局依赖树内部的虚拟 store 目录，默认通常是 `node_modules/.pnpm`。它描述依赖树布局，不等于 `store-dir`。

判断原则：

1. `store-dir` 是包内容缓存，`virtual-store-dir` 是某个依赖树里的链接布局目录。
2. `ERR_PNPM_UNEXPECTED_VIRTUAL_STORE` 通常说明现有 `node_modules` 的 `.modules.yaml` 记录和当前 pnpm 期望的 virtual store 位置不一致。
3. 如果错误发生在 `pnpm add -g`、`pnpm update -g`、`pnpm i -g`、全局命令升级或全局包列表操作中，先按 global 场景处理。
4. global 场景优先重建全局依赖树，不要第一反应就改全局 `.npmrc` 或全局 pnpm 配置。

## First Checks

排查范围涉及运行时、全局包、全局依赖树或 shim 时，在 Windows/PowerShell 中按需收集这些证据：

```powershell
where.exe node
where.exe pnpm
where.exe corepack
node -v
pnpm -v
corepack --version
pnpm config get global-dir
pnpm config get store-dir
pnpm config get virtual-store-dir
pnpm store path
pnpm root -g
pnpm bin -g
```

项目内故障从项目清单、实际版本与错误原文开始。怀疑配置层级冲突时，再按需对照这些配置输出，报告时只摘录相关的非敏感字段：

```powershell
pnpm config list
pnpm config list --location project
pnpm config list --location global
```

`pnpm install --lockfile-only` 可能写入 `pnpm-lock.yaml`。该命令仅在用户允许更新锁文件或需要验证锁文件解析时执行，不要把它当作纯只读证据收集命令。

检查 `node_modules/.modules.yaml` 时，只读取关键字段：`storeDir`、`virtualStoreDir`、`layoutVersion`、`packageManager`。不要把整个文件当作需要手写修复的配置文件。

## Decision Path

1. 判断 pnpm 是谁管理的：
   - `corepack pnpm --version` 可用且项目依赖 Corepack：优先按 Corepack 管理。
   - `where.exe pnpm` 指向某个 Node 安装或 Corepack shim：继续检查 `where.exe node` 和版本。
   - pnpm 来自独立安装器或系统包管理器：按对应安装源处理，不混用 npm 全局安装。

2. 判断错误范围：
   - 带 `-g` 或涉及全局命令：global 场景。
   - 在项目根目录或子包中执行 `pnpm install`：project/workspace 场景。
   - 只有某个包脚本失败：先确认脚本是否实际调用 pnpm 或读取 pnpm 路径。

3. 判断是否是 virtual store 错位：
   - 错误包含 `ERR_PNPM_UNEXPECTED_VIRTUAL_STORE`。
   - `.modules.yaml` 中的 `virtualStoreDir` 与当前配置或当前路径不一致。
   - 切换 Node、pnpm 版本、配置或迁移目录后出现。

4. 选择恢复策略：
   - global 场景：备份全局依赖树元数据，重建 global 区。
   - project 场景：按下方 Safety Rules 核对路径和授权后重建当前项目的 `node_modules`，不要改全局配置绕过。
   - 配置污染场景：移除不合理的全局 `virtual-store-dir`，必要时在项目级写相对路径并说明原因。

> global 场景的完整恢复手册（备份 → 重建 → 无 TTY 临时 CI=true 放行 → 复查）逐字下沉至 [`references/virtual-store-recovery.md`](references/virtual-store-recovery.md)；执行恢复前先读取。

## NVM Desktop + Corepack Rules（版本分域）

Windows + NVM Desktop + Corepack 的核心风险是：`node`、`corepack`、`pnpm` 可能来自不同 Node 版本或不同 shim 目录。切 Node 或换 pnpm 版本后，先验证路径和版本，再重建 global 区。

必查命令：

```powershell
where.exe node
where.exe pnpm
where.exe corepack
node -v
pnpm -v
corepack --version
pnpm root -g
pnpm bin -g
pnpm store path
pnpm config get global-dir
pnpm config get store-dir
pnpm config get virtual-store-dir
```

规则按目标 pnpm 大版本分域，先确认 `package.json` 的 `packageManager` 字段再行动：

**pnpm ≥12（目标版本为新版）：**

- corepack 路线全面禁用：`corepack install` 装不了 pnpm 12（机制性死路，非版本未跟上），workflow 或 preinstall 钩子里的 `corepack enable` 是必炸死代码，见到即删。
- 全局升级用 `pnpm self-update`（corepack 托管的 pnpm 会拒绝 self-update，需先脱离 corepack）、`npm i -g pnpm@latest-12` 或原生二进制；具体路线与 shim 复活防治见 [`references/corepack-eol-and-shim.md`](references/corepack-eol-and-shim.md)。**self-update 必须在无 `packageManager` pin 的目录执行**（pin 项目内只会改 pin 字符串），升级前后用解析链验证生效性，完整判定与治理见 [`references/self-update-and-path-governance.md`](references/self-update-and-path-governance.md)。
- pnpm 12 原生 exe 不依赖 Node，切 Node 不影响全局 pnpm 版本；但 PATH 中 pnpm 入口必须唯一且优先级正确。

**pnpm ≤11（历史仓库）：**

- 如果项目使用 Corepack 管 pnpm，不要把 `npm i -g pnpm` 或 `pnpm add -g pnpm` 当作升级 pnpm 本体的首选方式；优先 Corepack 激活或准备目标版本。
- 升级目标跨到 12 时，按 `references/corepack-eol-and-shim.md` 的原生安装路线迁移，不要试图让 corepack 跨代。

**通用：**

- 切换 Node 后，全局包区和 shim 可能需要重新安装或重建。先让 `where.exe node`、`where.exe pnpm`、`where.exe corepack` 指向同一套预期链路，再运行 `pnpm i -g`。
- 不要混用多个来源安装 pnpm。出现多个 `where.exe pnpm` 结果时，先解释路径优先级，再决定清理哪一个。
- 任何包管理器迁移完成后，必跑新旧 bin 目录的 shim 交集检查并逐个验证解析位——布局迁移只是移动 pnpm 自己的 shim，却会让全部第三方全局命令的解析序跌落，被 PATH 中更靠前的历史坏 shim 劫持。检查模板、多 shell 验收口径与修复路线见 [`references/layout-migration-fallout.md`](references/layout-migration-fallout.md)。
- `~\.nvmd\bin` 等 node 管理器 shim 目录里复活的 pnpm shim 属于旧链路残留，直接删除；防治机制见 [`references/corepack-eol-and-shim.md`](references/corepack-eol-and-shim.md) 第 3 节。pnpm 11+ 布局迁移残留（`<PNPM_HOME>` 根目录旧版二进制）的治理方式不同（重命名退役 + PATH 排序），见 [`references/self-update-and-path-governance.md`](references/self-update-and-path-governance.md)。

> npm/yarn/npx → pnpm 命令替换表与全局命令清单逐字下沉至 [`references/command-mapping.md`](references/command-mapping.md)；替换命令前先查表。

## Global Upgrade Policy

全局升级先盘点运行时、registry、global-dir、store-dir、待升级包和待审批脚本；不要把一次命令当成完整验收。

- 日常升级禁止使用 `pnpm up -L -g` 扫描并升级全部全局包；按用途分组后使用 `pnpm update -g --latest <packages>`，每批单独记录退出码、版本变化和警告。
- 先升级包，再单独处理构建脚本审批。包版本已更新不等于 install/postinstall 已执行，也不等于 CLI 已可运行。
- `pnpm approve-builds -g` 必须交互选择经确认的最小白名单；禁止用 `--all` 作为默认或失败兜底。未确认用途的包保持未批准。
- 升级、审批、构建和运行验证分别记录；某一阶段失败时停止扩大范围，不用后续成功掩盖前一阶段失败。

具体的包分组、审批候选、备份、验收和单包 rebuild 命令见 [`references/global-upgrade-checklist.md`](references/global-upgrade-checklist.md)。

整体升级全局包或处理 Memorix 全局安装、升级和扩展缺失时，先读 [Memorix 专组](references/global-upgrade-checklist.md#memorix-group)。必须保护四包同组布局、配置和记忆，逐项验收扩展。只读请求只核查，无关单包跳过此组。

个人习惯：仅对已约定顺带升级 Vite+ 的用户生效。用户说「帮我升级全局包」等整体升级请求时，pnpm 验收通过后默认按 [清单第 5 节](references/global-upgrade-checklist.md#5-最小运行验证) 单独执行 `vp upgrade`，顺带维护官方独立安装的 Vite+，另报结果。指定包、只读检查、项目操作、pnpm 自身升级或明确排除时均跳过。

## Native Module Stop-Loss

看到 `node-gyp`、MSBuild、`MSB8040` 或原生编译失败时，先记录失败包、退出码、缺失组件和已写入的审批策略，然后停止继续构建或扩大白名单。

- `node-pty` 等原生模块的失败属于工具链或平台问题，不通过批准更多包、手改 `.modules.yaml`、写绝对 `virtual-store-dir` 或删除全局依赖树来绕过。
- `koffi`、`onnxruntime-node` 等包也必须先确认实际功能需求与编译工具链；“能批准”不代表“应该批准”。
- 单包 rebuild 用于定位卡点；一次只处理一个包，并记录开始/结束时间、退出码和最后输出。约 30 秒无新输出就停止该包并标记候选卡点，不要继续盲等或立即扩大审批范围。

## Approval Policy Persistence

`approve-builds` 的策略写入和构建结果是两个独立事实。命令退出非零或被中断后，仍要检查全局 `pnpm-workspace.yaml`：

- `onlyBuiltDependencies` 只包含本次明确批准且有用途依据的包；`ignoredBuiltDependencies` 保留明确暂缓项。
- 先记录策略文件是否已持久化，再判断脚本是否成功执行；不能因策略已写入就声称构建完成。
- 不手写 `.modules.yaml`，不执行超出 `pnpm approve-builds` 的全局构建策略覆盖。

## Interrupted Run Closure

任何升级或审批命令中断、超时或退出非零时，必须输出四项独立结论：包升级是否成功、审批策略是否写入、构建脚本是否执行成功、核心 CLI 是否可运行。记录退出码、已完成包、剩余脚本和下一步；在具体根因修复前不要重试整批，也不要用 `--all` 兜底。

## Workspace Rules

- 先确认当前目录是否是 workspace 根目录，是否存在 `pnpm-workspace.yaml`。
- 在根目录给 workspace 添加依赖时，明确目标包：

```powershell
pnpm --filter <package-name> add <dependency>
pnpm --filter <package-name> add -D <dependency>
```

- 根包确实需要依赖时，使用 `-w`：

```powershell
pnpm add -w -D <dependency>
```

- 执行脚本时优先用 `--filter` 精确约束范围：

```powershell
pnpm --filter <package-name> build
pnpm --filter <package-name> test
```

- 不确定目标包时先问用户，或读取 workspace 清单和相关 `package.json`。不要在 workspace 根目录随意安装运行时依赖。
- 不要把某个项目的 `virtual-store-dir` 经验泛化到整个 workspace。确实需要自定义时，只允许项目级相对路径，例如：

```ini
virtual-store-dir=.pnpm
```

并说明为什么默认 `node_modules/.pnpm` 不适用。

## Safety Rules

- 修复前备份 global-dir 下的 `package.json`、`pnpm-lock.yaml`，以及 `pnpm root -g` 返回目录下的 `.modules.yaml`。
- 不要手写大段 `.modules.yaml` 内容；它是 pnpm 生成的状态文件，优先通过重建依赖树恢复。
- 不建议把绝对 `virtual-store-dir` 写入全局 `.npmrc` 或全局 pnpm 配置。
- 如果项目确实需要 `virtual-store-dir`，只使用项目级相对路径，并写清原因。
- 不要同时使用 npm 全局安装、Corepack、pnpm self-update 管理同一个 pnpm 本体。
- Windows 下优先使用 `where.exe` 检查真实命令解析，避免 PowerShell alias 或 shim 混淆。
- 删除 `node_modules` 或全局依赖树前，先确认路径是 `<project-root>\node_modules` 或 `pnpm root -g` 返回的全局 `node_modules`，不要对模糊变量做递归删除。
- Windows 上先用 `Get-Item -Force -LiteralPath <路径>` 核对目标和父目录的 `Attributes`、`LinkType`、`Target`。遇到目录联接（Junction）或符号链接时，区分链接本身与实际目标，禁止递归进入链接清理。只获准移除链接时保留目标。遇到不明重解析点或无法保证工具不跟随链接时停止。
- pnpm 可能用硬链接（hardlink）、写时复制或普通复制导入文件。硬链接共享文件内容，原地改写可能影响其他路径，删除单个目录项会保留其他硬链接。不要据此推断整个依赖树都共享或可以清空 store。清理后复查外部目标和共享 store。
- 无 TTY 环境下如需跳过交互，只对单次 `pnpm i -g` 临时设置 `CI=true`，不要长期污染 shell 环境。

## Verification Checklist

项目修复完成后，在原工作目录重跑获授权的命令，核对原错误、退出码和相关文件差异。以下清单用于全局修复：

```powershell
pnpm list -g --depth 0
pnpm root -g
pnpm bin -g
pnpm store path
pnpm config get virtual-store-dir
```

全局升级或审批后的具体命令与四项独立结论模板见 [`references/global-upgrade-checklist.md`](references/global-upgrade-checklist.md)。

然后在原授权范围内重跑失败命令。例如：

```powershell
pnpm add -g <pkg>
pnpm update -g <pkg>
<original-failing-command>
```

闭环标准：

- `pnpm list -g --depth 0` 能列出全局包。
- 原失败命令不再报 `ERR_PNPM_UNEXPECTED_VIRTUAL_STORE`。
- `PNPM_HOME`、`pnpm bin -g`、`pnpm root -g`、`pnpm store path` 能解释清楚且互不混淆。
- 全局配置里没有不合理的绝对 `virtual-store-dir`。
- 如果改了项目级配置，配置是相对路径且原因已写明。

> 22 条高频错误速查逐字下沉至 [`references/common-mistakes.md`](references/common-mistakes.md)；排障与 review 前先对照自检。

## Future Expansion

这个技能应保持简单、长期可扩展：

- 新增 pnpm 规范、事故提炼、平台差异说明时，优先放入 `references/`，正文只保留稳定决策路径。
- 只有当存在可复用、确定性的检查逻辑时，才新增 `scripts/` 或 `fallback/`。
- 新增脚本时必须以技能安装目录为运行视角，不依赖安装目录之外的位置。
- 扩展内容不得引用不可迁移的内部证据、个人信息、机器专属绝对路径或环境专属流程路径。
- 对外分发内容只写可迁移规则、占位路径和可验证命令。
