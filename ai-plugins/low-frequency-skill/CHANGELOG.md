# Changelog

本文件记录 `low-frequency-skill` 插件的变更历史，遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/) 与语义化版本。

## [Unreleased]

### Added

- 新增 `low-frequency-skill` 低频技能插件：收纳低频运行、低频维护的技能，统一集中升级维护。
- 自 `dev-skills` 迁移：**init-playwright**。
- 自 `common-tools` 迁移：**clone-ruancat-repo**、**get-git-branch**、**init-claude-code-statusline**、**use-memorix**，技能内容与 `metadata.version` 均保持原样。
- 自外部项目（WorkBuddy `2026-6-30-common` 仓库）迁入：**init-tsconfig**、**factory-reset-vscode-fork-ide**，并按本仓库规范补齐 frontmatter，`metadata.version` 从 `1.0.0` 起步。
- 新增 **clean-vercel-deployment-storage**：批量清理 Vercel 部署存储（每项目保留最新生产部署）并配置 Deployment Retention 防额度复发，附 TS 批处理脚本（仅 Node 内置模块，tsx 调度）、REST API 端点速查与 2026-09-08 实战复盘。

### Changed

- **use-memorix**：`metadata.version` `2.5.0` -> `2.7.0`，memorix MCP 的目标 mode 由 `full` 改为 `micro`（`memorix serve` 的默认档，9 工具 / ~4,516 token）。三个入口同步：
  - `src/install-mcp.ts`、`fallback/install-mcp.sh`、`fallback/install-mcp.ps1` 的 `MEMORIX_ARGS` 改为 `["serve", "--mode", "micro"]`。
  - **修正平台 server 键路径**：ZCode 用嵌套的 `mcp.servers`、Codex 用 `mcp_servers`（下划线，不是 `mcpServers`）。旧实现只认顶层 `mcpServers`，对这两个平台会新增一个目标程序不识别的键（dry-run 报 updated，实际不生效）。
  - **修正 Qoder 配置路径**：`~/AppData/Roaming/Qoder/SharedClientCache/mcp.json` -> `~/.qoder/mcp.json`（原路径在本机不存在）。
  - **只调整 `--mode` 的值，不再整体替换 `args`**：保留 Codex 的 `["/c", "memorix.cmd", ...]` 启动器前缀；裸 `serve`（等价 micro）判定为已满足，不产生无谓 diff。
  - **写回保真**：按原文件的缩进、行尾与「结尾是否带换行」序列化，避免 100KB 级配置文件整文件重排。
  - **修复 `fallback/install-mcp.sh` 的数据丢失缺陷**：新增 memorix entry 时改用 `setpath` 在原文基础上补建，旧实现的 `reduce` 会把 `github` / `codegraph` 等既有 server 条目整体丢弃。
  - **重写 `fallback/install-mcp.ps1` 为定点文本编辑**：PS 5.1 的 `ConvertFrom-Json` 无法解析 `~/.claude.json`（含仅大小写不同的重复键），`ConvertTo-Json` 又固定输出 4 空格 + CRLF；同时该脚本必须以 **UTF-8 with BOM** 保存，否则 PS 5.1 按 ANSI 解码会把中文注释解析成非法 token。
  - `references/memorix-setup-notes.md`、`references/workbuddy-mcp-notes.md` 中 12 处 `full mode` 表述改为 mode 中性（默认 micro）。

## [22.13.0] - 2027-01-02

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.13.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.13.0`。

## [22.12.0] - 2027-01-01

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.12.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.12.0`。

## [22.11.0] - 2027-01-01

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.11.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.11.0`。

## [22.10.0] - 2027-01-01

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.10.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.10.0`。

## [22.9.0] - 2027-01-01

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.9.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.9.0`。

## [22.8.0] - 2027-01-01

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.8.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.8.0`。

## [22.7.1] - 2026-12-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.7.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.7.1`。

## [22.7.0] - 2026-12-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.7.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.7.0`。

## [22.6.0] - 2026-12-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.6.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.6.0`。

## [22.5.0] - 2026-12-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.5.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.5.0`。

