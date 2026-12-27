# 跨仓格式化迁移操作指南

## Context

[交接页](handoff.md) 记录了已完成的验证和当前进度。按 [候选表](repositories.md) 执行，先看 [验收规格](specs/repository-formatting-rollout/spec.md)。人工保存优先。完整迁移含存量。上批做到 notes、resume、12psi、11comm 与 10wms；09oa、08mes、SmallAliceWeb 已交付。learn-nitro-starter-with-vercel 已交付。eams-component-lib 已交付。gzpc-big-screen 已交付。dfsw-assets-admin 已交付。stars-list 已交付。hzx10 已交付。每仓先验配置并独立提交配置，干净基线后再做存量并单独 `style` 提交，推送 `dev` 且实际 Actions 跑通。最近完成的批次为 dfsw-assets-admin、stars-list、hzx10。SmallAliceWeb 远端证据见回执。learn-nitro-starter-with-vercel 远端证据见回执。eams-component-lib 远端证据见回执。gzpc-big-screen 远端证据见回执。dfsw-assets-admin 远端证据见回执。stars-list 远端证据见回执。hzx10 远端证据见回执。本地已检出的仓库全部完成。11comm-app、mall-nuxt、rm-monorepo 尚未检出。第 7 节统一性收尾试点的顺序为技能与测试、common、learn-nitro-starter-with-vercel、11comm、hzx10。第 8 节统一性收尾第一批的顺序为 monorepo、notes、resume、12psi。验证规则延用第 7 节，不重复规格。monorepo 保存推广计划。OpenSpec 的本仓写入范围不能自动扩到其他 Git 根。

## Goals / Non-Goals

- 目标是用户显式保存一次就能得到与暂存和批量命令一致的结果，并能从提交历史独立撤回存量改写。
- 不在观察期创建分支、安装、推送或修改候选仓。不新建统一迁移脚本，不假设所有项目共用一个钩子管理器，不以格式化为由删除业务检查、覆盖全局编辑器设置或批量归档项目。
- 迁移完成后在工作区显式设置 `prettier.enable = false`。没有其他调用方时移除旧依赖与配置，仍需支持旧工具的测试或生成器独立保留。回退依据为迁移前的 Git 提交。

## Decisions

### 1. 先确定边界和基线

