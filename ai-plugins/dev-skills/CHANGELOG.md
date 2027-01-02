# Changelog

本文件记录 `dev-skills` 插件的变更历史，遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/) 与语义化版本。

## [Unreleased]

### Added

- **use-agent-browser**：`metadata.version` `1.6.0` -> `1.7.0`。新增「Linux 专属规则」章节与 `references/cases-linux-clipboard.md`，补上此前只有 Windows 专属规则、Linux 侧全靠现场踩坑的空白。
  - `install --with-deps` 在非交互 shell 下无 sudo 必失败；有系统 Chrome 时只跑 `agent-browser install`。
  - `args` 必须是字符串（数组报 `invalid type: sequence`），且项目级 `./agent-browser.json` 不接受该键。
  - `doctor` 的 Launch test 不读 config 的 `args`，会长期假失败；判定以 `open` 能否出页面为准。
  - `headed: true` 在无 `DISPLAY` 时仍是 `--headless`；给出 `/proc/<pid>/cmdline` 与 `/proc/<pid>/environ` 的判定法。
  - 无头 Chrome 没有 X 剪贴板，`writeText` 报 `NotAllowedError`、`execCommand('copy')` 返回 `false`，剪贴板类验收会得到假通过；需要自起 Xvfb 并在收尾按 PID 清理。
  - `navigator.clipboard.readText()` 无授权时挂起而非 reject；改用 textarea + `press Control+v` 读 `value`。
  - 只读 `/usr/local` 导致 `npm install -g` EACCES 时改用 `--prefix ~/.local`。
  - `pgrep -f` / `pgrep -fc` 会匹配到自身命令，进程存活判定改用 `comm` 精确匹配。

### Changed

- **nitro-api-development**：`metadata.version` `1.0.0` -> `1.1.0`。执行前读取 `antfu/skills` 的 nitro 索引；当前任务碰到几个主题，就各读一份对应 reference。处理器导入、`readBody`、`ApiResponse`、Drizzle/`useDb(event)`、OpenAPI 路径与 `compatibilityDate` 对象与上游冲突时，以本技能为准。索引或 reference 读不到时继续执行本技能已有规则，并写明打不开的 URL。
- **init-shadcn-docs-nuxt**：`metadata.version` `1.9.5` -> `1.9.6`。宽屏贴左补上三句：不要为居中再加 `padding-inline`；只加 `margin-inline: auto` 不算布局变窄；这是接入时检查，已有站点要把同一段 `@utility` 放进自己的 `assets/css/tailwind.css`。

## [22.13.0] - 2027-01-02

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.13.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.13.0`。

## [22.12.0] - 2027-01-01

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.12.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.12.0`。

## [22.11.0] - 2027-01-01

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.11.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.11.0`。

## [22.10.0] - 2027-01-01

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.10.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.10.0`。

## [22.9.0] - 2027-01-01

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.9.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.9.0`。

## [22.8.0] - 2027-01-01

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.8.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.8.0`。

## [22.7.1] - 2026-12-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.7.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.7.1`。

## [22.7.0] - 2026-12-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.7.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.7.0`。

## [22.6.0] - 2026-12-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.6.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.6.0`。

## [22.5.0] - 2026-12-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.5.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.5.0`。

## [22.4.0] - 2026-12-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.4.0`。

## [22.3.0] - 2026-12-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.3.0`。

## [22.2.0] - 2026-12-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.2.0`。

## [22.1.0] - 2026-12-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.1.0`。

## [22.0.1] - 2026-12-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.0.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.0.1`。

## [22.0.0] - 2026-12-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `22.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `22.0.0`。

## [21.19.0] - 2026-12-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.19.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.19.0`。

## [21.18.1] - 2026-12-30

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.18.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.18.1`。

## [21.18.0] - 2026-12-30

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.18.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.18.0`。

## [21.17.1] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.17.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.17.1`。

## [21.17.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.17.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.17.0`。

## [21.16.1] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.16.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.16.1`。

## [21.16.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.16.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.16.0`。

## [21.15.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.15.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.15.0`。

## [21.14.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.14.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.14.0`。

## [21.13.1] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.13.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.13.1`。

## [21.13.0] - 2026-12-29

### Changed

- **use-openspec**：`metadata.version` `2.0.0` -> `2.1.0`。
- 新建 OpenSpec 提案主动复核范围和验收，跨线程规划准备可独立接手的工件，公共指令增加短路由
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.13.0`。

## [21.12.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.12.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.12.0`。

## [21.11.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.11.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.11.0`。

## [21.10.2] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.10.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.10.2`。

## [21.10.1] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.10.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.10.1`。

## [21.10.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.10.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.10.0`。

## [21.9.2] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.9.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.9.2`。

## [21.9.1] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.9.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.9.1`。

## [21.9.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.9.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.9.0`。

## [21.8.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.8.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.8.0`。

## [21.7.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.7.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.7.0`。

## [21.6.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.6.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.6.0`。

## [21.5.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.5.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.5.0`。

## [21.4.0] - 2026-12-29

### Changed

- **use-openspec**：`metadata.version` `1.7.0` -> `2.0.0`。
- 单项归档、批量归档和单独同步前主动复核规格。原先整份同步增量的项目，现需按需求和场景只合入已验证的长期行为，一次性任务记录保留在归档中。混合增量选择性同步后，归档时跳过重复同步。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.4.0`。

## [21.3.0] - 2026-12-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.3.0`。

## [21.2.0] - 2026-12-28

### Changed

- **nitro-api-development**：`metadata.version` `1.3.0` -> `1.4.0`。
- Nitro API 开发技能新增 H3 依赖归属与跨包声明排障指南，补充依赖提升、类型检查范围及真实直接依赖的回归题。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.2.0`。

## [21.1.0] - 2026-12-28

### Changed

- `dev-skills` 本次不调整单项技能版本，插件主版本同步至 `21.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.1.0`。

## [21.0.0] - 2026-12-28

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `21.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `21.0.0`。

## [20.4.0] - 2026-12-28

### Added

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `20.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.4.0`。

## [20.3.0] - 2026-12-27

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `20.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.3.0`。

## [20.2.0] - 2026-12-27

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `20.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.2.0`。

## [20.1.0] - 2026-12-27

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `20.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.1.0`。

## [20.0.0] - 2026-12-27

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `20.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `20.0.0`。

## [19.14.0] - 2026-12-27

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.14.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.14.0`。