## [22.4.0] - 2026-12-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.4.0`。

## [22.3.0] - 2026-12-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.3.0`。

## [22.2.0] - 2026-12-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.2.0`。

## [22.1.0] - 2026-12-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.1.0`。

## [22.0.1] - 2026-12-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.0.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.0.1`。

## [22.0.0] - 2026-12-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.0.0`。

## [21.19.0] - 2026-12-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.19.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.19.0`。

## [21.18.1] - 2026-12-30

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.18.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.18.1`。

## [21.18.0] - 2026-12-30

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.18.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.18.0`。

## [21.17.1] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.17.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.17.1`。

## [21.17.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.17.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.17.0`。

## [21.16.1] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.16.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.16.1`。

## [21.16.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.16.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.16.0`。

## [21.15.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.15.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.15.0`。

## [21.14.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.14.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.14.0`。

## [21.13.1] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.13.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.13.1`。

## [21.13.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.13.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.13.0`。

## [21.12.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.12.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.12.0`。

## [21.11.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.11.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.11.0`。

## [21.10.2] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.10.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.10.2`。

## [21.10.1] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.10.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.10.1`。

## [21.10.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.10.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.10.0`。

## [21.9.2] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.9.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.9.2`。

## [21.9.1] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.9.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.9.1`。

## [21.9.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.9.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.9.0`。

## [21.8.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.8.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.8.0`。

## [21.7.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.7.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.7.0`。

## [21.6.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.6.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.6.0`。

## [21.5.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.5.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.5.0`。

## [21.4.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.4.0`。

## [21.3.0] - 2026-12-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.3.0`。

## [21.2.0] - 2026-12-28

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.2.0`。

## [21.1.0] - 2026-12-28

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.1.0`。

## [21.0.0] - 2026-12-28

### Changed

- 本次工作树迭代未调整 `low-frequency-skill` 下的技能版本，插件主版本随发布链路同步至 `21.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.0.0`。

## [20.4.0] - 2026-12-28

### Added

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `20.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.4.0`。

## [20.3.0] - 2026-12-27

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `20.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.3.0`。

## [20.2.0] - 2026-12-27

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `20.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.2.0`。

## [20.1.0] - 2026-12-27

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `20.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.1.0`。

## [20.0.0] - 2026-12-27

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `20.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.0.0`。

## [19.14.0] - 2026-12-27

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.14.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.14.0`。

## [19.13.0] - 2026-12-27

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.13.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.13.0`。

## [19.12.0] - 2026-12-27

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.12.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.12.0`。

## [19.11.0] - 2026-12-27

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.11.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.11.0`。

## [19.10.0] - 2026-12-27

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.10.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.10.0`。

## [19.9.1] - 2026-12-26

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.9.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.9.1`。

## [19.9.0] - 2026-12-26

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.9.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.9.0`。

## [19.8.0] - 2026-12-26

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.8.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.8.0`。

## [19.7.0] - 2026-12-25

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.7.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.7.0`。

## [19.6.2] - 2026-12-23

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.6.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.6.2`。

## [19.6.1] - 2026-12-23

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.6.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.6.1`。

## [19.6.0] - 2026-12-20

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.6.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.6.0`。

## [19.5.0] - 2026-12-19

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.5.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.5.0`。

## [19.4.0] - 2026-12-19

### Added

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.4.0`。

## [19.3.0] - 2026-12-18

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.3.0`。

## [19.2.0] - 2026-12-18

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.2.0`。

## [19.1.2] - 2026-12-18

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.1.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.1.2`。

## [19.1.1] - 2026-12-18

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.1.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.1.1`。

## [19.1.0] - 2026-12-17

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.1.0`。

## [19.0.0] - 2026-12-17

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.0.0`。

## [18.3.0] - 2026-12-17

### Added

- **cleanup-alibaba-protect**：`metadata.version` 保持 `1.0.0`。
- 新增 cleanup-alibaba-protect 1.0.0，支持检查和清理 Windows 上的 AlibabaProtect、管理防复发与还原
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `18.3.0`。

