# 新会话入口 · 高频 Markdown 保存与统一推广

**2026-12-28 已归档。** 用户反馈后续使用正常，保存错误未再复现，无法提供更多复现信息，同意结束 [任务 1.8](tasks.md) 的观察并归档。以下为历史交接记录。

**2026-12-20 · 迁移 16/19，统一性收尾 16/16。** 先读 [差异及失效条件](exceptions.md)，再核对 [任务清单](tasks.md)、[逐仓回执](repositories.md) 和 [验收摘要](#统一性收尾验收摘要)。

- 第 10 节第三批已完成 SmallAliceWeb、gzpc-big-screen、dfsw-assets-admin、stars-list。本机已检出的 16 仓均已完成统一性收尾。旧试点的钩子安装状态仍须另行复核。
- monorepo、notes、resume 和 12psi 已在 lint-staged 入口局部设置 `GIT_NOGLOB_PATHSPECS=1`。模板已同步至 `dev`，未发版。前四个试点的已安装钩子仍需分别核对。
- 大写 Markdown 后缀已进入 MD089 分组，Oxfmt 0.82.0 跳过这些后缀。不要将分组命中当成两阶段都已执行。
- 11comm-app、mall-nuxt、rm-monorepo 尚未检出。

**SmallAliceWeb 交付边界**　`dev` 推送已触发三个现有 Cloudflare Worker 上传与部署。四个站点实际 GET 200，仅基本可达性。证据见回执。`main` 未动，非 `main` 发版。

**learn-nitro-starter-with-vercel 交付边界**　隔离 Nitro 两套 `vercel` 和 `cloudflare_module` 构建通过。未主动部署。`dev` 推送及对应 Actions 通过。证据见回执。

**eams-component-lib 交付边界**　MDC 表格闭合已修复并回归。Vue 组件库 Vite 构建退出 0，但 `cui-table.vue` 两条 TS2322 为 `a785002` 基线。未做整站部署。`dev` 推送及对应 Actions 通过。证据见回执。

**gzpc-big-screen 交付边界**　保护第三方 Draco JS 与实际生成的 `legacy/src/auto-imports.d.ts`。Windows Vite+ 自动选择 `vp` 时首次保存与 CLI 末尾换行有差异，工作区指定 `oxc.path.oxfmt` 为 `./node_modules/oxfmt/bin/oxfmt` 后复测通过。未做浏览器视觉验收。`dev` 推送及对应 Actions 通过。证据见回执。

**dfsw-assets-admin 交付边界**　保护已证实分发 JS、`impt.js` 模板、生成目录。3 份完全 `//` 注释的 `SingleImage*.vue` 加 Vue 注释外框，保留原文。TypeDoc `Asset.ts` 未被引用 / Unable to find any entry points 诊断也存在于原 CI 49777528679，不宣称 TypeDoc 成功。隔离构建无新增源文件漂移。`dev` 推送及对应 Actions 通过，验证冻结安装、VuePress 文档和管理端 `build:prod`。证据见回执。

**stars-list 交付边界**　生成文件 `docs/topics/*.md`、`docs/index.md`、两份 TODO JSON 及仓库清单按真实生成证据保护，未手改。隔离副本显式打开 `GENERATE_DERIVED_DOCS=true`，按 `/stars-list/` 页面构建成功。原源码与排版后运行各自生成链，topics 目录 213 份 Markdown 逐字节一致（184 个跟踪快照与生成后不同，基线同样变化），两份 TODO 原始/运行时哈希一致。未主动部署、抓取或写 `main`。`main` 在此期间由 github-actions[bot] 独立更新为 `4b9e6ae`。`dev` 推送及对应 Actions 通过。证据见回执。

**hzx10 交付边界**　从干净 `main` `774ab8b` 新建 `dev`，`main` 未动。`vp fmt` 从 0.48.0 到 0.82.0，锁里仍有传递旧版。VS Code 明确 `./node_modules/oxfmt/bin/oxfmt` 实测 0.82.0，无代理。保留 Vite+ lint 及测试构建，用 `vp check --no-fmt`。原生 `vp staged` 与 Git 钩子共用互斥规则，分别通过混合暂存。`pnpm run check`、45 测试、生产构建和构建后格式化均通过。`parseSlideMarkdown` 16 张文案、HTML 与图片路径哈希不变，16 WebP + 16 JPEG。未部署。保留已有 `pnpm.overrides` 被 pnpm 12 忽略的 Vite/Vitest 旧配置警告，未改无关版本。`dev` 推送及对应 Actions 通过。证据见回执。

## 整体进度与决策

当前哪些工作已经结束，下一步从哪一仓开始？

```mermaid
flowchart TD
    subgraph pilots["已完成 · 两仓试点"]
        mono["monorepo 试点通过"] --> tools["初始化技能支持两种方案"]
        tools --> common["common 长文和 PR 验收通过"]
    end
    common --> current(["两仓统一来源 · common 存量已排版"])
    current --> notes["notes 已验证配置和隔离样本"]
    notes --> notesCfg["notes 已独立提交配置"]
    notesCfg --> notesStyle["从干净基线全量排版并单独提交 style"]
    notesStyle --> notesCi["notes 已推送 dev，已有 CI 通过"]
    notesCi --> resume["resume 已验证配置和隔离样本"]
    resume --> resumeCfg["resume 已独立提交配置"]
    resumeCfg --> resumeStyle["从干净基线全量排版并单独提交 style"]
    resumeStyle --> resumeCi["resume 已推送 dev，format-check 通过"]
    resumeCi --> psi["12psi 已从 main 建立 dev 并完成迁移"]
    psi --> psiCfg["12psi 已独立提交配置"]
    psiCfg --> psiStyle["从干净基线全量排版并单独提交 style"]
    psiStyle --> psiCi["12psi 已推送 dev，format-check 通过"]
    psiCi --> comm["11comm 已从 ac79de8 完成迁移"]
    comm --> commCfg["11comm 已独立提交配置"]
    commCfg --> commStyle["从干净基线全量排版并单独提交 style"]
    commStyle --> commCi["11comm 已推送 dev，Turbo 与 App CI 通过"]
    commCi --> wms["10wms 已从 0a8e5ed 完成迁移"]
    wms --> wmsCfg["10wms 已独立提交配置"]
    wmsCfg --> wmsStyle["从干净基线全量排版并单独提交 style"]
    wmsStyle --> wmsCi["10wms 已推送 dev，只读 CI 通过"]
    wmsCi --> oa["09oa 已从 main 建立 dev 并完成迁移"]
    oa --> oaCfg["09oa 已独立提交配置"]
    oaCfg --> oaStyle["从干净基线全量排版并单独提交 style"]
    oaStyle --> oaCi["09oa 已推送 dev，format-check 通过"]
    oaCi --> mes["08mes 已从 main 建立 dev 并完成迁移"]
    mes --> mesCfg["08mes 已独立提交配置"]
    mesCfg --> mesStyle["从干净基线全量排版并单独提交 style"]
    mesStyle --> mesCi["08mes 已推送 dev，format-check 通过"]
    mesCi --> saw["SmallAliceWeb 已从 1f25ac6 完成迁移"]
    saw --> sawFix["先 0323bad 修复历史更新日志 UTF-8"]
    sawFix --> sawCfg["SmallAliceWeb 已独立提交配置"]
    sawCfg --> sawStyle["从干净基线全量排版并单独提交 style"]
    sawStyle --> sawCi["SmallAliceWeb 已推送 dev，四个 Actions 通过"]
    sawCi --> nitro["learn-nitro-starter-with-vercel 已从 67c2ecb 完成迁移"]
    nitro --> nitroCfg["learn-nitro-starter-with-vercel 已独立提交配置"]
    nitroCfg --> nitroStyle["从干净基线全量排版并单独提交 style"]
    nitroStyle --> nitroCi["learn-nitro-starter-with-vercel 已推送 dev，对应 Actions 通过"]
    nitroCi --> eams["eams-component-lib 已从 main a785002 新建 dev 并完成迁移"]
    eams --> eamsCfg["eams-component-lib 已独立提交配置"]
    eamsCfg --> eamsFix["修复 MDC 表格闭合并回归"]
    eamsFix --> eamsStyle["从干净基线全量排版并单独提交 style"]
    eamsStyle --> eamsCi["eams-component-lib 已推送 dev，对应 Actions 通过"]
    eamsCi --> gzpc["gzpc-big-screen 已从 dee9141 完成迁移"]
    gzpc --> gzpcCfg["gzpc-big-screen 已独立提交配置"]
    gzpcCfg --> gzpcStyle["从干净基线全量排版并单独提交 style"]
    gzpcStyle --> gzpcCi["gzpc-big-screen 已推送 dev，对应 Actions 通过"]
    gzpcCi --> dfsw["dfsw-assets-admin 已从 fe67b10 完成迁移"]
    dfsw --> dfswCfg["dfsw-assets-admin 已独立提交配置"]
    dfswCfg --> dfswFix["旧样例 SingleImage 注释外框修复"]
    dfswFix --> dfswStyle["从干净基线全量排版并单独提交 style"]
    dfswStyle --> stars["stars-list 已从 2a2076d 完成迁移"]
    stars --> starsCfg["stars-list 已独立提交配置"]
    starsCfg --> starsStyle["从干净基线全量排版并单独提交 style"]
    starsStyle --> hzx["hzx10 已从干净 main 774ab8b 新建 dev 并完成迁移"]
    hzx --> hzxCfg["hzx10 已独立提交配置"]
    hzxCfg --> hzxStyle["从干净基线全量排版并单独提交 style"]
    hzxStyle --> stop(["已推送 dev · 对应 Actions 通过"])
    stop --> nextCand["本地待迁 0 · 仅剩未检出三仓"]
    nextCand --> unify["第 7 节统一性收尾试点 · 7.1–7.5 已验收"]
    unify --> skillPilot["7.1 技能与 tests"]
    skillPilot --> commonUnify["7.2 common 已验收"]
    commonUnify --> nitroUnify["7.3 learn-nitro-starter-with-vercel 已验收"]
    nitroUnify --> commUnify["7.4 11comm 已验收"]
    commUnify --> hzxUnify["7.5 hzx10 已验收"]
    hzxUnify --> batch8["第 8 节统一性收尾第一批 · 本批 4/4，收尾 8/16"]
    batch8 --> monoUnify["8.1 monorepo 已验收"]
    monoUnify --> notesUnify["8.2 notes 已验收"]
    notesUnify --> resumeUnify["8.3 resume 已验收"]
    resumeUnify --> psiUnify["8.4 12psi 已验收"]
    psiUnify --> batch8done["第 8 节四仓全部完成"]
    batch8done --> batch9["第 9 节第二批 · 4/4，收尾 12/16"]
    batch9 --> batch10["第 10 节第三批 · 4/4，收尾 16/16"]
    style stop stroke:#059669,stroke-width:4px
    style unify stroke:#d97706,stroke-width:4px
    style batch8 stroke:#059669,stroke-width:4px
    style batch8done stroke:#059669,stroke-width:4px
```

按 [候选仓库](repositories.md) 和 [任务清单](tasks.md) 查阅。notes、resume、12psi、11comm、10wms、09oa、08mes、SmallAliceWeb、learn-nitro-starter-with-vercel、eams-component-lib、gzpc-big-screen、dfsw-assets-admin、stars-list 与 hzx10 均已先验配置并独立提交配置，干净基线后再做存量并单独 `style` 提交，推送 `dev` 且实际 Actions 跑通。notes 与 11comm 复用已有 `dev` CI；resume、12psi、10wms、09oa 与 08mes 新增只读格式检查。SmallAliceWeb 远端证据见回执。learn-nitro-starter-with-vercel 远端证据见回执。eams-component-lib 远端证据见回执。gzpc-big-screen 远端证据见回执。dfsw-assets-admin 远端证据见回执。stars-list 远端证据见回执。hzx10 远端证据见回执。未检出仓库保持暂缓。最近完成的批次为 dfsw-assets-admin、stars-list、hzx10。本地已检出的仓库全部完成。11comm-app、mall-nuxt、rm-monorepo 尚未检出。

## 已经完成什么

| 仓库                                     | 可核验证据                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 仍需区分的工作                                                                                                                                                                                                                                                        |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ruan-cat/monorepo                        | [第一次 PR 试验 #164](https://github.com/ruan-cat/monorepo/pull/164) 的 17 份样本中 13 份改写、4 份保持不变，已关闭。两款初始化技能的双路线随 16.1.0 发布，见 [430db6fd](https://github.com/ruan-cat/monorepo/commit/430db6fd)。干净基线 `da6e6adf` 后完成 33 文件的非 Markdown 历史差异清理至 [b247c1b9](https://github.com/ruan-cat/monorepo/commit/b247c1b9)，本次核实该提交已在远端跟踪的 dev 和 main 历史中。两技能已在 `dev` 提交 `f6dc9162` 与 `51aff099`，[CI](https://github.com/ruan-cat/monorepo/actions/runs/50584151979) 与 [Registry](https://github.com/ruan-cat/monorepo/actions/runs/50584151941) 通过，未正式发版 | 不重复发布、开旧测试 PR 或重新跑全量。后来的临时文件规范属于独立维护事项。历史发布基线仍为 16.1.0                                                                                                                                                                     |
| ruan-cat/common                          | [验收记录](https://github.com/ruan-cat/common/blob/fd53aae9e1c7967c245c769c12ac48c215f5c45a/openspec/changes/migrate-common-formatting/verification.md) 及本仓库本地的 `openspec/changes/migrate-common-formatting/`。配置、工作流、分卷与验收提交依次为 `657b5c8`、`6f2b271`、`5ed85c7`、`fd53aae`，已推 dev。[测试 PR #21](https://github.com/ruan-cat/common/pull/21) 修改 10 份、保留 4 份，[自动写回](https://github.com/ruan-cat/common/actions/runs/49550155266) 和 [视觉测试](https://github.com/ruan-cat/common/actions/runs/49549841334) 通过，已关闭未合并，分支已删                                                     | 旧试点记录。12 月 17 日已完成存量排版，见上方复验记录。                                                                                                                                                                                                               |
| ruan-cat/notes                           | 基线 `af1b108` → 配置 `c3be4f8` → CI `4ed5f0e` → 干净基线 `e61fffb` → `style` `1863cfa`（223：210 Markdown、7 JSON、1 JSONC、4 Vue、1 mjs）→ 根钩子 `7e84f7e` → 限定 `/todoctor/` 并恢复 800/800 的 `f2d97d4`。两次 CI 均过，最终 [Actions](https://github.com/ruan-cat/notes/actions/runs/50417541116)。首页与长文保存、隔离 `do-index-md` 与 VitePress 消费、CI 构建通过。详见 [notes 回执](repositories.md#notes-回执)。                                                                                                                                                                                                         | 13 处旧锚点变化无仓内静态引用；外部深链未验。回退未实操。                                                                                                                                                                                                             |
| ruan-cat/resume                          | 基线 `d6c3d5c` → 配置 `7f40980` → CI `11e9929` → 干净基线 `3588f3d` → `style` `b47eaed`（34：33 Markdown + 1 TOML）→ `3d3f1a7` 对齐仓内 `pnpm/action-setup@v5`。`dev` 新增只读验证，两次均过，最终 [Actions](https://github.com/ruan-cat/resume/actions/runs/50419816402)。133/133。HTML、PDF、DOCX、PNG、typecheck 与 41 项测试通过。详见 [resume 回执](repositories.md#resume-回执)。                                                                                                                                                                                                                                             | 回退顺序为先独立撤回 `style`，配置另回退；未实操。                                                                                                                                                                                                                    |
| ruan-cat/12psi                           | 原本无 `dev`。`main` `5e074f1` → 配置 `a75d75e` → 工作流 `7b42d4d` → 说明 `5ca02d7` → `style` `7324f99`（158：125 Vue、17 CSS、15 JS、1 HTML）。`main` 未动。`dev` 新增只读验证通过，[Actions](https://github.com/ruan-cat/12psi/actions/runs/50430054631)。详见 [12psi 回执](repositories.md#12psi-回执)。                                                                                                                                                                                                                                                                                                                         | 8 个模板 19 处空元素闭合已规范；LAB.js 未改。本机 PR 模拟不是云端 PR。无发布。回退未实操。                                                                                                                                                                            |
| ruan-cat/11comm                          | 基线 `ac79de8` → 配置 `11db985` → PR 工作流 `63f6332` → 说明 `7f895ac` → `style` `880ce7a7`（497：180 Vue、185 TS、116 Markdown、其余 16）。远端 `dev` 一致，工作区干净。实际 CI 全绿，[Turbo](https://github.com/ruan-cat/11comm/actions/runs/50433770426)、[App](https://github.com/ruan-cat/11comm/actions/runs/50433770524)。详见 [11comm 回执](repositories.md#11comm-回执)。                                                                                                                                                                                                                                                  | 隔离跟踪 Markdown 872 中 860 份参与；Vue2 对照 8 与 `uni_modules` 4 保持原样。worker、Drizzle 快照、OpenAPI 生成代码保护。本机 PR 模拟不是云端 PR。回退未实操。                                                                                                       |
| ruan-cat/10wms                           | 基线 `0a8e5ed` → 修正 TS1363 `8131ccf` → 配置 `1f33b2b` → PR 与只读 CI `a3d5e7f` → 说明 `70d70e8` → `style` `e392bb1`（61：39 Markdown、8 Vue、7 JSON、3 snippets、3 TS、1 CSS）。远端 `dev` 一致，工作区干净。只读 CI 成功，[Actions](https://github.com/ruan-cat/10wms/actions/runs/50435986901)。详见 [10wms 回执](repositories.md#10wms-回执)。                                                                                                                                                                                                                                                                                 | 163 份 Markdown 排除框架参考 10，153 份参与。217 项 CRLF 归一后未混入。capture.worker.js 未变。侧栏单测原有 2 败非回归。本机 PR 模拟不是云端 PR。回退未实操。                                                                                                         |
| ruan-cat/09oa                            | 原本无 `dev`。`main` `4c41ae3` → 配置 `2db8607` → PR 与只读 CI `8ebab15` → 说明 `c315a9f` → `style` `563c699`（14：7 Vue、4 JSON、1 Markdown、1 JS、1 CSS）。`main` 未动。远端 `dev` 一致，工作区干净。仅 `dev` 格式化通过，[Actions](https://github.com/ruan-cat/09oa/actions/runs/50512205781)。详见 [09oa 回执](repositories.md#09oa-回执)。                                                                                                                                                                                                                                                                                     | 4/4 Markdown。150 个 Vue 模板前后均编译成功、结构一致。Vite 构建与 Vitest 在原锁冻结安装和迁移后均为基线故障，未记通过。本机 PR 模拟不是云端 PR。回退未实操。                                                                                                         |
| ruan-cat/08mes                           | 原本无 `dev`。`main` `99cb725` → 修复 `42801ff` → 配置 `21d083e` → PR 与只读 CI `ababbbcd` → 说明 `2bbaaeb` → `style` `15b9bdf`（13：11 Vue、1 JSON、1 CSS）。`main` 未动。远端 `dev` 一致，工作区干净。`dev` 格式化通过，[Actions](https://github.com/ruan-cat/08mes/actions/runs/50513665710)。详见 [08mes 回执](repositories.md#08mes-回执)。                                                                                                                                                                                                                                                                                    | 2/2 Markdown。61 个 Vue 模板编译通过。原版和排版版 Vite 生产构建均通过，已有大分块警告。锁保留 `@ruan-cat/utils@4.11.0`。本机 PR 模拟不是云端 PR。回退未实操。                                                                                                        |
| ruan-cat/SmallAliceWeb                   | 基线 `1f25ac6` → 修复 UTF-8 `0323bad` → 配置 `fe7ceaa` → PR `ffd18ed` → 说明 `e17a364` → `style` `07c7d41`（121：76 Markdown、29 TS、8 JSON、4 Vue、2 mts、1 HTML、1 JS）。远端 `dev` `07c7d41`，本地同步干净。详见 [SmallAliceWeb 回执](repositories.md#smallaliceweb-回执)。                                                                                                                                                                                                                                                                                                                                                      | 本次推送触发的 4 条工作流全部通过，三个 Worker 已部署。两套 Vitest 基线故障未记通过。本机 PR 模拟不是云端 PR。回退未实操。                                                                                                                                            |
| ruan-cat/learn-nitro-starter-with-vercel | 基线 `67c2ecb` 与 `main` 一致 → 配置 `93582d1` → CI `275fba0` → 说明 `afabd6d` → `style` `2b78334`（5 项）。21 份 Markdown，58 个 Oxfmt 文件。`dev` 推送及对应 Actions 通过，[Actions](https://github.com/ruan-cat/learn-nitro-starter-with-vercel/actions/runs/50577580833)。详见 [learn-nitro-starter-with-vercel 回执](repositories.md#learn-nitro-starter-with-vercel-回执)。                                                                                                                                                                                                                                                   | 保留 lychee。隔离 Nitro 两套 `vercel` 和 `cloudflare_module` 构建通过。未主动部署。本机 PR 模拟不是云端 PR。回退未实操。                                                                                                                                              |
| ruan-cat/eams-component-lib              | 从 `main` `a785002` 新建 `dev`，`main` 未变 → 配置 `2b78c16` → CI `48b5311` → 文档 `9477c52` → 修复和回归 `9dc9bcb` → `style` `8b2f780`（20 项）。`format:check` 138 份 Markdown、409 个 Oxfmt 文件。`dev` 推送及对应 Actions 通过，[Actions](https://github.com/ruan-cat/eams-component-lib/actions/runs/50579454155)。详见 [eams-component-lib 回执](repositories.md#eams-component-lib-回执)。                                                                                                                                                                                                                                   | MDC 表格闭合修复后层级不一致为 0。单 worker 组件 292、Nuxt 14 测试通过。Volar、Sass、API 构建通过。Vite 构建退出 0，但 `cui-table.vue` 两条 TS2322 为基线。未做整站部署。本机 PR 模拟不是云端 PR。回退未实操。                                                        |
| ruan-cat/gzpc-big-screen                 | 基线 `dee9141`，`main` 未动 → 配置 `5bf9215` → CI `ee77db5` → 生成文件保护 `3418ad3` → `style` `b0c08ec`（129 项）。174 份 Markdown，609 个 Oxfmt 文件。`dev` 推送及对应 Actions 通过，[Actions](https://github.com/ruan-cat/gzpc-big-screen/actions/runs/50581472223)。详见 [gzpc-big-screen 回执](repositories.md#gzpc-big-screen-回执)。                                                                                                                                                                                                                                                                                         | 保护第三方 Draco JS 与 `legacy/src/auto-imports.d.ts`。Draco README 参与。串行 7 套 273 测试通过。依赖包、一期、二期、legacy 构建及二期 vue-tsc 通过。未做浏览器视觉验收。本机 PR 模拟不是云端 PR。回退未实操。                                                       |
| ruan-cat/dfsw-assets-admin               | 基线 `fe67b10` → 配置 `9819a0d` → CI `491d1ec` → 旧样例修复 `4e38e43` → `style` `2db6275`（883 个文件）。27 份 Markdown，1055 个 Oxfmt 文件。`dev` 推送及对应 Actions 通过，[Actions](https://github.com/ruan-cat/dfsw-assets-admin/actions/runs/50584840110)，验证冻结安装、VuePress 文档和管理端 `build:prod`。详见 [dfsw-assets-admin 回执](repositories.md#dfsw-assets-admin-回执)。                                                                                                                                                                                                                                            | 保护已证实分发 JS、`impt.js` 模板、生成目录。3 份完全 `//` 注释的 `SingleImage*.vue` 加 Vue 注释外框，保留原文。隔离构建无新增源文件漂移。TypeDoc 诊断也存在于原 CI 49777528679，不宣称 TypeDoc 成功。本机 PR 模拟不是云端 PR。回退未实操。                           |
| ruan-cat/stars-list                      | 基线 `2a2076d` → 配置 `7e9b922` → CI `fa1be3b` → 说明 `db9d85b` → `style` `df87166`（10 文件）。52 份 Markdown，170 个 Oxfmt 文件。`dev` 推送及对应 Actions 通过，[Actions](https://github.com/ruan-cat/stars-list/actions/runs/50586237683)。详见 [stars-list 回执](repositories.md#stars-list-回执)。                                                                                                                                                                                                                                                                                                                             | 生成文件 `docs/topics/*.md`、`docs/index.md`、两份 TODO JSON 及仓库清单按真实生成证据保护，未手改。`GENERATE_DERIVED_DOCS=true` 时 `/stars-list/` 页面构建成功。topics 213 份 Markdown 逐字节一致。未主动部署、抓取或写 `main`。本机 PR 模拟不是云端 PR。回退未实操。 |
| ruan-cat/hzx10                           | 从干净 `main` `774ab8b` 新建 `dev`，`main` 未动 → 配置 `1696b96` → CI `0a388a2` → 说明 `1869764` → `style` `45aeffa`（9 项）。19 份 Markdown，65 个 Oxfmt 文件。`dev` 推送及对应 Actions 通过，[Actions](https://github.com/ruan-cat/hzx10/actions/runs/50587654944)。详见 [hzx10 回执](repositories.md#hzx10-回执)。                                                                                                                                                                                                                                                                                                               | `vp fmt` 从 0.48.0 到 0.82.0，锁里仍有传递旧版。VS Code 明确项目 oxfmt 0.82.0。`pnpm run check`、45 测试、生产构建和构建后格式化均通过。16 张文案与图片路径哈希不变。未部署。本机 PR 模拟不是云端 PR。回退未实操。                                                    |

共同基线为 Oxfmt 0.82.0 排版，rumdl 0.4.1 只启用 MD089。pnpm 12.4.1 冻结安装通过。根显式开发依赖和平台包提升。隔离 VS Code 日志指向项目来源。保存、暂存、本机 PR 模拟与独立 `style` 的共同方法见 [当前矩阵](repositories.md#2026-12-20-当前进度)。当前本机 16/16 交付 = 试点 2 + 正式 14。已逐一核对 16 仓当时远端 `dev` SHA 与根 `package.json`：16/16 `scripts.format` 严格相同 `rumdl fmt --no-cache . && oxfmt --write .`，16/16 `devDependencies` oxfmt 0.82.0、rumdl 0.4.1。仅统一根，子包及专项命令按各自范围，11comm、10wms 子包历史差异保留。12psi、09oa 与 08mes 原本无 `dev`，从 `main` 建立 `dev`，`main` 未动；无发布。11comm 复用已有 Turbo 与 App CI。10wms、09oa 与 08mes 新增只读 `dev` CI。SmallAliceWeb 已推送 `dev`，`main` 未动。learn-nitro-starter-with-vercel 已推送 `dev`，未主动部署。eams-component-lib 从 `main` `a785002` 新建 `dev`，`main` 未变，未做整站部署。gzpc-big-screen 基线 `dee9141`，`main` 未动，未做浏览器视觉验收。dfsw-assets-admin 基线 `fe67b10`，不宣称 TypeDoc 成功。stars-list 基线 `2a2076d`，未主动部署、抓取或写 `main`。`main` 在此期间由 github-actions[bot] 独立更新为 `4b9e6ae`。hzx10 从干净 `main` `774ab8b` 新建 `dev`，`main` 未动，未部署。本机 PR 模拟不是云端 PR。两技能已在本仓 `dev` 提交，未正式发版，历史发布基线未改。

以下是首次试点的历史数据。common 的 VS Code 1.149.0 隔离实测共 88 次长文保存。3,000 行增量中位数从 718.6 ms 降到 36.65 ms，10,000 行从 2528.95 ms 降到 85.6 ms。5,000 行曾有一次 324.8 ms 波动。实测支撑 common 取消千行硬限制，不能据此修改其他仓库的分卷约定。

notes 保存耗时：首页首存 / 十次中位 / 最慢为 72 / 26.5 / 43 ms，长文为 56 / 27.5 / 44 ms。resume 保存为 61 / 23 / 30 ms。12psi `README.md` 保存为 46 / 28 / 62 ms。11comm `README.md` 保存为 51 / 32 / 37 ms。10wms 长文 LF 保存为 46 / 34 / 38 ms。09oa 保存为 35 / 26.5 / 47 ms。08mes 保存为 31 / 32.5 / 45 ms。SmallAliceWeb 保存为 39 / 22 / 29 ms。learn-nitro-starter-with-vercel 十次中位 / 最慢 57.0 / 73.1 ms。eams-component-lib 中位 / 最慢 69.3 / 160.5 ms。gzpc-big-screen 中位 / 最慢 70.7 / 88.7 ms。dfsw-assets-admin 中位 / 最慢 63.6 / 118.9 ms。stars-list 中位 / 最慢 60.8 / 86.4 ms。hzx10 真实 `docs/index.md` 中位 / 最慢 57.2 / 102.9 ms。

## 观察什么

正常工作即可，无需刻意压测。反馈可只写一行，例如「仓库、日期、文件类型与大致行数、按 Ctrl+S 后发生什么、是否能复现」。以下均为待观察项。

- 重启或升级 VS Code 后，首存和频繁保存是否仍能收敛空行，长文是否卡顿，是否要按两次保存。
- 中文英数间距、链接显示文本、裸网址、强调与行内代码外侧的空格是否符合个人习惯。旧插件与 MD089 存在差异。
- 长 Markdown 与普通 Markdown 使用同一套根规则。提示词文件按普通 Markdown 对待，不单列语言，不强制样本。一次 Ctrl+S 后应完成排版，编号、续接、链接目标及代码仍完整。
- 保存后提交是否反复改写，是否影响部分暂存、钩子或其他项目。出现异常先留脱敏最小样本、环境和两路日志，记录问题再决定是否扩大。

**2026-12-17 反馈**。旧试点把提示词不排版当作保护，导致最常用的文件按 Ctrl+S 没有效果。已取消这一规则和临时编辑器专用配置。维护者接受批量排版差异，集中为 `style` 提交。12 月 16 至 17 日第五卷另有 11 次 `UNKNOWN: unknown error, open`，其中两次发生在 Prettier 停用后。另一次工作区编辑冲突发生于不同时间，不能合并定因。

## 在新会话继续

先核对 Git 根、分支和远端提交。按 [设计](design.md) 和 [验收规格](specs/repository-formatting-rollout/spec.md) 判断例外，查 [提案](proposal.md) 核对范围。每仓完成后核对实际触发的 Actions，回填并验证回执。

## 统一性收尾验收摘要

- 7.1 技能与测试已验收：monorepo 两技能已推 `dev`，OpenSpec [43fe6f33](https://github.com/ruan-cat/monorepo/commit/43fe6f33) 的 [CI](https://github.com/ruan-cat/monorepo/actions/runs/50595432944)，以及技能提交 [0cbe7ba5](https://github.com/ruan-cat/monorepo/commit/0cbe7ba5)、[b0a17a8e](https://github.com/ruan-cat/monorepo/commit/b0a17a8e) 对应 [CI](https://github.com/ruan-cat/monorepo/actions/runs/50596493819) 与 [Registry](https://github.com/ruan-cat/monorepo/actions/runs/50596493834) 通过。7.1 补充修复 init-vscode [256c3dd5](https://github.com/ruan-cat/monorepo/commit/256c3dd5) 只核对保存键重复，24 测试和 [CI](https://github.com/ruan-cat/monorepo/actions/runs/50598020439)、[Registry](https://github.com/ruan-cat/monorepo/actions/runs/50598020474) 成功。未发版。
- 7.2 common 已验收：配置 `ae98d9f`，CI `db43c12`，`style` `5bda303`（仅 4 份 HumanLayer 旧文档）。根配置未命中 push 路径，按 SHA 手动触发已有 [文档站视觉测试](https://github.com/ruan-cat/common/actions/runs/50597913260) 成功。随后新增只读 `.github/workflows/format-check.yml`，`dev` 提交 `abdb7de` 已通过 [Format check](https://github.com/ruan-cat/common/actions/runs/50599016123)，未改部署和分支保护。
- 7.3 learn-nitro-starter-with-vercel 已验收：根 rumdl/暂存 `f133995`，PR `49f4524`，[Actions](https://github.com/ruan-cat/learn-nitro-starter-with-vercel/actions/runs/50599852926) 成功。仅改 `.rumdl.toml`、`lint-staged.config.js`、`.github/workflows/cloud-pr-prettier.yml`；`.oxfmtrc.json`、保存、Lychee 和 hooks 只核对。62 跟踪文本两轮零差异。未部署，未建真实 PR。
- 7.4 11comm 已验收：配置 `e7cfc90b`，PR `13a57837`，`style` `609dbaa0`（仅 `apps/app/src/utils/systemInfo.ts`，微信与非微信分支分别转译等价）。全量 [Turbo CI](https://github.com/ruan-cat/11comm/actions/runs/50601022980) 和 [App CI](https://github.com/ruan-cat/11comm/actions/runs/50601023165) 通过。Sol 检出前导短横文件被解释为选项，`6d53063a` 给动态命令加 `--` 并更新 `lint-staged-review.md`，最终 [Turbo CI](https://github.com/ruan-cat/11comm/actions/runs/50601332947) 成功。OpenAPI 配置确证输出 `src/service`，保留生成代码。解除 systemInfo 排版排除但保留原 lint 边界。用户级 ESLint explicit 已核对，VS Code 仅验证。3944 跟踪文本只 1 文件变化，二轮稳定。未建真实 PR。
- 7.5 hzx10 已验收：配置 `21d0efc`，CI `f44e365`，[Actions](https://github.com/ruan-cat/hzx10/actions/runs/50602126154) 成功。仅改 rumdl、`lint-staged.config.js` 大小写互斥组、`.github/workflows/cloud-pr-prettier.yml`；`.oxfmtrc`、Vite+、hooks、VS Code 只核对。用户设置按显式文件读，保留原额外动作偏好。70 文本复跑零差异。未建真实 PR，未部署。第 7 节 7.1–7.5 全部完成。
- 8.1 monorepo 已验收：新基线 `fbdb570c`，规划 `902fd6a7`（[CI](https://github.com/ruan-cat/monorepo/actions/runs/50606455957)），配置 `c9625663`，PR `ee99c23b`，`style` `203e483c`（32 项含 5 tsconfig，解析值一致）。[CI](https://github.com/ruan-cat/monorepo/actions/runs/50607711997)、[Registry](https://github.com/ruan-cat/monorepo/actions/runs/50607711990)、[Workflow Guard](https://github.com/ruan-cat/monorepo/actions/runs/50607712003)、[Docs Enhance Visual](https://github.com/ruan-cat/monorepo/actions/runs/50607712031) 全绿。仅改 Node 助手及测试，保留现有 YAML 安全边界。未建真实 PR。
- 8.2 notes 已验收：基线 `07c3ac5`，配置 `351c9fb`，PR `3df8c9c`，[Actions](https://github.com/ruan-cat/notes/actions/runs/50608944259) 成功。去掉冗余 `source.fixAll.oxc`，保留导入偏好。`.oxfmtrc` 仅核验。1043 跟踪文本隔离两轮零差异，无需 style。仅 PR 本机模拟，未建真实 PR。
- 8.3 resume 已验收：基线 `3d3f1a7`，配置 `141c599`，PR `b1b3456`，[Actions](https://github.com/ruan-cat/resume/actions/runs/50610067697) 成功。`.oxfmtrc.json` 去冗余二进制清单，保留 `dist` 等。`lint-staged.config.js` 阻止二进制含混合大小写，新增文本候选 TOML 与 JSONC。hooks 前缀 `GIT_NOGLOB_PATHSPECS=1`、显式根配置串行及消息路径引号，已安装。既有 `.github/workflows/cloud-pr-prettier.yml` 按模板替换候选和暂存步骤。VS Code 已符合，只验收。本机 41 测试、typecheck、build HTML PDF DOCX PNG、构建后 format 通过。155 份受跟踪文档和媒体哈希不变。无 style。编辑器、暂存和 PR 仅在同路径合成内容夹具验证。大小写通过仅指分组和 MD089。未部署。仅 PR 本机模拟，未建真实 PR。
- 8.4 12psi 已验收：基线 `7324f99`，配置 `fff6b3c`，PR `dcc257e`，[Actions](https://github.com/ruan-cat/12psi/actions/runs/50611220298) 成功。实改 `.rumdl.toml`、`lint-staged.config.mjs`、`simple-git-hooks.mjs`、`.github/workflows/cloud-pr-prettier.yml`（替换候选和暂存步骤）。原 Oxfmt 保护、VS Code 与根命令仅核验。`GIT_NOGLOB_PATHSPECS=1` 钩子已装，仍未启用 commit-msg。219 文本两轮零差异，生产构建后再排版通过，`lab.js` 真实哈希不变。合成 `lab.js` 在 CLI、Git 和 PR 三入口保留，同内容普通 JS 排版。真实 README，大小写通过仅指分组与 MD089，符号链接和坏基线通过。Sol 真实 Windows 隔离 VS Code 十次 Ctrl+S 和延迟后显式保存与 CLI 一致，日志确认项目工具来源。暂存部分、错误回滚、大小写通过。仅 PR 本机模拟，未建真实 PR。
- 8.5 分发模板通过已跟踪及未跟踪相似路径回归，详见 [8.5 回执](repositories.md#钩子模板-85-回执)。
- 第 9 节四仓沿用根格式化命令和项目工具版本。PR 工作流内容一致，钩子仅在 lint-staged 调用上设置字面路径变量。保留 10wms 的框架参考目录、09oa 的生成声明边界、08mes 的 ESLint 业务规则和 eams-component-lib 的精细过滤。详见 [第二批回执](repositories.md#10wms-91-回执)。
- 业务验证仍有既有问题。10wms 侧栏测试两项失败，09oa 构建和 Vitest 启动失败，eams-component-lib 构建退出成功但保留两条类型诊断。08mes 未实测编辑器内的 ESLint 修复。四仓均验证了隔离 VS Code 显式保存与延迟后再显式保存，未改全局自动保存。
- 第 10 节四仓的 PR 脚本在运行格式化之前核对索引及候选文件，阻止依赖安装带来的无关改写。此前批次和分发模板是否具备相同检查须另行核对。详见 [第三批回执](repositories.md#smallaliceweb-101-回执)。