1. 在新会话核对 [登记表](../../../../ai-plugins/common-tools/skills/pr-ruancat-repo/references/target-repos.md) 和当前范围。区分迁移配置、存量全量改写、提交与推送、真实测试 PR、合并或发布。已明确的事项不重复询问。没定的事项单独留待决定。
2. 在每个目标根先核对本仓指令、目录、Git 根、远端身份、分支、HEAD、上游差异、暂存及未跟踪文件。只记脱敏仓库名。查根与子包清单、包管理器、锁文件、格式化脚本、保存配置、钩子和工作流实际调用。检查 `git config --get core.hooksPath` 和 `git rev-parse --git-path hooks`，区分分发模板、真实子包和动态 lint-staged 规则。
3. 首次写入前，在隔离副本用目标仓原方案保存实际首页或主文档、普通 Markdown、SKILL.md 和一份代表性源码的脱敏副本，保留输出作回退对照。记录首存、十次增量的中位与最慢耗时，并复测延迟自动保存后再按 Ctrl+S。长文可选，不要求提示词文件。提示词文件按普通 Markdown 对待，不单列语言；仓库实际打开文件时使用的语言模式按同等标准验收。临时副本放系统临时目录的任务专属子目录，独立安装，禁止联接共享 node_modules。结束核对归属、清理并复查，不在盘根散放文件。
4. 首次写入前还要做真实下游断言。notes 在隔离副本运行首页生成，并确认 VitePress 站点能消费该首页。resume 在隔离副本核对 HTML 结构、PDF 与 DOCX 的结构和语义，不只确认脚本能跑。12psi 在隔离副本核对 Vue 生产构建与受影响 SFC 编译。11comm 在隔离副本核对 Vue / TS 排版、App 的 oxlint 与 ESLint 再 Oxfmt，并保护 worker、Drizzle 快照和 OpenAPI 生成代码。10wms 在隔离副本核对 Vite 主项目与旧项目生产构建，并保护框架参考 Markdown 与 `main/public/wasm/capture.worker.js`。09oa 在隔离副本核对 Vue 模板编译与结构；原锁冻结安装和迁移后若 Vite 构建或 Vitest 仍为基线故障，只记录故障，不记构建或单测通过。08mes 在隔离副本核对 Vue 模板编译与 Vite 生产构建；锁文件保留 `@ruan-cat/utils@4.11.0`。SmallAliceWeb 在隔离副本核对 VitePress 站（不含外部 docx 生成流程）与三个依赖包构建，并保护独立 `drill-docx/`、补丁、技能锁和 RAG 定时工作流；转换生成器独立保留 Prettier API。基线原锁独立安装和本轮若 ai-vue、ai-vitepress-plugins 两套 Vitest 仍因 `entities/decode` 缺 `HtmlEntityDecoder` 无法启动，只记录故障，不记单测通过。`dev` 推送会触发文档站、API、ai-vue-doc 三个 Cloudflare Worker 线上部署。SmallAliceWeb 已完成该推送与部署，证据见回执。learn-nitro-starter-with-vercel 在隔离副本核对 Nitro 两套 `vercel` 和 `cloudflare_module` 本地构建，并保留 lychee；未主动部署。eams-component-lib 在隔离副本核对 MDC 内容层级、组件测试与构建；原有 Nuxt MDC 整目录排除已撤销。表格紧贴 `::` 被排成表格行时先补空行闭合再回归。`a785002` 同依赖隔离构建若仍复现 `cui-table.vue` 两条 TS2322，只记录基线，不记类型检查通过。未做整站部署。gzpc-big-screen 在隔离副本核对中文文案、可视化数据和分期构建；保护第三方 Draco JS 与实际生成的 `legacy/src/auto-imports.d.ts`，Draco README 参与。Windows Vite+ 若自动选择 `vp`，即使同报 0.82.0 也要核对首次保存与 CLI 末尾换行；工作区指定 `oxc.path.oxfmt` 为项目 `./node_modules/oxfmt/bin/oxfmt` 后复测。未做浏览器视觉验收。dfsw-assets-admin 在隔离副本核对脚本加载、模板及管理端和文档构建；保护已证实分发 JS、`impt.js` 模板、生成目录。3 份完全 `//` 注释的 `SingleImage*.vue` 加 Vue 注释外框，保留原文。维护根 `format` 字面统一为 `rumdl fmt --no-cache . && oxfmt --write .`，子包和专项命令保留作用范围。TypeDoc `Asset.ts` 未被引用 / Unable to find any entry points 诊断也存在于原 CI 49777528679，不宣称 TypeDoc 成功。隔离构建无新增源文件漂移。stars-list 在隔离副本核对派生文档、TODO 清单和 VitePress 构建；生成文件 `docs/topics/*.md`、`docs/index.md`、两份 TODO JSON 及仓库清单按真实生成证据保护，未手改。隔离副本显式打开 `GENERATE_DERIVED_DOCS=true`，按 `/stars-list/` 页面构建成功。原源码与排版后运行各自生成链，topics 目录 213 份 Markdown 逐字节一致（184 个跟踪快照与生成后不同，基线同样变化），两份 TODO 原始/运行时哈希一致。未主动部署、抓取或写 `main`。hzx10 在隔离副本核对 Vite+ 入口、16 页文案与生成图片及构建；`vp fmt` 从 0.48.0 到 0.82.0，锁里仍有传递旧版。VS Code 明确 `./node_modules/oxfmt/bin/oxfmt` 实测 0.82.0，无代理。保留 Vite+ lint 及测试构建，用 `vp check --no-fmt`。原生 `vp staged` 与 Git 钩子共用互斥规则。`parseSlideMarkdown` 16 张文案、HTML 与图片路径哈希不变。保留已有 `pnpm.overrides` 被 pnpm 12 忽略的 Vite/Vitest 旧配置警告，未改无关版本。未部署。公开记录只写路径和结构结论，不写私人简历细节。
5. 按 [任务清单](tasks.md) 的实际路径执行。notes、resume、12psi、11comm、10wms、09oa、08mes、SmallAliceWeb、learn-nitro-starter-with-vercel、eams-component-lib、gzpc-big-screen、dfsw-assets-admin、stars-list 与 hzx10 已展开。SmallAliceWeb 已推送 `dev` 并完成远端验收。learn-nitro-starter-with-vercel 已推送 `dev` 并完成远端验收。eams-component-lib 已推送 `dev` 并完成远端验收。gzpc-big-screen 已推送 `dev` 并完成远端验收。dfsw-assets-admin 已推送 `dev` 并完成远端验收。stars-list 已推送 `dev` 并完成远端验收。hzx10 已推送 `dev` 并完成远端验收。本地已检出的仓库全部完成。11comm-app、mall-nuxt、rm-monorepo 尚未检出。先验配置并独立提交配置，干净基线后再做存量，避免将大批换行与依赖调整混在同一提交。

