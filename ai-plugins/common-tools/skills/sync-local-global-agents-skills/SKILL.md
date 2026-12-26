---
name: sync-local-global-agents-skills
description: >-
  Use when 已完成全局 skills 安装后，需要把 `~/.agents/skills` 后置同步到 WorkBuddy、QoderWork、Kimi Work、CodeBuddy、Qoder 等本地平台，或显式修复本地 skills 链接。
  这是后置同步、显式同步和链接修复工具，不是 `skills add` 的替代安装器。
  支持 dry-run、自动备份、错误链接替换，并可按需刷新 memorix 内部 skills。
  触发关键词：sync-local-global-agents-skills、同步 skills、全局 skills 同步。
metadata:
  author: github.com/ruan-cat/monorepo
  version: "2.0.0"
---

# 本地全局 Agent Skills 同步器

本技能用于将 Vercel `skills` CLI 全局安装的 skills（`~/.agents/skills`）作为唯一数据源，批量同步到本机其他本地 agent 平台的 skills 目录。

## 快速执行

1. 先核对用户要同步的是 **skills 目录链接**，以及全量同步是否符合要求。主脚本运行时遍历 `src/platforms.ts` 的整个 `DEFAULT_PLATFORMS`。如果只点名部分平台、源目录不明确或要求接入新客户端，先按下方边界处理，不能直接全量应用。
2. 从技能根目录选择已准备好的运行器：如 `vpx` 已单独安装并在 PATH 中可用，且 Node.js 满足所安装 Vite+ 的要求，运行 `vpx scripts/sync.ts --dry-run`；原有环境仍可运行 `tsx scripts/sync.ts --dry-run`。需要自定义源时，在上述同一运行器命令中传入 `--source "<源目录绝对路径>" --dry-run`。不要因技能安装成功而假定 `vpx` 已安装，也不要隐式下载运行器。确认各平台目标和 `status`，查看 `previousType` 所示的替换对象。若用户只要预览，到此交付。预览中的 `created` / `replaced` 是计划，尚未创建链接或备份。
3. 执行已授权且与预览一致的全量同步时，用同一条命令去掉 `--dry-run`，保留默认备份。主脚本或运行环境失败时才查看兜底路径，先核对已成功平台和备份，避免未经检查重复写入。
4. 通读每条平台结果和退出码。有任一 `error` 就按部分失败报告；保留已有备份并指出具体平台和错误。执行成功后用相同参数再次预览，确认预期平台均为 `skipped`；仍计划变更的目标需检查实际链接类型和指向。

回执列出源目录、预览或执行、各平台结果、备份路径和失败原因。需要验证客户端能发现技能时，另用对应客户端验证；目录链接结果只证明文件系统状态。

## 触发边界

合法触发包括：

- `skills add ... -g` 已成功后，用户要求继续同步到本地平台。
- 用户明确要求把全局 `~/.agents/skills` 同步到 WorkBuddy、QoderWork、Kimi Work、CodeBuddy、Qoder。
- 新增平台完成目录语义和链接能力核验后，需要执行同步。
- 目标 skills 链接失效、误删或指向错误位置，需要重建。

用户给出尚未执行的完整 `skills add` 命令时，不抢在原命令前运行本同步器；应先执行或按用户语义确认原命令，失败后再按错误分流。

常见说法包括「全局 skills 装好了，接着同步到 WorkBuddy」「全局技能再分发一下」「Qoder 的 skills 链接断了，先看看会怎么修」。当前 CLI 没有平台筛选参数。只修一个平台时，按注册表核对实际目标，再检查该路径是链接、真实目录、普通文件还是缺失。确认错误链接后，只替换该链接并回读指向；遇到真实目录时保留内容，使用带唯一后缀的同级备份后再建立链接。

「同步各客户端的公共指令」「把 AGENTS.md 或 CLAUDE.md 通用约定发到各端」属于指令分发，走指令的源与客户端配置流程。「给新客户端接入全局技能」先核验它读取哪个目录、是否原生支持全局技能以及能否识别目录链接。目录级同步仅覆盖已核验的注册目标；与 `skills add ... -a <agent>` 的原生安装目标、客户端接入和运行时加载分别验收。

## 使用场景

当遇到以下情况时使用本技能：

- 已使用 `skills add ... -g` 全局安装/更新了 skills，需要同步到 WorkBuddy、QoderWork、Kimi Work、CodeBuddy、Qoder 等本地 agent 平台
- 新增了一个本地 agent 平台，需要把现有 skills 分发过去
- 某个平台的 skills 目录被误删或链接失效，需要重建

## 核心职责

1. **唯一数据源**：始终从 `~/.agents/skills` 读取，不维护第二份副本
2. **目录级符号链接**：把目标平台的 skills 目录替换为指向源目录的符号链接
3. **幂等执行**：重复运行不会重复创建链接
4. **安全备份**：遇到真实目录时自动备份为 `skills.bak.<timestamp>-<uuid>`
5. **错误链接修复**：遇到指向错误位置的符号链接时自动删除并重建

## 已支持平台

平台注册表在 `src/platforms.ts` 中维护，新增平台需修改该文件并升级技能版本。