## [19.13.0] - 2026-12-27

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.13.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.13.0`。

## [19.12.0] - 2026-12-27

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.12.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.12.0`。

## [19.11.0] - 2026-12-27

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.11.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.11.0`。

## [19.10.0] - 2026-12-27

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.10.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.10.0`。

## [19.9.1] - 2026-12-26

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.9.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.9.1`。

## [19.9.0] - 2026-12-26

### Changed

- **use-agent-browser**：`metadata.version` `1.10.0` -> `1.11.0`。
- 单条 open 自动选择后台 Chrome 或隔离无头，绑定任务目标并在用户接手时停止，自动登记关闭结果
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.9.0`。

## [19.8.0] - 2026-12-26

### Changed

- **use-agent-browser**：`metadata.version` `1.9.0` -> `1.10.0`。
- 浏览器验收默认静默，优先识别本机专用 Chrome 后台标签，未发现时自动无头运行，保留显式可见模式
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.8.0`。

## [19.7.0] - 2026-12-25

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.7.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.7.0`。

## [19.6.2] - 2026-12-23

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.6.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.6.2`。

## [19.6.1] - 2026-12-23

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.6.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.6.1`。

## [19.6.0] - 2026-12-20

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.6.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.6.0`。

## [19.5.0] - 2026-12-19

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.5.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.5.0`。

## [19.4.0] - 2026-12-19

### Added

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.4.0`。

## [19.3.0] - 2026-12-18

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.3.0`。

## [19.2.0] - 2026-12-18

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.2.0`。

## [19.1.2] - 2026-12-18

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.1.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.1.2`。

## [19.1.1] - 2026-12-18

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `19.1.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.1.1`。

## [19.1.0] - 2026-12-17

### Changed

- **use-agent-browser**：`metadata.version` `1.8.0` -> `1.9.0`。
- 支持 Linux 浏览器任务的项目级运行隔离并保护遗留产物
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.1.0`。

## [19.0.0] - 2026-12-17

### Changed

- **use-agent-browser**：`metadata.version` `1.7.2` -> `1.8.0`。
- 浏览器新增任务包装器，默认将产物存入项目内已忽略的任务目录，保留原生 CLI。OpenCode 启动时须将 artifact-marker.mjs create 返回的 dir 传给 -TaskDir。支持审计并按授权清理到期产物。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `19.0.0`。

## [18.3.0] - 2026-12-17

### Added

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `18.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `18.3.0`。

## [18.2.0] - 2026-12-17

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `18.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `18.2.0`。

## [18.1.0] - 2026-12-16

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `18.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `18.1.0`。

## [18.0.0] - 2026-12-16

### Changed

- **use-agent-browser**：`metadata.version` `1.7.1` -> `1.7.2`。
- **use-openspec**：`metadata.version` `1.6.0` -> `1.7.0`。
- 清理技能更名为 cleanup-agent-resources，支持一次性任务回收和历史目录审计，统一 Node 24.24.0 与跨客户端临时资源规则，补充改名验证、pnpm 链接保护和关联变更命名
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `18.0.0`。

## [17.0.0] - 2026-12-16

### Changed

- **init-release-base-relizy-and-bumpp** `3.1.0` → `3.2.0`。增加 [单个私有站点的发布模板](skills/init-release-base-relizy-and-bumpp/references/site-release.md)，用站点自己的 `package.json`、`CHANGELOG.md` 和 `site-vX.Y.Z` 标签维护独立版本。本地预演按实际影响路径生成候选日志。标签工作流用同版本日志创建 GitHub Release，站点沿用现有部署流程。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `17.0.0`。

## [16.2.0] - 2026-12-15

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `16.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `16.2.0`。

## [16.1.0] - 2026-12-15

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `16.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `16.1.0`。

## [16.0.1] - 2026-12-15

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `16.0.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `16.0.1`。

## [16.0.0] - 2026-12-15

### Changed

- **use-vercel-deploy-in-monorepo**：`metadata.version` `2.2.0` -> `2.3.0`。
- **nitro-api-development**：`metadata.version` `1.1.2` -> `1.2.0`。
- **use-openspec**：`metadata.version` `1.5.0` -> `1.6.0`。
- **init-release-base-relizy-and-bumpp**：`metadata.version` `3.0.2` -> `3.1.0`。
- **init-pure-admin-iconify**：`metadata.version` `0.5.0` -> `0.6.0`。
- **init-shadcn-docs-nuxt**：`metadata.version` `1.9.6` -> `1.10.0`。
- 补充项目接入和故障复测案例，按真实工具验证 Turbo 配置、Nitro HTTP 状态、Nuxt 组件内页和图标渲染。
- 复用项目已有配置，区分 Git 正式部署和本地预演。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `16.0.0`。

## [15.1.0] - 2026-12-14

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `15.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `15.1.0`。

## [15.0.0] - 2026-12-14

### Changed

- **use-agent-browser**：`metadata.version` `1.7.0` -> `1.7.1`。
- 新增 ruancat-skill-creator 与技能内置评测，完善低成本模型执行、只读核验和历史能力保护。破坏性变更：VS Code 可选插件改为显式选择；提交与跨仓操作遇到范围漂移即停止；Hook 安装改走受保护入口；目录同步部分失败返回非零并停用强制刷新；本机喜鹊优先读取用户环境变量。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `15.0.0`。

## [14.11.0] - 2026-12-14

### Changed

- **nitro-api-development**：`metadata.version` `1.1.1` -> `1.1.2`。
- 新增固定委托和完整发布脚本，支持共享工作区安全快进 main，统一技能依赖声明
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.11.0`。

## [14.10.0] - 2026-12-14

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.10.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.10.0`。

## [14.9.0] - 2026-12-13

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.9.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.9.0`。

## [14.8.15] - 2026-12-11

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.15`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.15`。

## [14.8.14] - 2026-12-11

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.14`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.14`。

## [14.8.13] - 2026-12-11

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.13`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.13`。

## [14.8.12] - 2026-12-11

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.12`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.12`。

## [14.8.11] - 2026-12-11

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.11`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.11`。

## [14.8.10] - 2026-12-11

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.10`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.10`。

## [14.8.9] - 2026-12-11

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.9`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.9`。

## [14.8.8] - 2026-12-10

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.8`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.8`。

## [14.8.7] - 2026-12-10

### Changed

- **nitro-api-development**：`metadata.version` `1.1.0` -> `1.1.1`。
- nitro-api-development 执行前读取 antfu nitro 技能原文，冲突以本技能为准
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.7`。