### 2. 逐文件接入

以 [init-prettier-git-hooks 的 Oxfmt 路线](../../../../ai-plugins/common-tools/skills/init-prettier-git-hooks/references/oxfmt.md) 和 [init-vscode 的保存规则](../../../../ai-plugins/common-tools/skills/init-vscode/reference/workspace.md) 为入口。先读目标值，再定点合并。试点版本用于复现，禁止为了追最新关闭依赖安全策略。

| 目标文件                                               | 新建或修改方式                                                                                                                                                                                                                                                                                                                         | 应验证的结果                                                                                                                            |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `package.json`                                         | 保留原脚本的额外行为。pnpm workspace 根可用 `pnpm add -Dw -E oxfmt@0.82.0 rumdl@0.4.1`，单包去掉 `-w`。其他管理器用其本地等价操作。标准 `format` 为 `rumdl fmt --no-cache . && oxfmt --write .`                                                                                                                                        | 声明、锁文件、运行版本及平台二进制匹配。两款工具均声明为根开发依赖                                                                      |
| `pnpm-lock.yaml` 或实际锁文件                          | 使用对应包管理器生成，检查无关升级，锁文件加入排除                                                                                                                                                                                                                                                                                     | `pnpm install --frozen-lockfile` 可复现。先确认 prepare 不会覆盖自定义钩子                                                              |
| `.oxfmtrc.json`                                        | 新建或合并已有有效配置，参考 [模板](../../../../ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/oxfmtrc.json)。沿用原缩进、宽度、引号与 LF 约定，核对末尾换行，启用 package.json 排序，对 Markdown 关闭内嵌语言排版。已证实生成物和第三方按适用类型保留。普通手写文件包括 tsconfig 原则上解除；有证据冲突则保留并记录 | 围栏和元数据保留，JSONC 注释不丢，检查 .editorconfig 是否导致全仓换行漂移                                                               |
| `.rumdl.toml`                                          | 参考 [模板](../../../../ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/rumdl.toml.example)，仅启用 MD089，启用 `force-exclude = true`。删除会盖掉 Git 文件规则的正向 `include`。用单条共享 glob 排除 mdx、mdown、mkd、mkdn、mdwn、rmd、qmd，并验证大小写。已有独立检查规则时先解决职责冲突                           | `.gitignore` 负责扫描。提示词、报告和历史卷都要能排版。已证实生成物按 Markdown 类型保留                                                 |
| `.prettierignore`、`prettier.config.*`                 | 复核必要的例外及 overrides，检查 JS/TS 插件、生成器和测试引用。移除无调用方的旧配置，记录回退提交                                                                                                                                                                                                                                      | 记录保留、替换和未覆盖类型，原有真实调用方仍可运行                                                                                      |
| `.vscode/settings.json`                                | 按 JSONC 局部合并，保留注释及用户定制。按下节设置保存，并在 package.json 现有折叠列表追加两个新配置                                                                                                                                                                                                                                    | 查用户层分语言覆盖、扩展启用和实际版本。保留已有 lychee.toml 折叠                                                                       |
| `.vscode/extensions.json`                              | 推荐 `oxc.oxc-vscode`、`rvben.rumdl`，核对遗留推荐的真实用途                                                                                                                                                                                                                                                                           | 不擅自全局安装、启停或卸载扩展                                                                                                          |
| `lint-staged.config.js` 或现有等价入口                 | 合并 [互斥任务模板](../../../../ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/lint-staged.oxfmt.mjs)。Markdown `.md` / `.markdown` 大小写一致，顺序执行 rumdl 与 Oxfmt，其他文件只跑 Oxfmt，保留按类型的既有检查                                                                                                    | 只接收 lint-staged 传入的路径，禁止追加点号。中文空格路径、部分暂存和模板误识别均要测                                                   |
| `simple-git-hooks.mjs` 或实际钩子                      | 仅必要时改。`pre-commit` 显式 `--config ./lint-staged.config.<实际后缀> --concurrent false`。`commit-msg` 参数加引号。保留密钥、链接、commitlint、人格同步和防覆盖逻辑。安装前查现有管理器与主工作区权限                                                                                                                               | 不把 monorepo 的显式根配置强加给真正有多级配置的项目                                                                                    |
| `.github/workflows/cloud-pr-prettier.yml` 或实际工作流 | 已有 PR 格式化时原地换成独立 Oxfmt 模板的普通文件候选，由 `oxfmt --no-error-on-unmatched-pattern` 判断支持。缺失时先确认需要，不为迁移默认增加有写权限的工作流。旧 Prettier 分支保留                                                                                                                                                   | 跳过链接与非普通文件。NUL、坏基线早失败、同仓权限、精确暂存、安全写回不退化。普通 CI 不做全仓写回                                       |
| `.github/workflows/format-check.yml`                   | 缺少 `dev` push 检查时新增该文件。仅监听 `dev` push，做只读最小格式验证                                                                                                                                                                                                                                                                | 不写回、不上传、不部署。notes 已有 `ci.yaml`；11comm 已有 `ci.yaml` 与 `app-ci.yml`；resume、12psi、10wms、09oa 与 08mes 已新增只读检查 |
| `README.md`、`AGENTS.md` 和其他活动入口                | 查旧命令、旧插件、旧性能结论及其推导规则。只在实测后按文件更新，保留历史报告、旧编号和归档                                                                                                                                                                                                                                             | 说明与真实命令一致，链接、锚点、索引和编号有效                                                                                          |

