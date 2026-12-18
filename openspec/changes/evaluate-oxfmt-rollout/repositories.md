# 推广候选与逐仓记录

## 2026-12-15 的只读盘点

[仓库登记表](../../../ai-plugins/common-tools/skills/pr-ruancat-repo/references/target-repos.md) 是路径、启用状态和优先级的唯一来源。此表只记当日候选及配置文件名，不维护第二份本机地址。所有简称的所有者均为 `ruan-cat`。登记表的「启用」只表示纳入盘点。

登记 18 仓，含 1 个已试点的 monorepo，余下 **14 个可复核候选、3 个未检出**。common 是登记表外的另一个已完成试点。若未来说「全部」，先核对届时登记表的新增、停用、改名和实际路径，不自动扩到磁盘上的其他项目。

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

**建议顺序**：在实际获准的集合里按登记顺序，先单仓完成 notes，再处理 resume。其余按序每次 1 至 3 仓，先完成上一批验收。未检出、目录不符、钩子归属不明或并行占用时，记录阻塞并跳过，不擅自克隆或修改。遇到共性问题暂停扩批。用户指定子集时按子集与启用清单的交集处理，明确单独点名的例外另记。

## 2026-12-17 两仓复验

- **common**（dev）。从 `06a03150` 迁移到 `e38f1d3`，移除旧 Prettier 配置及三项直接开发依赖。一次保存、批量命令、暂存和既有 PR 使用同一套根规则。全量前工作区和索引干净。纯排版提交 `44e207b`，在 common 用 `git show --name-status 44e207b` 查看全部 225 项，其中 215 份 Markdown（全部 9 份提示词分卷）、7 份 JSON、2 份 HTML 和 1 份 Vue。回退存量时可以只撤回这笔提交。
- **monorepo**（dev）。从 `0d8041d1` 到 `b9971dbd`，补齐 prompt 语言配置和 pnpm 定向提升。已有 `prettier.enable: false`。保留 `tests/init-vscode/cli.test.mjs` 调用的 Prettier。未改写本仓存量和并行开发内容。
- **工具来源**。两仓离线冻结安装通过，未执行安装脚本。新开隔离窗口读取两个真实项目。VS Code 1.149.0、Oxc 1.64.2、rumdl 扩展 0.2.6。Oxfmt 0.82.0 来自各仓根 `node_modules/.bin/oxfmt`，rumdl 0.4.1 来自各仓根 `node_modules/@rumdl/cli-win32-x64/rumdl.exe`，两个二进制 SHA-256 相同。Prettier 扩展输出确认未注册格式化器。已有窗口需以重新加载后的日志为准。
- **保存**。隔离副本按 LF 构造 13 份样本，主动引入标题、空行与中英间距错误，调用 `workbench.action.files.save` 并逐次读盘。13 份通过，覆盖 prompt 和 markdown 语言模式、历史文档、报告及延迟自动保存后的显式保存。第五卷同路径合成长文首存 136 ms，10 次增量中位 19 ms，最慢 28 ms。首次测试一份临时 README 用了 CRLF，排版已生效，按 LF 精确匹配时失败。按仓库行尾重建输入后复验通过。
- **全量与提交**。预演与实际清单一致。6 处双空格硬换行调整为等效 Markdown 反斜杠。重复运行无新增差异。rumdl 检查 1,128 份 Markdown，Oxfmt 检查 1,473 份文件。编号、状态注释、JSON 解析值、HTML 脚本与文本、Vue 脚本及模板、链接、密钥、局部技能测试、差异检查通过。密钥扫描另提示历史文档已有一处本机路径。纯排版提交保留 pre-commit 和 commit-msg，隔离人格自动上传。未推送、未运行远端 PR、未做整站构建。
- **待追踪**。现场历史写入失败未在隔离样本复现。若再出现，按 [任务清单](tasks.md) 捕获文件系统证据，不据此排除整个文件类型。

## 2026-12-19 当前进度

登记 18 仓，另有表外 common。试点 2 仓已完成，14 仓待迁，3 仓未检出。本表只记仓库名和预检入口，不抄本机地址，不写私人简历细节。notes 与 resume 均在 `dev`，包管理器为 pnpm 12.4.1。本轮只做到 notes 与 resume。每仓先验配置并独立提交配置，干净基线后再做存量并单独 `style` 提交，推送 `dev` 且实际 Actions 跑通。notes 已有 `dev` push 的 `ci.yaml`。resume 现有工作流只有 `main` 的 `release.yaml` 和 PR 的 `cloud-pr-prettier.yml`，需新增只读 `format-check.yml`。下列任务均未开始，不提前勾选。其余 12 仓待后续决定。

