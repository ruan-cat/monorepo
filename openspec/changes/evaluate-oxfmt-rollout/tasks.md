# 推广任务 · 先验收高频 Markdown 的 Ctrl+S

**2026-12-19。** 人工保存优先。长 Markdown 与普通 Markdown 同一套根规则。提示词文件按普通 Markdown 对待，不单列语言，不强制样本。本轮只做到 notes 与 resume。完整迁移含存量。每仓先验配置并独立提交配置，干净基线后再做存量并单独 `style` 提交，推送 `dev` 且实际 Actions 跑通后才进入下一仓。见 [当前矩阵](repositories.md#2026-12-19-当前进度)。下列 notes 与 resume 任务均未开始，不提前勾选。其余 12 个已检出待迁仓待后续决定，不自动推进。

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
- [x] 1.9 [复核] `repositories.md` - 已核对登记 18 仓加表外 common；试点 monorepo 与 common 已完成；待迁 14 仓；未检出 11comm-app、mall-nuxt、rm-monorepo。本轮只做到 notes 与 resume。已试点和未检出仓库未误入本批。
- [x] 1.10 [复核] `ai-plugins/common-tools/skills/init-prettier-git-hooks/references/oxfmt.md` - 已补充根开发依赖、平台发现、冻结安装、例外依据和单独的 `style` 提交，防止把高频 Markdown 加回忽略清单。
- [x] 1.11 [复核] `ai-plugins/common-tools/skills/init-vscode/reference/workspace.md` - 已补充迁移分支的工作区 Prettier 退役、默认格式化器及 rumdl 项目二进制来源，保留未迁移项目的独立选择。

## 2. notes 完整迁移

预检基线：`dev` `af1b108`，800 份 Markdown，pnpm 12.4.1。该仓已有 `dev` push 的 `.github/workflows/ci.yaml`。先 notes，实际 Actions 通过前不进入 resume。首次写入前先做隔离样本和下游断言。

- [ ] 2.1 [验证] `docs/ruan-cat-notes/docs/index.md` - 在独立副本按该 VitePress 首页真实路径验收一次 Ctrl+S。主动造出间距、标题和连续空行问题，读盘确认落盘。记录首存、十次增量的中位与最慢耗时，复测延迟自动保存后再按 Ctrl+S。
- [ ] 2.2 [验证] `README.md` - 可选再取一份实际长 Markdown 做同等保存验收。不要求提示词文件，不单列语言。
- [ ] 2.3 [验证] `.agents/skills/write-juejin-posts/SKILL.md` - 若该仓实际以 skill 模式打开，按实际模式同等验收元数据、代码和状态注释。
- [ ] 2.4 [验证] `docs/ruan-cat-notes/package.json` - 首次写入前，在隔离副本运行 `make-index-md` 与 `format-index-md`，确认首页生成结果可被 VitePress 站点消费，结构和链接保持可用。
- [ ] 2.5 [记录] `repositories.md` - 记录 notes 基线 SHA、实际入口、保护样本哈希和旧方案回退证据。
- [ ] 2.6 [修改] `package.json` - 在根 devDependencies 声明 Oxfmt 0.82.0 和 rumdl 0.4.1，把 `format` 改为统一入口，保留必要的非排版调用方。
- [ ] 2.7 [修改] `pnpm-lock.yaml` - 用 pnpm 12.4.1 生成并验证冻结安装，核对两个 CLI 实际版本。
- [ ] 2.8 [新增] `.oxfmtrc.json` - 共用根配置，覆盖全部手写 Markdown。使用 `"sortPackageJson": { "sortScripts": false }`，验证 name 前移、scripts 与条件导出保序。
- [ ] 2.9 [新增] `.rumdl.toml` - 仅启用 MD089，与 Oxfmt 同范围。
- [ ] 2.10 [核验] `prettier.config.mjs` - 迁移仍有效规则，移除无调用方的旧配置、CLI 和插件。
- [ ] 2.11 [核验] `.prettierignore` - 保留 `*.drawio.svg` 字节契约，不把 Markdown 整类排除。
- [ ] 2.12 [修改] `.vscode/settings.json` - 显式设置 `prettier.enable: false` 和实际语言模式的 Oxc。不改全局 `files.autoSave`。
- [ ] 2.13 [修改] `pnpm-workspace.yaml` - 在 `publicHoistPattern` 显式声明 `"@rumdl/cli-*"`，保留现有规则。对照 CLI 与扩展实际路径。
- [ ] 2.14 [修改] `.vscode/extensions.json` - 推荐 Oxc 与 rumdl，保留无关扩展。
- [ ] 2.15 [修改] `lint-staged.config.js` - 改为 rumdl 与 Oxfmt 互斥任务，验证中文空格路径和部分暂存。
- [ ] 2.16 [核验] `simple-git-hooks.mjs` - 对照已安装钩子，失败仍阻断提交。
- [ ] 2.17 [修改] `.github/workflows/cloud-pr-prettier.yml` - 原地替换格式化命令，核对冻结安装和精确写回。
- [ ] 2.18 [修改] `docs/ruan-cat-notes/package.json` - 将 `format-index-md` 从 Prettier 改为当前统一格式化入口，目标仍为 `docs/index.md`。
- [ ] 2.19 [修改] `README.md` - 把 Prettier 格式化说明改为实际保存、CLI、钩子与回退方式。
- [ ] 2.20 [复核] `AGENTS.md` - 查找旧 Prettier 入口，只有证据充分才调整。
- [ ] 2.21 [验证] `repositories.md` - 配置入口验收通过，保存、CLI、暂存与首页消费对照完成。
- [ ] 2.22 [提交] notes 配置 - 独立提交配置，不混入存量排版。
- [ ] 2.23 [记录] `repositories.md` - 确认配置提交后工作区、暂存区和未跟踪文件干净，记下配置基线 SHA。任一项不符则停。
- [ ] 2.24 [验证] `repositories.md` - 在干净基线对 notes 做存量格式化，记录文件数、保护哈希、首页生成与站点消费、重复执行结果。
- [ ] 2.25 [提交] notes 存量 - 将纯排版差异集中为独立 `style` 提交，不混入配置。
- [ ] 2.26 [验证] `.github/workflows/ci.yaml` - 推送 `dev` 并确认该仓已有 CI 实际跑通后，才开始 resume。

## 3. resume 完整迁移

仅在 notes 的 `dev` Actions 通过后开始。预检基线：`dev` `d6c3d5c`，133 份 Markdown，pnpm 12.4.1。该仓现有工作流只有 `main` 的 `release.yaml` 和 PR 的 `cloud-pr-prettier.yml`，没有 `dev` push CI。公开记录只写路径和结构结论，不写私人简历细节。

- [ ] 3.1 [验证] `src/content/resume.md` - 在独立副本验收一次 Ctrl+S，不写入可识别个人信息。记录首存、十次增量的中位与最慢耗时，复测延迟自动保存后再按 Ctrl+S。
- [ ] 3.2 [验证] `README.md` - 可选再取一份实际长 Markdown 做同等保存验收。不要求提示词文件。
- [ ] 3.3 [验证] `.agents/skills/write-resume/SKILL.md` - 若该仓实际以 skill 模式打开，按实际模式同等验收。
- [ ] 3.4 [验证] `index.html` - 首次写入前，在隔离副本确认页面仍挂载应用入口，源 Markdown 能被页面消费，结构完整。
- [ ] 3.5 [验证] `scripts/generate-pdf.ts` - 首次写入前，在隔离副本生成 PDF，核对页结构与可提取文本语义，不只确认脚本能跑。
- [ ] 3.6 [验证] `scripts/generate-docx.ts` - 首次写入前，在隔离副本生成 DOCX，核对文档结构与正文语义。仓库当前无已跟踪 `.docx`，以生成结果验收。
- [ ] 3.7 [记录] `repositories.md` - 记录 resume 基线 SHA、实际入口、保护样本哈希和旧方案回退证据。
- [ ] 3.8 [修改] `package.json` - 在根 devDependencies 声明 Oxfmt 0.82.0 和 rumdl 0.4.1，把 `format` 改为统一入口，保留 `generate-pdf` 与 `generate-docx`。
- [ ] 3.9 [修改] `pnpm-lock.yaml` - 用 pnpm 12.4.1 生成并验证冻结安装。
- [ ] 3.10 [新增] `.oxfmtrc.json` - 共用根配置，使用 `"sortPackageJson": { "sortScripts": false }`。
- [ ] 3.11 [新增] `.rumdl.toml` - 仅启用 MD089，与 Oxfmt 同范围。
- [ ] 3.12 [核验] `prettier.config.mjs` - 移除无调用方的旧配置、CLI 和插件。
- [ ] 3.13 [核验] `.prettierignore` - 继续保护 `dist`、PDF、DOCX 及其他二进制，不把 Markdown 整类排除。
- [ ] 3.14 [修改] `.vscode/settings.json` - 补齐 `prettier.enable: false` 和实际语言模式的 Oxc。当前文件没有格式化器键。
- [ ] 3.15 [修改] `.vscode/extensions.json` - 在现有推荐列表中加入 Oxc 与 rumdl，保留无关扩展。
- [ ] 3.16 [修改] `pnpm-workspace.yaml` - 在 `publicHoistPattern` 显式声明 `"@rumdl/cli-*"`。
- [ ] 3.17 [修改] `lint-staged.config.js` - 改为 rumdl 与 Oxfmt 互斥任务，继续避开二进制。
- [ ] 3.18 [核验] `simple-git-hooks.mjs` - 对照已安装钩子，失败仍阻断提交。
- [ ] 3.19 [修改] `.github/workflows/cloud-pr-prettier.yml` - 原地替换格式化命令。
- [ ] 3.20 [新增] `.github/workflows/format-check.yml` - 仅在 `dev` push 做只读最小格式验证。不写回、不上传、不部署。
- [ ] 3.21 [核验] `简历/历史简历存档/` - 确认已跟踪 PDF 字节不被格式化改写。
- [ ] 3.22 [修改] `README.md` - 把 Prettier 格式化说明改为实际入口。
- [ ] 3.23 [复核] `AGENTS.md` - 查找旧 Prettier 入口，只有证据充分才调整。不写入可识别个人信息。
- [ ] 3.24 [验证] `repositories.md` - 配置入口验收通过，并复验 HTML、PDF、DOCX 的结构与语义。
- [ ] 3.25 [提交] resume 配置 - 独立提交配置，不混入存量排版。
- [ ] 3.26 [记录] `repositories.md` - 确认配置提交后工作区、暂存区和未跟踪文件干净，记下配置基线 SHA。任一项不符则停。
- [ ] 3.27 [验证] `repositories.md` - 在干净基线对 resume 做存量格式化，并复验 HTML、PDF、DOCX 的结构与语义。
- [ ] 3.28 [提交] resume 存量 - 将纯排版差异集中为独立 `style` 提交，不混入配置。
- [ ] 3.29 [验证] `.github/workflows/format-check.yml` - 推送 `dev` 并确认该只读工作流实际跑通。本轮到此为止，不自动进入其余待迁仓。

## 4. 其余待迁仓

- [ ] 4.1 [记录] `repositories.md` - 本轮到 resume 为止。其余 12 个已检出待迁仓待后续决定，不自动推进。未检出的 11comm-app、mall-nuxt、rm-monorepo 保持暂缓。
- [ ] 4.2 [修改] `tasks.md` - 仅在后续决定进入某一仓后，再按该仓实际相对路径补足单文件任务。

## 5. 单仓存量保护

- [ ] 5.1 [记录] `repositories.md` - 每仓须先独立提交配置，再核实干净工作区、暂存区、未跟踪文件、分支与配置基线 SHA。任一项不符则停。
- [ ] 5.2 [验证] `repositories.md` - 按设计第 5 节运行一次全量命令。记录文件数、diff 检查、保护哈希、语义、链接、项目测试与重复执行结果。异常立即停止。
- [ ] 5.3 [记录] `repositories.md` - 零差异不建空提交。纯排版差异集中为一个 `style` 提交，不混入配置或业务变更。

## 6. 每批结束与交接

- [ ] 6.1 [复核] `repositories.md` - 每仓逐项记录通过、待验、暂缓或已回退，核对临时目录、测试 PR、分支和现场清理结果。失败或中断也要执行清理与交接。
- [ ] 6.2 [修改] `handoff.md` - 写明已验仓库、未完成范围、最新 SHA 和下次起点。本轮完成后停在 resume，其余仓库保持原状。