### 3. 保存、提交与云端

- **先保证 Ctrl+S。** 对所有人工维护的 Markdown 使用根 `.oxfmtrc.json` 和 `.rumdl.toml`，包括高频提示词、历史卷和报告。禁止专为编辑器另建配置。批量改动多就拆出纯排版提交。仅为构建产物、机器维护文件、不可解析输入或确有字节契约的文件记录具体例外。
- **使用同一工具来源。** 检查根开发依赖、锁文件、实际 CLI 和扩展日志中的路径与版本。使用 rumdl 的 pnpm 12 项目在 `pnpm-workspace.yaml` 的 `publicHoistPattern` 显式列出 `"@rumdl/cli-*"`，保留现有规则。即使已有全量提升也要写明意图。Oxfmt 通过自己的包加载原生绑定，无需提升 `@oxfmt/binding-*`。不得写死机器路径。重载后仍回退到扩展内置版本的仓库不能判为通过。
- 保留全局 `files.autoSave`。工作区设 `prettier.enable = false`、`editor.formatOnSave = true`、`editor.formatOnSaveMode = file`、`oxc.enable.oxfmt = true`、`oxc.enable.oxlint = false`。按仓库实际使用的语言模式分别核对 `editor.defaultFormatter = oxc.oxc-vscode`。Markdown 与提示词文件走同一 Markdown 模式，不单列 prompt 语言。若仓库实际打开文件时使用了 skill 或其他模式，按实际模式同等验收。无关语言不接管。遵循两仓不新增 ESLint 的选择，现有项目强制检查按原约定保留。
- 目标工作区设 `rumdl.enable = true`、`rumdl.lint.run = onSave`、`rumdl.fixOnSave = false`，在 `editor.codeActionsOnSave` 合并 `source.fixAll.rumdl = explicit`。先验证继承，再统一该目标。避免重复修复。保留必要业务 lint 与用户导入偏好。沿用用户层默认关闭的决定，勿改其他项目，不改全局。
- 暂存先执行 `rumdl fmt --no-cache`，再用 `oxfmt --write --no-error-on-unmatched-pattern`。钩子显式指向根 `lint-staged.config` 实际后缀，并加 `--concurrent false`。参考 [monorepo 暂存配置](../../../../lint-staged.config.js) 及 [真实钩子](../../../../simple-git-hooks.mjs)。common 的密钥扫描、Lychee、暂存格式化、提交后人格同步是该仓特例。11comm 保留 App oxlint 与 ESLint。hzx10 保留 Vite+ lint。
- 参考 [PR 工作流](../../../../.github/workflows/cloud-pr-prettier.yml) 和 [路径处理脚本](../../../../.github/workflows/cloud-pr-prettier.mjs)。仅同仓草稿转待审或手动指定 PR，拒绝 fork，跳过机器人自身提交。检出 head 后冻结安装。按 base...head 的实际文件名安全传参，跳过删除、符号链接和排除项。只暂存精确路径，`git diff --cached --check` 通过且有差异才写回 head，禁止整仓暂存。

