# 推广任务 · 先验收高频 Markdown 的 Ctrl+S

**2026-12-28 归档。** 用户同意结束 1.8 的观察并归档本变更。下文各阶段的观察状态均为当时记录。

**2026-12-20。** 人工保存优先。长 Markdown 与普通 Markdown 同一套根规则。提示词文件按普通 Markdown 对待，不单列语言，不强制样本。完整迁移含存量。每仓先验配置并独立提交配置，干净基线后再做存量并单独 `style` 提交，推送 `dev` 且实际 Actions 跑通后才进入下一仓。当前计数见 [当前矩阵](repositories.md#2026-12-20-当前进度)。第 2、3 节是上批 notes、resume。第 4 节 12psi、11comm、10wms 已交付；09oa、08mes、SmallAliceWeb 已交付；learn-nitro-starter-with-vercel 已交付；eams-component-lib 已交付；gzpc-big-screen 已交付；dfsw-assets-admin 已交付；stars-list 已交付；hzx10 已交付。1.8 仍为观察项。本地已检出的仓库全部完成。11comm-app、mall-nuxt、rm-monorepo 尚未检出。「14 仓待迁」是历史计数。当前 16 已交付（试点 2）、本地可用 16、待迁 0、未检出 3=19。第 7 节按 7.1–7.5 逐项记录验收结果。第 8 节 8.1 monorepo、8.2 notes、8.3 resume、8.4 12psi 已完成。第 10 节已完成 4/4，统一性收尾共 16/16，剩余 0 仓。

第 2、3、4.1、4.2、4.3、4.4、4.5、4.6、4.7、4.8、4.9、4.10、4.11、4.12 节已按实际相对路径展开。第 6 节用于每仓结束交接。第 7 节按 7.1 技能与测试、7.2 common、7.3 learn-nitro-starter-with-vercel、7.4 11comm、7.5 hzx10 串行。第 8 节为统一性收尾第一批，验证规则延用第 7 节，不重复规格。不可用一个仓库的勾选代表全部。无对应入口时说明原因并调整任务，不制造空文件。变更路径或范围后重新严格校验。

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
- [x] 1.8 [排查] common `prompt/05.prompt.md` - 用户反馈后续使用正常，`UNKNOWN: unknown error, open` 未再复现，无法提供更多复现信息。2026-12-28 经用户同意停止观察并归档，未确认根因或修复。
- [x] 1.9 [复核] `repositories.md` - 已核对登记 18 仓加表外 common。16 已交付（试点 2 + 正式 14）；本地可用 16；待迁 0 仓；未检出 11comm-app、mall-nuxt、rm-monorepo。「14 仓待迁」为历史计数。12psi、11comm、10wms 已交付。09oa、08mes、SmallAliceWeb 已交付。learn-nitro-starter-with-vercel 已交付。eams-component-lib 已交付。gzpc-big-screen 已交付。dfsw-assets-admin 已交付。stars-list 已交付。hzx10 已交付，远端证据见回执。下一批无本地待迁。已试点、已完成和未检出仓库未误入待迁批。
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

## 4. 业务工程批次

12psi、11comm、10wms 已交付。每仓推送后核实远端 `dev` SHA 和全部实际触发的 Actions，回填回执后进入下一仓。09oa、08mes、SmallAliceWeb 已交付。SmallAliceWeb 远端证据见 [回执](repositories.md#smallaliceweb-回执)。learn-nitro-starter-with-vercel 已交付，远端证据见 [回执](repositories.md#learn-nitro-starter-with-vercel-回执)。eams-component-lib 已交付，远端证据见 [回执](repositories.md#eams-component-lib-回执)。gzpc-big-screen 已交付，远端证据见 [回执](repositories.md#gzpc-big-screen-回执)。dfsw-assets-admin 已交付，远端证据见 [回执](repositories.md#dfsw-assets-admin-回执)。stars-list 已交付，远端证据见 [回执](repositories.md#stars-list-回执)。hzx10 已交付，远端证据见 [回执](repositories.md#hzx10-回执)。本地已检出的仓库全部完成。11comm-app、mall-nuxt、rm-monorepo 尚未检出。

### 4.1 12psi

已完成。原本无 `dev`，从 `main` `5e074f1` 建立 `dev`，`main` 未动。配置 `a75d75e`，工作流 `7b42d4d`，说明 `5ca02d7`，存量 `7324f99`（158：125 Vue、17 CSS、15 JS、1 HTML）。含 8 个模板 19 处多余 `input`/`img` 空元素闭合规范；第三方 LAB.js 未改。远端 `dev` SHA 一致，只读格式验证通过，见 [Actions](https://github.com/ruan-cat/12psi/actions/runs/50430054631)。无发布。回执见 [12psi](repositories.md#12psi-回执)。

- [x] 4.1.1 [修改] 根 `package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`.oxfmtrc.json`、`.rumdl.toml` - 以 `main` `5e074f1` 建立 `dev` 后迁移上述文件，退役无调用方的 `prettier.config.mjs`。pnpm 12.4.1 冻结安装；Oxfmt 0.82.0、rumdl 0.4.1 显式提升。
- [x] 4.1.2 [验证] `README.md` - 核对 `.gitignore`、`.vscode/settings.json`、`.vscode/extensions.json`。隔离 VS Code 日志指向项目来源。显式保存首存 / 十次中位 / 最慢 46 / 28 / 62 ms；延迟自动保存后再显式保存通过。
- [x] 4.1.3 [验证] `lint-staged.config.mjs`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml` - 中文空格、部分暂存、阻断测试通过。已有 PR 本机模拟通过，不是云端 PR。补 `.github/workflows/format-check.yml` 只读检查。
- [x] 4.1.4 [提交] 12psi 存量 - 隔离副本验证 Vue 工程、第三方文件和全量幂等。原版与预检版生产构建成功，均 16 警告；模板规范后另复验 8 个 SFC 编译。配置提交后单独提交存量，远端 SHA 一致，工作区干净。

### 4.2 11comm

已完成。`dev` 基线 `ac79de8`。配置 `11db985`，PR 工作流 `63f6332`，说明 `7f895ac`，存量 `style` `880ce7a7`（497：180 Vue、185 TS、116 Markdown、其余 16）。隔离跟踪 Markdown 872 中 860 份参与；旧版 Vue2 迁移对照 8 和第三方 `uni_modules` 4 保持原样。计数以隔离跟踪件为准。worker、Drizzle 快照、OpenAPI 生成代码保护。原业务依赖版本未升级。远端 `dev` SHA 一致，工作区干净。实际 CI 全绿，见 [Turbo](https://github.com/ruan-cat/11comm/actions/runs/50433770426) 与 [App](https://github.com/ruan-cat/11comm/actions/runs/50433770524)。Sol 复核通过。回执见 [11comm](repositories.md#11comm-回执)。

- [x] 4.2.1 [修改] 根 `package.json`、`apps/admin/package.json`、`apps/app/package.json` - 从 `dev` `ac79de8` 核对旧命令及消费者，统一根入口，保留移动端有效检查。App 保留 oxlint，ESLint 再 Oxfmt；停用冲突排版。原业务依赖版本未升级。
- [x] 4.2.2 [验证] `.oxfmtrc.json`、`.rumdl.toml`、`.vscode/settings.json` - 核对 `pnpm-workspace.yaml` 显式提升和 `pnpm-lock.yaml` 冻结安装。pnpm 12.4.1 冻结通过。隔离 VS Code 对 `README.md` 首存 / 十次中位 / 最慢 51 / 32 / 37 ms；延迟自动保存后再显式保存通过；CLI 字节一致。
- [x] 4.2.3 [验证] `lint-staged-review.md`、`lint-staged.config.js`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml` - 部分暂存及报错阻断通过。PR 脚本本地模拟通过。App 独立校验保留。原钩子串行 10 组提交通过。
- [x] 4.2.4 [提交] 11comm 存量 - 隔离预检后提交配置，从干净基线全量排版和语义检查。497 项存量逐项匹配隔离副本，二次全量无差异。单独 `style` `880ce7a7`。
- [x] 4.2.5 [验证] `.github/workflows/ci.yaml`、`.github/workflows/app-ci.yml` - 推送后按 SHA 验收，实际 `dev` CI 全绿。远端一致，工作区干净。

### 4.3 10wms

已完成。`dev` 基线 `0a8e5ed`。先 `8131ccf` 修正 `main/types/shims-tsx.d.ts` 原 TS1363 类型导入，配置 `1f33b2b`，PR 与只读 CI `a3d5e7f`，说明 `70d70e8`，存量 `style` `e392bb1`（61：39 Markdown、8 Vue、7 JSON、3 snippets、3 TS、1 CSS）。实际 61/61 与隔离样本一致。217 项 CRLF 归一后与索引字节本就一致，未混入。pnpm 12.4.1 冻结，原业务依赖版本未升级。163 份 Markdown 排除框架参考 10，153 份参与。`main/public/wasm/capture.worker.js` 对象 `3eb5091cf555d21efae3837b451f45c4168adcc0` 未变。Vite 主项目与旧项目隔离生产构建成功。额外侧栏单测前后均 16 过 2 败，localStorage 序列化断言相同，非回归，未动测试或被测模块。子包 `main`、`origin` 和根格式化复跑无差异。远端 `dev` SHA 一致，工作区干净。只读 CI 成功，见 [Actions](https://github.com/ruan-cat/10wms/actions/runs/50435986901)。Sol 通过。无部署、无真实测试 PR。回执见 [10wms](repositories.md#10wms-回执)。

- [x] 4.3.1 [修改] 根 `package.json`、`main/package.json`、`origin/package.json` - 从 `dev` `0a8e5ed` 核对后迁移格式化入口。先 `8131ccf` 修正 `main/types/shims-tsx.d.ts` 原 TS1363 类型导入。保留框架参考与第三方分发文件。pnpm 12.4.1 冻结，原业务依赖版本未升级。
- [x] 4.3.2 [验证] 根 `.oxfmtrc.json`、`.rumdl.toml`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`.vscode` - 冻结安装通过。隔离 VS Code 日志指向项目来源。长文 LF 保存首存 / 十次中位 / 最慢 46 / 34 / 38 ms。延迟自动保存后再显式保存通过。读盘及 CLI 再次排版字节一致。
- [x] 4.3.3 [验证] `lint-staged.config.mjs`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml`、只读 `dev` 格式化检查 - 部分暂存和错误阻断通过。PR 脚本本地模拟通过，不是真实测试 PR。
- [x] 4.3.4 [提交] 10wms 存量 - 隔离预检、长 Markdown 保存、部分暂存和 Vue 构建通过。163 份 Markdown 排除框架参考 10，153 份参与。Vite 主项目与旧项目隔离生产构建成功。额外侧栏单测前后均 16 过 2 败，断言相同非回归。`style` `e392bb1` 61 项与隔离样本一致。子包 `main`、`origin` 和根格式化复跑无差异。远端 `dev` 一致，只读 CI 成功。

### 4.4 09oa

已完成。原本无 `dev`，从 `main` `4c41ae3` 建立 `dev`，`main` 未动。配置 `2db8607`（ESLint ESM `__dirname` 改为 `import.meta.dirname`，可正常加载），PR 与新增 `dev` 只读 `format-check.yml` `8ebab15`，说明 `c315a9f`，存量 `style` `563c699`（14：7 Vue、4 JSON、1 Markdown、1 JS、1 CSS）。实际与隔离一致，复跑干净。4/4 Markdown。保存 35 / 26.5 / 47 ms。150 个 Vue 模板前后均编译成功、结构一致。原锁独立冻结安装和迁移后均有两个基线故障：Vite 构建因 `@ruan-cat/utils@4.26.0` 的 `sep` 浏览器导出错误；Vitest 因旧包名 `vite-plugin-ts-alias` 未安装无法启动。不能记构建或单测通过。远端 `dev` SHA 一致，工作区干净。仅 `dev` 格式化通过，见 [Actions](https://github.com/ruan-cat/09oa/actions/runs/50512205781)。Sol 通过。无真实 PR、无部署。回执见 [09oa](repositories.md#09oa-回执)。

- [x] 4.4.1 [修改] 根 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml` - 从 `main` `4c41ae3` 创建 `dev` 后统一入口。`main` 未动。pnpm 12.4.1 冻结安装。
- [x] 4.4.2 [验证] `.oxfmtrc.json`、`.rumdl.toml`、`eslint.config.js`、`.vscode` - 迁移后实测 Markdown 保存和 CLI 输出。配置提交含 ESLint ESM `__dirname` 改为 `import.meta.dirname`，可正常加载。隔离 VS Code 日志指向项目 oxfmt 0.82.0、rumdl 0.4.1，无 Prettier 注册。保存首存 / 十次中位 / 最慢 35 / 26.5 / 47 ms。延迟自动保存后再显式保存通过。保存后 CLI 字节一致。4/4 Markdown。
- [x] 4.4.3 [验证] `lint-staged.config.mjs`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml`、`.github/workflows/format-check.yml` - 部分暂存及错误阻断通过。PR 脚本只本地模拟含中文空格方括号、精确写回、无效基线失败退出，未创建真实 PR。补只读 `format-check.yml`。
- [x] 4.4.4 [提交] 09oa 存量 - 隔离验证后分类提交。独立 `style` `563c699` 14 项与隔离一致，复跑干净。150 个 Vue 模板前后均编译成功、结构一致。原锁冻结安装和迁移后 Vite 构建、Vitest 均为原有基线故障，未记通过。远端 SHA 一致，工作区干净，`dev` 格式化 Actions 通过。

### 4.5 08mes

已完成。原本无 `dev`，从 `main` `99cb725` 建立 `dev`，`main` 未动。先 `42801ff` 修正操作日志详情函数重复导出为 `getOperationLogDetail`，保留分页 `getOperationLogPage`；Node 语法和 2 个模拟请求契约通过。配置 `21d083e`，PR 与新增 `dev` 只读 `format-check.yml` `ababbbcd`，说明 `2bbaaeb`，存量 `style` `15b9bdf`（13：11 Vue、1 JSON、1 CSS）。实际与隔离一致，复跑干净。2/2 Markdown。保存 31 / 32.5 / 45 ms。61 个 Vue 模板编译通过。原版和排版版 Vite 生产构建均通过，已有大分块警告。锁保留 `@ruan-cat/utils@4.11.0`。远端 `dev` SHA 一致，工作区干净。`dev` 格式化通过，见 [Actions](https://github.com/ruan-cat/08mes/actions/runs/50513665710)。Sol 通过。无真实 PR、无部署。回执见 [08mes](repositories.md#08mes-回执)。

- [x] 4.5.1 [修改] 根 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml` - 从 `main` `99cb725` 创建 `dev` 后统一入口。`main` 未动。先 `42801ff` 修正操作日志详情函数重复导出为 `getOperationLogDetail`，保留分页 `getOperationLogPage`；Node 语法和 2 个模拟请求契约通过。pnpm 12.4.1 冻结安装。锁保留 `@ruan-cat/utils@4.11.0`。
- [x] 4.5.2 [验证] `.oxfmtrc.json`、`.rumdl.toml`、`eslint.config.js`、`.vscode` - 迁移后实测 Markdown 保存和 CLI 输出。隔离 VS Code 日志指向项目 oxfmt 0.82.0、rumdl 0.4.1，无 Prettier 注册。保存首存 / 十次中位 / 最慢 31 / 32.5 / 45 ms。延迟自动保存后再显式保存通过。保存后 CLI 字节一致。2/2 Markdown。
- [x] 4.5.3 [验证] `lint-staged.config.mjs`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml`、`.github/workflows/format-check.yml` - 部分暂存及错误阻断通过。PR 脚本只本地模拟含中文空格方括号、精确写回、无效基线失败退出，未创建真实 PR。补只读 `format-check.yml`。
- [x] 4.5.4 [提交] 08mes 存量 - 隔离验证后分类提交。独立 `style` `15b9bdf` 13 项与隔离一致，复跑干净。61 个 Vue 模板编译通过。原版和排版版 Vite 生产构建均通过，已有大分块警告。远端 SHA 一致，工作区干净，`dev` 格式化 Actions 通过。

### 4.6 SmallAliceWeb

已完成。`dev` 基线 `1f25ac6`。先 `0323bad` 修复一个脚本包历史更新日志 213 处损坏的 UTF-8 序列（依据 `1a9c744` 父版逐字核实，保留现有链接），配置 `fe7ceaa`，PR 原地迁移 `.github/workflows/cloud-pr-prettier.yaml` `ffd18ed`，说明 `e17a364`，存量 `style` `07c7d41`（121：76 Markdown、29 TS、8 JSON、4 Vue、2 mts、1 HTML、1 JS）。独立 `drill-docx/`、补丁、技能锁和 RAG 定时工作流未改。pnpm 12.4.1 冻结安装 `--ignore-scripts`，单独 prepare。根精确 oxfmt 0.82.0 与 rumdl 0.4.1 来源核实。隔离 VS Code 保存首存 / 十次中位 / 最慢 39 / 22 / 29 ms。延迟后再显式保存、CLI 字节一致。部分暂存、失败阻断、PR 脚本本机模拟通过，未建真实 PR。转换生成器独立保留 Prettier API 且样本验证通过，日常四入口统一新工具。`format`、`format:docs`、`format:changelog` 验证成功。290 份 Markdown，633 个 Oxfmt 文件，二次幂等。121 项与隔离匹配。Sol 验收通过。隔离 VitePress 站（不含外部 docx 生成流程）和三个依赖包构建成功。RAG 核心 23 项通过。ai-vue、ai-vitepress-plugins 两套 Vitest 启动前均因 `entities/decode` 缺 `HtmlEntityDecoder` 失败，基线原锁独立安装也失败，非本轮新增，未记通过。已将 `1f25ac6..07c7d41` 的五笔提交推送到 `dev`。远端 `dev` `07c7d41ee0df6ffcdf1e92e75015affd3dab64fb`，本地同步干净。`main` 保持在 `a6794a1`。本次推送触发的 4 条工作流全部通过，三个现有 Cloudflare Worker 由 `dev` 触发上传与部署。文档站两首页、ai-vue-doc 与 API 模型接口实际 GET 200，仅基本可达性。未建真实 PR。回执见 [SmallAliceWeb](repositories.md#smallaliceweb-回执)。

- [x] 4.6.1 [验证] SmallAliceWeb `dev` - 确认基线 `1f25ac6`、独立 `drill-docx/` 边界和云端触发条件，保护现有钩子与 RAG 定时任务。独立 `drill-docx/`、补丁、技能锁和 RAG 定时工作流未改。`dev` 推送会触发文档站、API、ai-vue-doc 三个 Cloudflare Worker 线上部署。
- [x] 4.6.2 [修改] 根 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`.oxfmtrc.json`、`.rumdl.toml` 及 `.vscode` - 迁移上述文件并核实实际来源与保存。pnpm 12.4.1 冻结安装 `--ignore-scripts`，单独 prepare。根精确 oxfmt 0.82.0 与 rumdl 0.4.1 来源核实。隔离 VS Code 保存首存 / 十次中位 / 最慢 39 / 22 / 29 ms。延迟后再显式保存、CLI 字节一致。
- [x] 4.6.3 [修改] `lint-staged.config.js`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yaml` - 原地更新，保留按范围排版及安全的提交后处理。部分暂存、失败阻断通过。PR 脚本本机模拟通过，未建真实 PR。
- [x] 4.6.4 [提交] SmallAliceWeb 本地存量 - 执行文档消费及隔离预检，按组提交和全量排版。先 `0323bad` 修复历史更新日志 UTF-8，配置 `fe7ceaa`，PR `ffd18ed`，说明 `e17a364`，独立 `style` `07c7d41` 121 项与隔离匹配。`format`、`format:docs`、`format:changelog` 验证成功。290 份 Markdown，633 个 Oxfmt 文件，二次幂等。转换生成器独立保留 Prettier API 且样本验证通过，日常四入口统一新工具。隔离 VitePress 站（不含外部 docx 生成流程）和三个依赖包构建成功。RAG 核心 23 项通过。两套 Vitest 基线故障未记通过。本地干净。Sol 通过。
- [x] 4.6.5 [验证] SmallAliceWeb 远端 `dev` - 已将 `1f25ac6..07c7d41` 的五笔提交推送到 `dev`。远端 `dev` `07c7d41ee0df6ffcdf1e92e75015affd3dab64fb`，本地同步干净。`main` 保持在 `a6794a1`。Sol 验收通过。本次推送触发的 4 条工作流全部通过：[文档站生产构建自检含 Nuxt 启动](https://github.com/ruan-cat/SmallAliceWeb/actions/runs/50570750308)、[文档站部署](https://github.com/ruan-cat/SmallAliceWeb/actions/runs/50570750180)、[API 部署](https://github.com/ruan-cat/SmallAliceWeb/actions/runs/50570750199)、[ai-vue-doc 部署](https://github.com/ruan-cat/SmallAliceWeb/actions/runs/50570750208)。3 个现有 Cloudflare Worker 由 `dev` 触发上传与部署。`drill.ruan-cat.com`、`small-alice-web.ruan-cat.com`、`ai-vue-doc.ruan-cat.com/`、`smallalice-docs-ai-nitro-api.ruan-cat.com/v1/models` 的 GET 请求均返回 HTTP 200，仅验证基本可达性。未建真实 PR。两套 Vitest 原有失败未记通过。

### 4.7 learn-nitro-starter-with-vercel

已完成。`dev` 基线 `67c2ecb`，与 `main` 一致。配置 `93582d1`，CI `275fba0`，说明 `afabd6d`，存量 `style` `2b78334`（5 项）。保留 lychee。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。隔离真实文件显式十次 CLI 一致，延迟自动落盘后再显式一致。十次中位 / 最慢 57.0 / 73.1 ms。中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。隔离预检、全量两轮零新增差异。21 份 Markdown，58 个 Oxfmt 文件。隔离 Nitro 两套 `vercel` 和 `cloudflare_module` 构建通过，未主动部署。Sol 独立验收。`dev` 推送及对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/learn-nitro-starter-with-vercel/actions/runs/50577580833)。回执见 [learn-nitro-starter-with-vercel](repositories.md#learn-nitro-starter-with-vercel-回执)。

- [x] 4.7.1 [验证] learn-nitro-starter-with-vercel `dev` - 核实基线 `67c2ecb`、工作区、命令与云端触发条件。基线 `67c2ecb` 与 `main` 一致。保留 lychee。未主动部署。
- [x] 4.7.2 [修改] 根 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`.oxfmtrc.json`、`.rumdl.toml` 和 `.vscode/` - 统一依赖来源，验证显式保存和 CLI。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。隔离真实文件显式十次 CLI 一致，延迟自动落盘后再显式一致。十次中位 / 最慢 57.0 / 73.1 ms。
- [x] 4.7.3 [修改] `lint-staged.config.js`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml`、`.github/workflows/format-check.yml` - 核实部分暂存、失败阻断和 PR 精确写回。中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。
- [x] 4.7.4 [提交] learn-nitro-starter-with-vercel 存量文件 - 隔离预检，验证 Nitro 两种部署预设的本地构建，分类提交后全量格式化，独立提交 style 并复跑。配置 `93582d1`，CI `275fba0`，说明 `afabd6d`，独立 `style` `2b78334` 5 项。隔离预检、全量两轮零新增差异。21 份 Markdown，58 个 Oxfmt 文件。隔离 Nitro 两套 `vercel` 和 `cloudflare_module` 构建通过，未主动部署。Sol 独立验收。
- [x] 4.7.5 [验证] learn-nitro-starter-with-vercel `dev` - 核对远端提交和对应 Actions 结果，回填交接。`dev` 推送及对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/learn-nitro-starter-with-vercel/actions/runs/50577580833)。未建真实 PR。未主动部署。

### 4.8 eams-component-lib

已完成。从 `main` `a785002` 新建 `dev`，`main` 未变。配置 `2b78c16`，CI `48b5311`，文档 `9477c52`，修复和回归 `9dc9bcb`，存量 `style` `8b2f780`（20 项）。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。隔离真实文件显式十次 CLI 一致，延迟自动落盘后再显式一致。保存中位 / 最慢 69.3 / 160.5 ms。中文空格、部分暂存、无关文件保护、错误阻断通过。动态暂存混合 Vue 和锁文件通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。隔离预检、全量两轮零新增差异。`format:check` 138 份 Markdown、409 个 Oxfmt 文件。`format:changelog` 命中 3 份。原有 Nuxt MDC 整目录排除已撤销。表格紧贴 `::` 被排成表格行导致后续组件错误嵌套，补 15 份内容 45 个空行与 `packages/vue-element-cui-nuxt/tests/content/mdc-table-close.test.ts`。真实 `@nuxtjs/mdc` 0.22.2 对照 `a785002` 全 37 份内容，137 节点含 17 带图标链接卡片，修复前 15 份层级不一致，修复后 0。单 worker 组件 292、Nuxt 14 测试通过。Volar、Sass、API 构建通过。Vue 组件库 Vite 构建退出 0，但 `cui-table.vue` 第 4、10 行仍报两条 TS2322；`a785002` 源码同依赖隔离构建复现，记为基线。未做整站部署。Sol 独立验收。`dev` 推送及对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/eams-component-lib/actions/runs/50579454155)。回执见 [eams-component-lib](repositories.md#eams-component-lib-回执)。

- [x] 4.8.1 [验证] eams-component-lib `dev` - 核实基线 `a785002`、工作区、命令与云端触发条件。从 `main` `a785002` 新建 `dev`，`main` 未变。
- [x] 4.8.2 [修改] 根 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`.oxfmtrc.json`、`.rumdl.toml` 和 `.vscode/` - 统一依赖来源，验证显式保存和 CLI。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。隔离真实文件显式十次 CLI 一致，延迟自动落盘后再显式一致。保存中位 / 最慢 69.3 / 160.5 ms。原有 Nuxt MDC 整目录排除已撤销。
- [x] 4.8.3 [修改] `lint-staged.config.js`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml`、`.github/workflows/format-check.yml` - 核实部分暂存、失败阻断和 PR 精确写回。中文空格、部分暂存、无关文件保护、错误阻断通过。动态暂存混合 Vue 和锁文件通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。
- [x] 4.8.4 [提交] eams-component-lib 存量文件 - 隔离预检，修复 `packages/vue-element-cui-nuxt/content/` 表格闭合，补 `packages/vue-element-cui-nuxt/tests/content/mdc-table-close.test.ts`，验证组件层级、属性和构建，分类提交后全量格式化，独立提交 style 并复跑。配置 `2b78c16`，CI `48b5311`，文档 `9477c52`，修复和回归 `9dc9bcb`，独立 `style` `8b2f780` 20 项。隔离预检、全量两轮零新增差异。`format:check` 138 份 Markdown、409 个 Oxfmt 文件。`format:changelog` 命中 3 份。表格紧贴 `::` 被排成表格行导致后续组件错误嵌套，补 15 份内容 45 个空行与上述测试。真实 `@nuxtjs/mdc` 0.22.2 对照 `a785002` 全 37 份内容，137 节点含 17 带图标链接卡片，修复前 15 份层级不一致，修复后 0。单 worker 组件 292、Nuxt 14 测试通过。Volar、Sass、API 构建通过。Vue 组件库 Vite 构建退出 0，但 `cui-table.vue` 第 4、10 行仍报两条 TS2322；`a785002` 源码同依赖隔离构建复现，记为基线。未做整站部署。Sol 独立验收。
- [x] 4.8.5 [验证] eams-component-lib `dev` - 核对远端提交和对应 Actions 结果，回填交接。`dev` 推送及对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/eams-component-lib/actions/runs/50579454155)。未建真实 PR。未做整站部署。

### 4.9 gzpc-big-screen

已完成。基线 `dee9141`，`main` 未动。配置 `5bf9215`，CI `ee77db5`，生成文件保护 `3418ad3`，存量 `style` `b0c08ec`（129 项）。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。Windows Vite+ 自动选择 `vp`，虽同报 0.82.0，首次保存与 CLI 末尾换行有差异；工作区指定 `oxc.path.oxfmt` 为 `./node_modules/oxfmt/bin/oxfmt` 复测通过。隔离真实文件显式十次 CLI 一致，延迟自动落盘后再显式一致。中位 / 最慢 70.7 / 88.7 ms。中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。隔离预检、全量两轮零新增差异。174 份 Markdown，609 个 Oxfmt 文件。保护第三方 Draco JS 与实际生成的 `legacy/src/auto-imports.d.ts`；Draco README 参与。`format` → `build:legacy` → `format` 各步与预检哈希一致。对照 342 源码中抽取的文案、属性与数值和 218 项资源无变化。串行 7 套 273 测试通过。依赖包、一期、二期、legacy 构建及二期 vue-tsc 通过。未做浏览器视觉验收。Sol 独立验收。`dev` 推送及对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/gzpc-big-screen/actions/runs/50581472223)。回执见 [gzpc-big-screen](repositories.md#gzpc-big-screen-回执)。

- [x] 4.9.1 [验证] gzpc-big-screen `dev` - 核实基线 `dee9141`、工作区、命令与云端触发条件。基线 `dee9141`，`main` 未动。
- [x] 4.9.2 [修改] 根 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`.oxfmtrc.json`、`.rumdl.toml` 和 `.vscode/` - 统一依赖来源，验证显式保存和 CLI。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。Windows Vite+ 自动选择 `vp`，虽同报 0.82.0，首次保存与 CLI 末尾换行有差异；工作区指定 `oxc.path.oxfmt` 为 `./node_modules/oxfmt/bin/oxfmt` 复测通过。隔离真实文件显式十次 CLI 一致，延迟自动落盘后再显式一致。中位 / 最慢 70.7 / 88.7 ms。
- [x] 4.9.3 [修改] `lint-staged.config.js`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml`、`.github/workflows/format-check.yml` - 核实部分暂存、失败阻断和 PR 精确写回。中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。
- [x] 4.9.4 [提交] gzpc-big-screen 存量文件 - 隔离预检，验证中文文案、可视化数据和分期构建，分类提交后全量格式化，独立提交 style 并复跑。配置 `5bf9215`，CI `ee77db5`，生成文件保护 `3418ad3`，独立 `style` `b0c08ec` 129 项。隔离预检、全量两轮零新增差异。174 份 Markdown，609 个 Oxfmt 文件。保护第三方 Draco JS 与实际生成的 `legacy/src/auto-imports.d.ts`；Draco README 参与。`format` → `build:legacy` → `format` 各步与预检哈希一致。对照 342 源码中抽取的文案、属性与数值和 218 项资源无变化。串行 7 套 273 测试通过。依赖包、一期、二期、legacy 构建及二期 vue-tsc 通过。未做浏览器视觉验收。Sol 独立验收。
- [x] 4.9.5 [验证] gzpc-big-screen `dev` - 核对远端提交和对应 Actions 结果，回填交接。`dev` 推送及对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/gzpc-big-screen/actions/runs/50581472223)。未建真实 PR。未做浏览器视觉验收。

### 4.10 dfsw-assets-admin

已完成。基线 `fe67b10`。配置 `9819a0d`，CI `491d1ec`，旧样例修复 `4e38e43`（3 份完全 `//` 注释的 `SingleImage*.vue` 加 Vue 注释外框，保留原文），存量 `style` `2db6275`（883 个文件）。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。隔离真实文件显式十次 CLI 一致，延迟自动落盘后再显式一致。保存中位 / 最慢 63.6 / 118.9 ms。中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。隔离预检、全量两轮零新增差异。27 份 Markdown，1055 个 Oxfmt 文件。保护已证实分发 JS、`impt.js` 模板、生成目录。维护根 `format` 字面统一为 `rumdl fmt --no-cache . && oxfmt --write .`，子包和专项命令保留作用范围。隔离构建无新增源文件漂移。TypeDoc `Asset.ts` 未被引用 / Unable to find any entry points 诊断也存在于原 CI 49777528679，不宣称 TypeDoc 成功。Sol 独立验收。`dev` 推送及对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/dfsw-assets-admin/actions/runs/50584840110)，验证冻结安装、VuePress 文档和管理端 `build:prod`。回执见 [dfsw-assets-admin](repositories.md#dfsw-assets-admin-回执)。

- [x] 4.10.1 [验证] dfsw-assets-admin `dev` - 核实基线 `fe67b10`、工作区、命令与云端触发条件。基线 `fe67b10`。
- [x] 4.10.2 [修改] 根 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`.oxfmtrc.json`、`.rumdl.toml` 和 `.vscode/` - 统一依赖来源，验证显式保存和 CLI。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。维护根 `format` 字面统一为 `rumdl fmt --no-cache . && oxfmt --write .`，子包和专项命令保留作用范围。隔离真实文件显式十次 CLI 一致，延迟自动落盘后再显式一致。保存中位 / 最慢 63.6 / 118.9 ms。
- [x] 4.10.3 [修改] `lint-staged.config.mjs`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml` - 核实部分暂存、失败阻断和 PR 精确写回。中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。
- [x] 4.10.4 [提交] dfsw-assets-admin 存量文件 - 隔离预检，验证脚本加载、模板及管理端和文档构建，分类提交后全量格式化，独立提交 style 并复跑。配置 `9819a0d`，CI `491d1ec`，旧样例修复 `4e38e43`，独立 `style` `2db6275` 883 个文件。3 份完全 `//` 注释的 `SingleImage*.vue` 加 Vue 注释外框，保留原文。隔离预检、全量两轮零新增差异。27 份 Markdown，1055 个 Oxfmt 文件。保护已证实分发 JS、`impt.js` 模板、生成目录。隔离构建无新增源文件漂移。TypeDoc `Asset.ts` 未被引用 / Unable to find any entry points 诊断也存在于原 CI 49777528679，不宣称 TypeDoc 成功。Sol 独立验收。
- [x] 4.10.5 [验证] dfsw-assets-admin `dev` - 核对远端提交和对应 Actions 结果，回填交接。`dev` 推送及对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/dfsw-assets-admin/actions/runs/50584840110)，验证冻结安装、VuePress 文档和管理端 `build:prod`。未建真实 PR。不宣称 TypeDoc 成功。

### 4.11 stars-list

已完成。基线 `2a2076d`。配置 `7e9b922`，CI `fa1be3b`，说明 `db9d85b`，存量 `style` `df87166`（10 文件）。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。根 `format` 同前。隔离真实文件显式十次 CLI 一致，延迟自动落盘后再显式一致。保存中位 / 最慢 60.8 / 86.4 ms。中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。隔离预检、全量两轮零新增差异。52 份 Markdown，170 个 Oxfmt 文件。生成文件 `docs/topics/*.md`、`docs/index.md`、两份 TODO JSON 及仓库清单按真实生成证据保护，未手改。隔离副本显式打开 `GENERATE_DERIVED_DOCS=true`，按 `/stars-list/` 页面构建成功。原源码与排版后运行各自生成链，topics 目录 213 份 Markdown 逐字节一致（184 个跟踪快照与生成后不同，基线同样变化），两份 TODO 原始/运行时哈希一致，schema 校验、65 脚本测试和 8 组件测试通过。未主动部署、抓取或写 `main`。`main` 在此期间由 github-actions[bot] 独立更新为 `4b9e6ae`。Sol 独立验收。`dev` 推送及对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/stars-list/actions/runs/50586237683)。回执见 [stars-list](repositories.md#stars-list-回执)。

- [x] 4.11.1 [验证] stars-list `dev` - 核实基线 `2a2076d`、工作区、命令与云端触发条件。基线 `2a2076d`。未主动部署、抓取或写 `main`。`main` 在此期间由 github-actions[bot] 独立更新为 `4b9e6ae`。
- [x] 4.11.2 [修改] 根 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`.oxfmtrc.json`、`.rumdl.toml` 和 `.vscode/` - 统一依赖来源，验证显式保存和 CLI。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。根 `format` 同前。隔离真实文件显式十次 CLI 一致，延迟自动落盘后再显式一致。保存中位 / 最慢 60.8 / 86.4 ms。
- [x] 4.11.3 [修改] `lint-staged.config.js`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml`、`.github/workflows/format-check.yml` - 核实部分暂存、失败阻断和 PR 精确写回。中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。
- [x] 4.11.4 [提交] stars-list 存量文件 - 隔离预检，验证派生文档、TODO 清单和 VitePress 构建，分类提交后全量格式化，独立提交 style 并复跑。配置 `7e9b922`，CI `fa1be3b`，说明 `db9d85b`，独立 `style` `df87166` 10 文件。隔离预检、全量两轮零新增差异。52 份 Markdown，170 个 Oxfmt 文件。生成文件 `docs/topics/*.md`、`docs/index.md`、两份 TODO JSON 及仓库清单按真实生成证据保护，未手改。隔离副本显式打开 `GENERATE_DERIVED_DOCS=true`，按 `/stars-list/` 页面构建成功。原源码与排版后运行各自生成链，topics 目录 213 份 Markdown 逐字节一致（184 个跟踪快照与生成后不同，基线同样变化），两份 TODO 原始/运行时哈希一致，schema 校验、65 脚本测试和 8 组件测试通过。Sol 独立验收。
- [x] 4.11.5 [验证] stars-list `dev` - 核对远端提交和对应 Actions 结果，回填交接。`dev` 推送及对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/stars-list/actions/runs/50586237683)。未建真实 PR。未主动部署、抓取或写 `main`。

### 4.12 hzx10

已完成。从干净 `main` `774ab8b` 新建 `dev`，`main` 未动。配置 `1696b96`，CI `0a388a2`，说明 `1869764`，存量 `style` `45aeffa`（9 项）。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。`vp fmt` 从 0.48.0 到 0.82.0，锁里仍有传递旧版。VS Code 明确 `./node_modules/oxfmt/bin/oxfmt` 实测 0.82.0，无代理。隔离真实文件显式十次 CLI 一致，延迟自动落盘后再显式一致。真实 `docs/index.md` 保存中位 / 最慢 57.2 / 102.9 ms。中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。保留 Vite+ lint 及测试构建，用 `vp check --no-fmt`。原生 `vp staged` 与 Git 钩子共用互斥规则，分别通过混合暂存。隔离预检、全量两轮零新增差异。19 份 Markdown，65 个 Oxfmt 文件。`pnpm run check`、45 测试、生产构建和构建后格式化均通过。`parseSlideMarkdown` 16 张文案、HTML 与图片路径哈希不变，16 WebP + 16 JPEG。未部署。保留已有 `pnpm.overrides` 被 pnpm 12 忽略的 Vite/Vitest 旧配置警告，未改无关版本。根 `format` 字面统一为 `rumdl fmt --no-cache . && oxfmt --write .`，仅统一根，子包及专项命令按各自范围。Sol 独立验收。`dev` 推送及对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/hzx10/actions/runs/50587654944)。回执见 [hzx10](repositories.md#hzx10-回执)。

- [x] 4.12.1 [验证] hzx10 `dev` - 核实基线 `774ab8b`、工作区、命令与云端触发条件。从干净 `main` `774ab8b` 新建 `dev`，`main` 未动。未部署。
- [x] 4.12.2 [修改] 根 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`.oxfmtrc.json`、`.rumdl.toml` 和 `.vscode/` - 统一依赖来源，验证显式保存和 CLI。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。`vp fmt` 从 0.48.0 到 0.82.0，锁里仍有传递旧版。VS Code 明确 `./node_modules/oxfmt/bin/oxfmt` 实测 0.82.0，无代理。隔离真实文件显式十次 CLI 一致，延迟自动落盘后再显式一致。真实 `docs/index.md` 保存中位 / 最慢 57.2 / 102.9 ms。根 `format` 字面统一为 `rumdl fmt --no-cache . && oxfmt --write .`，仅统一根，子包及专项命令按各自范围。
- [x] 4.12.3 [修改] `vite.config.mjs`、`lint-staged.config.js`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml`、`.github/workflows/format-check.yml` - 核实部分暂存、失败阻断和 PR 精确写回。中文空格、部分暂存、无关文件保护、错误阻断通过。保留 Vite+ lint 及测试构建，用 `vp check --no-fmt`。原生 `vp staged` 与 Git 钩子共用互斥规则，分别通过混合暂存。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。
- [x] 4.12.4 [提交] hzx10 存量文件 - 隔离预检，验证 Vite+ 入口、16 页文案与生成图片及构建，分类提交后全量格式化，独立提交 style 并复跑。配置 `1696b96`，CI `0a388a2`，说明 `1869764`，独立 `style` `45aeffa` 9 项。隔离预检、全量两轮零新增差异。19 份 Markdown，65 个 Oxfmt 文件。`pnpm run check`、45 测试、生产构建和构建后格式化均通过。`parseSlideMarkdown` 16 张文案、HTML 与图片路径哈希不变，16 WebP + 16 JPEG。未部署。保留已有 `pnpm.overrides` 被 pnpm 12 忽略的 Vite/Vitest 旧配置警告，未改无关版本。Sol 独立验收。
- [x] 4.12.5 [验证] hzx10 `dev` - 核对远端提交和对应 Actions 结果，回填交接。`dev` 推送及对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/hzx10/actions/runs/50587654944)。未建真实 PR。未部署。

## 5. 单仓存量保护

- [x] 5.1 [记录] `repositories.md` - 每仓须先独立提交配置，再核实干净工作区、暂存区、未跟踪文件、分支与配置基线 SHA。任一项不符则停。notes、resume、12psi、11comm、10wms、09oa、08mes、SmallAliceWeb、learn-nitro-starter-with-vercel、eams-component-lib、gzpc-big-screen、dfsw-assets-admin、stars-list 与 hzx10 均按此执行。
- [x] 5.2 [验证] `repositories.md` - 按设计第 5 节运行一次全量命令。记录文件数、diff 检查、保护哈希、语义、链接、项目测试与重复执行结果。独立 `style` 前干净，二次全量差异哈希一致，最终复跑零差异。12psi 最终全量幂等。11comm 497 项、10wms 61 项、09oa 14 项、08mes 13 项、SmallAliceWeb 121 项逐项匹配隔离副本，二次全量无差异。09oa 的 Vite 构建与 Vitest 在原锁冻结安装和迁移后均为基线故障，未记通过。08mes 的 61 个 Vue 模板编译通过；原版和排版版 Vite 生产构建均通过，已有大分块警告。SmallAliceWeb 的 290 份 Markdown、633 个 Oxfmt 文件二次幂等；隔离 VitePress 站（不含外部 docx 生成流程）和三个依赖包构建成功；RAG 核心 23 项通过；ai-vue 与 ai-vitepress-plugins 两套 Vitest 在基线原锁独立安装和本轮均为启动前 `entities/decode` 缺 `HtmlEntityDecoder` 故障，未记通过。learn-nitro-starter-with-vercel 的 21 份 Markdown、58 个 Oxfmt 文件，隔离预检、全量两轮零新增差异；隔离 Nitro 两套 `vercel` 和 `cloudflare_module` 构建通过，未主动部署。eams-component-lib 的 `format:check` 138 份 Markdown、409 个 Oxfmt 文件，隔离预检、全量两轮零新增差异；MDC 表格闭合修复后层级不一致为 0；单 worker 组件 292、Nuxt 14 测试通过；Volar、Sass、API 构建通过；Vue 组件库 Vite 构建退出 0，但 `cui-table.vue` 第 4、10 行两条 TS2322 在 `a785002` 同依赖隔离构建复现，记为基线，未记类型检查通过；未做整站部署。gzpc-big-screen 的 174 份 Markdown、609 个 Oxfmt 文件，隔离预检、全量两轮零新增差异；保护第三方 Draco JS 与实际生成的 `legacy/src/auto-imports.d.ts`；Draco README 参与；`format` → `build:legacy` → `format` 各步与预检哈希一致；对照 342 源码中抽取的文案、属性与数值和 218 项资源无变化；串行 7 套 273 测试通过；依赖包、一期、二期、legacy 构建及二期 vue-tsc 通过；未做浏览器视觉验收。dfsw-assets-admin 的 27 份 Markdown、1055 个 Oxfmt 文件，隔离预检、全量两轮零新增差异；保护已证实分发 JS、`impt.js` 模板、生成目录；隔离构建无新增源文件漂移；TypeDoc `Asset.ts` 未被引用 / Unable to find any entry points 诊断也存在于原 CI 49777528679，不宣称 TypeDoc 成功；Actions 验证冻结安装、VuePress 文档和管理端 `build:prod`。stars-list 的 52 份 Markdown、170 个 Oxfmt 文件，隔离预检、全量两轮零新增差异；生成文件 `docs/topics/*.md`、`docs/index.md`、两份 TODO JSON 及仓库清单按真实生成证据保护，未手改；隔离副本显式打开 `GENERATE_DERIVED_DOCS=true`，按 `/stars-list/` 页面构建成功；原源码与排版后运行各自生成链，topics 目录 213 份 Markdown 逐字节一致（184 个跟踪快照与生成后不同，基线同样变化）；两份 TODO 原始/运行时哈希一致；schema 校验、65 脚本测试和 8 组件测试通过；未主动部署、抓取或写 `main`。hzx10 的 19 份 Markdown、65 个 Oxfmt 文件，隔离预检、全量两轮零新增差异；`pnpm run check`、45 测试、生产构建和构建后格式化均通过；`parseSlideMarkdown` 16 张文案、HTML 与图片路径哈希不变，16 WebP + 16 JPEG；未部署；保留已有 `pnpm.overrides` 被 pnpm 12 忽略的 Vite/Vitest 旧配置警告，未改无关版本。
- [x] 5.3 [记录] `repositories.md` - 零差异不建空提交。纯排版差异集中为一个 `style` 提交，不混入配置或业务变更。12psi 存量为 `7324f99`。11comm 存量为 `880ce7a7`。10wms 存量为 `e392bb1`。09oa 存量为 `563c699`。08mes 存量为 `15b9bdf`。SmallAliceWeb 存量为 `07c7d41`。learn-nitro-starter-with-vercel 存量为 `2b78334`。eams-component-lib 存量为 `8b2f780`。gzpc-big-screen 存量为 `b0c08ec`。dfsw-assets-admin 存量为 `2db6275`。stars-list 存量为 `df87166`。hzx10 存量为 `45aeffa`。

## 6. 每批结束与交接

- [x] 6.1 [复核] `repositories.md` - 每仓逐项记录通过、待验、暂缓或已回退，核对临时目录、测试 PR、分支和现场清理结果。12psi 远端 `dev` SHA 一致，只读格式验证成功，工作区干净，无发布。11comm 远端 `dev` SHA 一致，Turbo 与 App CI 全绿，工作区干净。10wms 远端 `dev` SHA 一致，只读 CI 成功，工作区干净。09oa 远端 `dev` SHA 一致，只读格式化成功，工作区干净。08mes 远端 `dev` SHA 一致，只读格式化成功，工作区干净。SmallAliceWeb 远端 `dev` `07c7d41ee0df6ffcdf1e92e75015affd3dab64fb`，本地同步干净。本次推送触发的 4 条工作流全部通过，三个 Worker 已部署。learn-nitro-starter-with-vercel 已推送 `dev`，对应 Actions 通过，见回执。eams-component-lib 已推送 `dev`，对应 Actions 通过，见回执。gzpc-big-screen 已推送 `dev`，对应 Actions 通过，见回执。dfsw-assets-admin 已推送 `dev`，对应 Actions 通过，见回执。stars-list 已推送 `dev`，对应 Actions 通过，见回执。hzx10 已推送 `dev`，对应 Actions 通过，见回执。没有建测试 PR。learn-nitro-starter-with-vercel 未主动部署。eams-component-lib 未做整站部署。gzpc-big-screen 未做浏览器视觉验收。dfsw-assets-admin 不宣称 TypeDoc 成功。stars-list 未主动部署、抓取或写 `main`。hzx10 未部署。当前 16 已交付（试点 2）、本地可用 16、待迁 0、未检出 3=19。
- [x] 6.2 [修改] `handoff.md` - 写明已验仓库、未完成范围、最新 SHA 和下次起点。09oa、08mes、SmallAliceWeb 已结束。learn-nitro-starter-with-vercel 已交付。eams-component-lib 已交付。gzpc-big-screen 已交付。dfsw-assets-admin 已交付。stars-list 已交付。hzx10 已交付。本地已检出的仓库全部完成。11comm-app、mall-nuxt、rm-monorepo 尚未检出。1.8 仍为观察项。

## 7. 统一性收尾试点

本轮只做统一性收尾，保留第 1–6 节 16/19 交付历史、1.8 观察和未检出 3 仓。不归档，不发版。根 `format` 字面量 `rumdl fmt --no-cache . && oxfmt --write .` 与 oxfmt 0.82.0、rumdl 0.4.1 不改。只动各仓根文件，子包原样。7.1 先改技能与测试；其后 common、learn-nitro-starter-with-vercel、11comm、hzx10 串行。每仓推送 `dev`、确认实际 Actions 并回填回执后，才进入下一仓。

收尾基线：rumdl 删除会盖掉 Git 文件规则的正向 `include`，保留 MD089 和 `force-exclude = true`，用单条共享 glob 排除 mdx、mdown、mkd、mkdn、mdwn、rmd、qmd，并验证大小写。`.gitignore` 负责扫描。已证实生成物和第三方按适用文件类型做 rumdl 与 Oxfmt 显式双保护。普通手写文件包括 tsconfig 原则上解除保护；有证据冲突则保留并记录。保存动作统一目标为 `source.fixAll.rumdl = explicit`，先验证继承。保留必要业务 lint 与用户导入偏好，不改全局。钩子显式 `--config ./lint-staged.config.<实际后缀> --concurrent false`，`commit-msg` 参数加引号，保留专属门禁。独立 Oxfmt PR 模板统一普通文件候选，由 `oxfmt --no-error-on-unmatched-pattern` 判断支持。Markdown `.md` / `.markdown` 大小写一致，先 rumdl。跳过链接与非普通文件。NUL、坏基线早失败、同仓权限、精确暂存、安全写回不退化。旧 Prettier 分支保留。

### 7.1 技能与测试

已完成。monorepo 内两技能和对应测试已验收。OpenSpec 规划 [43fe6f33](https://github.com/ruan-cat/monorepo/commit/43fe6f33)，[CI](https://github.com/ruan-cat/monorepo/actions/runs/50595432944)。init-prettier-git-hooks [0cbe7ba5](https://github.com/ruan-cat/monorepo/commit/0cbe7ba5)，init-vscode [b0a17a8e](https://github.com/ruan-cat/monorepo/commit/b0a17a8e)。[CI](https://github.com/ruan-cat/monorepo/actions/runs/50596493819) 与 [Registry](https://github.com/ruan-cat/monorepo/actions/runs/50596493834) 通过。只推 `dev`，未发版。回执见 [monorepo 7.1](repositories.md#monorepo-71-回执)。7.2 从 common 开始。

- [x] 7.1.1 [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/rumdl.toml.example` - 删除正向 `include`，保留 `enable = ["MD089"]` 和 `force-exclude = true`，写入单条共享 glob 排除 mdx、mdown、mkd、mkdn、mdwn、rmd、qmd。`.md`、`.MD`、`.mdx`、`.MDX` 和 Git 忽略文件已验证大小写与扫描边界。
- [x] 7.1.2 [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/oxfmtrc.json` - 普通手写 `tsconfig*.json` 已移出默认忽略；锁文件、生成物和第三方按适用类型保留。
- [x] 7.1.3 [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/lint-staged.oxfmt.mjs` - Markdown 组覆盖 `.md` / `.markdown` 大小写，先 rumdl 再 Oxfmt；其余普通文件只跑 `oxfmt --write --no-error-on-unmatched-pattern`。互斥任务保留。
- [x] 7.1.4 [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/simple-git-hooks.mjs` - `pre-commit` 改为显式 `pnpm exec lint-staged --config ./lint-staged.config.mjs --concurrent false`。已有 `commit-msg` 示例保持 `"${1}"` 引号。未新增门禁。
- [x] 7.1.5 [新增] `ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/cloud-pr-oxfmt.yml` - 独立 Oxfmt PR 模板。普通文件作候选，跳过链接与非普通文件，NUL 分批每批最多 64 个路径，坏基线早失败，同仓权限，`--literal-pathspecs` 精确暂存，安全写回。Markdown `.md` / `.markdown` 大小写一致且先 rumdl，其余交给 `oxfmt --write --no-error-on-unmatched-pattern`。测试中 `docs/keep[1].md` 未误暂存 `docs/keep1.md`。
- [x] 7.1.6 [核验] `ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/cloud-pr-prettier.yml` - 旧 Prettier 分支原样保留，只核对其仍可独立使用，未改模板。
- [x] 7.1.7 [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/references/oxfmt.md` - 已同步 rumdl 扫描、双保护、tsconfig、显式 lint-staged 配置与独立 Oxfmt PR 模板。根 `format` 字面量和版本示例未改。
- [x] 7.1.8 [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/references/pr-workflow.md` - Oxfmt 路线已指向独立模板；Prettier 参考保留。
- [x] 7.1.9 [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/SKILL.md` - 钩子与 PR 入口改为显式根配置、`--concurrent false` 和独立 Oxfmt 模板。旧 Prettier 分支保留。
- [x] 7.1.10 [修改] `ai-plugins/common-tools/skills/init-vscode/reference/workspace.md` - 保存动作统一目标为 `source.fixAll.rumdl = explicit`。仅显式 `--user-settings` 读取并核对继承；未指定、缺失或解析失败标待核。保留必要业务 lint 与用户导入偏好，不改全局。
- [x] 7.1.11 [修改] `ai-plugins/common-tools/skills/init-vscode/scripts/init-vscode.mjs` - 工作区写入同一保存目标；已有有效值和用户导入偏好保持。仅显式 `--user-settings` 读取后再落盘；未指定待核，不自动探测个人设置。
- [x] 7.1.12 [修改] `ai-plugins/common-tools/skills/init-vscode/SKILL.md` - Oxfmt 分支指向上述保存目标、显式 `--user-settings` 读取与未指定待核。
- [x] 7.1.13 [修改] `tests/init-vscode/cli.test.mjs` - 已补保存目标、显式 `--user-settings` 继承核对、未指定待核、业务 lint 与用户偏好保留的回归。
- [x] 7.1.14 [修改] `tests/init-prettier-git-hooks/oxfmt-finish.test.ts` - 已补 rumdl 扫描、大小写排除、显式 lint-staged 互斥与 Oxfmt PR 候选回归。NUL 分批最多 64 路径，`--literal-pathspecs`；`docs/keep[1].md` 未误暂存 `docs/keep1.md`。
- [x] 7.1.15 [验证] `tests/init-prettier-git-hooks/`、`tests/init-vscode/cli.test.mjs`、`tests/ruancat-skill-creator/` - hooks 27、vscode 20、Creator 10 通过。Astra 复核。Sol 真实暂存和 PR Bash 片段模拟。 试点后追加 `256c3dd5`，VS Code 最终 24 项通过，见 7.1 回执。
- [x] 7.1.16 [验证] `.github/workflows/ci.yaml` - 已推送 monorepo `dev`。[CI](https://github.com/ruan-cat/monorepo/actions/runs/50596493819) 与 [Registry](https://github.com/ruan-cat/monorepo/actions/runs/50596493834) 通过。未发版。
- [x] 7.1.17 [记录] `repositories.md` - 已回填 7.1 回执。下一仓 7.2 common。

### 7.2 common

已完成。配置 `ae98d9f`，CI `db43c12`，存量 `style` `5bda303`（仅 4 份 HumanLayer 旧文档）。根配置未命中 push 路径，按 SHA 手动触发已有 [文档站视觉测试](https://github.com/ruan-cat/common/actions/runs/50597913260) 成功。1534 跟踪文本两轮零差异。Sol 合成 Markdown 10 次保存中位 / 最慢 45.1 / 118.6 ms。回执见 [common 7.2](repositories.md#common-72-回执)。7.3 从 learn-nitro-starter-with-vercel 开始。 随后新增只读 `.github/workflows/format-check.yml`，`dev` 提交 `abdb7de` 已通过 [Format check](https://github.com/ruan-cat/common/actions/runs/50599016123)，未改部署和分支保护。

仅在 7.1 的 `dev` CI 与回执完成后开始。先核对 common 的 Git 根和实际相对路径。只动根文件。

- [x] 7.2.1 [修改] `.rumdl.toml` - 按 7.1 基线删除正向 `include`，保留 MD089 与 `force-exclude = true`，写入单条共享排除 glob。已证实生成物按 Markdown 类型保留。5 普通、3 Git 忽略、9 额外后缀样本通过。
- [x] 7.2.2 [修改] `.oxfmtrc.json` - 解除 tsconfig 泛排除，收紧 Memorix 快照/镜像及链接报告路径。已证实生成物和第三方按适用类型保留。
- [x] 7.2.3 [验证] `.vscode/settings.json` - 用户级 ESLint explicit 已核对，项目 never 和导入偏好保留，rumdl explicit 已一致，settings 仅验证。不改全局。
- [x] 7.2.4 [修改] `lint-staged.config.mjs`、`simple-git-hooks.mjs` - 显式 `--config ./lint-staged.config.mjs --concurrent false`。`commit-msg` 参数保持引号。保留密钥→链接→串行暂存和人格同步。
- [x] 7.2.5 [修改] `.github/workflows/cloud-pr-prettier.yml` - 按独立 Oxfmt 模板统一普通文件候选与安全写回。PR 本机模拟特殊路径、符号链接、坏基线、误暂存通过，未建真实 PR。
- [x] 7.2.6 [验证] `README.md` - 隔离副本验证保存、CLI、暂存大小写互斥、Git 忽略扫描、大小写排除和 PR 本机模拟。Sol 合成 Markdown 10 次保存中位 / 最慢 45.1 / 118.6 ms。延迟再显式、项目来源、`.local` 保护、暂存/失败阻断、大小写、PR 模拟特殊路径/符号链接/坏基线/误暂存均通过。1534 跟踪文本两轮零差异。根 `format` 与版本保持原值。
- [x] 7.2.7 [验证] 该仓实际 `dev` CI - 已推送 `dev`。根配置未命中 push 路径，按 SHA 手动触发已有 [文档站视觉测试](https://github.com/ruan-cat/common/actions/runs/50597913260) 成功。配置 `ae98d9f`，CI `db43c12`，`style` `5bda303`。 随后新增只读 `.github/workflows/format-check.yml`，`dev` 提交 `abdb7de` 已通过 [Format check](https://github.com/ruan-cat/common/actions/runs/50599016123)，未改部署和分支保护。
- [x] 7.2.8 [记录] `repositories.md` - 已回填 common 7.2 回执。下一仓 7.3 learn-nitro-starter-with-vercel。

### 7.3 learn-nitro-starter-with-vercel

已完成。根 rumdl/暂存 `f133995`，PR `49f4524`。[Actions](https://github.com/ruan-cat/learn-nitro-starter-with-vercel/actions/runs/50599852926) 成功。仅改 `.rumdl.toml`、`lint-staged.config.js`、`.github/workflows/cloud-pr-prettier.yml`。`.oxfmtrc.json`、保存、Lychee 和 hooks 声明已符合，只核对。62 跟踪文本两轮零差异。未部署，未建真实 PR。回执见 [learn-nitro-starter-with-vercel 7.3](repositories.md#learn-nitro-starter-with-vercel-73-回执)。7.4 从 11comm 开始。

仅在 7.2 的 `dev` CI 与回执完成后开始。先核对 Git 根和实际相对路径。只动根文件。

- [x] 7.3.1 [修改] `.rumdl.toml` - 删除正向 `include`，保留 MD089、`force-exclude = true` 和现有 `dist`、`node_modules`、`.output`、`.nitro` 排除，写入单条共享排除 glob。根 rumdl/暂存 `f133995`。5 普通、3 Git 忽略、9 额外后缀样本通过。
- [x] 7.3.2 [验证] `.oxfmtrc.json` - 已符合锁文件、`dist`、`node_modules`、`.output`、`.nitro`、`.vercel`、`.wrangler` 保护，只核对未改。普通手写文件包括 tsconfig 未新增排除。
- [x] 7.3.3 [验证] `.vscode/settings.json` - 保存声明已符合，`source.fixAll.rumdl = explicit` 只核对。保留 lychee 折叠，不改全局。
- [x] 7.3.4 [修改] `lint-staged.config.js` - 根暂存 `f133995`。Markdown 大小写互斥与 rumdl 顺序按 7.1 基线落地。`simple-git-hooks.mjs` 显式根配置、`--concurrent false`、`commit-msg` 引号和 lychee 门禁已符合，只核对。
- [x] 7.3.5 [修改] `.github/workflows/cloud-pr-prettier.yml` - PR `49f4524`。候选改为普通文件，由 Oxfmt `--no-error-on-unmatched-pattern` 判断支持。Markdown 大小写一致且先 rumdl。跳过链接与非普通文件。PR 本机模拟合成 `index.html` / `.rumdl.toml` / `lychee.toml` / Vue、特殊路径与脏兄弟、链接跳过和坏基线无写通过，未建真实 PR。
- [x] 7.3.6 [验证] `README.md` - 隔离副本验证保存、CLI、暂存大小写互斥和 PR 本机模拟。Sol 实测 10 次显式保存、延迟再显式、仓内来源、真实暂存和 PR 本机脚本合成 `index.html` / `.rumdl.toml` / `lychee.toml` / Vue、部分暂存、失败回滚、大小写、特殊路径与脏兄弟、链接跳过和坏基线无写均通过。62 跟踪文本两轮零差异。5 普通、3 Git 忽略、9 额外后缀。Vercel 和 Cloudflare 预设构建、再格式均通过。根 `format` 与 oxfmt 0.82.0、rumdl 0.4.1 不改。未部署，未建真实 PR。
- [x] 7.3.7 [验证] `.github/workflows/format-check.yml` - 已推送 `dev`。[Actions](https://github.com/ruan-cat/learn-nitro-starter-with-vercel/actions/runs/50599852926) 成功。根 rumdl/暂存 `f133995`，PR `49f4524`。未部署，未建真实 PR。
- [x] 7.3.8 [记录] `repositories.md` - 已回填 learn-nitro-starter-with-vercel 7.3 回执。下一仓 7.4 11comm。

### 7.4 11comm

已完成。配置 `e7cfc90b`，PR `13a57837`，存量 `style` `609dbaa0`（仅 `apps/app/src/utils/systemInfo.ts`，微信与非微信分支分别转译等价）。全量 [Turbo CI](https://github.com/ruan-cat/11comm/actions/runs/50601022980) 和 [App CI](https://github.com/ruan-cat/11comm/actions/runs/50601023165) 通过。Sol 检出前导短横文件被解释为选项，`6d53063a` 给动态命令加 `--` 并更新 `lint-staged-review.md`，最终 [Turbo CI](https://github.com/ruan-cat/11comm/actions/runs/50601332947) 成功。OpenAPI 配置确证输出 `src/service`，保留生成代码。解除 systemInfo 排版排除但保留原 lint 边界。用户级 ESLint explicit 已核对，保留业务 lint/导入偏好，VS Code 仅验证。3944 跟踪文本只 1 文件变化，二轮稳定。未建真实 PR。回执见 [11comm 7.4](repositories.md#11comm-74-回执)。7.5 从 hzx10 开始。

仅在 7.3 的 `dev` CI 与回执完成后开始。根文件为主；存量仅 `apps/app/src/utils/systemInfo.ts` 因解除排版排除而变化。`simple-git-hooks.mjs` 已显式 `--concurrent false --config ./lint-staged.config.js` 且 `commit-msg` 带引号；根 `lint-staged.config.js` 保留 App oxlint 与 ESLint。

- [x] 7.4.1 [修改] `.rumdl.toml` - 删除正向 `include`，保留 MD089、`force-exclude = true`，以及 `examples/gitee-example-app/`、`apps/app/src/uni_modules/`、`apps/api/drizzle/` 等已证实排除，写入单条共享排除 glob。配置 `e7cfc90b`。验证大小写与 Git 忽略扫描。
- [x] 7.4.2 [修改] `.oxfmtrc.json` - 保留生成物、第三方和已证实机器文件排除。OpenAPI 配置确证输出 `src/service`，保留生成代码。解除 `apps/app/src/utils/systemInfo.ts` 排版排除但保留原 lint 边界。普通手写文件包括 tsconfig 原则上解除。配置 `e7cfc90b`。
- [x] 7.4.3 [验证] `.vscode/settings.json` - 用户级 ESLint explicit 已核对，保留业务 lint/导入偏好，VS Code 仅验证。不改全局。
- [x] 7.4.4 [修改] `lint-staged.config.js`、`simple-git-hooks.mjs`、`lint-staged-review.md` - 保留 App 文件级 oxlint 与 ESLint。确认显式根配置、串行和 `commit-msg` 引号。Markdown 大小写互斥按 7.1 基线核对。Sol 检出前导短横文件被解释为选项，`6d53063a` 给动态命令加 `--` 并更新 `lint-staged-review.md`。前导横线、中文空格、部分暂存、暂存大小写互斥、App Oxlint→ESLint、JSON 只 ESLint、systemInfo 只排版、失败回滚通过。
- [x] 7.4.5 [修改] `.github/workflows/cloud-pr-prettier.yml` - PR `13a57837`。候选改为普通文件，由 Oxfmt 判断支持。Markdown 大小写一致且先 rumdl。跳过链接与非普通文件。保留现有安全写回。PR 本机模拟链接跳过和坏基线无写通过，未建真实 PR。
- [x] 7.4.6 [验证] `README.md` - 隔离副本验证保存、CLI、暂存大小写互斥、App 检查链、保护路径和 PR 本机模拟。Sol 10 次保存、延迟后再显式、仓内工具、前导横线、中文空格、部分暂存、大小写、App Oxlint→ESLint、JSON 只 ESLint、systemInfo 只排版、失败回滚、PR 脚本模拟链接跳过和坏基线无写均通过。3944 跟踪文本只 1 文件变化，二轮稳定。根 `format` 与版本不改。
- [x] 7.4.7 [验证] `.github/workflows/ci.yaml`、`.github/workflows/app-ci.yml` - 已推送 `dev`。配置 `e7cfc90b`，PR `13a57837`，`style` `609dbaa0`。全量 [Turbo CI](https://github.com/ruan-cat/11comm/actions/runs/50601022980) 和 [App CI](https://github.com/ruan-cat/11comm/actions/runs/50601023165) 通过。随后 `6d53063a` 后最终 [Turbo CI](https://github.com/ruan-cat/11comm/actions/runs/50601332947) 成功。未建真实 PR。
- [x] 7.4.8 [记录] `repositories.md` - 已回填 11comm 7.4 回执。下一仓 7.5 hzx10。

### 7.5 hzx10

已完成。配置 `21d0efc`，CI `f44e365`。[Actions](https://github.com/ruan-cat/hzx10/actions/runs/50602126154) 成功。仅改 rumdl、`lint-staged.config.js` 大小写互斥组、`.github/workflows/cloud-pr-prettier.yml`。`.oxfmtrc`、Vite+、hooks、VS Code 仅核验。用户设置按显式文件读，保留原额外动作偏好。70 文本复跑零差异。未建真实 PR、未部署。回执见 [hzx10 7.5](repositories.md#hzx10-75-回执)。第 7 节 7.1–7.5 全部完成。本轮统一仅 4/16 试点，剩余 12 未做统一性收尾。

仅在 7.4 的 `dev` CI 与回执完成后开始。只动根文件。根 `.rumdl.toml` 已按基线调整；`.vscode/settings.json` 已是 `source.fixAll.rumdl = explicit` 且 `oxc.path.oxfmt` 为项目二进制；`simple-git-hooks.mjs` 已显式根配置与 `--concurrent false`；`lint-staged.config.js` 保留 `vp check --fix --no-fmt`，本轮只改大小写互斥组。

- [x] 7.5.1 [修改] `.rumdl.toml` - 删除正向 `include`，保留 MD089、`force-exclude = true` 和 `public/slides/**` 等已证实排除，写入单条共享排除 glob。配置 `21d0efc`。5 普通、3 Git 忽略、9 额外后缀样本通过。验证大小写与 Git 忽略扫描。
- [x] 7.5.2 [验证] `.oxfmtrc.json` - 已符合保留 `pnpm-lock.yaml`、`public/slides/**`、`dist`、`node_modules`、`.wrangler`，只核对未改。普通手写文件包括 tsconfig 未新增排除。
- [x] 7.5.3 [验证] `.vscode/settings.json` - 用户设置按显式文件读取。`source.fixAll.rumdl` 已是 `explicit`，保持。保留项目 `oxc.path.oxfmt` 与原额外动作偏好，不改全局。直接用项目 Oxfmt 0.82.0、rumdl 0.4.1，无 vp 代理。
- [x] 7.5.4 [修改] `lint-staged.config.js` - 仅改大小写互斥组，保留 Vite+ lint 与 `vp check --fix --no-fmt`。`simple-git-hooks.mjs`、`vite.config.mjs` 只核对：显式根配置、串行和 `commit-msg` 引号已符合。Git 钩子和 vp staged 共用配置。`.MD` `.MARKDOWN` 与部分暂存、失败保护索引、暂存大小写互斥通过。
- [x] 7.5.5 [修改] `.github/workflows/cloud-pr-prettier.yml` - 候选改为普通文件，由 Oxfmt 判断支持。Markdown 大小写一致且先 rumdl。跳过链接与非普通文件。保留现有安全写回。PR 本机模拟分批 2 次工具调用、符号链接、字面路径和坏基线零写入通过，未建真实 PR。
- [x] 7.5.6 [验证] `docs/index.md` - 隔离副本验证保存、CLI、暂存大小写互斥、`pnpm run check` 和 PR 本机模拟。Sol 实验 `docs/index.md` 显式 10 次 / 延迟后再显式同 CLI。直接用项目 Oxfmt 0.82.0、rumdl 0.4.1 无 vp 代理。Git 钩子和 vp staged 共用配置。`.MD` `.MARKDOWN` 与部分暂存、失败保护索引通过。PR 脚本模拟分批 2 次工具调用、符号链接、字面路径和坏基线零写入。70 文本复跑零差异。5 普通、3 Git 忽略、9 额外后缀通过。pnpm check/test 45 通过/build/format 全过。16 页解析内容与图片路径一致。根 `format` 与版本不改。未建真实 PR、未部署。
- [x] 7.5.7 [验证] `.github/workflows/format-check.yml` - 已推送 `dev`。配置 `21d0efc`，CI `f44e365`。[Actions](https://github.com/ruan-cat/hzx10/actions/runs/50602126154) 成功。未建真实 PR、未部署。
- [x] 7.5.8 [记录] `repositories.md`、`handoff.md` - 已回填 hzx10 7.5 回执，并写明第 7 节 7.1–7.5 全部完成。原 16/19 迁移完成；本轮统一仅 4/16 试点，剩余 12 未做统一性收尾。1.8 仍为观察项。未检出 3 仓保持暂缓。不归档。

## 8. 统一性收尾第一批

本轮统一性收尾第一批已完成。保留第 1–7 节 16/19 交付历史、1.8 观察和未检出 3 仓。验证规则延用第 7 节收尾基线，不重复规格。不归档，不发版，不更新版本。根 `format` 字面量与 oxfmt 0.82.0、rumdl 0.4.1 不改。只动各仓根文件，子包原样。顺序严格为 8.1 monorepo、8.2 notes、8.3 resume、8.4 12psi。第 8 节四仓全部完成。第 7 节 4 仓加第 8 节 4 仓共 8/16 完成统一收尾，另外 8 仓未做。所有仓库解除 rumdl 正向 `include` 并统一额外后缀保护；钩子补齐显式根配置、`--concurrent false` 与 `commit-msg` 引号；PR 统一普通文件候选。保留业务门禁。不加新 CI。不改全局。后续复用技能时注意：本轮新增发现 lint-staged 需 `GIT_NOGLOB_PATHSPECS=1`，分发模板已同步，前四仓需单独复核；Oxfmt 0.82.0 大写 MD 不处理，仅 rumdl。未正式发版。

### 8.1 monorepo

已完成。新基线 `fbdb570c`。规划 `902fd6a7`，[CI](https://github.com/ruan-cat/monorepo/actions/runs/50606455957)。配置 `c9625663`，PR `ee99c23b`，存量 `style` `203e483c`（32 项，含 5 份 tsconfig，解析值一致）。[CI](https://github.com/ruan-cat/monorepo/actions/runs/50607711997)、[Registry](https://github.com/ruan-cat/monorepo/actions/runs/50607711990)、[Workflow Guard](https://github.com/ruan-cat/monorepo/actions/runs/50607712003)、[Docs Enhance Visual](https://github.com/ruan-cat/monorepo/actions/runs/50607712031) 全绿。911 份 Markdown、1849 个 Oxfmt 文件二次零差异。29 hooks、24 VS Code、10 Creator 通过。Astra 通过。未建真实 PR。回执见 [monorepo 8.1](repositories.md#monorepo-81-回执)。8.2 从 notes 开始。

仅在第 7 节 7.1–7.5 回执完成后开始。先核对本仓 Git 根和实际相对路径。本仓已核实 PR 入口为 `.github/workflows/cloud-pr-prettier.yml` 与 `.github/workflows/cloud-pr-prettier.mjs`。保留该特有实现的安全语义。复核 tsconfig 与历史保护。

- [x] 8.1.1 [修改] `.rumdl.toml` - 配置 `c9625663`。已删除正向 `include`，保留 MD089、`force-exclude = true` 和 snippets、生成目录、`docs/global-ai-instructions.md`、`docs/prompts/skill-router-mcp/stage2-design/current-state-audit.md` 等已证实排除，写入单条共享 glob 排除 mdx、mdown、mkd、mkdn、mdwn、rmd、qmd。大小写与 Git 忽略扫描已验证。
- [x] 8.1.2 [修改] `.oxfmtrc.json` - 配置 `c9625663` 解除 `**/tsconfig*.json`。snippets、`ai-plugins/**/templates/extensions.json`、`ai-plugins/skill-registry.json`、`docs/global-ai-instructions.md`、`ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs`、`docs/prompts/skill-router-mcp/stage2-design/current-state-audit.md`、`pnpm-lock.yaml` 及生成目录保护保留。`style` `203e483c` 含 5 份 tsconfig，解析值一致。snippets、生成物与非 UTF8 旧审计文件保留。
- [x] 8.1.3 [验证] `.vscode/settings.json` - `source.fixAll.rumdl = explicit` 与现有业务动作已符合，只验证未改。不改全局。
- [x] 8.1.4 [修改] `lint-staged.config.js`、`simple-git-hooks.mjs`、`tests/init-prettier-git-hooks/root-config.test.ts` - 配置 `c9625663`。Markdown `.md` / `.markdown` 大小写互斥且先 rumdl。`pre-commit` 改为 `GIT_NOGLOB_PATHSPECS=1 pnpm exec lint-staged --config ./lint-staged.config.js --concurrent false`。首次发现 lint-staged 误暂存方括号脏兄弟文件，仅给 lint-staged 命令加该变量后实测阻断。`commit-msg` 保持 `"${1}"` 引号。保留 post-commit 安全写回。独立 `dev` 副本已安装，未动并行主分支本地 hooks。部分暂存、错误回滚、大小写通过。
- [x] 8.1.5 [修改] `.github/workflows/cloud-pr-prettier.mjs`、`tests/init-prettier-git-hooks/cloud-pr-prettier.test.ts` - PR `ee99c23b` 仅改 Node 助手及测试。`.github/workflows/cloud-pr-prettier.yml` 现有 YAML 安全边界只核对未改。候选改为普通文件，由 `oxfmt --no-error-on-unmatched-pattern` 判断支持。ACMRT、lstat、去白名单、NUL、64 文件及字节分批、Node 调项目 CLI。Markdown 大小写一致且先 rumdl。跳过链接与非普通文件。含特殊路径与坏基线测试。仅 PR 本机模拟，未建真实 PR。
- [x] 8.1.6 [验证] `.github/workflows/ci.yaml`、`repositories.md` - Sol 真实 Windows 隔离 VS Code 十次 Ctrl+S 和延迟后显式保存与 CLI 一致，日志确认项目工具来源。部分暂存、错误回滚、大小写通过。911 份 Markdown、1849 个 Oxfmt 文件二次零差异。29 hooks、24 VS Code、10 Creator 通过。Astra 通过。已推送本仓 `dev`。[CI](https://github.com/ruan-cat/monorepo/actions/runs/50607711997)、[Registry](https://github.com/ruan-cat/monorepo/actions/runs/50607711990)、[Workflow Guard](https://github.com/ruan-cat/monorepo/actions/runs/50607712003)、[Docs Enhance Visual](https://github.com/ruan-cat/monorepo/actions/runs/50607712031) 全绿。已回填回执。根 `format` 与版本不改。不加新 CI。未建真实 PR。下一仓 8.2 notes。

### 8.2 notes

已完成。基线 `07c3ac5`。配置 `351c9fb`，PR `3df8c9c`。[Actions](https://github.com/ruan-cat/notes/actions/runs/50608944259) 成功。去掉冗余 `source.fixAll.oxc`（oxlint 关闭，真实用户未配置该动作），保留导入偏好。rumdl、`lint-staged.config.js`、`simple-git-hooks.mjs`、既有 `.github/workflows/cloud-pr-prettier.yml` 实改。`.oxfmtrc` 仅核验。pre-commit 增加 `GIT_NOGLOB_PATHSPECS=1`，已重装。1043 跟踪文本隔离两轮零差异，无需 style。Sol 真实首页、Draw.io 字节保护、脏方括号兄弟、PR 符号链接跳过、坏基线零写通过。8.1 和 8.2 的大小写通过仅指匹配与 rumdl；隔离反证 `.MD` `.Md` `.MARKDOWN` Oxfmt 0.82.0 不处理，小写正常两阶段，monorepo 和 notes 跟踪文件无大写后缀，不新增专用规则。仅 PR 本机模拟，未建真实 PR。回执见 [notes 8.2](repositories.md#notes-82-回执)。8.3 从 resume 开始。

仅在 8.1 的 `dev` CI 与回执完成后开始。先核对该仓 Git 根和实际相对路径。暂存配置为 `lint-staged.config.js`。实际 PR 入口为 `.github/workflows/cloud-pr-prettier.yml`。保留 `*.drawio.svg` 与已有业务门禁。

- [x] 8.2.1 [修改] `.rumdl.toml` - 配置 `351c9fb`。已删除正向 `include`，保留 MD089、`force-exclude = true` 和已证实排除，写入单条共享额外后缀 glob。大小写与 Git 忽略扫描已验证。大小写通过仅指匹配与 rumdl。
- [x] 8.2.2 [核验] `.oxfmtrc.json` - 仅核验未改。普通手写文件包括 tsconfig 无证据冲突，未解除或新增保护。保护 `*.drawio.svg`。
- [x] 8.2.3 [修改] `.vscode/settings.json` - 配置 `351c9fb`。去掉冗余 `source.fixAll.oxc`（oxlint 关闭，真实用户未配置该动作），保留导入偏好。保存目标保持 `source.fixAll.rumdl = explicit`。不改全局。
- [x] 8.2.4 [修改] `lint-staged.config.js`、`simple-git-hooks.mjs` - 配置 `351c9fb`。Markdown 大小写互斥且先 rumdl。钩子显式 `--config ./lint-staged.config.js --concurrent false`。`commit-msg` 参数加引号。保留已有业务门禁。pre-commit 增加 `GIT_NOGLOB_PATHSPECS=1`，已重装。中文空格、部分暂存、错误回滚、脏方括号兄弟通过。大小写通过仅指匹配与 rumdl。
- [x] 8.2.5 [修改] `.github/workflows/cloud-pr-prettier.yml` - PR `3df8c9c`。按核实后的精确路径原地修改。候选改为普通文件，由 Oxfmt 判断支持。Markdown 大小写一致且先 rumdl。跳过链接与非普通文件。保留现有安全写回。PR 本机模拟符号链接跳过、坏基线零写通过，未建真实 PR。
- [x] 8.2.6 [验证] `docs/ruan-cat-notes/docs/index.md` - Sol 真实 Windows 隔离 VS Code 十次 Ctrl+S 和延迟后显式保存与 CLI 一致，日志确认项目工具来源。真实首页、Draw.io 字节保护通过。部分暂存、错误回滚、大小写通过。1043 跟踪文本隔离两轮零差异，无需 style。根 `format` 与版本不改。隔离反证 `.MD` `.Md` `.MARKDOWN` Oxfmt 0.82.0 不处理，小写正常两阶段；跟踪文件无大写后缀，不新增专用规则。
- [x] 8.2.7 [验证] `.github/workflows/ci.yaml`、`repositories.md` - 已推送 notes `dev`。[Actions](https://github.com/ruan-cat/notes/actions/runs/50608944259) 成功。已回填回执。不加新 CI。未建真实 PR。下一仓 8.3 resume。

### 8.3 resume

已完成。基线 `3d3f1a7`。配置 `141c599`，PR `b1b3456`。[Actions](https://github.com/ruan-cat/resume/actions/runs/50610067697) 成功。`.oxfmtrc.json` 去冗余二进制清单，保留 `dist` 等。`lint-staged.config.js` 阻止二进制含混合大小写，新增文本候选 TOML 与 JSONC。`simple-git-hooks` 前缀 `GIT_NOGLOB_PATHSPECS=1`、显式根配置串行及消息路径引号，已安装。既有 `.github/workflows/cloud-pr-prettier.yml` 按模板替换候选和暂存步骤。VS Code 已符合，只验收。本机 41 测试、typecheck、build HTML PDF DOCX PNG、构建后 format 通过。155 份受跟踪文档和媒体哈希不变。无 style。编辑器、暂存和 PR 仅在同路径合成内容夹具验证。大小写通过仅指分组和 MD089。方括号、失败回滚、跳链接通过。未部署。仅 PR 本机模拟，未建真实 PR。公开记录只写路径和结构结论。回执见 [resume 8.3](repositories.md#resume-83-回执)。8.4 12psi 已完成。

仅在 8.2 的 `dev` CI 与回执完成后开始。先核对该仓 Git 根和实际相对路径。暂存配置为 `lint-staged.config.js`。实际 PR 入口为既有 `.github/workflows/cloud-pr-prettier.yml`。继续保护 PDF、DOCX 及其他二进制，暂存避开二进制。公开记录只写路径和结构结论。

- [x] 8.3.1 [修改] `.rumdl.toml` - 删除正向 include，保留 MD089 和 force-exclude，补共享的额外后缀排除。大小写通过仅指分组和 MD089。
- [x] 8.3.2 [修改] `.oxfmtrc.json` - 配置 `141c599`。去冗余二进制清单，保留 `dist`、PDF、DOCX 及其他二进制。 `.vscode/settings.json` 已符合，只验收。保存目标保持 `source.fixAll.rumdl = explicit`。不改全局。
- [x] 8.3.3 [修改] `lint-staged.config.js`、`simple-git-hooks.mjs` - 配置 `141c599`。阻止二进制含混合大小写，新增文本候选 TOML 与 JSONC。钩子前缀 `GIT_NOGLOB_PATHSPECS=1`，显式根配置、串行及消息路径引号，已安装。暂存部分、错误回滚、大小写、方括号通过。大小写通过仅指分组和 MD089。
- [x] 8.3.4 [修改] `.github/workflows/cloud-pr-prettier.yml` - PR `b1b3456`。原地替换候选和批处理段，NUL 字面暂存与模板一致。跳过链接通过。仅 PR 本机模拟，未建真实 PR。
- [x] 8.3.5 [验证] `src/content/resume.md`、`简历/历史简历存档/` - 编辑器、暂存和 PR 仅在同路径合成内容夹具验证。Sol 真实 Windows 隔离 VS Code 十次 Ctrl+S 和延迟后显式保存与 CLI 一致，日志确认项目工具来源。本机 41 测试、typecheck、build HTML PDF DOCX PNG、构建后 format 通过。155 份受跟踪文档和媒体哈希不变。无 style。根 `format` 与版本不改。未部署。
- [x] 8.3.6 [验证] `.github/workflows/format-check.yml`、`repositories.md` - 已推送 resume `dev`。[Actions](https://github.com/ruan-cat/resume/actions/runs/50610067697) 成功。已回填回执。不加新 CI。未建真实 PR。未部署。8.4 12psi 已完成。

### 8.4 12psi

已完成。基线 `7324f99`。配置 `fff6b3c`，PR `dcc257e`。[Actions](https://github.com/ruan-cat/12psi/actions/runs/50611220298) 成功。实改 `.rumdl.toml`、`lint-staged.config.mjs`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml`（替换候选和暂存步骤）。原 Oxfmt 保护、VS Code 与根命令仅核验。`GIT_NOGLOB_PATHSPECS=1` 钩子已装，仍未启用 commit-msg。219 文本两轮零差异，生产构建后再排版通过，`lab.js` 真实哈希不变。合成 `lab.js` 在 CLI、Git 和 PR 三入口保留，同内容普通 JS 排版。真实 README，大小写通过仅指分组与 MD089，符号链接和坏基线通过。Sol 真实 Windows 隔离 VS Code 十次 Ctrl+S 和延迟后显式保存与 CLI 一致，日志确认项目工具来源。暂存部分、错误回滚、大小写通过。仅 PR 本机模拟，未建真实 PR。回执见 [12psi 8.4](repositories.md#12psi-84-回执)。第 8 节四仓全部完成。

仅在 8.3 的 `dev` CI 与回执完成后开始。先核对该仓 Git 根和实际相对路径。暂存配置为 `lint-staged.config.mjs`。实际 PR 入口为 `.github/workflows/cloud-pr-prettier.yml`。保留第三方 `lab.js`。

- [x] 8.4.1 [修改] `.rumdl.toml` - 配置 `fff6b3c`。已删除正向 `include`，保留 MD089、`force-exclude = true` 和已证实排除，写入单条共享额外后缀 glob。大小写与 Git 忽略扫描已验证。大小写通过仅指分组和 MD089。
- [x] 8.4.2 [核验] `.oxfmtrc.json`、`.vscode/settings.json` - 原 Oxfmt 保护、VS Code 与根命令仅核验未改。保留第三方 `lab.js`。保存目标保持 `source.fixAll.rumdl = explicit`。不改全局。根 `format` 与版本不改。
- [x] 8.4.3 [修改] `lint-staged.config.mjs`、`simple-git-hooks.mjs` - 配置 `fff6b3c`。Markdown 大小写互斥且先 rumdl。钩子 `GIT_NOGLOB_PATHSPECS=1`，显式 `--config ./lint-staged.config.mjs --concurrent false`，已安装。仍未启用 commit-msg。暂存部分、错误回滚、大小写通过。大小写通过仅指分组和 MD089。
- [x] 8.4.4 [修改] `.github/workflows/cloud-pr-prettier.yml` - PR `dcc257e`。按核实后的精确路径原地修改，替换候选和暂存步骤。候选改为普通文件，由 Oxfmt 判断支持。Markdown 大小写一致且先 rumdl。跳过链接与非普通文件。合成 `lab.js` 保留，同内容普通 JS 排版。符号链接和坏基线通过。仅 PR 本机模拟，未建真实 PR。
- [x] 8.4.5 [验证] `README.md` - Sol 真实 Windows 隔离 VS Code 十次 Ctrl+S 和延迟后显式保存与 CLI 一致，日志确认项目工具来源。真实 README。219 文本两轮零差异，生产构建后再排版通过。`lab.js` 真实哈希不变；合成 `lab.js` 在 CLI、Git 和 PR 三入口保留，同内容普通 JS 排版。大小写通过仅指分组与 MD089。根 `format` 与版本不改。
- [x] 8.4.6 [验证] `.github/workflows/format-check.yml`、`repositories.md`、`handoff.md` - 已推送 12psi `dev`。[Actions](https://github.com/ruan-cat/12psi/actions/runs/50611220298) 成功。已回填回执。第 8 节四仓全部完成。原 16/19 迁移完成；收尾完成 8/16；本批 4/4；另外 8 仓未做。不加新 CI。不归档。1.8 仍为观察项。未检出 3 仓保持暂缓。

### 8.5 本批钩子模板回归

- [x] 8.5.1 [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/` - 将本批已验证的 `GIT_NOGLOB_PATHSPECS=1` 限定在 lint-staged 命令上，保留其他钩子和项目门禁。
- [x] 8.5.2 [验证] `tests/init-prettier-git-hooks/` - 用模板复现方括号文件名，确认相似文件不被连带暂存。核对回归、dev 工作流并在 `repositories.md` 补回执。

## 9. 统一性收尾第二批

按 10wms、09oa、08mes、eams-component-lib 串行执行。每仓核对编辑器、根扫描、暂存与 PR 的范围，构建后复跑，核实业务仓与工件的 dev 工作流后再继续。

### 9.1 10wms

- [x] 9.1.1 [修改] `.rumdl.toml` - 移除正向 include，保留 MD089、force-exclude 与显式保护，排除额外 Markdown 后缀。
- [x] 9.1.2 [修改] `simple-git-hooks.mjs` - 配置 `465940a`。仅 lint-staged 调用设置 GIT_NOGLOB_PATHSPECS=1，指定根配置并串行执行。
- [x] 9.1.3 [修改] `lint-staged.config.mjs` - 大小写互斥分组，Markdown 先 rumdl 后 Oxfmt。
- [x] 9.1.4 [修改] `.github/workflows/cloud-pr-prettier.yml` - 工作流 `fb9f2fd`。检查比较基线，按 NUL 清单分批处理普通文件并按字面路径暂存。
- [x] 9.1.5 [验证] `repositories.md` - 已推送 dev，[Actions](https://github.com/ruan-cat/10wms/actions/runs/50629689295) 成功。详见本仓回执。

### 9.2 09oa

- [x] 9.2.1 [修改] `.rumdl.toml` - 移除正向 include，保留 MD089、force-exclude 与显式保护，排除额外 Markdown 后缀。
- [x] 9.2.2 [修改] `simple-git-hooks.mjs` - 配置 `450848d`。仅 lint-staged 调用设置 GIT_NOGLOB_PATHSPECS=1，指定根配置并串行执行。
- [x] 9.2.3 [修改] `lint-staged.config.mjs` - 大小写互斥分组，Markdown 先 rumdl 后 Oxfmt。
- [x] 9.2.4 [修改] `.oxfmtrc.json` - 按生成文件名匹配根和嵌套路径，保留手写声明格式化。
- [x] 9.2.5 [修改] `.github/workflows/cloud-pr-prettier.yml` - 工作流 `153554b`。检查比较基线，按 NUL 清单分批处理普通文件并按字面路径暂存。
- [x] 9.2.6 [验证] `repositories.md` - 已推送 dev，[Actions](https://github.com/ruan-cat/09oa/actions/runs/50630992487) 成功。详见本仓回执。

### 9.3 08mes

- [x] 9.3.1 [修改] `.rumdl.toml` - 移除正向 include，保留 MD089、force-exclude 与显式保护，排除额外 Markdown 后缀。
- [x] 9.3.2 [修改] `simple-git-hooks.mjs` - 配置 `000ea7d`。仅 lint-staged 调用设置 GIT_NOGLOB_PATHSPECS=1，指定根配置并串行执行。
- [x] 9.3.3 [修改] `lint-staged.config.mjs` - 大小写互斥分组，Markdown 先 rumdl 后 Oxfmt。
- [x] 9.3.4 [修改] `.github/workflows/cloud-pr-prettier.yml` - 工作流 `561e896`。检查比较基线，按 NUL 清单分批处理普通文件并按字面路径暂存。
- [x] 9.3.5 [验证] `repositories.md` - 已推送 dev，[Actions](https://github.com/ruan-cat/08mes/actions/runs/50631671624) 成功。详见本仓回执。

### 9.4 eams-component-lib

- [x] 9.4.1 [修改] `.rumdl.toml` - 移除正向 include，保留 MD089、force-exclude 与显式保护，排除额外 Markdown 后缀。
- [x] 9.4.2 [修改] `simple-git-hooks.mjs` - 配置 `fe75567`。仅 lint-staged 调用设置 GIT_NOGLOB_PATHSPECS=1，指定根配置并串行执行。
- [x] 9.4.3 [修改] `lint-staged.config.js` - 保留精细过滤与动态分组，补齐 TOML、JSONC、JSON5、代码片段和 Markdown 大小写匹配。
- [x] 9.4.4 [修改] `lint-staged-review.md` - 同步动态配置 SHA-256 与混合文件审核记录。
- [x] 9.4.5 [修改] `.github/workflows/cloud-pr-prettier.yml` - 工作流 `00028be`。检查比较基线，按 NUL 清单分批处理普通文件并按字面路径暂存。
- [x] 9.4.6 [验证] `repositories.md` - 已推送 dev，[Actions](https://github.com/ruan-cat/eams-component-lib/actions/runs/50633060153) 成功。详见本仓回执。

## 10. 统一性收尾第三批

按 SmallAliceWeb、gzpc-big-screen、dfsw-assets-admin、stars-list 顺序逐仓验收。先读 [差异复核说明](exceptions.md)，保护仍在使用的生成链、独立仓与业务门禁。各仓 dev 工作流及回填 CI 通过后再进入下一仓。

### 10.1 SmallAliceWeb

- [x] 10.1.1 [修改] `.rumdl.toml` - 移除正向 include，保留 MD089、force-exclude 及显式边界，排除额外 Markdown 后缀。
- [x] 10.1.2 [修改] `simple-git-hooks.mjs` - 配置 `0f2f6cd`。限定字面路径变量作用域，显式指定根配置并串行执行。
- [x] 10.1.3 [修改] `lint-staged.config.js` - 大小写互斥分组，Markdown 先 rumdl 后 Oxfmt。
- [x] 10.1.4 [修改] `.github/workflows/cloud-pr-prettier.yaml` - 工作流 `ef74e6f`。按 NUL 清单分批处理，拦截无效基线、已有暂存及安装后候选变化。
- [x] 10.1.5 [新增] `exceptions.md` - 记录差异依据、失效条件与复验方式。
- [x] 10.1.6 [验证] `repositories.md` - dev [Actions](https://github.com/ruan-cat/SmallAliceWeb/actions/runs/50639070274) 成功。详见本仓回执。

### 10.2 gzpc-big-screen

- [x] 10.2.1 [修改] `.rumdl.toml` - 移除正向 include，保留 MD089、force-exclude 及显式边界，排除额外 Markdown 后缀。
- [x] 10.2.2 [修改] `simple-git-hooks.mjs` - 配置 `60ba77c`。限定字面路径变量作用域，显式指定根配置并串行执行。
- [x] 10.2.3 [修改] `lint-staged.config.js` - 大小写互斥分组，Markdown 先 rumdl 后 Oxfmt。
- [x] 10.2.4 [修改] `.github/workflows/cloud-pr-prettier.yml` - 工作流 `235e16c`。按 NUL 清单分批处理，拦截无效基线、已有暂存及安装后候选变化。
- [x] 10.2.5 [修改] `exceptions.md` - 记录差异依据、失效条件与复验方式。
- [x] 10.2.6 [验证] `repositories.md` - dev [Actions](https://github.com/ruan-cat/gzpc-big-screen/actions/runs/50640622476) 成功。详见本仓回执。

### 10.3 dfsw-assets-admin

- [x] 10.3.1 [修改] `.rumdl.toml` - 移除正向 include，保留 MD089、force-exclude 及显式边界，排除额外 Markdown 后缀。
- [x] 10.3.2 [修改] `simple-git-hooks.mjs` - 配置 `80491cf`。限定字面路径变量作用域，显式指定根配置并串行执行。
- [x] 10.3.3 [修改] `lint-staged.config.mjs` - 大小写互斥分组，Markdown 先 rumdl 后 Oxfmt。
- [x] 10.3.4 [修改] `.github/workflows/cloud-pr-prettier.yml` - 工作流 `4eda1bd`。按 NUL 清单分批处理，拦截无效基线、已有暂存及安装后候选变化。
- [x] 10.3.5 [修改] `exceptions.md` - 记录差异依据、失效条件与复验方式。
- [x] 10.3.6 [验证] `repositories.md` - dev [Actions](https://github.com/ruan-cat/dfsw-assets-admin/actions/runs/50641503883) 成功。详见本仓回执。

### 10.4 stars-list

- [x] 10.4.1 [修改] `.rumdl.toml` - 移除正向 include，保留 MD089、force-exclude 及显式边界，排除额外 Markdown 后缀。
- [x] 10.4.2 [修改] `simple-git-hooks.mjs` - 配置 `75b0cc7`。限定字面路径变量作用域，显式指定根配置并串行执行。
- [x] 10.4.3 [修改] `lint-staged.config.js` - 大小写互斥分组，Markdown 先 rumdl 后 Oxfmt。
- [x] 10.4.4 [修改] `.github/workflows/cloud-pr-prettier.yml` - 工作流 `838fa25`。按 NUL 清单分批处理，拦截无效基线、已有暂存及安装后候选变化。
- [x] 10.4.5 [修改] `exceptions.md` - 记录差异依据、失效条件与复验方式。
- [x] 10.4.6 [验证] `repositories.md` - dev [Actions](https://github.com/ruan-cat/stars-list/actions/runs/50642696315) 成功。详见本仓回执。
