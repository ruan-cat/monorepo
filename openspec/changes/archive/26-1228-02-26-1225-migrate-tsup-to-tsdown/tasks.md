# 第 2 阶段任务

**复审结论**　下文已完成任务中的“显式配置”是试点时的写法。维护时按第 9、10 节和 [产物规范](specs/package-build-outputs/spec.md) 核对实际交付。默认行为已满足的选项无需重写，七包的许可核对留在装包验收，Creator 独立生成规则仅限该检查器。

先核对第一阶段证据并保存 12 包旧产物清单。试点用隔离依赖显式指定配置。每包在切换前完成装包对照。 逐条记录命令、结果和提交，跨阶段条件见 [设计](design.md)。发现漏项先按文件补录并重新严格校验。

**执行交接**　2026-12-26 起由本地 Codex 统筹，Astra X High 并行实测、交叉审核。本地 Chrome 可用于三站视觉对照。共享单锁允许有依据的 peer 变化，记录受影响工作区并复测。原构建、消费和公开兼容性要求保留。读取 [进度快照](agent-progress.md) 与 [风险索引](agent-findings.md) 后继续。

## 1. 试点批次

- [x] [新增] `configs-package/taze-config/tsdown.config.ts` - 1.1 显式配置并对照旧产物验证 ESM cli 与声明及 bin 可执行性。
- [x] [新增] `packages/domains/tsdown.config.ts` - 1.2 显式配置并对照旧产物验证 IIFE 文件名、全局行为和 ESM/CJS 双入口。
- [x] [新增] `packages/skill-check/tsdown.config.ts` - 1.3 显式配置并对照旧产物验证 index 与 cli 的自包含 ESM、无拆包和许可清单。

## 2. 基础包与多格式

- [x] [修改] `configs-package/taze-config/package.json` - 2.1 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 ESM cli 与声明及 bin 可执行性。
- [x] [删除] `configs-package/taze-config/tsup.config.ts` - 2.2 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [x] [修改] `packages/domains/package.json` - 2.3 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 IIFE 文件名、全局行为和 ESM/CJS 双入口。
- [x] [删除] `packages/domains/tsup.config.ts` - 2.4 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [x] [新增] `configs-package/commitlint-config/tsdown.config.ts` - 2.5 显式配置并对照旧产物验证 CJS index 与 cli，实际加载 Commitlint 配置。
- [x] [修改] `configs-package/commitlint-config/package.json` - 2.6 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 CJS index 与 cli，实际加载 Commitlint 配置。
- [x] [删除] `configs-package/commitlint-config/tsup.config.ts` - 2.7 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [x] [新增] `vite-plugins/vite-plugin-ts-alias/tsdown.config.ts` - 2.8 显式配置并对照旧产物验证 ESM 插件加载和 vite 外部化，隔离核查旧 TS 4.9。
- [x] [修改] `vite-plugins/vite-plugin-ts-alias/package.json` - 2.9 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 ESM 插件加载和 vite 外部化，隔离核查旧 TS 4.9。
- [x] [删除] `vite-plugins/vite-plugin-ts-alias/tsup.config.ts` - 2.10 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [x] [新增] `packages/release-toolkit/tsdown.config.ts` - 2.11 显式配置并对照旧产物验证四入口双格式、不拆包及 watch 增量更新。
- [x] [修改] `packages/release-toolkit/package.json` - 2.12 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证四入口双格式、不拆包及 watch 增量更新。
- [x] [删除] `packages/release-toolkit/tsup.config.ts` - 2.13 新配置通过后删除，确认无旧配置引用并从空目录复建。

## 3. 工具和文档包