### 统一性收尾试点

第 7 节只做收尾，不重做已交付存量。根 `format` 字面量与 oxfmt 0.82.0、rumdl 0.4.1 不改。只动根文件，子包原样。先改 `ai-plugins/common-tools/skills/init-prettier-git-hooks/`、`ai-plugins/common-tools/skills/init-vscode/` 和 `tests/`，再串行 common、learn-nitro-starter-with-vercel、11comm、hzx10。每仓推送 `dev`、确认实际 Actions 并回填 [逐仓回执](repositories.md) 后，才进入下一仓。配置变化若带出存量差异，仍按独立 `style` 提交；零差异不建空提交。不归档，不发版。1.8 仍为观察项。未检出 3 仓保持暂缓。

### 统一性收尾第一批

第 8 节只做第一批收尾，验证规则延用第 7 节，不重复规格。顺序严格为 monorepo、notes、resume、12psi。根 `format` 字面量与版本不改。只动根文件。所有仓库解除 rumdl 正向 `include` 并统一额外后缀保护；钩子显式根配置、`--concurrent false` 与 `commit-msg` 引号；PR 统一普通文件候选。保留业务门禁。不加新 CI。不改全局。monorepo 保留 `.github/workflows/cloud-pr-prettier.mjs` 与 `.github/workflows/cloud-pr-prettier.yml` 特有实现，复核 tsconfig 与历史保护。notes、resume 的暂存配置为 `lint-staged.config.js`，12psi 为 `lint-staged.config.mjs`。其他仓先用 `.github/workflows/cloud-pr-prettier.y*ml` 核实实际文件名，再按精确路径修改。notes 去掉冗余 `source.fixAll.oxc`。resume 继续保护二进制并约束暂存。12psi 保留 `lab.js`。每仓推送 `dev`、确认实际 Actions 并回填回执后，再提交并推送 monorepo `dev` 且实际 CI 通过，才进入下一仓。不更新版本，不归档。

## Migration Plan