## [18.2.0] - 2026-12-17

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `18.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `18.2.0`。

## [18.1.0] - 2026-12-16

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `18.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `18.1.0`。

## [18.0.0] - 2026-12-16

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `18.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `18.0.0`。

## [17.0.0] - 2026-12-16

### Changed

- `low-frequency-skill` 插件版本随 Claude、Cursor 和 Codex 分发清单同步至 `17.0.0`。

## [16.2.0] - 2026-12-15

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `16.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `16.2.0`。

## [16.1.0] - 2026-12-15

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `16.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `16.1.0`。

## [16.0.1] - 2026-12-15

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `16.0.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `16.0.1`。

## [16.0.0] - 2026-12-15

### Changed

- **get-git-branch**：`metadata.version` `0.1.0` -> `0.2.0`。
- **clone-ruancat-repo**：`metadata.version` `0.2.1` -> `0.3.0`。
- **clean-vercel-deployment-storage**：`metadata.version` `1.0.1` -> `2.0.0`。
- **init-tsconfig**：`metadata.version` `1.0.0` -> `1.1.0`。
- **init-claude-code-statusline**：`metadata.version` `0.15.0` -> `0.16.0`。
- **init-playwright**：`metadata.version` `1.1.0` -> `1.2.0`。
- **factory-reset-vscode-fork-ide**：`metadata.version` `1.0.0` -> `1.1.0`。
- 修正 Playwright 视觉配置和 WebGL 检查、Git 拉取范围、TypeScript 覆盖检查以及状态栏边界。IDE 重置先核实产品和备份范围。
- **破坏性变更**　`clean-vercel-deployment-storage` 2.0.0 保护最新生产与最新 READY 生产部署。升级后重新扫描并确认清单，试删限额使用 `--limit 10`，不要写成 `--limit=10`。部分失败会返回非零，先核对回执再继续。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `16.0.0`。

## [15.1.0] - 2026-12-14

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `15.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `15.1.0`。

## [15.0.0] - 2026-12-14

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `15.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `15.0.0`。

## [14.11.0] - 2026-12-14

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.11.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.11.0`。

## [14.10.0] - 2026-12-14

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.10.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.10.0`。

## [14.9.0] - 2026-12-13

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.9.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.9.0`。

## [14.8.15] - 2026-12-11

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.15`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.15`。

## [14.8.14] - 2026-12-11

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.14`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.14`。

## [14.8.13] - 2026-12-11

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.13`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.13`。

## [14.8.12] - 2026-12-11

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.12`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.12`。

## [14.8.11] - 2026-12-11

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.11`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.11`。

## [14.8.10] - 2026-12-11

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.10`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.10`。

## [14.8.9] - 2026-12-11

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.9`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.9`。

## [14.8.8] - 2026-12-10

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.8`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.8`。

## [14.8.7] - 2026-12-10

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.7`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.7`。

## [14.8.6] - 2026-12-09

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.6`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.6`。

## [14.8.5] - 2026-12-09

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.5`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.5`。

## [14.8.4] - 2026-12-09

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.4`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.4`。

## [14.8.3] - 2026-12-09

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.3`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.3`。

## [14.8.2] - 2026-12-08

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.2`。

## [14.8.1] - 2026-12-06

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.1`。

## [14.8.0] - 2026-12-05

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.0`。

## [14.7.0] - 2026-12-05

### Added

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.7.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.7.0`。

## [14.6.0] - 2026-12-04

### Added

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.6.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.6.0`。

## [14.5.10] - 2026-12-03

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.10`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.10`。

## [14.5.9] - 2026-12-03

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.9`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.9`。

## [14.5.8] - 2026-12-03

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.8`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.8`。

## [14.5.7] - 2026-12-03

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.7`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.7`。

## [14.5.6] - 2026-12-02

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.6`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.6`。

## [14.5.5] - 2026-12-02

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.5`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.5`。

## [14.5.4] - 2026-11-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.4`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.4`。

## [14.5.3] - 2026-11-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.3`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.3`。

## [14.5.2] - 2026-11-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.2`。

## [14.5.1] - 2026-11-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.1`。

