# 推广任务 · 先验收高频 Markdown 的 Ctrl+S

**2026-12-19。** 人工保存优先。长 Markdown 与普通 Markdown 同一套根规则。提示词文件按普通 Markdown 对待，不单列语言，不强制样本。试点 2 仓与正式 2 仓（notes、resume）已完成。完整迁移含存量。每仓先验配置并独立提交配置，干净基线后再做存量并单独 `style` 提交，推送 `dev` 且实际 Actions 跑通后才进入下一仓。见 [当前矩阵](repositories.md#2026-12-19-当前进度)。第 2、3、5、6 节已按实际结果勾选。1.8 仍为观察项。第 4 节留给后续决定。已检出待迁 12 仓，未检出 3 仓；「14 仓待迁」是历史计数。阶段结束不自动扩批。下一候选为 12psi、11comm、10wms。

第 2、3 节已按 notes、resume 的实际相对路径展开。第 6 节用于每仓结束交接。不可用一个仓库的勾选代表全部。无对应入口时说明原因并调整任务，不制造空文件。变更路径或范围后重新严格校验。

## 单仓执行与停止条件

处理一个仓库时该走哪条路径？

```mermaid
flowchart TD
    sample["首次写入前隔离样本与下游断言"] --> config["接入工具并验证各入口"]
    config --> passed{"配置验收通过？"}
    passed -->|"否"| pause["暂停该仓并记录原因"]
    passed -->|"是"| cfgCommit["独立提交配置"]
    cfgCommit --> clean{"干净基线？"}
    clean -->|"否"| pause
    clean -->|"是"| run["存量格式化并复验"]
    run --> valid{"保护和语义检查通过？"}
    valid -->|"否"| pause
    valid -->|"是"| styleCommit["独立 style 提交"]
    styleCommit --> ci["推送 dev 并确认实际 Actions"]
    ci --> next(["第 6 节 · 记录结果"])
    pause --> record(["第 6 节 · 记录结果并停止"])
```

发现并发写入、内容缺失、保存失败或检查不通过时，保留现场，按第 6 节交接。仅凭格式化耗时短、零诊断或文件未改动不能判为通过。

## 1. 两仓试点回访

- [x] 1.1 [修改] `handoff.md` - 记录高频提示词排版缺失和独立的写入失败，纠正旧验收标准。
- [x] 1.2 [修改] common 根 `.oxfmtrc.json` 和 `.rumdl.toml` - 恢复全部提示词分卷及历史 Markdown，删除编辑器专用分支。
- [x] 1.3 [修改] common 根 `package.json` 和锁文件 - 退役旧格式化依赖和配置，冻结安装后核对 CLI。
- [x] 1.4 [修改] 两仓 `.vscode/settings.json` - 对齐 Oxc、rumdl、`[prompt]` 和 `prettier.enable: false`，保持个人自动保存设置。
- [x] 1.5 [修改] monorepo `pnpm-workspace.yaml` - 定向提升 rumdl 平台包，核实两仓扩展加载的路径和 CLI 二进制一致。
- [x] 1.6 [验证] common `prompt/05.prompt.md` - 脱敏样本一次保存修正排版，连续十次修改并保存，逐次比较编辑器和磁盘。
- [x] 1.7 [提交] common 存量 - 先提交配置，再全量格式化、复查语义与幂等性，独立 `style` 提交。逐文件清单见回执。
- [ ] 1.8 [排查] common `prompt/05.prompt.md` - 若再出现 `UNKNOWN: unknown error, open`，采集同时间的文件操作、进程、系统返回码和保存方式，区分文件系统失败与编辑冲突。
- [x] 1.9 [复核] `repositories.md` - 已核对登记 18 仓加表外 common。试点 2 仓与正式 2 仓已完成；已检出待迁 12 仓；未检出 11comm-app、mall-nuxt、rm-monorepo。「14 仓待迁」为历史计数。阶段结束不自动扩批。下一候选 12psi、11comm、10wms。已试点、已完成和未检出仓库未误入待迁批。
- [x] 1.10 [复核] `ai-plugins/common-tools/skills/init-prettier-git-hooks/references/oxfmt.md` - 已补充根开发依赖、平台发现、冻结安装、例外依据和单独的 `style` 提交，防止把高频 Markdown 加回忽略清单。
- [x] 1.11 [复核] `ai-plugins/common-tools/skills/init-vscode/reference/workspace.md` - 已补充迁移分支的工作区 Prettier 退役、默认格式化器及 rumdl 项目二进制来源，保留未迁移项目的独立选择。

## 2. notes 完整迁移

已完成。预检基线：`dev` `af1b108`，800 份 Markdown，pnpm 12.4.1。该仓已有 `dev` push 的 `.github/workflows/ci.yaml`。配置 `c3be4f8`，文档提交后的干净基线 `e61fffb`，存量 `style` `1863cfa`（223：210 Markdown、7 JSON、1 JSONC、4 Vue、1 mjs），随后 `7e84f7e` 根钩子避免误读教程，`f2d97d4` 限定 `/todoctor/` 并恢复 800/800。两次 CI 均过，最终见 [Actions](https://github.com/ruan-cat/notes/actions/runs/50417541116)。首页与长文分别验收。回执见 [notes](repositories.md#notes-回执)。

- [x] 2.1 [验证] `docs/ruan-cat-notes/docs/index.md` - 在独立副本按该 VitePress 首页真实路径验收一次显式保存。主动造出间距、标题和连续空行问题，读盘确认落盘。记录首存、十次增量的中位与最慢耗时，复测延迟自动保存后再保存。实测 72 / 26.5 / 43 ms。
- [x] 2.2 [验证] `docs/ruan-cat-notes/docs/posts/2026-12-15-nitro-prerender-performance/index.md` - 使用长文副本验证保存。实测 56 / 27.5 / 44 ms。
- [x] 2.3 [验证] `.agents/skills/write-juejin-posts/SKILL.md` - 按实际 skill 模式同等验收元数据、代码和状态注释。读盘与 CLI 再次排版字节一致。
- [x] 2.4 [验证] `docs/ruan-cat-notes/package.json` - 首次写入前，在隔离副本运行 `do-index-md`，确认首页生成结果可被 VitePress 站点消费，结构和链接保持可用。
- [x] 2.5 [记录] `repositories.md` - 记录 notes 基线 SHA、实际入口、保护样本哈希和旧方案回退证据。
- [x] 2.6 [修改] `package.json` - 在根 devDependencies 声明 Oxfmt 0.82.0 和 rumdl 0.4.1，把 `format` 改为统一入口，保留必要的非排版调用方。
- [x] 2.7 [修改] `pnpm-lock.yaml` - 用 pnpm 12.4.1 生成并验证冻结安装，核对两个 CLI 实际版本。
- [x] 2.8 [新增] `.oxfmtrc.json` - 共用根配置，覆盖全部手写 Markdown。使用 `"sortPackageJson": { "sortScripts": false }`，验证 name 前移、scripts 与条件导出保序。
- [x] 2.9 [新增] `.rumdl.toml` - 仅启用 MD089，与 Oxfmt 同范围。
- [x] 2.10 [核验] `prettier.config.mjs` - 迁移仍有效规则，移除无调用方的旧配置、CLI 和插件。
- [x] 2.11 [核验] `.prettierignore` - 保留 `*.drawio.svg` 字节契约，不把 Markdown 整类排除。
- [x] 2.12 [修改] `.vscode/settings.json` - 显式设置 `prettier.enable: false` 和实际语言模式的 Oxc。不改全局 `files.autoSave`。
- [x] 2.13 [修改] `pnpm-workspace.yaml` - 在 `publicHoistPattern` 显式声明 `"@rumdl/cli-*"`，保留现有规则。对照 CLI 与扩展实际路径。
- [x] 2.14 [修改] `.vscode/extensions.json` - 推荐 Oxc 与 rumdl，保留无关扩展。
- [x] 2.15 [修改] `lint-staged.config.js` - 改为 rumdl 与 Oxfmt 互斥任务，验证中文空格路径和部分暂存。
- [x] 2.16 [核验] `simple-git-hooks.mjs` - 对照已安装钩子，失败仍阻断提交。
- [x] 2.17 [修改] `.github/workflows/cloud-pr-prettier.yml` - 原地替换格式化命令，核对冻结安装和精确写回。已有流程保留触发；本机模拟不等于真实 PR 事件。
- [x] 2.18 [修改] `docs/ruan-cat-notes/package.json` - 将首页格式化入口改为当前统一格式化入口，目标仍为 `docs/index.md`。
- [x] 2.19 [修改] `README.md` - 把 Prettier 格式化说明改为实际保存、CLI、钩子与回退方式。
- [x] 2.20 [复核] `AGENTS.md` - 查找旧 Prettier 入口，只有证据充分才调整。
- [x] 2.21 [验证] `repositories.md` - 配置入口验收通过，保存、CLI、暂存与首页消费对照完成。
- [x] 2.22 [提交] notes 配置 - 独立提交配置，不混入存量排版。
- [x] 2.23 [记录] `repositories.md` - 确认配置提交后工作区、暂存区和未跟踪文件干净，记下配置基线 SHA。
- [x] 2.24 [验证] `repositories.md` - 在干净基线对 notes 做存量格式化，记录文件数、保护哈希、首页生成与站点消费、重复执行结果。
- [x] 2.25 [提交] notes 存量 - 将纯排版差异集中为独立 `style` 提交，不混入配置。
- [x] 2.26 [验证] `.github/workflows/ci.yaml` - 推送 `dev` 并确认该仓已有 CI 实际跑通后，才开始 resume。

## 3. resume 完整迁移

已完成。仅在 notes 的 `dev` Actions 通过后开始。预检基线：`dev` `d6c3d5c`，133 份 Markdown，pnpm 12.4.1。配置 `7f40980`（含 npx 失败后改为 `pnpm exec commitlint`），文档提交后的干净基线 `3588f3d`，存量 `style` `b47eaed`（34：33 Markdown + 1 TOML），随后 `3d3f1a7` 对齐仓内 `pnpm/action-setup@v5`。`dev` 新增只读验证，两次均过，最终见 [Actions](https://github.com/ruan-cat/resume/actions/runs/50419816402)。公开记录只写路径和结构结论，不写私人简历细节。回执见 [resume](repositories.md#resume-回执)。

- [x] 3.1 [验证] `src/content/resume.md` - 在独立副本验收一次显式保存，不写入可识别个人信息。记录首存、十次增量的中位与最慢耗时，复测延迟自动保存后再保存。实测 61 / 23 / 30 ms。
- [x] 3.2 [验证] `README.md` - 验证普通 Markdown 保存。读盘与 CLI 再次排版字节一致。
- [x] 3.3 [验证] `.agents/skills/write-resume/SKILL.md` - 按实际 skill 模式同等验收。读盘与 CLI 再次排版字节一致。
- [x] 3.4 [验证] `index.html` - 首次写入前，在隔离副本确认页面仍挂载应用入口，源 Markdown 能被页面消费，结构完整。
- [x] 3.5 [验证] `scripts/generate-pdf.ts` - 首次写入前，在隔离副本生成 PDF，核对页结构与可提取文本语义，不只确认脚本能跑。
- [x] 3.6 [验证] `scripts/generate-docx.ts` - 首次写入前，在隔离副本生成 DOCX，核对文档结构与正文语义。仓库当前无已跟踪 `.docx`，以生成结果验收。
- [x] 3.7 [记录] `repositories.md` - 记录 resume 基线 SHA、实际入口、保护样本哈希和旧方案回退证据。
- [x] 3.8 [修改] `package.json` - 在根 devDependencies 声明 Oxfmt 0.82.0 和 rumdl 0.4.1，把 `format` 改为统一入口，保留 `generate-pdf` 与 `generate-docx`。
- [x] 3.9 [修改] `pnpm-lock.yaml` - 用 pnpm 12.4.1 生成并验证冻结安装。
- [x] 3.10 [新增] `.oxfmtrc.json` - 共用根配置，使用 `"sortPackageJson": { "sortScripts": false }`。
- [x] 3.11 [新增] `.rumdl.toml` - 仅启用 MD089，与 Oxfmt 同范围。
- [x] 3.12 [核验] `prettier.config.mjs` - 移除无调用方的旧配置、CLI 和插件。
- [x] 3.13 [核验] `.prettierignore` - 继续保护 `dist`、PDF、DOCX 及其他二进制，不把 Markdown 整类排除。
- [x] 3.14 [修改] `.vscode/settings.json` - 补齐 `prettier.enable: false` 和实际语言模式的 Oxc。
- [x] 3.15 [修改] `.vscode/extensions.json` - 在现有推荐列表中加入 Oxc 与 rumdl，保留无关扩展。
- [x] 3.16 [修改] `pnpm-workspace.yaml` - 在 `publicHoistPattern` 显式声明 `"@rumdl/cli-*"`。
- [x] 3.17 [修改] `lint-staged.config.js` - 改为 rumdl 与 Oxfmt 互斥任务，继续避开二进制。
- [x] 3.18 [核验] `simple-git-hooks.mjs` - 对照已安装钩子，失败仍阻断提交。配置阶段将 npx 失败改为 `pnpm exec commitlint`。
- [x] 3.19 [修改] `.github/workflows/cloud-pr-prettier.yml` - 原地替换格式化命令。已有流程保留触发；本机模拟不等于真实 PR 事件。
- [x] 3.20 [新增] `.github/workflows/format-check.yml` - 仅在 `dev` push 做只读最小格式验证。不写回、不上传、不部署。
- [x] 3.21 [核验] `简历/历史简历存档/` - 确认已跟踪 PDF 字节不被格式化改写。
- [x] 3.22 [修改] `README.md` - 把 Prettier 格式化说明改为实际入口。
- [x] 3.23 [复核] `AGENTS.md` - 查找旧 Prettier 入口，只有证据充分才调整。不写入可识别个人信息。
- [x] 3.24 [验证] `repositories.md` - 配置入口验收通过，并复验 HTML、PDF、DOCX 的结构与语义。
- [x] 3.25 [提交] resume 配置 - 独立提交配置，不混入存量排版。
- [x] 3.26 [记录] `repositories.md` - 确认配置提交后工作区、暂存区和未跟踪文件干净，记下配置基线 SHA。
- [x] 3.27 [验证] `repositories.md` - 在干净基线对 resume 做存量格式化，并复验 HTML、PDF、DOCX 的结构与语义。
- [x] 3.28 [提交] resume 存量 - 将纯排版差异集中为独立 `style` 提交，不混入配置。
- [x] 3.29 [验证] `.github/workflows/format-check.yml` - 推送 `dev` 并确认该只读工作流实际跑通。本轮到此为止，不自动进入其余待迁仓。

## 4. 其余待迁仓

- [ ] 4.1 [记录] `repositories.md` - 本轮到 resume 为止。其余 12 个已检出待迁仓待后续决定，不自动推进。下一候选 12psi、11comm、10wms。未检出的 11comm-app、mall-nuxt、rm-monorepo 保持暂缓。
- [ ] 4.2 [修改] `tasks.md` - 仅在后续决定进入某一仓后，再按该仓实际相对路径补足单文件任务。

## 5. 单仓存量保护

- [x] 5.1 [记录] `repositories.md` - 每仓须先独立提交配置，再核实干净工作区、暂存区、未跟踪文件、分支与配置基线 SHA。任一项不符则停。notes 与 resume 均按此执行。
- [x] 5.2 [验证] `repositories.md` - 按设计第 5 节运行一次全量命令。记录文件数、diff 检查、保护哈希、语义、链接、项目测试与重复执行结果。独立 `style` 前干净，二次全量差异哈希一致，最终复跑零差异。
- [x] 5.3 [记录] `repositories.md` - 零差异不建空提交。纯排版差异集中为一个 `style` 提交，不混入配置或业务变更。

## 6. 每批结束与交接

- [x] 6.1 [复核] `repositories.md` - 每仓逐项记录通过、待验、暂缓或已回退，核对临时目录、测试 PR、分支和现场清理结果。远端逐仓核 SHA 及全部 `dev` Actions 成功。工作区干净，临时副本已清理。没有建测试 PR、分支或部署。
- [x] 6.2 [修改] `handoff.md` - 写明已验仓库、未完成范围、最新 SHA 和下次起点。本轮完成后停在 resume，其余仓库保持原状。