### 4. 切换前后验收

1. 首次写入前，在隔离副本保存时主动引入连续空行、标题多空格和混排错误，检查 Oxc (Fmt) 与 rumdl 日志、实际二进制及落盘内容。零诊断不能代替排版证明。对照链接、裸网址、状态注释、表格、行内代码和围栏。优先测实际首页或主文档，长文可选。再测普通 Markdown、SKILL.md、JSONC、项目主语言和受保护文件。提示词文件按普通 Markdown 同等验收，不强制单独样本。notes 还要断言首页生成及站点消费。resume 还要断言 HTML、PDF、DOCX 的结构与语义。
2. 在系统临时目录的独立副本比较真实保存、CLI、批量与暂存结果。两次执行应稳定。记录首存、十次增量保存的中位与最慢耗时，并复测延迟自动保存后再按 Ctrl+S。长文仓可按实际篇幅加测，确认实际修复。按目标仓资源限制决定执行位置，禁止在 common 本机做整站构建或多线程压测。
3. 用隔离 Git 仓测试中文空格路径、部分暂存、旧检查失败阻断、重复执行和未参与文件。现有 post-commit 有远端副作用时用无副作用样本，不触发真实同步。
4. 未做云端验证时只做本地模拟，明确标为云端待验。按最终推送的 SHA 核对 `dev` 触发的全部工作流。仅在另获测试 PR 授权时使用独立临时分支和合成样本，先草稿后待审，验证机器人只改预期文件。记录工作流、SHA 与差异，清理测试 PR 和临时分支，不将测试样本合入业务分支。普通业务 PR 单独处理。
5. 配置验收通过后，独立提交配置并记录配置基线。只有工具输出和保护边界验证通过，且工作区重新干净，才做存量。

### 5. 单仓全量格式化

本轮完整迁移包含存量。必须先独立提交配置，再在干净基线和独占写入窗口内处理该仓存量。需通知其他会话时协调归属方提交各自产物并确认暂停写入。未确认独占窗口则只做隔离验证。

```powershell
git rev-parse --show-toplevel HEAD
git status --short --branch --untracked-files=all
git diff --cached --name-status
git diff --name-status
```

确认分支和 SHA 正确，除分支行外其余输出均为空。检查子模块、嵌套 Git 根、被忽略但仍可能被工具扫描的目录，核对排除与保护样本哈希。先运行只读的格式检查估算影响。以下是采用标准脚本的 pnpm 仓示例，逐条判断结果，任何写入异常先停。

```powershell
pnpm exec rumdl check --no-cache .
pnpm exec oxfmt --check .
```

预检报告存量差异时先审阅路径。遇到解析失败、越界或版本问题先修复。再次核实干净基线与 HEAD，在仓库根执行一次 `pnpm run format`，随后核查。

```powershell
git status --short --untracked-files=all
git diff --stat
git diff --name-status
git diff --check
pnpm exec rumdl check --no-cache .
pnpm exec oxfmt --check .
```