## [14.5.0] - 2026-11-27

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.0`。

## [14.4.0] - 2026-11-27

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.4.0`。

## [14.3.7] - 2026-11-26

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.7`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.7`。

## [14.3.6] - 2026-11-25

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.6`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.6`。

## [14.3.5] - 2026-11-24

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.5`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.5`。

## [14.3.4] - 2026-11-24

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.4`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.4`。

## [14.3.3] - 2026-11-24

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.3`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.3`。

## [14.3.2] - 2026-11-24

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.2`。

## [14.3.1] - 2026-11-22

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.1`。

## [14.3.0] - 2026-11-21

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.0`。

## [14.2.0] - 2026-11-21

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.2.0`。

## [14.1.0] - 2026-11-20

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.1.0`。

## [14.0.1] - 2026-11-20

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.0.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.0.1`。

## [14.0.0] - 2026-11-19

### Changed

- **use-memorix**：硬切迁出并停止发布，目录与 registry id 一并删除，不保留兼容壳。
- 硬切 use-memorix 3.0 并收口 Memorix 治理
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.0.0`。

## [13.4.0] - 2026-11-15

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.4.0`。

## [13.3.0] - 2026-11-14

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.3.0`。

## [13.2.3] - 2026-11-14

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.2.3`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.2.3`。

## [13.2.2] - 2026-11-14

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.2.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.2.2`。

## [13.2.1] - 2026-11-14

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.2.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.2.1`。

## [13.2.0] - 2026-11-12

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.2.0`。

## [13.1.0] - 2026-11-09

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.1.0`。

## [13.0.0] - 2026-11-07

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.0.0`。

## [12.0.0] - 2026-11-07

### Changed

- 本插件技能树无内容变更。
- 主版本随 `common-tools` 的 **git-commit** 破坏性变更同步至 `12.0.0`。
- 根级 Claude / Cursor marketplace 与三个插件的九份三平台 `plugin.json` 提升至 `12.0.0`。

## [11.6.0] - 2026-11-02

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.6.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.6.0`。

## [11.5.0] - 2026-10-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.5.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.5.0`。

## [11.4.0] - 2026-10-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.4.0`。

## [11.3.0] - 2026-10-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.3.0`。

## [11.2.0] - 2026-10-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.2.0`。

## [11.1.0] - 2026-10-31

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.1.0`。

## [11.0.0] - 2026-10-15

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `11.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.0.0`。

## [10.25.1] - 2026-10-13

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.25.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.25.1`。

## [10.25.0] - 2026-10-13

### Changed

- **use-memorix**：`metadata.version` `2.5.0` -> `2.7.0`。
- use-memorix memorix MCP 目标 mode 由 full 改为 micro，并修正 ZCode / Codex / Qoder 平台 server 键路径与写回保真，详见上方 `[Unreleased]` 条目。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.25.0`。

## [10.24.0] - 2026-10-01

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.24.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.24.0`。

## [10.23.0] - 2026-09-30

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.23.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.23.0`。

## [10.22.0] - 2026-09-30

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.22.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.22.0`。

## [10.21.0] - 2026-09-30

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.21.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.21.0`。

## [10.20.0] - 2026-09-30

### Changed

- **use-memorix**：`metadata.version` `2.4.0` -> `2.5.0`。
- use-pnpm 与 use-memorix 事故知识加固：布局迁移外溢、shim 劫持与解析链劫持分流
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.20.0`。

## [10.19.0] - 2026-09-29

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.19.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.19.0`。

## [10.18.0] - 2026-09-15

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.18.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.18.0`。

## [10.17.1] - 2026-09-09

### Changed

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.17.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.17.1`。

## [10.17.0] - 2026-09-09

### Added

- **clean-vercel-deployment-storage**：`metadata.version` `1.0.0` -> `1.0.1`。
- 新增 clean-vercel-deployment-storage 技能：批量清理 Vercel 部署存储并配置 Retention 自动清理
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.17.0`。

## [10.16.0] - 2026-09-08

### Added

- `low-frequency-skill` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.16.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.16.0`。
