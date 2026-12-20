# 两仓试点后的 Oxfmt 推广决策

> 2026-12-20 · **人工保存优先。** 登记 18 仓，另有表外 common。16 已交付（试点 2 + 正式 14：notes、resume、12psi、11comm、10wms、09oa、08mes、SmallAliceWeb、learn-nitro-starter-with-vercel、eams-component-lib、gzpc-big-screen、dfsw-assets-admin、stars-list、hzx10），本地可用 16，待迁 0，未检出 3。当前矩阵见 [repositories.md](repositories.md#2026-12-20-当前进度)。

## Why

原有 Prettier 插件曾出现解析失败、版本漂移及长文保存卡顿。monorepo 和 common 的自动化验证已经通过，common 存量也已单独提交。后续按仓库落地同一套保存、命令行、暂存和 PR 入口，并让一次 Ctrl+S 修正实际排版问题。

## What Changes

- 以 [交接页](handoff.md) 为恢复入口。人工显式保存优先。长 Markdown 与普通 Markdown 使用同一套根规则。提示词文件按普通 Markdown 样本对待，不单列语言，不强制准备提示词样本；仓库实际打开文件时使用的语言模式按同等标准验收。一次 Ctrl+S 必须修正实际排版问题并成功落盘。
- 依据 [候选表](repositories.md) 推进。上批完成 notes、resume、12psi、11comm、10wms；09oa、08mes、SmallAliceWeb 已交付。learn-nitro-starter-with-vercel 已交付。eams-component-lib 已交付。gzpc-big-screen 已交付。dfsw-assets-admin 已交付。stars-list 已交付。hzx10 已交付。每仓先验配置并独立提交配置，干净基线后再做存量并单独 `style` 提交，推送 `dev` 并确认实际 Actions 跑通。resume、12psi、10wms、09oa 与 08mes 已新增只读格式检查。11comm 复用已有 `ci.yaml` 与 `app-ci.yml`。最近完成的批次为 dfsw-assets-admin、stars-list、hzx10。SmallAliceWeb 远端证据见回执。learn-nitro-starter-with-vercel 远端证据见回执。eams-component-lib 远端证据见回执。gzpc-big-screen 远端证据见回执。dfsw-assets-admin 远端证据见回执。stars-list 远端证据见回执。hzx10 远端证据见回执。本地已检出的仓库全部完成。11comm-app、mall-nuxt、rm-monorepo 尚未检出。1.8 仍为观察项。
- 推广 Oxfmt 的 package.json 字段排序，保留 scripts 与条件导出的手写顺序，复用唯一的 format 入口。使用 rumdl 的 pnpm 12 项目显式提升 `@rumdl/cli-*`。
- 完整迁移包含配置与存量。先提交配置、获得干净基线，再单独处理存量，详见 [实施设计](design.md) 和 [任务清单](tasks.md)。
- 已迁移工作区显式禁用 Prettier 格式化，移除无调用方的旧依赖和配置。保留仍被测试、生成器等使用的包，不改变其他项目或个人全局设置。
- 第 7 节统一性收尾试点：先改 `init-prettier-git-hooks`、`init-vscode` 与 `tests/`，再串行 common、learn-nitro-starter-with-vercel、11comm、hzx10。根 `format` 字面量和版本不改。rumdl 删除会盖掉 Git 文件规则的正向 include，保留 MD089 和 `force-exclude = true`，用单条共享 glob 排除额外 Markdown 后缀并验证大小写。保存动作统一为 `source.fixAll.rumdl = explicit`，先验证继承。钩子显式根配置并串行。独立 Oxfmt PR 模板用普通文件候选。每仓 `dev` CI 和回执完成后再进入下一仓。以 tasks.md 第 7 节勾选和逐仓回执为准。不归档，不发版。
- 第 8 节统一性收尾第一批：验证规则延用第 7 节，不重复规格。顺序严格为 monorepo、notes、resume、12psi。monorepo 保留 `.github/workflows/cloud-pr-prettier.mjs` 与 `.yml` 特有实现并复核 tsconfig 与历史保护。notes 去掉冗余 `source.fixAll.oxc`。resume 继续保护二进制并约束暂存。12psi 保留 `lab.js`。各仓解除 rumdl 正向 include、统一额外后缀保护、钩子参数与提交消息引号、普通文件 PR 候选。保留业务门禁。不加新 CI。不改全局。每仓 `dev` 推送、实际 Actions、回执和 monorepo `dev` CI 完成后再进入下一仓。不更新版本，不归档。

## Capabilities

### New Capabilities

- `repository-formatting-rollout` 约定跨仓格式化迁移的决策条件、原文保护、入口一致性、全量改写和逐仓验收行为。

### Modified Capabilities

无。既有项目指令维护和技能分发规范继续适用。

## Impact

本变更维护统一推广规则和逐仓回执。工具依赖、根配置、编辑器、Git 钩子、PR 工作流与存量文件按所属仓库独立验证和提交。