| 平台             | 目标目录                                                    |
| :--------------- | :---------------------------------------------------------- |
| WorkBuddy        | `~/.workbuddy/skills`                                       |
| WorkBuddy 国际版 | `~/.workbuddy-ai/skills`                                    |
| QoderWork        | `~/.qoderworkcn/skills`                                     |
| Kimi Work        | `~/AppData/Roaming/kimi-desktop/daimon-share/daimon/skills` |
| CodeBuddy        | `~/.codebuddy/skills`                                       |
| Qoder            | `~/.qoder/skills`                                           |
| TRAE Work CN     | `~/.trae-cn/skills`                                         |

WorkBuddy 分国内版与国际版，两者用户级配置目录相互独立，可同时存在于同一台机器，需分别登记、分别同步：

| 版本   | 配置目录          | skills 目录              | 连接器市场源域名        |
| :----- | :---------------- | :----------------------- | :---------------------- |
| 国内版 | `~/.workbuddy`    | `~/.workbuddy/skills`    | `static.workbuddy.cn`   |
| 国际版 | `~/.workbuddy-ai` | `~/.workbuddy-ai/skills` | `download.codebuddy.ai` |

只同步其中一个版本时，另一个版本不会随之更新。无法从目录名判断版本时，可读取该目录下 `.connectors-marketplace.meta.json` 的 `sourceKey` 域名来确认。

## 使用方式

### 主脚本（推荐）

在技能安装目录（例如 `~/.agents/skills/sync-local-global-agents-skills/`）下运行。本技能没有仓库级依赖，原有 `tsx` 环境不必升级或切换；如已在 PATH 中提供 `vpx`，可按下例预览（验证组合为 Vite+ 1.12.0 / Node.js 24.24.0；对于其他版本，遵守对应运行器的 Node.js 要求）。

```bash
vpx scripts/sync.ts --help
vpx scripts/sync.ts --dry-run
vpx scripts/sync.ts --source "<源目录绝对路径>" --dry-run
```

以下原有 `tsx` 用法仍可使用：

```bash
# 使用 tsx 运行
tsx scripts/sync.ts

# 只查看计划，不修改文件系统
tsx scripts/sync.ts --dry-run

# 指定自定义源目录
tsx scripts/sync.ts --source <custom-skills-root>

# 不备份直接替换
tsx scripts/sync.ts --no-backup
```

### 兜底脚本

fallback 只在同步主脚本不可用、Node/TypeScript 不可用、权限不足、符号链接能力失败，或同步脚本已经失败后作为降级路径；它不是 `skills add` 前的默认路径。先查看各脚本的平台列表。当前两份兜底都覆盖上表前六项。仍需同步 TRAE Work CN 时核对主脚本可用性。

当需要降级执行时，可使用同目录下的 fallback 脚本：

```powershell
# Windows PowerShell，先预览
.\fallback\sync.ps1 -DryRun
```

```bash
# WSL / macOS / Linux，先预览
bash fallback/sync.sh --dry-run
```

兜底脚本只处理链接。旧跳过刷新参数会提示停用并继续，旧强制刷新参数会报错并退出。官方 Memorix skills 通过官方 setup/升级维护。

## 符号链接策略

- **Windows**：优先创建原生目录符号链接（`lrwxrwxrwx` / `MSYS=winsymlinks:native` 形式），权限不足时自动 fallback 到 `junction`
- **Linux/macOS**：使用标准 `ln -s` 目录软链接

## 同步行为

1. 目标目录不存在 → 创建目录级符号链接
2. 目标目录已是正确链接 → 跳过
3. 目标目录是真实目录 → 备份后替换为链接
4. 目标目录是错误链接 → 直接替换（不备份）
5. 目标路径是普通文件 → 删除后创建链接

## 官方 Memorix Skills 只读审计

本技能不再下载、覆盖、备份或刷新官方 `memorix-*` skills。官方 Memorix setup/升级是唯一的安装与升级所有者。

运行 `sync.ts` 时默认先做一次**只读审计**，列出七个官方技能的 `present` / `missing` / `invalid` 状态，然后再同步平台链接：

| 参数                   | 说明                           |
| :--------------------- | :----------------------------- |
| `--skip-memorix-audit` | 跳过只读审计，直接同步平台链接 |

审计只执行 `exists` / `stat` / 读取 `SKILL.md` frontmatter 的 `name`：

- 不联网；
- 不调用 CLI 安装；
- 不复制、不改名、不删除、不备份；
- 不写 metadata，不比较官方 skills 内容。

`missing` 或 `invalid` 只给出「请使用 Memorix 官方 setup/升级」的路由，不自动修复。同步器仍可把 `~/.agents/skills` 整体链接到已验证平台，但不能改变源目录中的官方 Memorix skills。

独立审计脚本：`scripts/audit-memorix-skills.ts`（支持 `--json`、`--skills-root`）。在技能目录内可运行 `vpx scripts/audit-memorix-skills.ts --json`（需预先具备 `vpx`），或使用原有 `tsx` 运行器执行同一入口。

## 相关文件

- `scripts/sync.ts` — CLI 入口
- `src/sync.ts` — 核心同步逻辑
- `src/platforms.ts` — 平台注册表
- `src/memorix-audit.ts` — 官方 Memorix skills 只读审计
- `scripts/audit-memorix-skills.ts` — 独立审计入口
- `fallback/sync.ps1` — Windows PowerShell 兜底
- `fallback/sync.sh` — Bash 兜底