## [14.8.6] - 2026-12-09

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.6`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.6`。

## [14.8.5] - 2026-12-09

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.5`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.5`。

## [14.8.4] - 2026-12-09

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.4`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.4`。

## [14.8.3] - 2026-12-09

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` 保持 `1.9.6`。
- 发布 use-other-model 0.14.3 的 dsh/pi 喜鹊硬门，以及 init-shadcn-docs-nuxt 1.9.6 的 Tailwind 4 容器居中说明。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.3`。

## [14.8.2] - 2026-12-08

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.2`。

## [14.8.1] - 2026-12-06

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.8.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.1`。

## [14.8.0] - 2026-12-05

### Changed

- **use-openspec**：由 `openspec`（`dev-skills`）重命名迁入，`metadata.version` 固定 `1.5.0`。
- **openspec**：硬切迁出并停止发布，目录与 registry id 一并删除，不保留兼容壳。
- 把 openspec 改名为 use-openspec，并把 do-long-task 升到 1.6.0
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.8.0`。

## [14.7.0] - 2026-12-05

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.9.4` -> `1.9.5`。Tailwind 4 容器居中改为 `@utility container { margin-inline: auto }`。`theme.container.center` 不再作为生效手段。

### Added

- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.7.0`。

## [14.6.0] - 2026-12-04

### Added

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.6.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.6.0`。

## [14.5.10] - 2026-12-03

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.10`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.10`。

## [14.5.9] - 2026-12-03

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.9`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.9`。

## [14.5.8] - 2026-12-03

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.8`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.8`。

## [14.5.7] - 2026-12-03

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.9.3` -> `1.9.4`。
- 文档站 Nitro 只盯 major 2，并补 Cloudflare Worker 配方
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.7`。

## [14.5.6] - 2026-12-02

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.6`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.6`。

## [14.5.5] - 2026-12-02

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.5`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.5`。

## [14.5.4] - 2026-11-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.4`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.4`。

## [14.5.3] - 2026-11-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.3`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.3`。

## [14.5.2] - 2026-11-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.2`。

## [14.5.1] - 2026-11-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.1`。

## [14.5.0] - 2026-11-27

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.5.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.5.0`。

## [14.4.0] - 2026-11-27

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.4.0`。

## [14.3.7] - 2026-11-26

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.7`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.7`。

## [14.3.6] - 2026-11-25

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.6`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.6`。

## [14.3.5] - 2026-11-24

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.5`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.5`。

## [14.3.4] - 2026-11-24

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.4`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.4`。

## [14.3.3] - 2026-11-24

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.3`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.3`。

## [14.3.2] - 2026-11-24

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.2`。

## [14.3.1] - 2026-11-22

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.1`。

## [14.3.0] - 2026-11-21

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.3.0`。

## [14.2.0] - 2026-11-21

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.2.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.2.0`。

## [14.1.0] - 2026-11-20

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.1.0`。

## [14.0.1] - 2026-11-20

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.0.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.0.1`。

## [14.0.0] - 2026-11-19

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `14.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `14.0.0`。

## [13.4.0] - 2026-11-15

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.4.0`。

## [13.3.0] - 2026-11-14

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.3.0`。

## [13.2.3] - 2026-11-14

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.9.2` -> `1.9.3`。
- init-shadcn-docs-nuxt 1.9.3 口径微补丁：修正 G1-G4 四处口径瑕疵（pnpm12 patch-commit 落点与决策表注记、package.json 模板 pnpm.overrides 死块与双源警示、ipx routeRules 通道口径统一为可选回退、冷缓存 A/B 补 vite 8.3.7 版本与 dev-only 例外注）
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.2.3`。

## [13.2.2] - 2026-11-14

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.9.1` -> `1.9.2`。
- init-shadcn-docs-nuxt 1.9.2 缺口补丁：oxide 冷缓存 A/B 复测与删除条件、检索先于动手、既有项目接入判定 runbook、裁决变更四处同日同步、pnpm 12 配置迁移门、pnpm-workspace.yaml 基线模板与模板层 Nuxt 4 指针/堆预算/build:vercel
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.2.2`。

## [13.2.1] - 2026-11-14

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.9.0` -> `1.9.1`。
- nuxt4-upgrade §8 新增「子包共存隔离纪律（pnpm isolated）」：显式声明 h3、禁裸导入、fresh install 双树复核、G10 跨应用隔离门与 packageExtensions 逐包注入，交叉链接 dependency-triage；历史事故强约束续编号至 29 条
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.2.1`。

## [13.2.0] - 2026-11-12

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.8.0` -> `1.9.0`。
- 新增 Nuxt 4 世代升级与部署通道裁决参考，沉淀已验证矩阵、条件准入配方与「配置优先、通道最后」归因纪律
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.2.0`。

## [13.1.0] - 2026-11-09

### Changed

- **openspec**：`metadata.version` `1.3.0` -> `1.4.0`。
- openspec 在进入项目时检查冗余的项目级局部技能，并在用户明确同意后才删除。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.1.0`。

## [13.0.0] - 2026-11-07

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `13.0.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `13.0.0`。

## [12.0.0] - 2026-11-07

### Changed

- 本插件技能树无内容变更。
- 主版本随 `common-tools` 的 **git-commit** 破坏性变更同步至 `12.0.0`。
- 根级 Claude / Cursor marketplace 与三个插件的九份三平台 `plugin.json` 提升至 `12.0.0`。

## [11.6.0] - 2026-11-02

### Changed

- **use-agent-browser**：`metadata.version` `1.5.0` -> `1.6.0`。
- 可视化默认固化（config {"headed": true} 有头 + 有头窗口存在性判据）、仿人指针 --input-mode human（无 config/env 通道，粘性未验证）、highlight 元素高亮、tab 聚合三档与档位 A 落地配方（--cdp + 每 session 首条 --pin-tab）、会话开工绑定与收工复查、补齐 --help 明文 4 层配置优先级与项目级白名单键、headed 下 open 首帧后长挂与 --debug 管道延迟两条实测 gotcha；新增 references/midscene-boundary.md（agent-browser 零模型调用与 Midscene VLM 驱动的决策边界）
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.6.0`。

## [11.5.0] - 2026-10-31