- [x] [新增] `packages/claude-notifier/tsdown.config.ts` - 3.1 显式配置并对照旧产物验证 CJS、node-notifier 外置、素材复制与 watch。
- [x] [修改] `packages/claude-notifier/package.json` - 3.2 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 CJS、node-notifier 外置、素材复制与 watch。
- [x] [删除] `packages/claude-notifier/tsup.config.ts` - 3.3 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [x] [新增] `packages/vercel-deploy-tool/tsdown.config.ts` - 3.4 显式配置并对照旧产物验证 ESM index 和 cli，vercel 外置且未安装时可安全导入。
- [x] [修改] `packages/vercel-deploy-tool/package.json` - 3.5 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 ESM index 和 cli，vercel 外置且未安装时可安全导入。
- [x] [删除] `packages/vercel-deploy-tool/tsup.config.ts` - 3.6 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [x] [新增] `packages/docs-enhance/tsdown.config.ts` - 3.7 显式配置并对照旧产物验证多入口拆包及补丁版 diagview 内联，严格检查生成声明。
- [x] [修改] `packages/docs-enhance/package.json` - 3.8 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证多入口拆包及补丁版 diagview 内联，严格检查生成声明。
- [x] [删除] `packages/docs-enhance/tsup.config.ts` - 3.9 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [x] [新增] `packages/vitepress-preset-config/tsdown.config.ts` - 3.10 显式配置并对照旧产物验证多入口、主题样式及文档站实际加载。
- [x] [修改] `packages/vitepress-preset-config/package.json` - 3.11 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证多入口、主题样式及文档站实际加载。
- [x] [删除] `packages/vitepress-preset-config/tsup.config.ts` - 3.12 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [x] [新增] `packages/vuepress-preset-config/tsdown.config.ts` - 3.13 显式配置并对照旧产物验证 ESM 入口与原声明策略，检查 VuePress 加载。
- [x] [修改] `packages/vuepress-preset-config/package.json` - 3.14 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 ESM 入口与原声明策略，检查 VuePress 加载。
- [x] [删除] `packages/vuepress-preset-config/tsup.config.ts` - 3.15 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [x] [新增] `packages/utils/tsdown.config.ts` - 3.16 显式配置并对照旧产物验证四组目录、yaml 外置、兼容依赖内联及 CLI，连续构建不互删。
- [x] [修改] `packages/utils/package.json` - 3.17 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证四组目录、yaml 外置、兼容依赖内联及 CLI，连续构建不互删。
- [x] [删除] `packages/utils/tsup.config.ts` - 3.18 新配置通过后删除，确认无旧配置引用并从空目录复建。

## 4. 独立检查器

- [x] [修改] `packages/skill-check/scripts/creator-bundle.mjs` - 4.1 迁移构建调用和模块来源分析，缺失许可证或意外外部引用时拒绝生成，验证负例。
- [x] [修改] `packages/skill-check/tests/distribution.test.ts` - 4.2 迁移复制与依赖断言，验证无工作区链接的 CLI 可独立运行，异常样本失败。
- [x] [修改] `packages/skill-check/package.json` - 4.3 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 index 与 cli 的自包含 ESM、无拆包和许可清单。
- [x] [删除] `packages/skill-check/tsup.config.ts` - 4.4 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [x] [生成] `ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs` - 4.5 仅用 pnpm --filter @ruan-cat/skill-check run creator:bundle 重建，运行 creator:check 并核对许可、离线诊断和两次结果一致性。
- [x] [验证] `ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md` - 4.6 依据源码归属核对回归题，运行 python -X utf8 -B tests/ruancat-skill-creator/review_changes.py 和 python -X utf8 -B -m unittest discover -s tests/ruancat-skill-creator，记录结果。

## 5. 规则与集成

- [x] [修改] `.agents/skills/package-linter/SKILL.md` - 5.1 同步建包配置示例、依赖和 bin 规则，用多格式和 CLI 样本复核，防止重新引入 tsup。
- [x] [修改] `pnpm-lock.yaml` - 5.2 用 pnpm 生成锁定结果，检查 12 个 importer 和冻结安装。
- [x] [验证] `.github/workflows/ci.yaml` - 5.3 按设计在隔离环境重放第一阶段和 12 包冷构建、二次构建、装包消费及负例，记录差异和 SHA。

## 6. 交接与独立复核

- [x] [验证] `demos/docs-enhance-docus/package.json` - 6.1 A10 在本地 Chrome 对照两版生产构建，每版核对 12 个页面组合和附加交互，交付截图、测量和错误记录。
- [x] [验证] `demos/docs-enhance-fumadocs/package.json` - 6.2 A11 在本地 Chrome 对照两版生产构建，每版核对 12 个页面组合和附加交互，交付截图、测量和错误记录。
- [x] [验证] `demos/docs-enhance-vitepress/package.json` - 6.3 A12 在本地 Chrome 对照两版生产构建，每版核对 12 个页面组合和附加交互，交付截图、测量和错误记录。
- [x] [验证] `demos/docs-enhance-content/README.md` - 6.4 A13（Astra，X High）独立审图，复测三站键盘、主题、表格及图形，附差异处置与清理结果。
- [x] [验证] `commitlint.config.cjs` - 6.5 逐组核对构建包提交范围、消息预检和 PR head，复核 12 包装包证据。

## 7. PR #179 人工复审

- [x] [验证] `packages/release-toolkit/tsdown.config.ts` - 7.1 核实清理顺序，实跑多轮冷暖构建，逐轮比对必需文件、压缩包和双格式加载。
- [x] [验证] `packages/claude-notifier/tsdown.config.ts` - 7.2 审核复制、许可与链接边界，对照实装内容，去掉无必要的定制逻辑。
- [x] [验证] `packages/utils/tsdown.config.ts` - 7.3 横查全部 tsdown 配置的共享输出与清理策略。Utils 兼容路径仅列入 [CJS 债务](../../26-1227-migrate-commitlint-config-to-esm/tasks.md)。

