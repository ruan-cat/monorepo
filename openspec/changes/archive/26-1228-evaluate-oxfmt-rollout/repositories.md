# 推广候选与逐仓记录

## 2026-12-15 的只读盘点

[仓库登记表](../../../../ai-plugins/common-tools/skills/pr-ruancat-repo/references/target-repos.md) 是路径、启用状态和优先级的唯一来源。此表只记当日候选及配置文件名，不维护第二份本机地址。所有简称的所有者均为 `ruan-cat`。登记表的「启用」只表示纳入盘点。

登记 18 仓，含 1 个已试点的 monorepo，余下 **14 个可复核候选、3 个未检出**。这是 2026-12-15 的历史计数。common 是登记表外的另一个已完成试点。若未来说「全部」，先核对届时登记表的新增、停用、改名和实际路径，不自动扩到磁盘上的其他项目。

下表只核对了本机根目录文件是否存在。14 个候选均可见 `package.json`、`pnpm-lock.yaml`、`prettier.config.mjs`、`simple-git-hooks.mjs` 和 `.editorconfig`。未审查这些仓库的实际行为、嵌套配置、当前分支或改动归属。暂存列指 `lint-staged.config` 的后缀，忽略列指 `.prettierignore`，PR 列仅指 `.github/workflows/cloud-pr-prettier.yml`。

| 序号 | 仓库                            | 暂存 | 忽略 | PR   | 新会话的处理建议                                |
| ---: | ------------------------------- | ---- | ---- | ---- | ----------------------------------------------- |
|    1 | notes                           | .js  | 有   | 有   | 建议首个，先用长 Markdown、链接和围栏验收       |
|    2 | resume                          | .js  | 有   | 有   | 与首仓串行，检查文档排版及构建输出              |
|    3 | monorepo                        | .js  | —    | 有   | 已试点，只作对照，不重复迁移                    |
|    4 | 12psi                           | .mjs | 无   | 有   | 先找出其他忽略来源和生成目录                    |
|    5 | 11comm-app                      | —    | —    | —    | 未检出，暂缓，定位后先核对钩子管理器            |
|    6 | 11comm                          | .js  | 有   | 有   | 先读现有 `lint-staged-review.md`，保留定制任务  |
|    7 | 10wms                           | .mjs | 有   | 有   | 核对工作区与子包边界                            |
|    8 | 09oa                            | .mjs | 有   | 有   | 核对保存覆盖及提交先后顺序                      |
|    9 | 08mes                           | .mjs | 无   | 有   | 核实忽略来源及原文目录                          |
|   10 | SmallAliceWeb                   | .js  | 有   | 未见 | 查工作流别名和现有 CI，是否新增 PR 入口另记决定 |
|   11 | mall-nuxt                       | —    | —    | —    | 未检出，暂缓                                    |
|   12 | learn-nitro-starter-with-vercel | .js  | 无   | 有   | 核对构建产物及部署触发条件                      |
|   13 | eams-component-lib              | .js  | 有   | 有   | 先读现有 `lint-staged-review.md`，核对动态任务  |
|   14 | gzpc-big-screen                 | .js  | 有   | 有   | 核对中文间距和可视化资源保护                    |
|   15 | dfsw-assets-admin               | .mjs | 无   | 有   | 核对模块加载方式及脚本调用方                    |
|   16 | stars-list                      | .js  | 有   | 有   | 区分生成清单和手工内容                          |
|   17 | hzx10                           | .js  | 有   | 有   | 核对项目命令及嵌套规则                          |
|   18 | rm-monorepo                     | —    | —    | —    | 未检出，暂缓                                    |

**建议顺序（历史）**：当日建议先单仓完成 notes，再处理 resume。该建议已在 2026-12-19 执行完毕。其余仓不因本表自动推进。未检出、目录不符、钩子归属不明或并行占用时，记录阻塞并跳过，不擅自克隆或修改。遇到共性问题暂停扩批。用户指定子集时按子集与启用清单的交集处理，明确单独点名的例外另记。

## 2026-12-17 两仓复验

- **common**（dev）。从 `06a03150` 迁移到 `e38f1d3`，移除旧 Prettier 配置及三项直接开发依赖。一次保存、批量命令、暂存和既有 PR 使用同一套根规则。全量前工作区和索引干净。纯排版提交 `44e207b`，在 common 用 `git show --name-status 44e207b` 查看全部 225 项，其中 215 份 Markdown（全部 9 份提示词分卷）、7 份 JSON、2 份 HTML 和 1 份 Vue。回退存量时可以只撤回这笔提交。
- **monorepo**（dev）。从 `0d8041d1` 到 `b9971dbd`，补齐 prompt 语言配置和 pnpm 定向提升。已有 `prettier.enable: false`。保留 `tests/init-vscode/cli.test.mjs` 调用的 Prettier。未改写本仓存量和并行开发内容。
- **工具来源**。两仓离线冻结安装通过，未执行安装脚本。新开隔离窗口读取两个真实项目。VS Code 1.149.0、Oxc 1.64.2、rumdl 扩展 0.2.6。Oxfmt 0.82.0 来自各仓根 `node_modules/.bin/oxfmt`，rumdl 0.4.1 来自各仓根 `node_modules/@rumdl/cli-win32-x64/rumdl.exe`，两个二进制 SHA-256 相同。Prettier 扩展输出确认未注册格式化器。已有窗口需以重新加载后的日志为准。
- **保存**。隔离副本按 LF 构造 13 份样本，主动引入标题、空行与中英间距错误，调用 `workbench.action.files.save` 并逐次读盘。13 份通过，覆盖 prompt 和 markdown 语言模式、历史文档、报告及延迟自动保存后的显式保存。第五卷同路径合成长文首存 136 ms，10 次增量中位 19 ms，最慢 28 ms。首次测试一份临时 README 用了 CRLF，排版已生效，按 LF 精确匹配时失败。按仓库行尾重建输入后复验通过。
- **全量与提交**。预演与实际清单一致。6 处双空格硬换行调整为等效 Markdown 反斜杠。重复运行无新增差异。rumdl 检查 1,128 份 Markdown，Oxfmt 检查 1,473 份文件。编号、状态注释、JSON 解析值、HTML 脚本与文本、Vue 脚本及模板、链接、密钥、局部技能测试、差异检查通过。密钥扫描另提示历史文档已有一处本机路径。纯排版提交保留 pre-commit 和 commit-msg，隔离人格自动上传。未推送、未运行远端 PR、未做整站构建。
- **待追踪**。现场历史写入失败未在隔离样本复现。若再出现，按 [任务清单](tasks.md) 捕获文件系统证据，不据此排除整个文件类型。

## 2026-12-19 当前进度