### Changed

- **use-agent-browser**：`metadata.version` `1.4.0` -> `1.5.0`。
- use-agent-browser 1.5.0：固化 dev server 等待语义（open 发射后探针、禁强杀）、遮挡处置与延迟健康基线，新增案例 9 与多版本共存归属判定

- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.5.0`。

## [11.4.0] - 2026-10-31

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.7.0` -> `1.8.0`。
- init-shadcn-docs-nuxt 升级 1.8.0：F50 buildDir 错位机理定案与一条命令早判，R53 产物内 symlink 平台形态
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.4.0`。

## [11.3.0] - 2026-10-31

### Changed

- **use-agent-browser**：`metadata.version` `1.3.0` -> `1.4.0`。
- 固化传输层故障三岔口日期标记并新增技能资产边界声明
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.3.0`。

## [11.2.0] - 2026-10-31

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.6.1` -> `1.7.0`。
- 新增 unstorage 1.17.6 key 校验事故（R46-R51 定案）：description 触发词、历史事故强约束第 23 条、故障检修入口信号句与 incident-repair 事故 C 节同步落地。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.2.0`。

## [11.1.0] - 2026-10-31

### Changed

- **use-agent-browser**：`metadata.version` `1.2.0` -> `1.3.0`。
- use-agent-browser 补齐 MCP 传输层故障指导：三岔口分流、四层超时模型、并发隔离与状态文件取证。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.1.0`。

## [11.0.0] - 2026-10-15

### Changed

- **nitro-api-development**：`metadata.version` `0.14.0` -> `1.0.0`。
- 六个技能 references 下沉重构：自包含参考块逐字搬移至 references/ 并加执行指针，正文保留全部 CRITICAL 指令
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `11.0.0`。

## [10.25.1] - 2026-10-13

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.25.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.25.1`。

## [10.25.0] - 2026-10-13

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.25.0`。
- use-memorix memorix MCP 目标 mode 由 full 改为 micro，并修正 ZCode / Codex / Qoder 平台 server 键路径与写回保真
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.25.0`。

## [10.24.0] - 2026-10-01

### Changed

- **use-agent-browser**：`metadata.version` `1.1.1` -> `1.2.0`。
- use-agent-browser 加固验收纪律、失败止损与无障碍验收能力
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.24.0`。

## [10.23.0] - 2026-09-30

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.23.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.23.0`。

## [10.22.0] - 2026-09-30

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.22.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.22.0`。

## [10.21.0] - 2026-09-30

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.21.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.21.0`。

## [10.20.0] - 2026-09-30

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.20.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.20.0`。

## [10.19.0] - 2026-09-29

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.19.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.19.0`。

## [10.18.0] - 2026-09-15

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.18.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.18.0`。

## [10.17.1] - 2026-09-09

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.17.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.17.1`。

## [10.17.0] - 2026-09-09

### Added

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.17.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.17.0`。

## [10.16.0] - 2026-09-08

### Added

- **use-agent-browser**：`metadata.version` `1.1.0` -> `1.1.1`。
- 新增 use-agent-browser 技能：规范化 agent-browser CLI/MCP 的浏览器验收使用——标准工作流、等待与视口策略、Windows 启动失败降级链、启动失败分流（分离诊断）、截图证据规范与进程收口；附带 `references/` 参考层（命令手册、验收模板、5 组脱敏实战案例集 37 例），SKILL.md 提供渐进式加载地图。经验来源为 SmallAliceWeb / eams-component-lib / gzpc-big-screen / WorkBuddy 四个工作区的实战复盘与 memorix 记忆（调查报告：`docs/reports/26-0905-agent-browser-usage-experience-survey.md`）。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` / `low-frequency-skill` 的九份三平台 `plugin.json` 版本统一提升至 `10.16.0`。

## [10.15.1] - 2026-09-05

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.6.0` -> `1.6.1`。
- 修正 sharp traceInclude 建议：Vercel 生产实机证伪致 nft 硬错误，改为全平台禁用
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.15.1`。

## [10.15.0] - 2026-09-05

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.5.0` -> `1.6.0`。
- 升级 init-shadcn-docs-nuxt：新增依赖排查与 SSR 水合深度参考并强化检修路由
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.15.0`。

## [10.14.1] - 2026-09-04

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.14.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.14.1`。

## [10.14.0] - 2026-09-03

### Added

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.14.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.14.0`。

## [10.13.0] - 2026-09-01

### Changed

- **nitro-api-development**：`metadata.version` `0.13.9` -> `0.14.0`。
- 补充纯 Nitro v3 API 的 favicon fallback 路由、测试与构建验收指导
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.13.0`。

## [10.12.0] - 2026-09-01

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.12.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.12.0`。

## [10.11.0] - 2026-09-01

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.11.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.11.0`。

## [10.10.0] - 2026-09-01

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.2.0` -> `1.3.0`。
- 增强 shadcn-docs-nuxt 生产运行时闭环与 Vercel 排错证据链
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.10.0`。

## [10.9.1] - 2026-08-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.9.1`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.9.1`。

## [10.9.0] - 2026-08-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.9.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.9.0`。

## [10.8.0] - 2026-08-31

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.8.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.8.0`。

## [10.7.0] - 2026-08-27

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.7.0`。
- 本次功能更新集中在 `common-tools` 的 **git-commit** Assisted-by AI 协助归因能力。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.7.0`。

## [10.6.3] - 2026-08-27

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.1.1` -> `1.1.2`。
- 补齐 Nuxt OG Image 兼容门禁，覆盖版本漂移、配置模板与工作区排错说明。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.6.3`。

## [10.6.2] - 2026-08-26

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.6.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.6.2`。

## [10.6.1] - 2026-08-26

### Changed

- **nitro-api-development**：`metadata.version` `0.13.8` -> `0.13.9`。
- 强化 Nitro 项目类型判定、纯 API OpenAPI 文档配置与多平台 compatibilityDate 规则
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.6.1`。

## [10.6.0] - 2026-08-23

### Changed

- **init-shadcn-docs-nuxt**：`metadata.version` `1.0.1` -> `1.1.0`。
- 加固 Nuxt 文档站的生产构建图、standalone runtime、Element Plus alias 与 Turbo 缓存诊断
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.6.0`。

## [10.5.0] - 2026-08-20

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.5.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.5.0`。

## [10.4.0] - 2026-08-18

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.4.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.4.0`。