| 序号 | 仓库                            | 状态             | 预检要点                                                                                                                                                                                                                                                         |
| ---: | ------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|    1 | notes                           | 待迁，下一仓     | `dev` `af1b108`，800 份 Markdown。根 `format` 仍为 Prettier。子包 `docs/ruan-cat-notes/package.json` 的 `format-index-md` 仍调用 Prettier。VitePress 首页为 `docs/ruan-cat-notes/docs/index.md`。已有 `dev` push 的 `ci.yaml`。工作区尚无 `publicHoistPattern`。 |
|    2 | resume                          | 待迁，notes 之后 | `dev` `d6c3d5c`，133 份 Markdown。下游入口为 `src/content/resume.md`、`index.html`、`scripts/generate-pdf.ts`、`scripts/generate-docx.ts`。忽略规则保护 PDF/DOCX 等二进制。现有 `.vscode/extensions.json`。无 `dev` push CI。工作区尚无 `publicHoistPattern`。   |
|    3 | monorepo                        | 已试点           | 只作对照，不重复迁移。                                                                                                                                                                                                                                           |
|    4 | 12psi                           | 待后续决定       | 根目录无 `.prettierignore`。暂存入口为 `lint-staged.config.mjs`。                                                                                                                                                                                                |
|    5 | 11comm-app                      | 未检出           | 暂缓。                                                                                                                                                                                                                                                           |
|    6 | 11comm                          | 待后续决定       | `.prettierignore` 仍忽略 `tsconfig*.json` 并以 `!**/*.json` 放行。先读 `lint-staged-review.md`。                                                                                                                                                                 |
|    7 | 10wms                           | 待后续决定       | `.prettierignore` 与 11comm 同类旧忽略路径。暂存入口为 `lint-staged.config.mjs`。                                                                                                                                                                                |
|    8 | 09oa                            | 待后续决定       | 有根 `.prettierignore`。暂存入口为 `lint-staged.config.mjs`。                                                                                                                                                                                                    |
|    9 | 08mes                           | 待后续决定       | 根目录无 `.prettierignore`。暂存入口为 `lint-staged.config.mjs`。                                                                                                                                                                                                |
|   10 | SmallAliceWeb                   | 待后续决定       | PR 工作流文件为 `.github/workflows/cloud-pr-prettier.yaml`。                                                                                                                                                                                                     |
|   11 | mall-nuxt                       | 未检出           | 暂缓。                                                                                                                                                                                                                                                           |
|   12 | learn-nitro-starter-with-vercel | 待后续决定       | 根目录无 `.prettierignore`。                                                                                                                                                                                                                                     |
|   13 | eams-component-lib              | 待后续决定       | 先读 `lint-staged-review.md`。                                                                                                                                                                                                                                   |
|   14 | gzpc-big-screen                 | 待后续决定       | 有根 `.prettierignore`。                                                                                                                                                                                                                                         |
|   15 | dfsw-assets-admin               | 待后续决定       | 根目录无 `.prettierignore`。暂存入口为 `lint-staged.config.mjs`。                                                                                                                                                                                                |
|   16 | stars-list                      | 待后续决定       | 根目录无 `.prettierignore`。                                                                                                                                                                                                                                     |
|   17 | hzx10                           | 待后续决定       | 根 `format` 为 `vp fmt --write`。根目录无 `.prettierignore`。                                                                                                                                                                                                    |
|   18 | rm-monorepo                     | 未检出           | 暂缓。                                                                                                                                                                                                                                                           |
|    — | common                          | 已试点，表外     | 不重复迁移。                                                                                                                                                                                                                                                     |

2026-12-15 盘点表保留为历史。当日把 SmallAliceWeb 的 PR 记为「未见」、把 stars-list 与 hzx10 的忽略记为「有」，以本节预检为准。

## 逐仓回执模板

开始记录某仓时各复制一份，不用某个仓库的通过结果替其他仓库打勾。允许记录「暂缓」「不适用及原因」「待验证」「已回退」。

- 仓库、日期、分支与基线 SHA、本轮动作、负责人及并行协调结果
- 现有工具与真实入口、受保护路径、定制钩子、保留的 Prettier 调用方、需更新的旧说明
- 配置提交、工具与扩展版本、冻结安装、保存实测、命令行对照、部分暂存、PR 结果或待验原因
- 是否已做存量、干净基线 SHA、变化文件数、保护文件哈希、语义与项目检查、再次检查、独立格式提交
- 远端与 CI 链接、临时 PR 和分支结局、现场清理及解除通知、回退提交、遗留问题和下一步