本节保留 2026-12-19 结束时的快照。当前计数与矩阵见 [2026-12-20 当前进度](#2026-12-20-当前进度)。

登记 18 仓，另有表外 common。完成 7 仓（试点 2 + 正式 5：notes、resume、12psi、11comm、10wms），已检出待迁 9 仓，未检出 3 仓。「14 仓待迁」是 12 月 15 日历史计数。本表只记仓库名和状态，不抄本机地址，不写私人简历细节。已完成正式仓均在 `dev`，包管理器为 pnpm 12.4.1。上批做到 notes 与 resume；本批 12psi、11comm、10wms 已交付。每仓先验配置并独立提交配置，干净基线后再做存量并单独 `style` 提交，推送 `dev` 且实际 Actions 跑通。notes 与 11comm 复用已有 `dev` CI。resume、12psi 与 10wms 新增只读格式检查。候选按登记 09oa、08mes、SmallAliceWeb，待后续决定，不自动扩批。1.8 仍为观察项。

共同验收：pnpm 12.4.1 冻结安装通过。Oxfmt 0.82.0、rumdl 0.4.1、仅 MD089。根显式开发依赖和平台包提升。隔离 VS Code 中 Oxc 1.64.2 与 rumdl 扩展 0.2.6 的日志指向项目 `.bin` 与 `@rumdl/cli-win32-x64`，Prettier 未注册。真实样本副本用 VS Code 显式保存命令，等价 Ctrl+S，不是物理按键。延迟自动保存后再保存；skill 与普通长文读盘及 CLI 再次排版字节一致。中文空格、部分暂存、错误阻断、未参与文件通过。已有 PR 流程保留触发；本机抽出实际 bash 枚举和格式/暂存段，模拟含中文方括号、空格、重复、无效基线通过，这不是真实 PR 事件。独立 `style` 前干净，二次全量差异哈希一致，最终复跑零差异。保护指纹按 `git ls-tree -r` 的目标 blob ID 排序后以 LF 拼接、无尾换行，再取 SHA-256。上批 notes、resume 另有 Sol 独立审。12psi、11comm 与 10wms 的 SHA、保存耗时、存量构成与 CI 见回执。11comm 与 10wms 另有 Sol 复核通过。

| 序号 | 仓库                            | 状态         | 要点                                                                                                                                                                                                                                       |
| ---: | ------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
|    1 | notes                           | 已完成       | 最终 `dev` `f2d97d4`。800/800。两次 CI 均过，最终 [Actions](https://github.com/ruan-cat/notes/actions/runs/50417541116)。见 [notes 回执](#notes-回执)。                                                                                    |
|    2 | resume                          | 已完成       | 最终 `dev` `3d3f1a7`。133/133。两次 CI 均过，最终 [Actions](https://github.com/ruan-cat/resume/actions/runs/50419816402)。见 [resume 回执](#resume-回执)。                                                                                 |
|    3 | monorepo                        | 已试点       | 只作对照，不重复迁移。                                                                                                                                                                                                                     |
|    4 | 12psi                           | 已完成       | 最终 `dev` `7324f99`。原本无 `dev`，从 `main` `5e074f1` 建立。只读格式验证通过，[Actions](https://github.com/ruan-cat/12psi/actions/runs/50430054631)。见 [12psi 回执](#12psi-回执)。                                                      |
|    5 | 11comm-app                      | 未检出       | 暂缓。                                                                                                                                                                                                                                     |
|    6 | 11comm                          | 已完成       | 最终 `dev` `880ce7a7`。基线 `ac79de8`。Turbo 与 App CI 全绿，见 [Turbo](https://github.com/ruan-cat/11comm/actions/runs/50433770426)、[App](https://github.com/ruan-cat/11comm/actions/runs/50433770524)。见 [11comm 回执](#11comm-回执)。 |
|    7 | 10wms                           | 已完成       | 最终 `dev` `e392bb1`。基线 `0a8e5ed`。只读 CI 成功，[Actions](https://github.com/ruan-cat/10wms/actions/runs/50435986901)。见 [10wms 回执](#10wms-回执)。                                                                                  |
|    8 | 09oa                            | 待后续决定   | 有根 `.prettierignore`。暂存入口为 `lint-staged.config.mjs`。                                                                                                                                                                              |
|    9 | 08mes                           | 待后续决定   | 根目录无 `.prettierignore`。暂存入口为 `lint-staged.config.mjs`。                                                                                                                                                                          |
|   10 | SmallAliceWeb                   | 待后续决定   | PR 工作流文件为 `.github/workflows/cloud-pr-prettier.yaml`。                                                                                                                                                                               |
|   11 | mall-nuxt                       | 未检出       | 暂缓。                                                                                                                                                                                                                                     |
|   12 | learn-nitro-starter-with-vercel | 待后续决定   | 根目录无 `.prettierignore`。                                                                                                                                                                                                               |
|   13 | eams-component-lib              | 待后续决定   | 先读 `lint-staged-review.md`。                                                                                                                                                                                                             |
|   14 | gzpc-big-screen                 | 待后续决定   | 有根 `.prettierignore`。                                                                                                                                                                                                                   |
|   15 | dfsw-assets-admin               | 待后续决定   | 根目录无 `.prettierignore`。暂存入口为 `lint-staged.config.mjs`。                                                                                                                                                                          |
|   16 | stars-list                      | 待后续决定   | 根目录无 `.prettierignore`。                                                                                                                                                                                                               |
|   17 | hzx10                           | 待后续决定   | 根 `format` 为 `vp fmt --write`。根目录无 `.prettierignore`。                                                                                                                                                                              |
|   18 | rm-monorepo                     | 未检出       | 暂缓。                                                                                                                                                                                                                                     |
|    — | common                          | 已试点，表外 | 不重复迁移。                                                                                                                                                                                                                               |

2026-12-15 盘点表保留为历史。当日把 SmallAliceWeb 的 PR 记为「未见」、把 stars-list 与 hzx10 的忽略记为「有」，以本节及后续预检为准。notes、resume、12psi、11comm、10wms 的完成状态以本节矩阵和回执为准。

## 2026-12-20 当前进度

登记 18 仓，另有表外 common。16 已交付（试点 2 + 正式 14：notes、resume、12psi、11comm、10wms、09oa、08mes、SmallAliceWeb、learn-nitro-starter-with-vercel、eams-component-lib、gzpc-big-screen、dfsw-assets-admin、stars-list、hzx10），本地可用 16，待迁 0 仓，未检出 3 仓。「14 仓待迁」是 12 月 15 日历史计数。本表只记仓库名和状态，不抄本机地址，不写私人简历细节。已完成正式仓均在 `dev`，包管理器为 pnpm 12.4.1。12psi、11comm、10wms 已交付；09oa、08mes、SmallAliceWeb 已交付；learn-nitro-starter-with-vercel 已交付；eams-component-lib 已交付；gzpc-big-screen 已交付；dfsw-assets-admin 已交付；stars-list 已交付；hzx10 已交付。每仓先验配置并独立提交配置，干净基线后再做存量并单独 `style` 提交，推送 `dev` 且实际 Actions 跑通。notes 与 11comm 复用已有 `dev` CI。resume、12psi、10wms、09oa 与 08mes 新增只读格式检查。最近完成的批次为 dfsw-assets-admin、stars-list、hzx10。SmallAliceWeb 远端证据见回执。learn-nitro-starter-with-vercel 远端证据见回执。eams-component-lib 远端证据见回执。gzpc-big-screen 远端证据见回执。dfsw-assets-admin 远端证据见回执。stars-list 远端证据见回执。hzx10 远端证据见回执。本地已检出的仓库全部完成。11comm-app、mall-nuxt、rm-monorepo 尚未检出。1.8 仍为观察项。当前本机 16/16 交付 = 试点 2 + 正式 14。已逐一 `git ls-remote origin dev` 获取 16 仓当时远端 SHA 并读取每一份对应根 `package.json`，16/16 `scripts.format` 严格相同 `rumdl fmt --no-cache . && oxfmt --write .`，16/16 `devDependencies` oxfmt 0.82.0、rumdl 0.4.1。仅统一根，子包及专项命令按各自范围，11comm、10wms 子包历史差异保留。第 7 节 7.1–7.5 已验收。第 8 节 8.1–8.4 已验收。第 10 节已完成 4/4，统一性收尾共 16/16，剩余 0 仓。原 16/19 迁移完成；11comm-app、mall-nuxt、rm-monorepo 未检出；1.8 观察中；不归档。

共同验收：pnpm 12.4.1 冻结安装通过。Oxfmt 0.82.0、rumdl 0.4.1、仅 MD089。根显式开发依赖和平台包提升。隔离 VS Code 中日志指向项目 oxfmt 0.82.0 与 rumdl 0.4.1，Prettier 未注册。真实样本副本用 VS Code 显式保存命令，等价 Ctrl+S，不是物理按键。延迟自动保存后再保存；读盘及 CLI 再次排版字节一致。中文空格、部分暂存、错误阻断通过。已有 PR 流程保留触发；本机模拟含中文空格方括号、精确写回、无效基线失败退出，这不是真实 PR 事件。独立 `style` 前干净，二次全量差异哈希一致，最终复跑零差异。09oa 的 SHA、保存耗时、存量构成、基线故障与 CI 见回执。08mes 的 SHA、保存耗时、存量构成、构建结果与 CI 见回执。SmallAliceWeb 的 SHA、保存耗时、存量构成、构建结果、Vitest 基线故障、Actions 与部署见回执。learn-nitro-starter-with-vercel 的 SHA、保存耗时、存量构成、Nitro 两套构建与 Actions 见回执。eams-component-lib 的 SHA、保存耗时、MDC 修复、TS2322 基线与 Actions 见回执。gzpc-big-screen 的 SHA、保存耗时、Vite+ 入口核对、存量构成、保护文件、测试构建与 Actions 见回执。dfsw-assets-admin 的 SHA、保存耗时、存量构成、保护文件、TypeDoc 基线诊断与 Actions 见回执。stars-list 的 SHA、保存耗时、存量构成、生成文件保护、派生文档与 Actions 见回执。hzx10 的 SHA、保存耗时、Vite+ 入口核对、存量构成、16 页文案与生成图片、测试构建与 Actions 见回执。09oa、08mes、SmallAliceWeb、learn-nitro-starter-with-vercel、eams-component-lib、gzpc-big-screen、dfsw-assets-admin、stars-list 与 hzx10 另有 Sol 复核通过。

| 序号 | 仓库                            | 状态         | 要点                                                                                                                                                                                                                                                                 |
| ---: | ------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|    1 | notes                           | 已完成       | 最终 `dev` `f2d97d4`。800/800。两次 CI 均过，最终 [Actions](https://github.com/ruan-cat/notes/actions/runs/50417541116)。见 [notes 回执](#notes-回执)。                                                                                                              |
|    2 | resume                          | 已完成       | 最终 `dev` `3d3f1a7`。133/133。两次 CI 均过，最终 [Actions](https://github.com/ruan-cat/resume/actions/runs/50419816402)。见 [resume 回执](#resume-回执)。                                                                                                           |
|    3 | monorepo                        | 已试点       | 只作对照，不重复迁移。                                                                                                                                                                                                                                               |
|    4 | 12psi                           | 已完成       | 最终 `dev` `7324f99`。原本无 `dev`，从 `main` `5e074f1` 建立。只读格式验证通过，[Actions](https://github.com/ruan-cat/12psi/actions/runs/50430054631)。见 [12psi 回执](#12psi-回执)。                                                                                |
|    5 | 11comm-app                      | 未检出       | 暂缓。                                                                                                                                                                                                                                                               |
|    6 | 11comm                          | 已完成       | 最终 `dev` `880ce7a7`。基线 `ac79de8`。Turbo 与 App CI 全绿，见 [Turbo](https://github.com/ruan-cat/11comm/actions/runs/50433770426)、[App](https://github.com/ruan-cat/11comm/actions/runs/50433770524)。见 [11comm 回执](#11comm-回执)。                           |
|    7 | 10wms                           | 已完成       | 最终 `dev` `e392bb1`。基线 `0a8e5ed`。只读 CI 成功，[Actions](https://github.com/ruan-cat/10wms/actions/runs/50435986901)。见 [10wms 回执](#10wms-回执)。                                                                                                            |
|    8 | 09oa                            | 已完成       | 最终 `dev` `563c699`。原本无 `dev`，从 `main` `4c41ae3` 建立。仅 `dev` 格式化通过，[Actions](https://github.com/ruan-cat/09oa/actions/runs/50512205781)。见 [09oa 回执](#09oa-回执)。                                                                                |
|    9 | 08mes                           | 已完成       | 最终 `dev` `15b9bdf`。原本无 `dev`，从 `main` `99cb725` 建立。`dev` 格式化通过，[Actions](https://github.com/ruan-cat/08mes/actions/runs/50513665710)。见 [08mes 回执](#08mes-回执)。                                                                                |
|   10 | SmallAliceWeb                   | 已完成       | 最终 `dev` `07c7d41`。基线 `1f25ac6`。本次推送触发的 4 条工作流全部通过，三个 Worker 已部署。见 [SmallAliceWeb 回执](#smallaliceweb-回执)。                                                                                                                          |
|   11 | mall-nuxt                       | 未检出       | 暂缓。                                                                                                                                                                                                                                                               |
|   12 | learn-nitro-starter-with-vercel | 已完成       | `style` `2b78334`。基线 `67c2ecb` 与 `main` 一致。`dev` 推送及对应 Actions 通过，[Actions](https://github.com/ruan-cat/learn-nitro-starter-with-vercel/actions/runs/50577580833)。见 [learn-nitro-starter-with-vercel 回执](#learn-nitro-starter-with-vercel-回执)。 |
|   13 | eams-component-lib              | 已完成       | `style` `8b2f780`。从 `main` `a785002` 新建 `dev`，`main` 未变。`dev` 推送及对应 Actions 通过，[Actions](https://github.com/ruan-cat/eams-component-lib/actions/runs/50579454155)。见 [eams-component-lib 回执](#eams-component-lib-回执)。                          |
|   14 | gzpc-big-screen                 | 已完成       | `style` `b0c08ec`。基线 `dee9141`，`main` 未动。`dev` 推送及对应 Actions 通过，[Actions](https://github.com/ruan-cat/gzpc-big-screen/actions/runs/50581472223)。见 [gzpc-big-screen 回执](#gzpc-big-screen-回执)。                                                   |
|   15 | dfsw-assets-admin               | 已完成       | `style` `2db6275`。基线 `fe67b10`。`dev` 推送及对应 Actions 通过，[Actions](https://github.com/ruan-cat/dfsw-assets-admin/actions/runs/50584840110)。见 [dfsw-assets-admin 回执](#dfsw-assets-admin-回执)。                                                          |
|   16 | stars-list                      | 已完成       | `style` `df87166`。基线 `2a2076d`。`dev` 推送及对应 Actions 通过，[Actions](https://github.com/ruan-cat/stars-list/actions/runs/50586237683)。见 [stars-list 回执](#stars-list-回执)。                                                                               |
|   17 | hzx10                           | 已完成       | `style` `45aeffa`。从干净 `main` `774ab8b` 新建 `dev`，`main` 未动。`dev` 推送及对应 Actions 通过，[Actions](https://github.com/ruan-cat/hzx10/actions/runs/50587654944)。见 [hzx10 回执](#hzx10-回执)。                                                             |
|   18 | rm-monorepo                     | 未检出       | 暂缓。                                                                                                                                                                                                                                                               |
|    — | common                          | 已试点，表外 | 不重复迁移。                                                                                                                                                                                                                                                         |

2026-12-15 盘点表与 2026-12-19 快照保留为历史。notes、resume、12psi、11comm、10wms、09oa、08mes 的完成状态以本节矩阵和回执为准。SmallAliceWeb 的完成状态以本节矩阵和回执为准。learn-nitro-starter-with-vercel 的完成状态以本节矩阵和回执为准。eams-component-lib 的完成状态以本节矩阵和回执为准。gzpc-big-screen 的完成状态以本节矩阵和回执为准。dfsw-assets-admin 的完成状态以本节矩阵和回执为准。stars-list 的完成状态以本节矩阵和回执为准。hzx10 的完成状态以本节矩阵和回执为准。

## notes 回执

- 仓库 notes，2026-12-19，`dev`。预检基线 `af1b108`，800 份 Markdown。配置 `c3be4f8`，工作流提交 `4ed5f0e`，文档提交后的干净基线 `e61fffb`，存量 `style` `1863cfa`，根钩子 `7e84f7e`（避免误读教程），限定 `/todoctor/` 并恢复 800/800 的 `f2d97d4`。最终远端 SHA `f2d97d4`。
- 入口：根 Oxfmt / rumdl、保存、暂存、已有 `ci.yaml`、已有 PR 工作流。保护 `*.drawio.svg`。两份 drawio.svg 指纹 `3328533a879b520819d138e91bf594aa1fbf243ec0f553fdf5e2ea1e38581628`。
- 保存：VitePress 首页 `docs/ruan-cat-notes/docs/index.md` 首存 / 十次中位 / 最慢 72 / 26.5 / 43 ms；长文 `docs/ruan-cat-notes/docs/posts/2026-12-15-nitro-prerender-performance/index.md` 为 56 / 27.5 / 44 ms。skill 与普通长文读盘及 CLI 再次排版字节一致。
- 下游：隔离 `do-index-md` 及 VitePress 站点消费通过。CI 构建通过。JSON 解析、脚本 AST、链接通过。13 处旧锚点变化，无仓内静态引用；外部深链未验。
- 存量：`style` 223 项，其中 210 Markdown、7 JSON、1 JSONC、4 Vue、1 mjs。独立 `style` 前干净，二次全量差异哈希一致，最终复跑零差异。
- 远端：两次 CI 均过，见 [最终 CI](https://github.com/ruan-cat/notes/actions/runs/50417541116)。已有 PR 流程保留触发；本机模拟通过，不是真实 PR 事件。没有建测试 PR、分支或部署。临时副本已清理。
- 回退：先独立撤回 `style`，配置另回退。未实操。遗留：外部深链未验；1.8 观察项不在本仓。

## resume 回执

- 仓库 resume，2026-12-19，`dev`。预检基线 `d6c3d5c`，133 份 Markdown。配置 `7f40980`（含 npx 失败后改为 `pnpm exec commitlint`），工作流提交 `11e9929`，文档提交后的干净基线 `3588f3d`，存量 `style` `b47eaed`，随后 `3d3f1a7` 对齐仓内 `pnpm/action-setup@v5`。最终远端 SHA `3d3f1a7`。公开记录只写路径和结构结论。
- 入口：根 Oxfmt / rumdl、保存、暂存、新增只读 `format-check.yml`、已有 PR 工作流。保护 PDF / DOCX 等二进制。两份历史 PDF 指纹 `68a64ebef26d68844c91e85da5b21321c29c528ca9b37525befae48f3d51b8ad`。
- 保存：主文档与长文、skill 按实际模式验收。首存 / 十次中位 / 最慢 61 / 23 / 30 ms。读盘及 CLI 再次排版字节一致。
- 下游：隔离构建前后和最终重建通过。HTML 结构、链接、正文通过。PDF 只去掉页眉动态时间，逐页文本通过。DOCX 文字结构通过。PNG 尺寸非空。typecheck 通过。41 项测试通过。133/133。
- 存量：`style` 34 项，其中 33 Markdown、1 TOML。独立 `style` 前干净，二次全量差异哈希一致，最终复跑零差异。
- 远端：`dev` 新增只读验证，两次均过，见 [最终检查](https://github.com/ruan-cat/resume/actions/runs/50419816402)。已有 PR 流程保留触发；本机模拟通过，不是真实 PR 事件。没有建测试 PR、分支或部署。临时副本已清理。
- 回退：先独立撤回 `style`，配置另回退。未实操。

## 12psi 回执

- 仓库 12psi，2026-12-19，`dev`。原本无 `dev`，从 `main` `5e074f1` 建立 `dev`，`main` 未动。配置 `a75d75e`，工作流 `7b42d4d`，说明 `5ca02d7`，存量 `style` `7324f99`。最终远端 SHA `7324f99`。第三方 LAB.js 的 Git 对象保持为 `e9b51fe3dfe9971deb47bc2beb6de13113d59a8d`。隔离构建副本已清理。
- 入口：根 Oxfmt / rumdl、保存、暂存、新增只读 `format-check.yml`、已有 PR 工作流。第三方 LAB.js 未改。pnpm 12.4.1 冻结安装；Oxfmt 0.82.0、rumdl 0.4.1 显式提升。隔离 VS Code 日志指向项目来源。
- 保存：`README.md` 显式保存首存 / 十次中位 / 最慢 46 / 28 / 62 ms。延迟自动保存后再显式保存通过。
- 暂存与 PR：中文空格、部分暂存、阻断测试通过。已有 PR 流程本机模拟通过，不是云端 PR。
- 下游：原版与预检版 Vue 生产构建成功，均 16 警告。存量含 8 个模板 19 处多余 `input`/`img` 空元素闭合规范，规范后另复验 8 个 SFC 编译。最终全量幂等。
- 存量：`style` 158 项，其中 125 Vue、17 CSS、15 JS、1 HTML。
- 远端：`dev` 新增只读格式验证成功，见 [Actions](https://github.com/ruan-cat/12psi/actions/runs/50430054631)。远端 SHA 一致，工作区干净。没有发布。
- 回退：先独立撤回 `style`，配置另回退。未实操。边界：本机 PR 模拟不等于云端 PR；无发布。

## 11comm 回执

受保护的 capture.worker.js 迁移前后 Git 对象均为 `3eb5091cf555d21efae3837b451f45c4168adcc0`。

- 仓库 11comm，2026-12-19，`dev`。预检基线 `ac79de8`。配置 `11db985`，PR 工作流 `63f6332`，说明 `7f895ac`，存量 `style` `880ce7a7`。最终远端 SHA `880ce7a7`，与本地一致，工作区干净。
- 入口：根 Oxfmt / rumdl、保存、暂存、已有 `ci.yaml` 与 `app-ci.yml`、已有 PR 工作流。App 保留 oxlint，ESLint 再 Oxfmt；停用冲突排版。原业务依赖版本未升级。pnpm 12.4.1 冻结安装通过。
- 保存：隔离 VS Code 对 `README.md` 首存 / 十次中位 / 最慢 51 / 32 / 37 ms。延迟自动保存后再显式保存通过。读盘及 CLI 再次排版字节一致。
- 暂存与 PR：部分暂存及报错阻断通过。原钩子串行 10 组提交通过。PR 脚本本地模拟通过，不是云端 PR。
- 保护：worker、Drizzle 快照、OpenAPI 生成代码保持原样。隔离跟踪 Markdown 872 中 860 份参与；旧版 Vue2 迁移对照 8 和第三方 `uni_modules` 4 保持原样。计数以隔离跟踪件为准，不用工作区含未跟踪件的计数。
- 存量：`style` 497 项，其中 180 Vue、185 TS、116 Markdown、其余 16。逐项匹配隔离副本，二次全量无差异。
- 远端：实际 `dev` CI 全绿，见 [Turbo](https://github.com/ruan-cat/11comm/actions/runs/50433770426) 与 [App](https://github.com/ruan-cat/11comm/actions/runs/50433770524)。Sol 复核通过。没有建测试 PR 或部署。
- 回退：先独立撤回 `style`，配置另回退。未实操。边界：本机 PR 模拟不等于云端 PR。

## 10wms 回执

- 仓库 10wms，2026-12-19，`dev`。预检基线 `0a8e5ed`。先 `8131ccf` 修正 `main/types/shims-tsx.d.ts` 原 TS1363 类型导入，配置 `1f33b2b`，PR 与只读 CI `a3d5e7f`，说明 `70d70e8`，存量 `style` `e392bb1`。最终远端 SHA `e392bb1`，与本地一致，工作区干净。
- 入口：根 Oxfmt / rumdl、保存、暂存、新增只读 `dev` 格式检查 `.github/workflows/format-check.yml`、已有 PR 工作流。根、`main`、`origin` 格式化入口已迁移。pnpm 12.4.1 冻结安装；原业务依赖版本未升级。隔离 VS Code 日志指向项目来源。
- 保存：长文 LF 显式保存首存 / 十次中位 / 最慢 46 / 34 / 38 ms。延迟自动保存后再显式保存通过。读盘及 CLI 再次排版字节一致。
- 暂存与 PR：部分暂存和错误阻断通过。PR 脚本本地模拟通过，不是真实测试 PR。
- 保护：163 份 Markdown 排除框架参考 10，153 份参与。`main/public/wasm/capture.worker.js` 对象 `3eb5091cf555d21efae3837b451f45c4168adcc0` 未变。217 项 CRLF 归一后与索引字节本就一致，未混入存量提交。
- 下游：Vite 主项目与旧项目隔离生产构建成功。额外侧栏单测前后均 16 过 2 败，localStorage 序列化断言相同，非回归，未动测试或被测模块。子包 `main`、`origin` 和根格式化复跑无差异。
- 存量：`style` 61 项，其中 39 Markdown、8 Vue、7 JSON、3 snippets、3 TS、1 CSS。实际 61/61 与隔离样本一致。
- 远端：`dev` 只读 CI 成功，见 [Actions](https://github.com/ruan-cat/10wms/actions/runs/50435986901)。Sol 通过。没有建测试 PR 或部署。
- 回退：先独立撤回 `style`，配置另回退。未实操。边界：本机 PR 模拟不等于云端 PR；侧栏单测原有 2 败保持原样。

本批三个项目的临时构建与编辑器验收副本均已清理。

## 09oa 回执

- 仓库 09oa，2026-12-20，`dev`。原本无 `dev`，从 `main` `4c41ae3` 建立 `dev`，`main` 未动。配置 `2db8607`（ESLint ESM `__dirname` 改为 `import.meta.dirname`，可正常加载），PR 与新增 `dev` 只读 `format-check.yml` `8ebab15`，说明 `c315a9f`，存量 `style` `563c699`。最终远端 SHA `563c699`，与本地一致，工作区干净。
- 入口：根 Oxfmt / rumdl、保存、暂存、新增只读 `dev` 格式检查 `.github/workflows/format-check.yml`、已有 PR 工作流。pnpm 12.4.1 冻结安装；Oxfmt 0.82.0、rumdl 0.4.1。隔离 VS Code 日志指向项目来源，无 Prettier 注册。
- 保存：隔离 VS Code 真实样本用保存命令。首存 / 十次中位 / 最慢 35 / 26.5 / 47 ms。延迟自动保存后再显式保存通过。保存后 CLI 字节一致。4/4 Markdown。
- 暂存与 PR：部分暂存及错误阻断通过。PR 脚本只本地模拟含中文空格方括号、精确写回、无效基线失败退出，未创建真实 PR。
- 下游：150 个 Vue 模板前后均编译成功、结构一致。原锁独立冻结安装和迁移后均有两个基线故障：Vite 构建因 `@ruan-cat/utils@4.26.0` 的 `sep` 浏览器导出错误；Vitest 因旧包名 `vite-plugin-ts-alias` 未安装无法启动。不能记构建或单测通过。
- 存量：`style` 14 项，其中 7 Vue、4 JSON、1 Markdown、1 JS、1 CSS。实际与隔离一致，复跑干净。
- 远端：仅 `dev` 格式化通过，见 [Actions](https://github.com/ruan-cat/09oa/actions/runs/50512205781)。Sol 通过。没有建测试 PR 或部署。
- 回退：先独立撤回 `style`，配置另回退。未实操。边界：本机 PR 模拟不等于云端 PR；Vite 构建与 Vitest 基线故障保持原样。

## 08mes 回执

- 仓库 08mes，2026-12-20，`dev`。原本无 `dev`，从 `main` `99cb725` 建立 `dev`，`main` 未动。先 `42801ff` 修正操作日志详情函数重复导出为 `getOperationLogDetail`，保留分页 `getOperationLogPage`；Node 语法和 2 个模拟请求契约通过。配置 `21d083e`，PR 与新增 `dev` 只读 `format-check.yml` `ababbbcd`，说明 `2bbaaeb`，存量 `style` `15b9bdf`。最终远端 SHA `15b9bdf`，与本地一致，工作区干净。
- 入口：根 Oxfmt / rumdl、保存、暂存、新增只读 `dev` 格式检查 `.github/workflows/format-check.yml`、已有 PR 工作流。pnpm 12.4.1 冻结安装；Oxfmt 0.82.0、rumdl 0.4.1。锁保留 `@ruan-cat/utils@4.11.0`。隔离 VS Code 日志指向项目来源，无 Prettier 注册。
- 保存：隔离 VS Code 真实样本用保存命令。首存 / 十次中位 / 最慢 31 / 32.5 / 45 ms。延迟自动保存后再显式保存通过。保存后 CLI 字节一致。2/2 Markdown。
- 暂存与 PR：部分暂存及错误阻断通过。PR 脚本只本地模拟含中文空格方括号、精确写回、无效基线失败退出，未创建真实 PR。
- 下游：61 个 Vue 模板编译通过。原版和排版版 Vite 生产构建均通过，已有大分块警告。
- 存量：`style` 13 项，其中 11 Vue、1 JSON、1 CSS。实际与隔离一致，复跑干净。
- 远端：`dev` 格式化通过，见 [Actions](https://github.com/ruan-cat/08mes/actions/runs/50513665710)。Sol 通过。没有建测试 PR 或部署。
- 回退：先独立撤回 `style`，配置另回退。未实操。边界：本机 PR 模拟不等于云端 PR；已有大分块警告保持原样。

## SmallAliceWeb 回执

- 仓库 SmallAliceWeb，2026-12-20，`dev`。预检基线 `1f25ac6`。先 `0323bad` 修复一个脚本包历史更新日志 213 处损坏的 UTF-8 序列（依据 `1a9c744` 父版逐字核实，保留现有链接），配置 `fe7ceaa`，PR 原地迁移 `.github/workflows/cloud-pr-prettier.yaml` `ffd18ed`，说明 `e17a364`，存量 `style` `07c7d41`。已将 `1f25ac6..07c7d41` 的五笔提交推送到 `dev`。最终远端 SHA `07c7d41ee0df6ffcdf1e92e75015affd3dab64fb`，与本地一致，工作区干净。`main` 保持 `a6794a1`。
- 入口：根 Oxfmt / rumdl、保存、暂存、已有 PR 工作流 `.github/workflows/cloud-pr-prettier.yaml`。pnpm 12.4.1 冻结安装 `--ignore-scripts`，单独 prepare。根精确 oxfmt 0.82.0 与 rumdl 0.4.1 来源核实。转换生成器独立保留 Prettier API 且样本验证通过，日常四入口统一新工具。独立 `drill-docx/`、补丁、技能锁和 RAG 定时工作流未改。
- 保存：隔离 VS Code 保存首存 / 十次中位 / 最慢 39 / 22 / 29 ms。延迟后再显式保存、CLI 字节一致。
- 暂存与 PR：部分暂存、失败阻断通过。PR 脚本本机模拟通过，未建真实 PR。
- 下游：`format`、`format:docs`、`format:changelog` 验证成功。290 份 Markdown，633 个 Oxfmt 文件，二次幂等。隔离 VitePress 站（不含外部 docx 生成流程）和三个依赖包构建成功。RAG 核心 23 项通过。ai-vue、ai-vitepress-plugins 两套 Vitest 启动前均因 `entities/decode` 缺 `HtmlEntityDecoder` 失败，基线原锁独立安装也失败，非本轮新增，未记通过。
- 存量：`style` 121 项，其中 76 Markdown、29 TS、8 JSON、4 Vue、2 mts、1 HTML、1 JS。121 项与隔离匹配。Sol 验收通过。
- 远端：已将 `1f25ac6..07c7d41` 的五笔提交推送到 `dev`。远端 `dev` `07c7d41ee0df6ffcdf1e92e75015affd3dab64fb`，本地同步干净。`main` 保持在 `a6794a1`。本次推送触发的 4 条工作流全部通过，包括 [文档站生产构建自检与 Nuxt 启动验证](https://github.com/ruan-cat/SmallAliceWeb/actions/runs/50570750308)、[文档站部署](https://github.com/ruan-cat/SmallAliceWeb/actions/runs/50570750180)、[API 部署](https://github.com/ruan-cat/SmallAliceWeb/actions/runs/50570750199)、[ai-vue-doc 部署](https://github.com/ruan-cat/SmallAliceWeb/actions/runs/50570750208)。
- 线上检查：`dev` 触发的三个 Cloudflare Worker 均已部署。`drill.ruan-cat.com`、`small-alice-web.ruan-cat.com`、`ai-vue-doc.ruan-cat.com/`、`smallalice-docs-ai-nitro-api.ruan-cat.com/v1/models` 的 GET 请求均返回 HTTP 200，仅验证基本可达性。没有建测试 PR。
- 回退：先独立撤回 `style`，配置另回退。未实操。边界：本机 PR 模拟不等于云端 PR；两套 Vitest 基线故障保持原样。

## learn-nitro-starter-with-vercel 回执

- 仓库 learn-nitro-starter-with-vercel，2026-12-20，`dev`。预检基线 `67c2ecb`，与 `main` 一致。配置 `93582d1`，CI `275fba0`，说明 `afabd6d`，存量 `style` `2b78334`。保留 lychee。
- 入口：根 Oxfmt / rumdl、保存、暂存、CI、已有 PR 工作流。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。
- 保存：隔离真实文件显式保存。十次中位 / 最慢 57.0 / 73.1 ms。显式十次 CLI 一致。延迟自动落盘后再显式一致。
- 暂存与 PR：中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。
- 下游：隔离预检。21 份 Markdown，58 个 Oxfmt 文件。隔离 Nitro 两套 `vercel` 和 `cloudflare_module` 构建通过。未主动部署。全量两轮零新增差异。
- 存量：`style` 5 项。Sol 独立验收。
- 远端：已推送 `dev`，对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/learn-nitro-starter-with-vercel/actions/runs/50577580833)。没有建测试 PR。未主动部署。
- 回退：先独立撤回 `style`，配置另回退。未实操。边界：本机 PR 模拟不等于云端 PR；未主动部署。

## eams-component-lib 回执

- 仓库 eams-component-lib，2026-12-20，`dev`。从 `main` `a785002` 新建 `dev`，`main` 未变。配置 `2b78c16`，CI `48b5311`，文档 `9477c52`，修复和回归 `9dc9bcb`，存量 `style` `8b2f780`。
- 入口：根 Oxfmt / rumdl、保存、暂存、CI、已有 PR 工作流。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。原有 Nuxt MDC 整目录排除已撤销。
- 保存：隔离真实文件显式保存。中位 / 最慢 69.3 / 160.5 ms。显式十次 CLI 一致。延迟自动落盘后再显式一致。
- 暂存与 PR：中文空格、部分暂存、无关文件保护、错误阻断通过。动态暂存混合 Vue 和锁文件通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。
- 下游：隔离预检。`format:check` 138 份 Markdown、409 个 Oxfmt 文件。`format:changelog` 命中 3 份。全量两轮零新增差异。表格紧贴 `::` 被排成表格行导致后续组件错误嵌套，补 15 份内容 45 个空行与 `packages/vue-element-cui-nuxt/tests/content/mdc-table-close.test.ts`。真实 `@nuxtjs/mdc` 0.22.2 对照 `a785002` 全 37 份内容，137 节点含 17 带图标链接卡片，修复前 15 份层级不一致，修复后 0。单 worker 组件 292、Nuxt 14 测试通过。Volar、Sass、API 构建通过。Vue 组件库 Vite 构建退出 0，但 `cui-table.vue` 第 4、10 行仍报两条 TS2322；`a785002` 源码同依赖隔离构建复现，记为基线。未做整站部署。
- 存量：`style` 20 项。Sol 独立验收。
- 远端：已推送 `dev`，对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/eams-component-lib/actions/runs/50579454155)。没有建测试 PR。未做整站部署。
- 回退：先独立撤回 `style`，配置另回退。未实操。边界：本机 PR 模拟不等于云端 PR；TS2322 基线保持原样；未做整站部署。

## gzpc-big-screen 回执

- 仓库 gzpc-big-screen，2026-12-20，`dev`。预检基线 `dee9141`，`main` 未动。配置 `5bf9215`，CI `ee77db5`，生成文件保护 `3418ad3`，存量 `style` `b0c08ec`。
- 入口：根 Oxfmt / rumdl、保存、暂存、CI、已有 PR 工作流。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。Windows Vite+ 自动选择 `vp`，虽同报 0.82.0，首次保存与 CLI 末尾换行有差异；工作区指定 `oxc.path.oxfmt` 为 `./node_modules/oxfmt/bin/oxfmt` 复测通过。
- 保存：隔离真实文件显式保存。中位 / 最慢 70.7 / 88.7 ms。显式十次 CLI 一致。延迟自动落盘后再显式一致。
- 暂存与 PR：中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。
- 下游：隔离预检。174 份 Markdown，609 个 Oxfmt 文件。全量两轮零新增差异。保护第三方 Draco JS 与实际生成的 `legacy/src/auto-imports.d.ts`；Draco README 参与。`format` → `build:legacy` → `format` 各步与预检哈希一致。对照 342 源码中抽取的文案、属性与数值和 218 项资源无变化。串行 7 套 273 测试通过。依赖包、一期、二期、legacy 构建及二期 vue-tsc 通过。未做浏览器视觉验收。
- 存量：`style` 129 项。Sol 独立验收。
- 远端：已推送 `dev`，对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/gzpc-big-screen/actions/runs/50581472223)。没有建测试 PR。未做浏览器视觉验收。
- 回退：先独立撤回 `style`，配置另回退。未实操。边界：本机 PR 模拟不等于云端 PR；未做浏览器视觉验收。

## dfsw-assets-admin 回执

- 仓库 dfsw-assets-admin，2026-12-20，`dev`。预检基线 `fe67b10`。配置 `9819a0d`，CI `491d1ec`，旧样例修复 `4e38e43`（3 份完全 `//` 注释的 `SingleImage*.vue` 加 Vue 注释外框，保留原文），存量 `style` `2db6275`。
- 入口：根 Oxfmt / rumdl、保存、暂存、CI、已有 PR 工作流。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。维护根 `format` 字面统一为 `rumdl fmt --no-cache . && oxfmt --write .`，子包和专项命令保留作用范围。
- 保存：隔离真实文件显式保存。中位 / 最慢 63.6 / 118.9 ms。显式十次 CLI 一致。延迟自动落盘后再显式一致。
- 暂存与 PR：中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。
- 下游：隔离预检。27 份 Markdown，1055 个 Oxfmt 文件。全量两轮零新增差异。保护已证实分发 JS、`impt.js` 模板、生成目录。隔离构建无新增源文件漂移。TypeDoc `Asset.ts` 未被引用 / Unable to find any entry points 诊断也存在于原 CI 49777528679，不宣称 TypeDoc 成功。
- 存量：`style` 883 个文件。Sol 独立验收。
- 远端：已推送 `dev`，对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/dfsw-assets-admin/actions/runs/50584840110)，验证冻结安装、VuePress 文档和管理端 `build:prod`。没有建测试 PR。不宣称 TypeDoc 成功。
- 回退：先独立撤回 `style`，配置另回退。未实操。边界：本机 PR 模拟不等于云端 PR；TypeDoc 基线诊断保持原样。

## stars-list 回执

- 仓库 stars-list，2026-12-20，`dev`。预检基线 `2a2076d`。配置 `7e9b922`，CI `fa1be3b`，说明 `db9d85b`，存量 `style` `df87166`。
- 入口：根 Oxfmt / rumdl、保存、暂存、CI、已有 PR 工作流。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。根 `format` 同前。
- 保存：隔离真实文件显式保存。中位 / 最慢 60.8 / 86.4 ms。显式十次 CLI 一致。延迟自动落盘后再显式一致。
- 暂存与 PR：中文空格、部分暂存、无关文件保护、错误阻断通过。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。
- 下游：隔离预检。52 份 Markdown，170 个 Oxfmt 文件。全量两轮零新增差异。生成文件 `docs/topics/*.md`、`docs/index.md`、两份 TODO JSON 及仓库清单按真实生成证据保护，未手改。隔离副本显式打开 `GENERATE_DERIVED_DOCS=true`，按 `/stars-list/` 页面构建成功。原源码与排版后运行各自生成链，topics 目录 213 份 Markdown 逐字节一致（184 个跟踪快照与生成后不同，基线同样变化），两份 TODO 原始/运行时哈希一致，schema 校验、65 脚本测试和 8 组件测试通过。未主动部署、抓取或写 `main`。`main` 在此期间由 github-actions[bot] 独立更新为 `4b9e6ae`。
- 存量：`style` 10 文件。Sol 独立验收。
- 远端：已推送 `dev`，对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/stars-list/actions/runs/50586237683)。没有建测试 PR。未主动部署、抓取或写 `main`。
- 回退：先独立撤回 `style`，配置另回退。未实操。边界：本机 PR 模拟不等于云端 PR；未主动部署、抓取或写 `main`。

## hzx10 回执

- 仓库 hzx10，2026-12-20，`dev`。从干净 `main` `774ab8b` 新建 `dev`，`main` 未动。配置 `1696b96`，CI `0a388a2`，说明 `1869764`，存量 `style` `45aeffa`。最终远端 SHA `45aeffa`。
- 入口：根 Oxfmt / rumdl、保存、暂存、CI、已有 PR 工作流。根精确 oxfmt 0.82.0、rumdl 0.4.1 显式提升。冻结安装。真实编辑器项目来源。`vp fmt` 从 0.48.0 到 0.82.0，锁里仍有传递旧版。VS Code 明确 `./node_modules/oxfmt/bin/oxfmt` 实测 0.82.0，无代理。保留 Vite+ lint 及测试构建，用 `vp check --no-fmt`。原生 `vp staged` 与 Git 钩子共用互斥规则。根 `format` 字面统一为 `rumdl fmt --no-cache . && oxfmt --write .`，仅统一根，子包及专项命令按各自范围。
- 保存：隔离真实文件显式保存。真实 `docs/index.md` 中位 / 最慢 57.2 / 102.9 ms。显式十次 CLI 一致。延迟自动落盘后再显式一致。
- 暂存与 PR：中文空格、部分暂存、无关文件保护、错误阻断通过。原生 `vp staged` 与 Git 钩子分别通过混合暂存。PR 提取脚本本机模拟和坏基线通过，未建真实 PR。
- 下游：隔离预检。19 份 Markdown，65 个 Oxfmt 文件。全量两轮零新增差异。`pnpm run check`、45 测试、生产构建和构建后格式化均通过。`parseSlideMarkdown` 16 张文案、HTML 与图片路径哈希不变，16 WebP + 16 JPEG。未部署。保留已有 `pnpm.overrides` 被 pnpm 12 忽略的 Vite/Vitest 旧配置警告，未改无关版本。
- 存量：`style` 9 项。Sol 独立验收。
- 远端：已推送 `dev`，对应 Actions 通过，见 [Actions](https://github.com/ruan-cat/hzx10/actions/runs/50587654944)。没有建测试 PR。未部署。
- 回退：先独立撤回 `style`，配置另回退。未实操。边界：本机 PR 模拟不等于云端 PR；锁内传递旧版 oxfmt 保持原样；`pnpm.overrides` 被 pnpm 12 忽略的旧配置警告保持原样；未部署。

## 逐仓回执模板

开始记录某仓时各复制一份，不用某个仓库的通过结果替其他仓库打勾。允许记录「暂缓」「不适用及原因」「待验证」「已回退」。

- 仓库、日期、分支与基线 SHA、本轮动作、负责人及并行协调结果
- 现有工具与真实入口、受保护路径、定制钩子、保留的 Prettier 调用方、需更新的旧说明
- 配置提交、工具与扩展版本、冻结安装、保存实测、命令行对照、部分暂存、PR 结果或待验原因
- 是否已做存量、干净基线 SHA、变化文件数、保护文件哈希、语义与项目检查、再次检查、独立格式提交
- 远端与 CI 链接、临时 PR 和分支结局、现场清理及解除通知、回退提交、遗留问题和下一步

## monorepo 7.1 回执

- 试点反馈修复 [256c3dd5](https://github.com/ruan-cat/monorepo/commit/256c3dd5) 将用户级重复键检查限定在保存动作，工作区仍严格校验。VS Code 用例增至 24 项，全部通过。[CI](https://github.com/ruan-cat/monorepo/actions/runs/50598020439) 和 [技能注册表](https://github.com/ruan-cat/monorepo/actions/runs/50598020474) 均通过。

- 仓库 monorepo，2026-12-20，`dev`。OpenSpec 规划 [43fe6f33](https://github.com/ruan-cat/monorepo/commit/43fe6f33)，[CI](https://github.com/ruan-cat/monorepo/actions/runs/50595432944)。init-prettier-git-hooks [0cbe7ba5](https://github.com/ruan-cat/monorepo/commit/0cbe7ba5)，init-vscode [b0a17a8e](https://github.com/ruan-cat/monorepo/commit/b0a17a8e)。
- 入口：rumdl 删除正向 `include`，保留 MD089 与 `force-exclude = true`，单条共享 glob 排除 mdx、mdown、mkd、mkdn、mdwn、rmd、qmd。普通手写 tsconfig 移出默认忽略。Markdown 暂存大小写互斥。钩子显式 `--config ./lint-staged.config.mjs --concurrent false`。独立 Oxfmt PR 模板 NUL 分批每批最多 64 个路径，`--literal-pathspecs` 精确暂存。旧 Prettier 模板只核对未改。
- VS Code：仅显式 `--user-settings` 读取继承；未指定、缺失或解析失败标待核。保留业务 lint，不改全局。
- 测试：hooks 27、vscode 20、Creator 10 通过。Astra 复核。Sol 真实暂存和 PR Bash 片段模拟。`docs/keep[1].md` 未误暂存 `docs/keep1.md`。
- 远端：只推 `dev`，[CI](https://github.com/ruan-cat/monorepo/actions/runs/50596493819) 与 [Registry](https://github.com/ruan-cat/monorepo/actions/runs/50596493834) 通过。未发版。
- 下一步：7.2 common。原 16/19 迁移完成；11comm-app、mall-nuxt、rm-monorepo 未检出；1.8 观察中；不归档。

## common 7.2 回执

- 仓库 common，2026-12-20，`dev`。配置 `ae98d9f`，CI `db43c12`，存量 `style` `5bda303`（仅 4 份 HumanLayer 旧文档）。
- 入口：解除 tsconfig 泛排除，收紧 Memorix 快照/镜像及链接报告路径。用户级 ESLint explicit 已核对，项目 never 和导入偏好保留，rumdl explicit 已一致，settings 仅验证。`lint-staged.config.mjs`、`simple-git-hooks.mjs` 保留密钥→链接→串行暂存和人格同步。
- 保存：Sol 合成 Markdown 10 次保存中位 / 最慢 45.1 / 118.6 ms。延迟再显式、项目来源、`.local` 保护通过。
- 暂存与 PR：暂存大小写互斥、失败阻断通过。PR 本机模拟特殊路径、符号链接、坏基线、误暂存通过，未建真实 PR。
- 下游：1534 跟踪文本两轮零差异。5 普通、3 Git 忽略、9 额外后缀样本通过。
- 远端：根配置未命中 push 路径，按 SHA 手动触发已有 [文档站视觉测试](https://github.com/ruan-cat/common/actions/runs/50597913260) 成功。 随后新增只读 `.github/workflows/format-check.yml`，`dev` 提交 `abdb7de` 已通过 [Format check](https://github.com/ruan-cat/common/actions/runs/50599016123)，未改部署和分支保护。
- 下一步：7.3 learn-nitro-starter-with-vercel。原 16/19 迁移完成；11comm-app、mall-nuxt、rm-monorepo 未检出；1.8 观察中；不归档。

## learn-nitro-starter-with-vercel 7.3 回执

- 仓库 learn-nitro-starter-with-vercel，2026-12-20，`dev`。根 rumdl/暂存 `f133995`，PR `49f4524`。
- 入口：仅改 `.rumdl.toml`、`lint-staged.config.js`、`.github/workflows/cloud-pr-prettier.yml`。`.oxfmtrc.json`、保存、Lychee 和 hooks 声明已符合，只核对。
- 保存：Sol 实测 10 次显式保存，延迟再显式，仓内来源通过。
- 暂存与 PR：真实暂存和 PR 本机脚本合成 `index.html` / `.rumdl.toml` / `lychee.toml` / Vue。部分暂存、失败回滚、大小写互斥、特殊路径与脏兄弟、链接跳过和坏基线无写均通过。未建真实 PR。
- 下游：62 跟踪文本两轮零差异。5 普通、3 Git 忽略、9 额外后缀。Vercel 和 Cloudflare 预设构建、再格式均通过。未部署。
- 远端：[Actions](https://github.com/ruan-cat/learn-nitro-starter-with-vercel/actions/runs/50599852926) 成功。未部署，未建真实 PR。
- 下一步：7.4 11comm。原 16/19 迁移完成；11comm-app、mall-nuxt、rm-monorepo 未检出；1.8 观察中；不归档。

## 11comm 7.4 回执

- 仓库 11comm，2026-12-20，`dev`。配置 `e7cfc90b`，PR `13a57837`，存量 `style` `609dbaa0`（仅 `apps/app/src/utils/systemInfo.ts`，微信与非微信分支分别转译等价）。随后 `6d53063a` 给动态命令加 `--` 并更新 `lint-staged-review.md`。
- 入口：OpenAPI 配置确证输出 `src/service`，保留生成代码。解除 systemInfo 排版排除但保留原 lint 边界。用户级 ESLint explicit 已核对，保留业务 lint/导入偏好，VS Code 仅验证。
- 保存：Sol 10 次保存、延迟后再显式、仓内工具通过。
- 暂存与 PR：前导横线、中文空格、部分暂存、暂存大小写互斥、App Oxlint→ESLint、JSON 只 ESLint、systemInfo 只排版、失败回滚通过。PR 本机模拟链接跳过和坏基线无写通过，未建真实 PR。
- 下游：3944 跟踪文本只 1 文件变化，二轮稳定。
- 远端：全量 [Turbo CI](https://github.com/ruan-cat/11comm/actions/runs/50601022980) 和 [App CI](https://github.com/ruan-cat/11comm/actions/runs/50601023165) 通过。Sol 检出前导短横文件被解释为选项后，`6d53063a` 修复，最终 [Turbo CI](https://github.com/ruan-cat/11comm/actions/runs/50601332947) 成功。未建真实 PR。
- 下一步：7.5 hzx10。原 16/19 迁移完成；11comm-app、mall-nuxt、rm-monorepo 未检出；1.8 观察中；不归档。

## hzx10 7.5 回执

- 仓库 hzx10，2026-12-20，`dev`。配置 `21d0efc`，CI `f44e365`。
- 入口：仅改 rumdl、`lint-staged.config.js` 大小写互斥组、`.github/workflows/cloud-pr-prettier.yml`。`.oxfmtrc`、Vite+、hooks、VS Code 仅核验。用户设置按显式文件读，保留原额外动作偏好。
- 保存：Sol 实验 `docs/index.md` 显式 10 次 / 延迟后再显式同 CLI。直接用项目 Oxfmt 0.82.0、rumdl 0.4.1 无 vp 代理。
- 暂存与 PR：Git 钩子和 vp staged 共用配置。`.MD` `.MARKDOWN` 与部分暂存、失败保护索引、暂存大小写互斥通过。PR 脚本模拟分批 2 次工具调用、符号链接、字面路径和坏基线零写入。未建真实 PR。
- 下游：70 文本复跑零差异。5 普通、3 Git 忽略、9 额外后缀通过。pnpm check/test 45 通过/build/format 全过。16 页解析内容与图片路径一致。未部署。
- 远端：[Actions](https://github.com/ruan-cat/hzx10/actions/runs/50602126154) 成功。未建真实 PR、未部署。
- 下一步：第 7 节 7.1–7.5 全部完成。原 16/19 迁移完成；本轮统一仅 4/16 试点，剩余 12 未做统一性收尾；11comm-app、mall-nuxt、rm-monorepo 未检出；1.8 观察中；不归档。

## monorepo 8.1 回执

- 仓库 monorepo，2026-12-20，`dev`。新基线 `fbdb570c`，规划 `902fd6a7`，配置 `c9625663`，PR `ee99c23b`，存量 `style` `203e483c`（32 项，含 5 份 tsconfig，解析值一致）。
- 入口：`.rumdl.toml` 删除正向 `include`，保留 MD089、`force-exclude = true`、snippets、生成目录与非 UTF8 旧审计文件，写入共享额外后缀 glob。`.oxfmtrc.json` 解除 tsconfig 泛排除，保留 snippets、生成物与非 UTF8 旧审计文件。`.vscode/settings.json` 已是 `source.fixAll.rumdl = explicit`，只核对。`lint-staged.config.js` 大小写互斥。`simple-git-hooks.mjs` 显式根配置、`--concurrent false`、`commit-msg` 引号，并加 `GIT_NOGLOB_PATHSPECS=1`。首次发现 lint-staged 误暂存方括号脏兄弟文件，实测阻断。独立 `dev` 副本已安装，未动并行主分支本地 hooks。
- 保存：Sol 真实 Windows 隔离 VS Code 十次 Ctrl+S 和延迟后显式保存与 CLI 一致，日志确认项目工具来源。
- 暂存与 PR：部分暂存、错误回滚、大小写通过。仅改 Node 助手及测试，保留现有 YAML 安全边界。ACMRT、lstat、去白名单、NUL、64 文件及字节分批、Node 调项目 CLI。含特殊路径与坏基线测试。仅 PR 本机模拟，未建真实 PR。
- 下游：911 份 Markdown、1849 个 Oxfmt 文件二次零差异。29 hooks、24 VS Code、10 Creator 通过。Astra 通过。保留 snippets、生成物与非 UTF8 旧审计文件。
- 远端：规划 [CI](https://github.com/ruan-cat/monorepo/actions/runs/50606455957)。[CI](https://github.com/ruan-cat/monorepo/actions/runs/50607711997)、[Registry](https://github.com/ruan-cat/monorepo/actions/runs/50607711990)、[Workflow Guard](https://github.com/ruan-cat/monorepo/actions/runs/50607712003)、[Docs Enhance Visual](https://github.com/ruan-cat/monorepo/actions/runs/50607712031) 全绿。未发版。
- 下一步：8.2 notes。原 16/19 迁移完成；收尾 5/16；本批 1/4；11comm-app、mall-nuxt、rm-monorepo 未检出；1.8 观察中；不归档。

## notes 8.2 回执

- 仓库 notes，2026-12-20，`dev`。基线 `07c3ac5`，配置 `351c9fb`，PR `3df8c9c`。
- 入口：rumdl、`lint-staged.config.js`、`simple-git-hooks.mjs`、既有 `.github/workflows/cloud-pr-prettier.yml` 实改。`.oxfmtrc` 仅核验。去掉冗余 `source.fixAll.oxc`（oxlint 关闭，真实用户未配置该动作），保留导入偏好。pre-commit 增加 `GIT_NOGLOB_PATHSPECS=1`，已重装。保护 `*.drawio.svg`。
- 保存：Sol 真实 Windows 隔离 VS Code 十次 Ctrl+S 和延迟后显式保存与 CLI 一致，日志确认项目工具来源。真实首页通过。
- 暂存与 PR：部分暂存、错误回滚、大小写通过。Draw.io 字节保护、脏方括号兄弟、PR 符号链接跳过、坏基线零写通过。仅 PR 本机模拟，未建真实 PR。大小写通过仅指匹配与 rumdl；隔离反证 `.MD` `.Md` `.MARKDOWN` Oxfmt 0.82.0 不处理，小写正常两阶段；跟踪文件无大写后缀，不新增专用规则。
- 下游：1043 跟踪文本隔离两轮零差异，无需 style。
- 远端：[Actions](https://github.com/ruan-cat/notes/actions/runs/50608944259) 成功。未建真实 PR。
- 下一步：8.3 resume。原 16/19 迁移完成；收尾 6/16；本批 2/4；11comm-app、mall-nuxt、rm-monorepo 未检出；1.8 观察中；不归档。

## resume 8.3 回执

- 仓库 resume，2026-12-20，`dev`。基线 `3d3f1a7`，配置 `141c599`，PR `b1b3456`。
- 入口：`.rumdl.toml` 移除正向 include，使用统一后缀排除。`.oxfmtrc.json` 去冗余二进制清单，保留 `dist` 等。`lint-staged.config.js` 阻止二进制含混合大小写，新增文本候选 TOML 与 JSONC。`simple-git-hooks` 前缀 `GIT_NOGLOB_PATHSPECS=1`、显式根配置串行及消息路径引号，已安装。既有 `.github/workflows/cloud-pr-prettier.yml` 核心与模板一致，按模板替换候选处理段。VS Code 已符合，只验收。
- 保存：Sol 真实 Windows 隔离 VS Code 十次 Ctrl+S 和延迟后显式保存与 CLI 一致，日志确认项目工具来源。编辑器仅在同路径合成内容夹具验证。
- 暂存与 PR：暂存部分、错误回滚、大小写通过。大小写通过仅指分组和 MD089。方括号、失败回滚、跳链接通过。仅 PR 本机模拟，未建真实 PR。
- 下游：本机 41 测试、typecheck、build HTML PDF DOCX PNG、构建后 format 通过。155 份受跟踪文档和媒体哈希不变。无 style。未部署。
- 远端：[Actions](https://github.com/ruan-cat/resume/actions/runs/50610067697) 成功。未建真实 PR。未部署。
- 下一步：8.4 12psi。原 16/19 迁移完成；收尾 7/16；本批 3/4；11comm-app、mall-nuxt、rm-monorepo 未检出；1.8 观察中；不归档。
- 二进制保护边界：暂存组主动过滤。PR 对普通文件调用 Oxfmt，由其跳过不支持的类型。六种合成二进制与 TOML 混合传入时，二进制字节均未变化。

## 12psi 8.4 回执

- 仓库 12psi，2026-12-20，`dev`。基线 `7324f99`，配置 `fff6b3c`，PR `dcc257e`。
- 入口：实改 `.rumdl.toml`、`lint-staged.config.mjs`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml`（替换候选和暂存步骤）。原 Oxfmt 保护、VS Code 与根命令仅核验。`GIT_NOGLOB_PATHSPECS=1` 钩子已装，仍未启用 commit-msg。
- 保存：Sol 真实 Windows 隔离 VS Code 十次 Ctrl+S 和延迟后显式保存与 CLI 一致，日志确认项目工具来源。真实 README。
- 暂存与 PR：暂存部分、错误回滚、大小写通过。大小写通过仅指分组和 MD089。符号链接和坏基线通过。合成 `lab.js` 在 CLI、Git 和 PR 三入口保留，同内容普通 JS 排版。仅 PR 本机模拟，未建真实 PR。
- 下游：219 文本两轮零差异，生产构建后再排版通过，`lab.js` 真实哈希不变。
- 远端：[Actions](https://github.com/ruan-cat/12psi/actions/runs/50611220298) 成功。未建真实 PR。
- 下一步：第 8 节四仓全部完成。原 16/19 迁移完成；收尾 8/16；本批 4/4；另外 8 仓未做统一性收尾；11comm-app、mall-nuxt、rm-monorepo 未检出；1.8 观察中；不归档。后续复用技能时注意：lint-staged 需 `GIT_NOGLOB_PATHSPECS=1`；分发模板已同步，前四仓需单独复核；Oxfmt 0.82.0 大写 MD 不处理，仅 rumdl。未正式发版。

## 钩子模板 8.5 回执

- [46252de4](https://github.com/ruan-cat/monorepo/commit/46252de4) 仅为 lint-staged 调用设置 `GIT_NOGLOB_PATHSPECS=1`，避免方括号文件名误匹配；PR 仍使用 NUL 清单和 Git 字面路径。全局设置未改动。
- 已复现旧行为并验证修复。暂存 `literal[1].md` 时，已跟踪的 `literal1.md` 保留未暂存改动；未跟踪的相似文件也没有进入索引。Git 钩子与格式化 30 项、VS Code 24 项、Creator 10 项测试均通过。
- [CI](https://github.com/ruan-cat/monorepo/actions/runs/50612127000) 和 [技能注册表](https://github.com/ruan-cat/monorepo/actions/runs/50612126937) 均通过。未发布插件，未全局安装。先前四仓的钩子未在本批重装。

## 10wms 9.1 回执

- 配置 `465940a`，PR 工作流 `fb9f2fd`，dev [Actions](https://github.com/ruan-cat/10wms/actions/runs/50629689295) 通过。根 format 和子包脚本未改。
- 普通 Markdown 在隔离 Windows VS Code 显式保存 10 次均与 CLI 一致。自动保存后再显式保存一致。扩展加载项目 rumdl 0.4.1 与 Oxfmt 0.82.0。
- 框架参考 examples 在编辑器、扫描、显式文件、钩子和 PR 模拟中均原样保留。隔离副本扫描 153 份 Markdown，连续两轮与 main、origin 的 Vite 生产构建后复跑均未改动仓库跟踪内容。
- 部分暂存、方括号路径与未暂存相似文件、错误回滚、大写 MD 的 MD089、Git 忽略扫描和无效基线已验证。PR 在本地模拟，未创建线上 PR。
- 根 Vitest 的侧栏测试 16 过 2 败，与迁移时的 localStorage 断言基线一致。未修改业务实现和测试。

## 09oa 9.2 回执

- 配置 `450848d`，PR 工作流 `153554b`，dev [Actions](https://github.com/ruan-cat/09oa/actions/runs/50630992487) 通过。根 format 和子包脚本未改。
- 5 类生成文件按 .gitignore 的文件名语义覆盖各层目录。扫描与显式路径 10 个样本均保留，手写 env.shim.d.ts 可格式化。隔离 VS Code 10 次显式保存和延迟后再显式均与 CLI 字节一致，日志指向项目 rumdl 0.4.1 和 Oxfmt 0.82.0。
- 两轮格式化及构建尝试后复跑无跟踪差异，150 个 Vue 模板编译通过。
- 部分暂存、方括号路径与未暂存相似文件、错误回滚、大写 MD 的 MD089、Git 忽略扫描和无效基线已验证。PR 在本地模拟，未创建线上 PR。
- 构建未通过。相同依赖下回退本次配置的隔离基线与候选均因 @ruan-cat/utils 4.26.0 引用浏览器外部模块的 sep 导出失败。Vitest 仍缺 vite-plugin-ts-alias，未启动。未改业务依赖。

## 08mes 9.3 回执

- 配置 `000ea7d`，PR 工作流 `561e896`，dev [Actions](https://github.com/ruan-cat/08mes/actions/runs/50631671624) 通过。根 format 和子包脚本未改。
- 隔离 VS Code 显式保存 10 次与延迟后再显式均与 CLI 字节一致，使用项目 rumdl 0.4.1 与 Oxfmt 0.82.0。提交消息路径含空格时实际钩子通过。
- 61 个 Vue 模板编译与 Vite 生产构建通过，连续两轮排版及构建后复跑无跟踪差异。
- 部分暂存、方括号路径与未暂存相似文件、错误回滚、大写 MD 的 MD089、Git 忽略扫描和无效基线已验证。PR 在本地模拟，未创建线上 PR。
- 保留 ESLint 显式修复，禁用其格式化入口。ESLint 9.39.5 对 App.vue 的 no-debugger 为 2、indent 为 0。本机未安装 VS Code ESLint 扩展，未实测编辑器中的 ESLint 修复。

## eams-component-lib 9.4 回执

- 配置 `fe75567`，PR 工作流 `00028be`，dev [Actions](https://github.com/ruan-cat/eams-component-lib/actions/runs/50633060153) 通过。根 format 和子包脚本未改。
- 隔离 VS Code 实测带表格的 Markdown，10 次显式保存与延迟后再显式均与 CLI 字节一致，闭合标记独立保留。项目 rumdl 0.4.1 与 Oxfmt 0.82.0。TOML 在暂存和 PR 模拟中可排版，混合提交保留锁文件内容。审核记录 `4670af6` 与配置 SHA-256 一致。
- 138 份 Markdown、409 个 Oxfmt 文件通过检查。两轮及构建后复跑无跟踪差异。用 @nuxtjs/mdc 0.22.2 比对 8b2f780 与复跑后 37 份内容，全部 2306 个标签节点的层级与图标一致，含 17 张带图标卡片。
- 部分暂存、方括号路径与未暂存相似文件、错误回滚、大写 MD 的 MD089、Git 忽略扫描和无效基线已验证。PR 在本地模拟，未创建线上 PR。
- 组件测试 292 项、Nuxt 测试 14 项通过。同盘 nuxt prepare、Volar、Sass、API 构建通过。组件 Vite 构建退出 0，仍有 cui-table.vue 第 4、10 行两条既有 TS2322 诊断。未做整站部署。

## SmallAliceWeb 10.1 回执

- 配置 `0f2f6cd`，PR 工作流 `ef74e6f`。dev [Actions](https://github.com/ruan-cat/SmallAliceWeb/actions/runs/50639070274) 通过。
- 隔离 VS Code 冷启动立即保存 README 连续 10 次偏离 CLI，等待后恢复。扩展就绪后 README 和 docs/CHANGELOG.md 各 12 个检查点一致，含延迟后显式保存。两工具来自项目依赖。未据此推断文件系统故障。
- 290 份 Markdown、633 个 Oxfmt 文件两轮无差异。RAG 核心 23 项、三个依赖包和独立 VitePress 构建通过。构建改写 docs/CHANGELOG.md，复跑格式化后跟踪差异为零。未运行外部 docx 生成。此次云端仅触发生产构建自检，没有触发三个 Cloudflare 部署。
- 实测部分暂存、相似脏文件、方括号路径、大写 MD 的 MD089 和错误回滚。PR 脚本仅本地模拟，坏基线、已暂存和候选改写均拦截，未创建线上 PR。

## gzpc-big-screen 10.2 回执

- 配置 `60ba77c`，PR 工作流 `235e16c`。dev [Actions](https://github.com/ruan-cat/gzpc-big-screen/actions/runs/50640622476) 通过。
- 根与 Draco README 注入 MD089 间距错误，隔离 VS Code 各 12 个检查点均与 CLI 一致。首轮空白编辑有一次瞬时 dirty，磁盘字节一致。扩展日志确认项目 Oxfmt 与 rumdl。Draco JS 及生成声明在显式路径夹具中保持哈希。
- 7 套测试共 273 项通过。依赖包、一期、二期、legacy 构建及二期 vue-tsc 通过。174 份 Markdown、609 个 Oxfmt 文件，两轮及构建后复跑无跟踪差异。未做浏览器视觉验收。
- 实测部分暂存、相似脏文件、方括号路径、大写 MD 的 MD089 和错误回滚。PR 脚本仅本地模拟，坏基线、已暂存和候选改写均拦截，未创建线上 PR。

## dfsw-assets-admin 10.3 回执

- 配置 `80491cf`，PR 工作流 `4eda1bd`。dev [Actions](https://github.com/ruan-cat/dfsw-assets-admin/actions/runs/50641503883) 通过。
- 隔离 VS Code 实测文档 README 和 code-snippet.md，各 12 个检查点与 CLI 字节一致，日志指向项目工具。VuePress 生成目录夹具和实际 impt.js 显式排版后哈希未变。
- 27 份 Markdown、1055 个 Oxfmt 文件两轮及构建后无跟踪差异。VuePress 和管理端生产构建退出成功。TypeDoc 仍报告 Asset.ts 未被引用及 Unable to find any entry points，见原迁移回执，不视为 TypeDoc 通过。
- 实测部分暂存、相似脏文件、方括号路径、大写 MD 的 MD089 和错误回滚。PR 脚本仅本地模拟，坏基线、已暂存和候选改写均拦截，未创建线上 PR。

## stars-list 10.4 回执

- 配置 `75b0cc7`，PR 工作流 `838fa25`。dev [Actions](https://github.com/ruan-cat/stars-list/actions/runs/50642696315) 通过。
- 隔离 VS Code 手写 README 共 12 个检查点与 CLI 一致。生成首页和主题哨兵各 12 次保持未格式化字节。扩展日志使用项目依赖。TODO 两份 JSON 和清单的显式排版夹具保持哈希。
- 52 份 Markdown、170 个 Oxfmt 文件连续两轮零差异。原版和候选均在隔离副本生成，并按 /stars-list/ 构建。213 份主题文件和首页逐字节一致，184 份跟踪快照差异也一致。构建后再格式化未增加差异，两份 TODO 数据及仓库清单未变化，schema、65 项脚本及 8 项组件测试通过。未扫描线上仓库或部署。
- 实测部分暂存、相似脏文件、方括号路径、大写 MD 的 MD089 和错误回滚。PR 脚本仅本地模拟，坏基线、已暂存和候选改写均拦截，未创建线上 PR。