## [10.3.2] - 2026-08-18

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.3.2`。
- 清理 `Unreleased` 中已在 `8.3.6` 发布的 `nitro-api-development` 重复记录，避免旧版本变更被二次归档。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.3.2`。

## [10.3.1] - 2026-08-13

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.3.1`。
- 统一使用 Node generator 生成并严格校验 Skill Registry JSON，补全跨平台 canonical 输出与 CI 检查契约
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.3.1`。

## [10.3.0] - 2026-08-13

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.3.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.3.0`。

## [10.2.0] - 2026-08-13

### Changed

- **use-vercel-deploy-in-monorepo**：`metadata.version` `2.1.0` -> `2.2.0`。
- 补充 Vercel 根产物搬运的符号链接实体化规则与证据门禁
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.2.0`。

## [10.1.0] - 2026-08-13

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.1.0`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.1.0`。

## [10.0.0] - 2026-08-13

### Changed

`dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `10.0.0`。

- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `10.0.0`。

## [9.0.2] - 2026-08-12

### Changed

`dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `9.0.2`。

- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `9.0.2`。

## [9.0.1] - 2026-08-10

### Changed

`dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `9.0.1`。

- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `9.0.1`。

## [9.0.0] - 2026-08-10

### Changed

- **use-vercel-deploy-in-monorepo**：`metadata.version` `1.2.0` -> `2.0.0`。
- 强化多项目 Vercel Git 部署门禁、远程配置回读与共享环境变量治理边界。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `9.0.0`。

## [8.3.7] - 2026-08-09

### Changed

`dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `8.3.7`。

- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.7`。

## [8.3.6] - 2026-08-09

### Changed

- **nitro-api-development**：`metadata.version` `0.13.5` -> `0.13.6`。
- 补充 Nitro v3 serverDir 配置陷阱，避免 server/ 路由未打包导致端点 404
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.6`。

## [8.3.5] - 2026-08-09

### Changed

`dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `8.3.5`。

- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.5`。

## [8.3.4] - 2026-08-09

### Changed

`dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `8.3.4`。

- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.4`。

## [8.3.3] - 2026-08-09

### Changed

`dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `8.3.3`。

- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.3`。

## [8.3.2] - 2026-08-09

### Changed

- `dev-skills` 技能树本身无内容变更，插件主版本随发布链路同步至 `8.3.2`。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.2`。

## [8.3.1] - 2026-08-09

### Changed

- 本次技能功能变更集中在 `common-tools/init-ai-md`，`dev-skills` 技能树本身无内容变更。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.1`。

## [8.3.0] - 2026-08-07

### Changed

- 本次技能功能变更集中在 `common-tools/use-other-model`，`dev-skills` 技能树本身无内容变更。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.3.0`。

## [8.2.0] - 2026-08-04

### Changed

- **init-shadcn-docs-nuxt**（`metadata.version` `1.0.0` -> `1.0.1`）：将技能从文档站初始化扩展为 Nuxt Content/H3、prerender、SSR externalization 与 Windows 构建故障检修入口。
- **init-shadcn-docs-nuxt**：新增 Nuxt Content/H3 事故参考，记录版本漂移、Content API 500、H3 导出失配和 workspace 生产缺包的因果链与排查顺序。
- **init-shadcn-docs-nuxt**：固定已验证的 Nuxt 3 兼容基线（`shadcn-docs-nuxt@1.1.9`、`@ztl-uwu/nuxt-content@2.13.9`、`nuxt@3.21.2`、`h3@1.15.11`），并要求 fresh install 后核对实际解析树。
- **init-shadcn-docs-nuxt**：将 `prerender:routes` / `routes.clear()` 和 NFT trace 关闭收敛为有条件的历史 workaround，避免破坏 document-driven Content 或泄漏到 Linux/Vercel。
- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 版本统一提升至 `8.2.0`。

## [8.1.0] - 2026-07-31

### Changed

- 根级 Claude / Cursor marketplace 与 `common-tools` / `dev-skills` 的六份三平台 `plugin.json` 统一提升至 `8.1.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **cleanup-agent-team-node-processes**。

## [8.0.2] - 2026-07-31

### Added

- 新增 Codex 插件 manifest 与 `ruan-cat-tools` marketplace；Codex 复用共享的 `skills/`。
- 补充 Codex 的中文展示名称、中文介绍、默认提示、官网与品牌色。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 三平台 `plugin.json` 统一提升至 `8.0.2`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **install-skills** 卸载流程治理。

## [8.0.1] - 2026-07-29

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 统一提升至 `8.0.1`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的多项技能治理。

## [8.0.0] - 2026-07-27

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 统一提升至 `8.0.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **do-long-task**。

## [7.16.0] - 2026-07-26

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.16.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **cleanup-agent-team-node-processes** 技能。

## [7.15.0] - 2026-07-22

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.15.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **install-mcp** 与 **install-skills** 新技能。

## [7.14.1] - 2026-07-13

### Fixed

- **init-release-base-relizy-and-bumpp**（`metadata.version` `3.0.1` -> `3.0.2`，`relizy-runner` 行为同步）：
- `relizy-runner` 口径从 baseline tag 预检更新为 annotated baseline tag 自动准备。
- `references/baseline-tags.md` 明确 `--no-push` 只创建本地 annotated tags。
- `references/baseline-tags.md` 明确后续 `git push --follow-tags` 会携带本地 annotated tags。
- `references/baseline-tags.md` 补充非 `--no-push` 时使用 atomic push 推送本轮 tags。
- `references/verification-matrix.md` 补充 `--dry-run` / `--no-commit` 禁写模式下只输出兜底命令的解释。
- `templates/package-scripts.md` 与 `templates/config-writer.md` 同步首次接入 independent 时的 bootstrap 处理说明。
- `templates/docs-sync.md` 与 `templates/runtime-compat.md` 移除对仓库源码路径的依赖，改为引用 `relizy-runner --help` 与包内文档。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.14.1`。

## [7.14.0] - 2026-07-11

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.14.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **cleanup-agent-team-node-processes** 新技能。

## [7.13.0] - 2026-07-11

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.13.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **use-pnpm** 新技能。

## [7.12.0] - 2026-07-10

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.12.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **init-ai-md** 技能。

## [7.11.0] - 2026-07-10

### Changed