- 无差异则记零变更，不创建空提交。有差异按文档、源码、配置分组，确认无意外新增、删除、重命名、锁文件改写、内容丢失及越界写入。抽查 Markdown 链接、锚点、编号、示例和表格。JS/TS 比较忽略位置的语法结构，JSON/YAML 比较解析值，复核注释与实际渲染。
- 运行该仓原有相关测试、类型、链接和构建检查，遵守运行位置限制。notes 复验首页生成与站点消费。resume 复验 HTML、PDF、DOCX 的结构与语义。12psi 复验 Vue 生产构建与受影响 SFC 编译。11comm 复验 Vue / TS 排版、App 检查链，并核对 worker、Drizzle 快照与 OpenAPI 生成代码未被改写。10wms 复验 Vite 主项目与旧项目隔离生产构建，并核对框架参考 Markdown 与 `main/public/wasm/capture.worker.js` 未被改写。09oa 复验 Vue 模板编译与结构；原锁冻结安装和迁移后若 Vite 构建或 Vitest 仍为基线故障，只记录故障，不记构建或单测通过。08mes 复验 Vue 模板编译与 Vite 生产构建，并核对锁文件保留 `@ruan-cat/utils@4.11.0`。SmallAliceWeb 复验隔离 VitePress 站（不含外部 docx 生成流程）与三个依赖包构建，并核对独立 `drill-docx/`、补丁、技能锁和 RAG 定时工作流未被改写；转换生成器独立保留 Prettier API。基线原锁独立安装和本轮若 ai-vue、ai-vitepress-plugins 两套 Vitest 仍因 `entities/decode` 缺 `HtmlEntityDecoder` 无法启动，只记录故障，不记单测通过。learn-nitro-starter-with-vercel 复验隔离 Nitro 两套 `vercel` 和 `cloudflare_module` 本地构建，并核对 lychee 未被改写；未主动部署。eams-component-lib 复验 MDC 内容层级、组件测试、Volar、Sass 与 API 构建；`cui-table.vue` 两条 TS2322 若在 `a785002` 同依赖隔离构建复现，只记录基线，不记类型检查通过；未做整站部署。gzpc-big-screen 复验中文文案、可视化数据、分期构建与 `format` → `build:legacy` → `format` 哈希；核对第三方 Draco JS 与实际生成的 `legacy/src/auto-imports.d.ts` 未被改写，Draco README 参与；未做浏览器视觉验收。dfsw-assets-admin 复验脚本加载、模板、隔离构建无新增源文件漂移，并核对已证实分发 JS、`impt.js` 模板、生成目录未被改写；TypeDoc 诊断若与原 CI 49777528679 相同，只记录基线，不宣称 TypeDoc 成功。stars-list 复验派生文档、TODO 清单和 VitePress 构建；核对生成文件 `docs/topics/*.md`、`docs/index.md`、两份 TODO JSON 及仓库清单按真实生成证据保护、未手改；隔离副本显式打开 `GENERATE_DERIVED_DOCS=true` 后按 `/stars-list/` 页面构建成功；原源码与排版后各自生成链的 topics 目录 213 份 Markdown 逐字节一致，两份 TODO 原始/运行时哈希一致；schema 校验、65 脚本测试和 8 组件测试通过；未主动部署、抓取或写 `main`。hzx10 复验 Vite+ 入口、16 页文案与生成图片及构建；核对 `pnpm run check`、45 测试、生产构建和构建后格式化均通过；`parseSlideMarkdown` 16 张文案、HTML 与图片路径哈希不变，16 WebP + 16 JPEG；保留 Vite+ lint 及测试构建，用 `vp check --no-fmt`；未部署；保留已有 `pnpm.overrides` 被 pnpm 12 忽略的 Vite/Vitest 旧配置警告，未改无关版本。用副本重复执行确认没有新增差异。发现语义变化、并发写入或不稳定输出，停在该仓保留现场。
- 配置已单独提交后，再把该批全部已审核路径的空格、换行、缩进、表格等差异合成一个 `style` 提交。按提交 SHA 核对逐文件清单、索引和工作区，填写 [逐仓回执](repositories.md#逐仓回执模板)。随后推送 `dev`，确认实际 Actions 跑通。

## Risks / Trade-offs

- **新旧间距不同**。允许间距和换行变化，复核语义、编号、链接、代码与元数据。不能用整类排除绕开验收。
- **局部失败**。记录失败命令、脱敏输出、最后成功的提交和文件范围。区分工具切换与存量问题，能保留配置时只撤回经核实的纯格式提交。需完整回退时按依赖逆序撤回本仓专属改动，恢复旧入口、插件、锁文件和对应文档，复测保存、CLI、暂存及已有 PR 路径。禁止覆盖他人修改、硬重置或强推。
- **大批量噪声**。单仓完成再扩批。历史资料按原用途保留，局部旧规则失效才同步更新，禁止为清零检索命中改写归档。