### 复审实测（2026-12-27，Windows，基线 24a7f81d）

- tsdown 0.23.12 的 `buildWithConfigs` 只创建一个清理 Promise，`buildSingle` 等待清理完成后才写入，`cleanOutDir` 用 Set 去重。复核 12 份配置，未发现自建并发清理。Utils 关闭内置清理并通过包脚本先清理。此结论限单次命令内的多个配置，不覆盖两个独立进程同时写同一目录，本轮未重测 watch。
- 运行 `pnpm --filter @ruan-cat/release-toolkit run build` 一次空目录、两次带产物重建。每轮 25 件（4 入口 × 2 格式 × JS、映射和声明，另加 1 份许可），三轮路径、大小、SHA-256 相同。各轮 `pnpm pack` 的 19 件 dist 文件均与构建一致。清单 `!*.test.*` 有意排除 6 件测试入口。解包复用依赖加载共 12 次，另在空消费目录安装本地 tar 包，根和插件的 import、require 全部通过。
- 通知包实装 13 件 dist 文件逐字节一致，含 7 份素材和 2 份 Rolldown 许可，另核对包根 LICENSE.md。CLI 只执行 `--help`。在隔离目录中建立指向素材树外的 junction，直接递归复制可读到外部文件，现有 copy 回调拒绝该链接。保留边界和许可检查，不再另写复制工具。

## 8. 跨包反例复审

- [x] [验证] `packages/utils/src/tests/verify-tsdown-artifacts.mjs` - 8.1 验证两次都缺公开入口、声明或映射时能否检出。核对普通布局与跨盘全局虚拟存储的源码映射。
- [x] [验证] `packages/skill-check/scripts/creator-bundle.mjs` - 8.2 核查生成物来源、依赖内联和 glob 负例，复审其他包的构建契约与重复逻辑。
- [x] [修改] `packages/utils/tsdown.config.ts` - 8.3 对照全部开启 Source Map 的配置，消除 Utils、Domains 和 VuePress 预设跨盘路径，检查源码、依赖内联和既有发布入口。

### 跨包实测（基线 24a7f81d，含本地复审）

- 普通布局下，原 Utils 验收仅比较现有文件。现在 `node packages/utils/src/tests/verify-tsdown-artifacts.mjs` 核对公开入口、12 张映射、56 条来源和 8 份许可。令两轮对照都缺 relizy-runner 或根声明、单缺 CLI 映射、篡改依赖内嵌源码各一例，均返回 1。公开子路径测试 4 项通过。
- 检查 12 包新旧构建清单，区分构建工具与分发物。保留 fdir 的静态导入，原分发测试覆盖探测代码改变、独立 CLI 和离线装配。creator:check 与 38 款技能注册表及目录核验通过，无需手改分发单文件。
- 用不同盘符的依赖链接对照 Rolldown 输出。关闭软链接解析会漏内联 fdir 和 picomatch，故只用 sourcemapPathTransform 将内联依赖标为 `npm:///包名/包内路径`，源码随 sourcesContent 保留。Utils、Domains、VuePress 预设共 16 张映射、167 条来源，129 条依赖源码与原件相同，前后 JS、导入和内嵌源码逐一相等，绝对路径为零。Release Toolkit 的 8 张映射未出现此问题。

## 9. 七包许可逻辑删减（2026-12-28）

本节和 [当前设计](./design.md) 取代第 7、8 节旧快照中的许可文件计数及收集方式。保持业务契约，先取两个试点，再复验其余包。

### 试点

- [x] [修改] `packages/claude-notifier/tsdown.config.ts` - 9.1 删除运行时许可收集，保留素材复制与外部链接拒绝，实测包内素材。
- [x] [修改] `configs-package/commitlint-config/tsdown.config.ts` - 9.2 移除读取文件和注入 JS 尾注，核对 CJS 与 CLI。

### 其余配置与验收

