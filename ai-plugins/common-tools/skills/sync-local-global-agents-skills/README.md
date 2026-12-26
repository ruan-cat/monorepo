# sync-local-global-agents-skills

本地全局 Agent Skills 同步器。

将 Vercel `skills` CLI 全局安装的 skills（`~/.agents/skills`）作为唯一数据源，通过目录级符号链接批量同步到本机其他本地 agent 平台，包括 WorkBuddy、QoderWork、Kimi Work、CodeBuddy 和 Qoder。

## 快速开始

在技能安装目录内，已具备 `vpx`（单独安装、在 PATH 中可用）时，可以先用它预览：

```bash
vpx scripts/sync.ts --dry-run
```

现有 `tsx` 环境仍可使用原命令：

```bash
tsx scripts/sync.ts --dry-run
tsx scripts/sync.ts
```

先检查预览列出的目标和替换类型，确认全量同步范围后再执行写入。输出按平台逐行列出结果，真实目录的备份路径随对应结果返回。任一平台出现 `error` 时，主脚本退出码为 1，仍会输出其他平台的结果。

## 运行环境

主脚本需要 Node.js 及可用的 TypeScript 运行器。可选使用预先安装的 `vpx`（验证组合为 Vite+ 1.12.0 与 Node.js 24.24.0；该版 Vite+ 的 Node.js 要求为 `^22.18.0 || ^24.11.0 || >=26.0.0`），也可继续使用原有 `tsx` 环境。本技能独立分发，不依赖仓库根目录的 node_modules，不自动下载运行器，也不要求现有 `tsx` 用户升级 Node.js。实际同步需要当前用户可以创建目录链接。Windows 优先尝试目录符号链接，遇到权限限制会尝试目录联接（junction）。主脚本环境不可用时，Windows 可使用 PowerShell 兜底，WSL、macOS 或 Linux 可使用 Bash 兜底，命令和平台范围见 [SKILL.md](SKILL.md#兜底脚本)。

## 适用边界

同步器读取已安装的技能目录，在本机客户端的 skills 入口创建链接。预览不写目录，执行可能创建链接和备份。技能的原生安装、公共指令分发和新客户端的接入核验各有自己的入口。

## 命令行选项

主脚本覆盖 WorkBuddy（国内版 `~/.workbuddy/skills` 与国际版 `~/.workbuddy-ai/skills`）、QoderWork、Kimi Work、CodeBuddy、Qoder 和 TRAE Work CN。以 `src/platforms.ts` 为准核对出现在预览中的目标。WorkBuddy 的两个版本配置目录相互独立，需分别同步。当前脚本批量处理登记的平台；只处理单个平台时应先核对该平台的链接，避免执行全量命令。

```text
--source <path>   指定源 skills 目录（默认：~/.agents/skills）
--dry-run         只输出计划，不修改文件系统
--no-backup       替换真实目录时不备份
--help            显示帮助信息
```

### 官方 Memorix Skills 只读审计

本工具**不再**下载、覆盖、备份或刷新官方 `memorix-*` skills；官方 Memorix setup/升级是唯一所有者。

运行 `sync.ts` 时默认先输出只读审计结果（`present` / `missing` / `invalid`），再执行平台链接同步。审计只读 `SKILL.md` frontmatter，不联网、不安装、不修改文件。

```text
--skip-memorix-audit   跳过只读审计，直接同步平台链接
```

独立审计（可直接用已安装的 `vpx`）：

```bash
vpx scripts/audit-memorix-skills.ts --help
vpx scripts/audit-memorix-skills.ts --json
vpx scripts/audit-memorix-skills.ts --skills-root "<源目录绝对路径>" --json
```

保留原 `tsx` 审计方式：

```bash
# 人读输出
tsx scripts/audit-memorix-skills.ts

# JSON 输出
tsx scripts/audit-memorix-skills.ts --json

# 指定 skills root
tsx scripts/audit-memorix-skills.ts --skills-root <path>
```

`missing` / `invalid` 只提示使用 Memorix 官方 setup/升级，不自动修复。

## 技能文件

安装后技能目录包含 `scripts/sync.ts`、`scripts/audit-memorix-skills.ts`、`src/platforms.ts`、`src/sync.ts`、`src/memorix-audit.ts`、`fallback/sync.ps1` 和 `fallback/sync.sh`。