- **use-vercel-deploy-in-monorepo**（`metadata.version` `1.0.0` -> `1.1.0`，Vercel monorepo 配置边界加固）：
- Root Directory 规则改为区分“仓库根安装模式”和“官方 app 目录 Root Directory 模式”，避免混用 install、build 与 output 口径。
- 新增 Dashboard / API、`vercel.json`、`.vercel/project.json` 三类配置来源的边界说明。
- 多项目 monorepo 场景将仓库根 `vercel.json` 标记为高风险共享覆盖项，优先排查跨项目配置污染。
- 远程复核清单新增 `link.repo`、`link.org`、`installCommand`、`.vercel/project.json` 绑定目录与部署执行目录一致性。
- UniApp H5 模板改为先按项目实测链路判断模式 A 或模式 B，不再因框架类型自动推断 Output Directory。
- `11comm` admin / app / api 当前口径收敛为仓库根 `pnpm run build:vercel:<name>` 入口和根 `.vercel/output` 产物链路。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.11.0`。

### Fixed

- **use-vercel-deploy-in-monorepo** 修正旧模板把 `11comm-app-h5` 直接指向 `apps/app/dist/build/h5` 的误导性口径。
- **use-vercel-deploy-in-monorepo** 修正旧说明把 `11comm-admin` 输出目录推回 `apps/admin/dist` 的风险。

## [7.10.0] - 2026-07-06

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.10.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **use-memorix** 技能。

## [7.9.1] - 2026-07-06

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.9.1`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **use-memorix** 技能。

## [7.8.0] - 2026-07-02

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.8.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **sync-local-global-agents-skills** 新技能。

## [7.7.0] - 2026-07-02

### Added

- **use-vercel-deploy-in-monorepo**（新技能，`metadata.version` `1.0.0`）：
- 在 pnpm workspace monorepo 或独立仓库中完成 Vercel 部署的辅助型技能。
- 引入“部署形态分层”：形态 1（Monorepo 子包部署）与形态 2（独立仓库部署）。
- 形态 1 进一步拆分为模式 A（产物搬运到根目录 `.vercel/output`）与模式 B（Output Directory 直接指向子包产物路径）。
- 覆盖 Nuxt、Nitro、Vite / Vue3、UniApp H5 四种框架的 `package.json` 脚本与 `turbo.json` 任务链模板。
- 新增 `references/vercel-cli-remote-inspection.md`，说明使用 `vercel project inspect` 与 Vercel API 核对远程项目配置。
- 新增 `templates/standalone-repo-nitro.md`，提供独立仓库 Nitro 部署模板。
- 明确 `move-vercel-output-to-root` bin 来自 `@ruan-cat/utils` 包。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.7.0`。

## [7.4.0] - 2026-07-02

### Changed

- **init-playwright**：验收清单中 `.claude/skills/playwright-cli/` 路径更新为 `.agents/skills/playwright-cli/`，跟随项目技能目录迁移。

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.4.0`。

## [7.3.0] - 2026-07-02

### Changed

- **init-pure-admin-iconify**（`metadata.version` `0.3.0` -> `0.5.0`，重大调整）：
- 第 14 章「图标动效与渐变」重构为渐进加载模式，详细内容从 SKILL.md 内联移至 `references/` 目录。
- `references/useIconEffect.md`：完整 API 参考、渐变注入核心原理（排除法判别+定时重试链）、三层动画策略（GSAP/CSS/Auto）、策略选择指南、7 项已知约束与坑位。
- `references/breath-coordinator.md`：按实例独立使用的 5 项代价量化表、全局协调器模式（Pinia/Composable 双版本）、决策树与 KeepAlive 配合建议。
- 修正 14.4 多卡片示例：`target` CSS 选择器仅匹配首个元素的问题已修复，改为独立调用示例。
- 新增 `useIconEffect` 约束：按实例独立使用会丢失全局控制。
- 新增「全局协调与性能考量」精简摘要。

### Added

