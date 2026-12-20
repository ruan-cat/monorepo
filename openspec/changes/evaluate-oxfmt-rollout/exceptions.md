# 格式化差异及复核条件

本页用于判断哪些项目差异仍须保留。以 2026-12-20 的回执为证据日期，路径相对各目标仓根。实施顺序和验收见 [任务](tasks.md)，配置与 CI 的 SHA 见 [逐仓回执](repositories.md)，入口语义见 [设计](design.md)。各仓根命令为 `rumdl fmt --no-cache . && oxfmt --write .`，工具基线为 Oxfmt 0.82.0、rumdl 0.4.1。

## 何时复核

本页是有期限的工程记录。以各条所链接的提交和验证环境为有效边界。工作区、已安装钩子、扩展来源与 CI 结果只说明验收当时的状态，下一次操作前重新检查。没有触发变更时，最迟在下一轮统一性审计或本变更归档前逐条复核。归档后本页只作历史依据，仍生效的约束应在归档前移到对应仓的维护入口并互链。

复核人应在同一变更中更新对应条目及回执。发现旧记录与当前实现不符时以可复现结果为准，标明替代证据。移除差异时留下简短的移除理由和提交链接。

- **已验证**表示所引回执范围内通过。**迁移基线**表示只有原迁移证据。**待核**表示路径、原因或入口仍缺证。继续迁移前先对照当前 Git SHA、根配置、工具及消费者；任一变更触及保护契约、上游文件归属、解析器、锁版本、钩子或 CI 入口，旧证据即过期。证据无法映射到当前文件时也按过期处理。
- 过期后先标待核，暂停引用旧结论来扩大、删除或重建规则。在隔离副本复现旧风险，再做单变量对照。用同内容的普通手写文件作参与样本。按受影响入口验证显式保存、CLI 扫描和显式传路径、部分暂存、PR 模拟及下游生成或构建。记录哪些入口实测，PR 模拟的证据范围限本机。
- 删除保护前，先确认生成器、第三方同步或字节契约已退出，或现有共同规则覆盖同一范围。再验证去掉特例后的字节、语义和两次全量稳定性。变更业务门禁时重跑同等检查及失败样本。更新本条路径、理由、入口、状态、复核日期和回执 SHA；详细结果写入相应回执。
- 共性版本边界。Oxfmt 0.82.0 跳过 `.MD`、`.Md`、`.MARKDOWN`，大小写通过仅覆盖暂存分组和 MD089。升版或发现跟踪件时重跑大小写矩阵。方括号索引保护仅给 lint-staged 设置 `GIT_NOGLOB_PATHSPECS=1`，PR 使用 NUL 清单和 Git 字面路径。试点旧钩子安装状态待核，升级时用相似脏文件夹具复验。[8.5 回执](repositories.md#钩子模板-85-回执)

## 已验证的项目差异

### monorepo 与 common

- **monorepo**。根 `.rumdl.toml`、`.oxfmtrc.json` 保留 snippets、生成物、旧审计文档等精确保护，详见任务 8.1.1–8.1.2。包括 `docs/global-ai-instructions.md`、`docs/prompts/skill-router-mcp/stage2-design/current-state-audit.md` 的现存保护，非 UTF-8 旧审计文件须保持可读且字节稳定。模板扩展清单、技能注册表与生成脚本的逐项生成来源待核。Prettier 仍供 `tests/init-vscode/cli.test.mjs` 使用，删除前核对调用方。PR 走 `.github/workflows/cloud-pr-prettier.mjs` 的 Node 助手，替换前复验普通文件、符号链接、坏基线和字面暂存。普通 tsconfig 已恢复排版且解析值一致。[8.1 回执](repositories.md#monorepo-81-回执) · [两仓复验](repositories.md#2026-12-17-两仓复验)
- **common**。根配置收紧 Memorix 快照、镜像和链接报告保护，精确 glob 取配置提交 `ae98d9f`，各路径生产者待核。保存保留项目 ESLint `never` 和导入偏好。`simple-git-hooks.mjs` 与 `lint-staged.config.mjs` 保留密钥、Lychee、串行暂存及提交后人格同步。保留这些独立门禁，直至对应工作流正式替代并验证。两轮 1534 跟踪文本零差异，`.local` 受保护，普通 tsconfig 可参与。[7.2 回执](repositories.md#common-72-回执)

### 文档、二进制和第三方输入

- **notes**。根 Oxfmt 保护 `*.drawio.svg`，保留 Draw.io 文件字节。保存实测真实首页 `docs/ruan-cat-notes/docs/index.md`，暂存和 PR 模拟用保护样本。源图退役或导出机制改变时，用图文件哈希和 VitePress 首页消费验证。[8.2 回执](repositories.md#notes-82-回执)
- **resume**。根 Oxfmt 保留 `dist` 等，`lint-staged.config.js` 主动过滤混合大小写 PDF、DOCX 等二进制，保留 TOML、JSONC 文本；PR 由 Oxfmt 跳过不支持类型，六种合成二进制与 TOML 混合传入字节不变。编辑器、暂存和 PR 用同路径合成夹具。改范围前重验 HTML、PDF、DOCX、PNG 结构和跟踪媒体哈希，保留历史原件。[8.3 回执](repositories.md#resume-83-回执)
- **12psi**。根 Oxfmt 保留第三方 `lab.js`，CLI、Git 和 PR 模拟均保护，同内容的普通 JS 可排版，真实文件哈希和生产构建复验通过。替换或移除第三方输入后才复议。现有 `simple-git-hooks.mjs` 未启用 commit-msg，复用模板时继续按实际钩子入口核对。[8.4 回执](repositories.md#12psi-84-回执)
- **10wms**。`.rumdl.toml` 等保留框架参考 examples 与 `main/public/wasm/capture.worker.js` 的原样保护，其中 `examples/**` 由两工具排除，worker 由 Oxfmt 保护。见迁移配置 `1f33b2b`。参考 Markdown 经保存、扫描、显式文件、钩子及 PR 模拟，worker Git 对象未变。保护退出以参考来源或 worker 分发契约退出为条件，并复验 main、origin 两套 Vite 构建。各子包格式命令保留实际作用范围。[迁移回执](repositories.md#10wms-回执) · [9.1 回执](repositories.md#10wms-91-回执)

### 生成边界与业务检查

- **11comm**。根配置保护第三方 `examples/gitee-example-app/` 参考内容、`apps/app/src/uni_modules/`、分发 `capture.worker.js`、`apps/api/drizzle/` 快照及 OpenAPI 配置实际输出 `src/service`。路径归属变化须回读生成器并比对输出哈希。`lint-staged.config.js` 保留 App Oxlint→ESLint→Oxfmt、JSON 只 ESLint 和 `apps/app/src/utils/systemInfo.ts` 只排版，微信/非微信转译已验证。动态命令 `--` 保护前导短横路径，替换前重验该样本及 App CI。子包命令按各自范围。[迁移回执](repositories.md#11comm-回执) · [7.4 回执](repositories.md#11comm-74-回执)
- **09oa**。`.oxfmtrc.json` 的五类生成文件按 `.gitignore` 文件名语义覆盖根及嵌套层级，确切名称取 `450848d`；十个扫描/显式路径样本受保护，手写 `env.shim.d.ts` 参与。`components-*.ts` 也可能覆盖同名手写文件，出现此类文件或升级生成插件时先重查输出名，重跑上述正反样本与 Vue 模板编译。[9.2 回执](repositories.md#09oa-92-回执)
- **08mes**。`.vscode/settings.json` 保留 ESLint 显式修复并关闭其格式化入口，以保留业务诊断且避免与 Oxfmt 争用。ESLint 9.39.5 对 `App.vue` 的生效配置为 `no-debugger: 2`（错误级别）、`indent: 0`（关闭）。VS Code ESLint 扩展内修复待核。更改此分工时复验实际扩展日志、显式保存、61 个 Vue 模板和 Vite 构建。锁内 utils 4.11.0 属依赖基线。[9.3 回执](repositories.md#08mes-93-回执) · [迁移回执](repositories.md#08mes-回执)
- **eams-component-lib**。仓库 `AGENTS.md` 要求保留 `lint-staged.config.js` 的精细过滤。动态分组排除锁文件，覆盖 TOML、JSONC 和代码片段。改动后重算配置文件 SHA-256，更新 `lint-staged-review.md`，重测混合暂存、语法错误回滚与相似后缀。只有约束改变且共同配置通过同组用例后才合并。Nuxt MDC 内容参与排版。表格紧邻 `::` 时以空行隔开，保持标记独立并防止被归入表格；保留空行直至解析器和格式化器组合通过同一最小夹具。更改时复验保存、CLI、暂存、PR 模拟以及 37 份 MDC 中 2306 个标签节点层级与图标。[9.4 回执](repositories.md#eams-component-lib-94-回执) · [迁移回执](repositories.md#eams-component-lib-回执)
- **learn-nitro-starter-with-vercel**。Lychee 链接门禁和 `lychee.toml` 编辑器折叠沿用，`simple-git-hooks.mjs` 保留链接检查。改门禁前验证同等链接检查、真实暂存和 Vercel/Cloudflare 两套 Nitro 预设构建。回执未确认额外项目级豁免。[7.3 回执](repositories.md#learn-nitro-starter-with-vercel-73-回执)
- **hzx10**。根 Oxfmt、rumdl 保护生成的 `public/slides/**`。工作区 `oxc.path.oxfmt` 指向 `./node_modules/oxfmt/bin/oxfmt`，保留项目来源。`lint-staged.config.js` 与 `vite.config.mjs` 承接 Vite+ lint、`vp check --fix --no-fmt` 和原生 `vp staged`。只有生成路径、代理行为或门禁替代经验证才缩减，重验两种暂存入口、16 页文案/HTML/图片路径、45 测试及构建。[7.5 回执](repositories.md#hzx10-75-回执) · [迁移回执](repositories.md#hzx10-回执)

## 第三批差异与验证依据

第 10 节 PR 工作流先排除非普通文件，再检查索引和剩余候选。无候选即退出。此检查防止安装时产生的已有改动被夹带提交，不检测安装时已消失或变为符号链接的路径。将来调整候选来源、安装顺序或暂存逻辑时，重测脏索引、被改写候选、相似路径和空集合。

- **SmallAliceWeb**。`drill-docx/**` 是独立仓，`docs/docx/**` 是转换输出，两者由根 Oxfmt、rumdl 和 PR 显式保护。Oxfmt 和 PR 还排除锁文件、`patches/**`，目前仅有两份 .patch，新增 Markdown 须复核 rumdl。RAG 定时任务没有专属排除。`scripts/build-doc-in-vercel/cleaners.ts` 仍用 Prettier API 做转换，不参与编辑器保存。独立仓合并、生成目录改手写或转换器退役时重验普通与生成样本、依赖包及文档站构建和转换等价，再移除相应保护。 [10.1 回执](repositories.md#smallaliceweb-101-回执)
- **gzpc-big-screen**。根 `.oxfmtrc.json` 用 `apps/gzpc-phase2-three/public/draco/**/*.js` 保护第三方运行时，README 仍参与。另有 `**/*.min.js`、`**/*.min.css` 两项历史保护，235e16c 未跟踪命中文件，首次引入时先判定来源，再决定保留或收紧。`legacy/src/auto-imports.d.ts` 由构建再生。仅在停止上游同步或生成、证明可安全格式化后缩小保护，复验显式路径与构建后重排。Windows 上 `vp` 曾出现首存换行差异，`.vscode/settings.json` 的 `oxc.path.oxfmt` 直指 `./node_modules/oxfmt/bin/oxfmt`。升级 Vite+ 或扩展后，移除覆盖做对照，默认入口与 CLI 同源且首存、延迟后显式均一致才撤销。 [10.2 回执](repositories.md#gzpc-big-screen-102-回执)
- **dfsw-assets-admin**。根两工具共同保护 `packages/docs/src/.vuepress/` 下 `.temp/`、`.cache/`、`dist/`。Oxfmt 另保护 `packages/main/auto-imports.d.ts`、`public/js` 下列明的分发脚本、示例 jQuery 和 `src/**/officecontrol/` 下的 NTKO 与 Web Office SDK（路径相对 `packages/main/`，具体清单见 `.oxfmtrc.json`）。`packages/main/vcsb.config.js` 指向 `src/asset-admin/snippets`，其中 `impt.js` 与 `.vscode/asset-admin-js.code-snippets` 的 impt 正文相同。未验证生成命令。仅在生成链或第三方替换后，核对片段展开、分发内容和 VuePress、管理端构建后重排，再删除对应保护。原仓未启用 commit-msg，勿为统一格式化擅增门禁。 [10.3 回执](repositories.md#dfsw-assets-admin-103-回执)
- **stars-list**。首页源是根 `README.md`。`docs/.vitepress/config.ts` 在生成开关开启时生成 `docs/index.md` 和 `docs/topics/*.md`，根 Oxfmt、rumdl 同时保护这些输出。实际规则 `docs/topics/**` 覆盖全部子目录和类型，宽于当前生成范围。首次加入手写文件或新子目录时，须先重新界定范围。Oxfmt 另保护 `artifacts/github-todos/ruan-cat.json`、`docs/public/artifacts/github-todos/ruan-cat.json` 与 `scripts/get-todo/repositories.json`，由 TODO 扫描和清单刷新维护，入口为 `scripts/get-todo/cli.ts`。生成开关、来源或 schema 变动时先查归属，在隔离副本启用 `GENERATE_DERIVED_DOCS=true` 比对主题文件、首页、JSON、schema 与站点构建。若部分文件改手写，就缩小对应保护，验证显式保存和 PR。 [10.4 回执](repositories.md#stars-list-104-回执)

## 下游故障记录

- 10wms 原 TS1363 已独立修复，Vitest 仍有两项 localStorage 断言失败。08mes 重复导出已独立修复。两者的已修问题不形成排除规则。[10wms](repositories.md#10wms-回执) · [10wms 9.1](repositories.md#10wms-91-回执) · [08mes](repositories.md#08mes-回执)
- 09oa 的 Vite 基线与候选同报 utils 4.26.0 的 `sep` 导出错误，Vitest 缺 `vite-plugin-ts-alias`。SmallAliceWeb 两套 Vitest 缺 `HtmlEntityDecoder`；历史日志损坏 UTF-8 已独立修复。变更依赖后用同依赖隔离对照重验。[09oa 9.2](repositories.md#09oa-92-回执) · [SmallAliceWeb](repositories.md#smallaliceweb-回执)
- eams-component-lib 的 `cui-table.vue` 两条 TS2322 与 dfsw-assets-admin 的 TypeDoc 入口诊断均有既有证据。hzx10 旧 pnpm overrides 警告和传递旧版 Oxfmt 属环境记录。这些诊断不作为文件排除条件。[eams 9.4](repositories.md#eams-component-lib-94-回执) · [dfsw-assets-admin](repositories.md#dfsw-assets-admin-回执) · [hzx10](repositories.md#hzx10-回执)