- [x] [修改] `packages/docs-enhance/tsdown.config.ts` - 9.3 去掉许可复制，确认本地化 DiagView 和原有第三方说明随包。
- [x] [修改] `packages/domains/tsdown.config.ts` - 9.4 删除额外复制，验证浏览器脚本无需宿主预置依赖并保留告警。
- [x] [修改] `packages/release-toolkit/tsdown.config.ts` - 9.5 移除许可查找和复制，核对双格式入口、声明与脚本执行边界。
- [x] [修改] `packages/utils/tsdown.config.ts` - 9.6 删除许可清单和动态查找，实测四组入口并核实保留内联的依据。
- [x] [修改] `packages/vuepress-preset-config/tsdown.config.ts` - 9.7 删除许可处理，对照宿主加载 lodash-es 与内联行为。
- [x] [修改] `packages/utils/src/tests/verify-tsdown-artifacts.mjs` - 9.8 删除对历史许可目录的依赖，保留公开入口、源码映射及重复构建校验。
- [x] [核对] `configs-package/commitlint-config/README.md` - 9.9 保留随 CJS 交付的互操作代码署名。
- [x] [核对] `packages/claude-notifier/README.md` - 9.10 使用现有许可章节说明运行时来源。
- [x] [核对] `packages/docs-enhance/THIRD-PARTY-NOTICES.md` - 9.11 沿用随包说明，保留 DiagView 原文。
- [x] [核对] `packages/domains/README.md` - 9.12 说明浏览器单文件的内联来源。
- [x] [核对] `packages/release-toolkit/README.md` - 9.13 说明双格式入口的声明来源。
- [x] [核对] `packages/utils/README.md` - 9.14 保留实际内联组件的署名，复用随包 MIT 正文。
- [x] [验证] `openspec/changes/02-26-1225-migrate-tsup-to-tsdown/tasks.md` - 9.15 记录七包真实压缩包内容、必要随附说明及消费结果，区分已验证项和风险。

### 本轮验收

- Node 24.24.0、pnpm 12.31.0、tsdown 0.23.12 下七包均构建成功。12 份 tsdown 配置均无许可处理。`pnpm pack` 后 Commitlint、Claude Notifier、Docs Enhance、Domains、Release Toolkit、Utils、VuePress 预设的 `dist` 分别有 4、11、29、8、18、29、2 个文件。七包根部 `LICENSE.md` 与仓库原文一致，保留既有 DiagView 说明和实际内联内容署名，未额外复制许可文件。
- 临时项目离线安装七个 tarball，沿用仓库 VuePress helper 版本约束。安装后的 `dist` 与各自压缩包逐文件一致。16 个 ESM 入口、7 个 CJS 入口与 3 个 CLI 的 `--help` 通过。通知包 7 个素材文件齐全，浏览器单文件在无宿主依赖的 JS 上下文中通过别名回退和告警检查。
- VuePress 预设直接导入已声明的 `lodash-es`，用户配置合并与实例隔离通过。Domains 的 VuePress 站点生成 9 页，仍有 `ProjectDomainDisplay` 未注册警告。Utils 沿用 Node 24 工作区软链兼容范围（`9f1d1a2a`、`ea6b229f`）、传递依赖及仅开发期安装的 `js-yaml`，不改变旧版 CJS 声明边界。
- Utils 与 Release Toolkit 重建前后 29、24 个文件分别逐字节一致。Utils 验收覆盖 12 份映射、56 项源码。六包定向测试共 157 项通过，含首次超时后按原限制单跑和整包重跑通过的 Commitlint 用例。

## 10. 依赖配置复审

- [x] [修改] `packages/claude-notifier/tsdown.config.ts` - 10.1 对照默认外置行为，移除重复的依赖表，验证双入口和素材。
- [x] [修改] `packages/docs-enhance/tsdown.config.ts` - 10.2 验证开发依赖 DiagView 的默认内联和安装后运行，删除冗余选项。
- [x] [核对] `packages/domains/tsdown.config.ts` - 10.3 检查浏览器独立脚本是否仍需显式依赖规则，复测告警。
- [x] [核对] `packages/utils/tsdown.config.ts` - 10.4 检查同类重复声明及传递依赖，保留可复现的入口与声明兼容要求。
- [x] [修改] `packages/utils/package.json` - 10.5 核实 js-yaml 的实际依赖位置，消除仅由失配的可选 peer 标记引起的构建覆盖。

### 复验结果（基线 0d038087）

- 12 份配置不再维护 `onlyImport` 或 `onlyBundle` 清单。通知包按运行时依赖默认外置，Docs Enhance 的开发依赖 DiagView 默认内联。Domains 去掉内联后在独立环境报 `ReferenceError: consola is not defined`，仅浏览器 IIFE 保留整体打包。
- Utils 的 `js-yaml` 仅列于开发依赖，多余的可选 peer 标记使 tsdown 将它外置。删除该标记后无需强制内联。移除 `picomatch` 例外则产物引用未声明的 `picomatch/posix`，因此保留。无需手列 fdir。
- 以上四包重建的 77 个文件与基线逐字节一致。七包重新打包并离线安装，16 个 ESM 入口、7 个 CJS 入口、3 个 CLI 帮助和浏览器脚本的别名告警均通过。