- **init-pure-admin-iconify**：
- `templates/breathCoordinator.pinia.ts`（105 行）：Pinia Store 全局协调器模板，含 `register` / `unregister` / `pauseAll` / `resumeAll` / `destroyAll`，Map 保证 O（1） 注销。
- `templates/breathCoordinator.composable.ts`（83 行）：纯 Composable 全局协调器模板（零依赖），模块级单例共享状态。

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.3.0`。

## [7.2.0] - 2026-07-01

### Added

- **init-pure-admin-iconify**（`metadata.version` `0.2.0` -> `0.3.0`）：
- 新增 `useIconEffect` composable，提供 Iconify SVG 渐变色注入与呼吸动画能力。
- 渐变注入采用排除法判别（只跳过 `fill="none"` 和已有 `url(#)`），内置定时重试链 `[0, 80, 200, 500, 1000]` ms。
- 呼吸动画支持 GSAP / CSS / Auto 三策略，Auto 模式运行时检测 `globalThis.gsap` 自动降级。
- GSAP 依赖通过动态 `import()` 加载，未安装时不阻塞打包。
- 新增 `GradientStop`、`IconGradientConfig`、`BreathGsapParams`、`IconBreathConfig` 等 9 个类型定义。
- 新增第 14 章「图标动效与渐变」使用文档，含 4 个完整代码示例与策略选择指南。
- 新增 59 个 vitest 测试用例，覆盖 12 个分组，配置 jsdom 环境。

- 根级 `devDependencies` 新增 `gsap` `^3.15.0` 与 `jsdom` 作为测试环境依赖。
- vitest workspace 扩展 `tests/useIconEffect` 独立测试项目。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `7.2.0`。

## [6.13.0] - 2026-06-30

### Added

- **init-playwright**（`metadata.version` `1.0.0` -> `1.1.0`）：
- 新增「无头浏览器 CPU 风险须知」节，用风险矩阵说明不同场景的风险等级。
- 新增完整「无头浏览器安全使用规范」章，含 5 条约束（headed 优先、MCP 生命周期管理、大屏 3D 注意事项、AI 记忆约束模板、session 进程清理命令）。
- 新增「真实事故复盘：无头浏览器 CPU 过载」节，记录时间线和根因分析链。
- 新增「故障排查指南」节，含症状速查表、紧急止损步骤、长期回归检查清单。

### Changed

- **init-playwright**（`metadata.version` `1.0.0` -> `1.1.0`）：
- playwright.config.ts 新增显式 `headless: true` 和 `launchOptions.args` GPU 降压参数。
- AI 记忆模板默认策略从 `pw_core`（headless）改为 `pw_visual`（headed）。
- YAML frontmatter 对齐 monorepo `init-` 系列技能格式（`user-invocable` + `metadata.version` 字段）。
- 移除全部项目特定引用（`gzpc-big-screen`、`@gzpc/` 作用域），提升技能通用性。
- YAML description 扩展，明确声明本技能的无头浏览器事故排查能力与触发关键词。
- 三件套表格 pw_core 描述加注「省 token 但高 CPU」标签。

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.13.0`。

## [6.11.0] - 2026-06-19

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.11.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **do-long-task**。

## [6.10.0] - 2026-06-06

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.10.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **init-ai-md** superpower 个人偏好模板。

## [6.9.0] - 2026-05-25

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.9.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **init-ai-md** Karpathy 编码行为准则模板。

## [6.8.0] - 2026-05-24

### Changed

- **openspec**：`metadata.version` `1.2.0` -> `1.3.0`。
- **openspec**：新增执行中动态补全规则，发现任务遗漏时先回写当前 change 的 `tasks.md`。
- **openspec**：补充动态任务与 specs/design 的同步规则，并要求补全后执行 strict validate。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.8.0`。

## [6.7.0] - 2026-05-20

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.7.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **pr-ruancat-repo**。

## [6.6.0] - 2026-05-19

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.6.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **do-long-task**。

## [6.5.0] - 2026-05-14

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.5.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **init-ai-md** 与 **record-bug-fix-memory** 双层存储架构升级。

## [6.3.2] - 2026-04-21

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.3.2`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **init-vscode** 与 **init-prettier-git-hooks** JSONC / Prettier 处理规则。

## [6.3.1] - 2026-04-21

### Changed

- **init-release-base-relizy-and-bumpp**（`metadata.version` `3.0.0` -> `3.0.1`）：将 `templates/release.yaml` 的 GitHub Actions 模板升级到 Node 24 runtime 版本，`actions/checkout` 使用 `v6`，`pnpm/action-setup` 使用 `v6`，`actions/setup-node` 使用 `v6`。
- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.3.1`。

## [6.3.0] - 2026-04-21

### Changed

- 版本号与根级 marketplace、`common-tools` / `dev-skills` 双平台 `plugin.json` 同步至 `6.3.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **add-favicon**。

## [6.2.0] - 2026-04-19

### Changed

- 版本号与根级 marketplace、`common-tools` / `dev-skills` 双平台 `plugin.json` 同步至 `6.2.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **release-ai-plugins**。

## [6.1.0] - 2026-04-19

### Changed

- 版本号与根级 marketplace、`common-tools` / `dev-skills` 双平台 `plugin.json` 同步至 `6.1.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **git-commit**。

## [6.0.0] - 2026-04-17

### Breaking Changes

- **init-release-base-relizy-and-bumpp**（`metadata.version` `2.0.0` → `3.0.0`，重大调整）：
- 根包 `bumpp` 的 push 策略不再写死在 `templates/bump.config.ts`；模板仅保留注释说明，要求通过官方 CLI `--push` / `--no-push` 显式控制。
- 根包 scripts 拆成两种合法入口：`release:root` 固定为 `bumpp --no-push --yes --release patch`，`release:bumpp` 固定为 `bumpp --push`。
- `SKILL.md`、`templates/config-writer.md` 与 `references/config-templates.md` 同步改口，不再把 `push: false` 写成默认生效配置。
- `references/release-workflow-architecture.md` 与 `references/verification-matrix.md` 新增“远程 tag 缺失会导致工作流未触发”的排障与验收口径，先查远程 tag，再查 `release.yaml` 提取逻辑。

### Changed

- 根级 marketplace 与 `common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `6.0.0`。

## [5.1.0] - 2026-04-15

### Changed

- 版本号与根级 marketplace、`common-tools`、双平台 `plugin.json` 同步至 `5.1.0`。
- 本次 `dev-skills` 技能树无内容变更；功能更新集中在 `common-tools` 的 **use-other-model**。

## [5.0.0] - 2026-04-15

### Changed

- **init-release-base-relizy-and-bumpp**（`metadata.version` `1.1.1` → `2.0.0`，重大调整）：
- 根包 changelog 的默认生成链路从 `conventional-changelog` 收口为 `changelogen`，不再把旧 preset 方案作为默认实现。
- `templates/bump.config.ts` 从固定命令字符串改为 `execute` 函数，并显式传入 `newVersion`，确保根 `CHANGELOG.md` 能按目标版本生成稳定标题。
- `templates/release.yaml` 保留原有注释风格，只最小补入 `set +e` / `set -e`，提升 Release notes 提取阶段的容错性。
- `references/dependency-conflict-precheck.md` 与相关模板/说明文档，把预检范围从“旧 angular preset 冲突”收缩为“遗留根包发版工具是否还残留”，避免把排查面扩到无关的 changelog preset 兼容问题。
- 同步将根级 marketplace、`common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `5.0.0`。

## [4.3.0] - 2026-04-15

### Changed

- **init-release-base-relizy-and-bumpp**（`metadata.version` `1.0.0` → `1.1.0`）：增强 `templates/release.yaml` 中根包 `v*` tag 的 GitHub Release notes 提取兼容性。根 `CHANGELOG.md` 现在除了原有的 `## <small>1.2.3 (...)`、`## [1.2.3](...)`、`## 1.2.3 (...)` 外，也兼容 `## [v1.2.3](...)`、`## v1.2.3`、`## v1.2.3 (...)` 以及对应的 `#` 一级标题写法，避免根包 release 因 changelog 标题形态不同而跳过内容提取。
- 同步将根级 marketplace、`common-tools` / `dev-skills` 双平台 `plugin.json` 版本统一提升至 `4.3.0`。

## [4.2.1] - 2026-04-10

### Changed

- 版本号与 marketplace 主版本同步至 `4.2.1`（本次 `dev-skills` 技能树无内容变更；`common-tools` 中 **clone-ruancat-repo**、**pr-ruancat-repo** 更新见该插件 CHANGELOG）。

## [4.2.0] - 2026-04-09

### Added

- **init-release-base-relizy-and-bumpp**（新技能，`metadata.version` `1.0.0`）：从零接入 relizy + bumpp 组合发版方案的执行型技能。relizy 负责子包独立版本管理，bumpp 负责根包版本管理，GitHub Release 由 CI 工作流自动创建。包含 5 个配置文件模板（`bump.config.ts`、`changelog.config.ts`、`changelogithub.config.ts`、`relizy.config.ts`、`.github/workflows/release.yaml`）、根包 scripts 完整模板、`commit-and-tag-version` 依赖冲突预检机制、发版架构详解文档。

### Removed

- **init-relizy**（`metadata.version` `1.3.0`）：**已过时，已删除**。原技能仅支持单独使用 relizy 发版，缺少 bumpp 根包管理与 GitHub Release 自动化能力。**请使用 `init-release-base-relizy-and-bumpp` 替代**。
  - 全局缓存删除命令：`Remove-Item -Recurse -Force "$env:USERPROFILE\.claude\plugins\cache\ruan-cat-tools\dev-skills\*\skills\init-relizy"`（Windows PowerShell）
  - 或：`rm -rf ~/.claude/plugins/cache/ruan-cat-tools/dev-skills/*/skills/init-relizy`（macOS/Linux bash）

## [4.1.0] - 2026-04-02

### Changed

- 版本号与 marketplace 主版本同步至 `4.1.0`（本次 `dev-skills` 技能树无内容变更；功能更新见 `common-tools` **clone-ruancat-repo** 与 **pr-ruancat-repo**）。

## [4.0.1] - 2026-03-30

### Changed

- 版本号与 marketplace 主版本同步至 `4.0.1`（本次 `dev-skills` 技能树无内容变更）。

## [3.2.2] - 2026-03-29

### Changed

- 版本号与 marketplace 主版本同步至 `3.2.2`（本次 `dev-skills` 技能树无内容变更）。

## [3.2.1] - 2026-03-28

### Changed

- 版本号与 marketplace 主版本同步至 `3.2.1`（本次 `dev-skills` 技能树无内容变更）。

## [3.2.0] - 2026-03-25

### Changed

- **init-relizy**（`metadata.version` `1.2.0` → `1.3.0`）：新增「`--yes` 与非交互发版」专节，要求技能在根脚本、README 与验证示例中**显式传递 `--yes`**，并说明与 `relizy-runner` 自动注入及 `--no-yes` 的关系；更新 `templates/config-writer.md`（含 `changelog` / `changelog:dry` 与非 runner 备选）、`templates/docs-sync.md`、`references/verification-matrix.md`、`references/windows-compatibility.md`；技能内验证基线为 `changelog --dry-run --yes`。

## [3.1.0] - 2026-03-25

### Changed

- 版本号与 marketplace 主版本同步至 `3.1.0`（本次 `dev-skills` 技能树无内容变更，仅与 `common-tools` 的插件发版保持一致）。

## [3.0.0] - 2026-03-25

### Changed

- 版本号与 marketplace 主版本同步至 `3.0.0`（破坏性变更见 `common-tools` **init-prettier-git-hooks** 模板 `endOfLine: "lf"`；本次 `dev-skills` 技能树无功能变更）。

## [2.16.2] - 2026-03-24

### Changed

- **init-relizy**（`metadata.version` `1.1.0` → `1.2.0`）：兼容层**不再**提供可复制本地 `templates/relizy-runner.ts`；统一要求使用 **`@ruan-cat/utils`** 的 **`relizy-runner` bin**（见 monorepo 内 `packages/utils/src/node-esm/scripts/relizy-runner/index.md`）。更新 `SKILL.md`、`templates/config-writer.md`、`references/config-templates.md`、`references/baseline-tags.md`、`references/windows-compatibility.md`、`references/verification-matrix.md`、`references/validated-archetypes.md` 等；`relizy.config` 骨架补充默认 **`release`** 配置块。

## [2.16.1] - 2026-03-24

### Changed

- **init-relizy**（`metadata.version` `1.0.0` → `1.1.0`）：将评测场景并入 `references/validated-archetypes.md`，移除 `evals/` 目录；将 **runner 兼容层** 列为推荐默认（同时覆盖 Windows GNU 工具链与 baseline package tag 预检）；新增可复制模板 `templates/relizy-runner.ts`；重写 `references/baseline-tags.md`、`references/windows-compatibility.md`，更新 `templates/config-writer.md`、`templates/runtime-compat.md` 与 `SKILL.md` 决策/阻断表述。

### Fixed

- **init-relizy**：`2.16.0` 变更说明中误写 `evals/evals.json`；实际交付仅为 `templates/` + `references/`（已在本次修订中更正上文条目）。

## [2.16.0] - 2026-03-24

### Added

- `init-relizy` 技能：为任意 pnpm monorepo 接入或补强 relizy（changelogen）发版链路（`SKILL.md`、`templates/`、`references/`），含侦察、决策、兼容分支、baseline tag、`private` 风险、README/CHANGELOG 边界与验证矩阵；案例以匿名原型对照呈现，不绑定具体仓库。

## [2.15.1] - 2026-03-23

### Changed

- 版本号与 marketplace 主版本同步至 2.15.1（本次无 `dev-skills` 技能内容变更）。

## [2.15.0] - 2026-03-22

### Changed

- 版本号与 marketplace 主版本同步至 2.15.0（本次无 `dev-skills` 技能内容变更）。

## [2.14.0] - 2026-03-22

### Added

- `init-shadcn-docs-nuxt` 技能：初始化或重构基于 `shadcn-docs-nuxt` 的组件库文档站（Nuxt 配置、Tailwind、MDC、Windows 排错、`templates/` 与 `references/`），支持用户主动调用（`user-invocable`）。

### Changed

- Monorepo 为 `ai-plugins` 增加专用 `tsconfig.json`（`noCheck`、根级 `tsconfig` exclude）、根目录脚本 `pnpm run typecheck:ai-plugins`，并在 `CLAUDE.md` / `AGENTS.md` 说明模板 TypeScript 与将来「真实可维护脚本」拆分的策略。

## [2.13.0] - 2026-03-22

### Added

- `init-pure-admin-iconify` 技能：补充「照抄 pure-admin」策略、文件映射表与 `templates/` 目录，将可复制的 `ReIcon` 相关源码与入口注册示例从文档拆分为独立模板文件，便于落地与维护。

### Changed

- `init-pure-admin-iconify` 技能文档：以模板路径与复制规则替代内联大段代码，并保留依赖安装、Vite 插件、验证清单与常见坑位说明。
