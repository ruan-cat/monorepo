# 第 3 阶段任务

**本轮类型修复已收尾。** 普通布局构建 23/23，相关测试 91/91，根检查与强制检查均退出 0。第 11 节的 9 条诊断已修复，排障与最终项目分工见第 14、15 节。

原清单 108 项，实际完成 102 项。其余 6 项保留失败记录，不计为已修复。第 12、13 节记录 2 项接受现状、3 项延期和 1 项退役。仅当 [延期项的重启条件](agent-findings.md#有条件重启的类型问题) 满足时才恢复对应工作。清单进度只统计本轮实施范围，原始装包结果见 [复验证据](agent-evidence/26-1228-type-consumers.md)。

先确认第二阶段证据。隔离试点对照旧版与 7.1.2，核对工作区实际清单，新增路径先补入相应组。 逐条记录命令、结果和提交，跨阶段条件见 [设计](design.md)。发现漏项先按文件补录并重新严格校验。

**执行交接**　2026-12-26 起由本地 Codex 统筹，Astra X High 并行实测与交叉复核。Windows 使用独立检出，Linux 使用现有 PR 检查。继续工作前比对远端提交、[进度快照](agent-progress.md) 和 [风险索引](agent-findings.md)。

本地候选已按配置对应的宿主验证，Vue 文件同时保留原生 tsc 与 vue-tsc 的独立结果。TypeScript 检查、宿主构建及公开消费的结论分开记录，见 [风险索引](agent-findings.md)。

## 1. 试点批次

- [x] [核查] `packages/skill-router-mcp/tsconfig.json` - 1.1 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `learn-create-compoents-lib/components/tsconfig.json` - 1.2 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/utils/tsconfig.build.json` - 1.3 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。

## 2. 根配置和开发工具

- [x] [修改] `package.json` - 2.1 固定开发编译器 7.1.2，复核 pnpm exec tsc -v，完成兼容验证后在最终候选将私有根版本改为 5.0.0 并复验。
- [x] [核查] `tsconfig.base.json` - 2.2 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `tsconfig.json` - 2.3 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `tsconfig.path.json` - 2.4 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `tsconfig.test.json` - 2.5 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `tsconfig.md.json` - 2.6 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `tsconfig.vite-node.json` - 2.7 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [修改] `demos/gh.zou-hong-run.dobang/package.json` - 2.8 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [x] [修改] `learn-create-compoents-lib/test-app/package.json` - 2.9 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [x] [修改] `vite-plugins/vite-plugin-ts-alias/package.json` - 2.10 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [x] [修改] `packages/cf-build-notifier/package.json` - 2.11 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [x] [修改] `packages/claude-notifier/package.json` - 2.12 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [x] [修改] `packages/docs-enhance/package.json` - 2.13 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [x] [修改] `packages/release-toolkit/package.json` - 2.14 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [x] [修改] `packages/skill-check/package.json` - 2.15 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [x] [修改] `packages/skill-router-mcp/package.json` - 2.16 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [x] [修改] `packages/utils/package.json` - 2.17 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [x] [修改] `packages/vercel-deploy-tool/package.json` - 2.18 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [x] [修改] `pnpm-lock.yaml` - 2.19 生成锁文件，冻结重装并比对各 importer、原生平台包及传递版本差异。

## 3. 子项目与类型生成

- [x] [核查] `demos/gh.zou-hong-run.dobang/tsconfig.json` - 3.1 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `learn-create-compoents-lib/test-app/tsconfig.json` - 3.2 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `vite-plugins/vite-plugin-ts-alias/tsconfig.json` - 3.3 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/cf-build-notifier/tsconfig.json` - 3.4 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/claude-notifier/tsconfig.json` - 3.5 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/docs-enhance/tsconfig.json` - 3.6 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/release-toolkit/tsconfig.json` - 3.7 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/skill-check/tsconfig.json` - 3.8 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/utils/tsconfig.json` - 3.9 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/vercel-deploy-tool/tsconfig.json` - 3.10 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `configs-package/commitlint-config/tsconfig.json` - 3.11 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `configs-package/taze-config/tsconfig.json` - 3.12 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `fork/vitepress-demo-plugin/tsconfig.json` - 3.13 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/domains/tsconfig.json` - 3.14 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/vuepress-preset-config/tsconfig.json` - 3.15 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `tests/tsconfig.json` - 3.16 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `tests/monorepo-1/tsconfig.json` - 3.17 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `tests/useIconEffect/tsconfig.json` - 3.18 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `learn-create-compoents-lib/components/tsconfig.node.json` - 3.19 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `learn-create-compoents-lib/test-app/tsconfig.app.json` - 3.20 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `learn-create-compoents-lib/test-app/tsconfig.node.json` - 3.21 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/generate-code-workspace/tsconfig.node.json` - 3.22 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/utils/tsconfig.types.json` - 3.23 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [核查] `packages/vitepress-preset-config/tsconfig.build.json` - 3.24 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [x] [验证] `packages/utils/package.json` - 3.25 隔离运行 vue-tsc、TypeDoc 及声明任务，验证打包入口与旧消费者矩阵，列出工具实际使用版本。

## 4. 最终候选与里程碑

- [x] [修改] `README.md` - 4.1 说明根 5.0.0 的工具版本、脚本调用、升级顺序和回退方法，按文档从干净检出验证命令。
- [x] [验证] `.github/workflows/ci.yaml` - 4.2 按设计重放完整 CI、工作区叶子检查、文档、脚本、装包矩阵及 Windows 冒烟，记录最终 SHA 和所有失败处置。
- [x] [验证] `package.json` - 4.3 核对根版本、各包兼容结论、基线与最终 SHA，核查三枚附注标签候选无冲突并记录映射，不执行打标或发布。

## 5. 交接与独立复核

- [x] [验证] `commitlint.config.cjs` - 5.1 按最终提交图核对每组消息、兼容结论、根版本和任务映射。
- [x] [验证] `.github/workflows/ci.yaml` - 5.2 A18（Astra，X High）对最终 SHA 核对所有证据、三站重跑、Windows 实测和云资源回收，分别报告失败及未测数量。

## 6. PR #179 人工复审

- [x] [修改] `learn-create-compoents-lib/components/vite.config.ts` - 6.1 对照插件、编译器和 TS 实际解析，恢复普通 vue() 并构建外部 props。
- [x] [修改] `packages/vitepress-preset-config/src/docs/.vitepress/config.mts` - 6.2 移除手动注册与站点专用 TS 别名，实测文档构建。
- [x] [修改] `packages/vuepress-preset-config/src/index.ts` - 6.3 核查公共入口与声明生成，恢复 domains、utils、vp-hope 直接默认导出。
- [x] [修改] `packages/vitepress-preset-config/patches` - 6.4 移除四项声明补丁，仅此包构建启用 skipLibCheck，核对锁文件、严格源码、声明产物，并单列完整声明诊断。
- [x] [验证] `tsconfig.path.json` - 6.5 横查全仓同类配置和夹具，核对检查范围与已知延期基线。

### 复审实测（2026-12-27，Windows，基线 24a7f81d）

- Vue 3.5.47、plugin-vue 6.1.1、TS 7.1.2 下，直接编译 Input/index.vue 最初报 `No fs option provided`。仅给 @vue/compiler-sfc 配 TS 5.9.3 无效，vue/compiler-sfc/register-ts.js 从 vue 自身位置取到 TS 7。按既有 packageExtensions 规则隔离 vue 的工具依赖并移除其 TS peer 后，外部 Input.ts 正常解析，工作区仍为 TS 7.1.2。包含 [Vue #16756](https://github.com/vuejs/core/pull/16756) 的稳定版可用后，撤去临时规则复验。
- `pnpm --filter @giegie/components run build:vite` 和 VitePress 预设的 build、build:docs 通过。页面渲染成功，但 iconfont 的相对 URL 未解析，未验收浏览器表现。
- 直接默认导出最初在三个消费端触发 TS2883。公共函数声明 UserConfig 返回值、预设再导出该类型、Utils 使用根工作区已声明的包入口后，三份配置实际生成声明。domains、utils、vp-hope 的 VuePress 构建各渲染 9、19、69 页，前者有 ProjectDomainDisplay 警告，后者有 demo 和匿名组件警告。
- 普通 pnpm 布局下，原四补丁齐全时声明核查 0 错。移除后 `pnpm exec tsc -p packages/vitepress-preset-config/tsconfig.build.json --noEmit` 通过。额外加 `--skipLibCheck false` 退出 2，17 条均来自第三方声明。Leelaa 6 条、Nolebase 2 条均为 Vue 组件声明缺失，Teek 8 条涉及组件路径、GlobalComponents、nextTick 和 Markdown Token，VitePress 1 条为 Token 自引用。全局虚拟存储另有传递依赖解析差异，不能与普通布局的数字混用。
- 检索工作区插件调用、手动注册和配置返回类型，三种迁移绕行写法已清除。准备构建信息和 Vercel 工具产物后，`pnpm exec tsc -p tsconfig.path.json --emitDeclarationOnly` 仍退出 1，仅 docs-enhance 测试既有 8+1 条。未重跑整仓矩阵和浏览器验收。

## 7. 跨项目语义复审

- [x] [修改] `configs-package/commitlint-config/src/index.ts` - 7.1 验证两种合法范围混排在不同顺序下都正确转换，核对原默认值和技能模式，不改变模块格式。
- [x] [验证] `packages/vitepress-preset-config/src/config.mts` - 7.2 查 Markdown、Teek 和其他插件调用是否依赖多余类型断言，复核公共类型、运行时行为和原有类型覆盖。
- [x] [验证] `vite-plugins/vite-plugin-ts-alias/src/index.ts` - 7.3 查配置继承、缺失声明的必要性及根项目引用范围，区分原有故障和迁移回归。
- [x] [修改] `packages/vitepress-preset-config/src/docs/tests/theme-enhance.test.ts` - 7.4 让插件模拟与主题使用的默认组件集合一致，保留组件身份与用户回调顺序断言，本地复现 [CI 失败](https://github.com/ruan-cat/monorepo/actions/runs/52154071145/job/161271535711) 后，主题 4 项、预设包全部 14 项测试通过。

### 跨项目实测（基线 24a7f81d，含本地复审）

- Commitlint 旧配置原先按第一项推断整个数组。首项为 name 时，后续带 desc 的项原样泄露到选项。两种模式现共用逐项转换，核对两种顺序和构建后的 CJS 入口，范围测试 19 项通过。未修改 ESM 债务实施状态。
- VitePress 直接注册 Markdown 插件，恢复 Teek 回调推断。Mermaid 组件的默认集合与具名导出实际同一对象。插件要求 fence 必填而 MarkdownIt 声明为可选，保留单处参数类型说明。Twoslash 仍有 Shiki 3.23 与 2.5 的类型差异，未扩大升级。实测 auto、legacy、关闭三种模式及表格渲染，生产页浏览器检查见两张静态图、一个旧时间线 SVG。
- 运行别名包的 6 项路径测试。load-tsconfig 0.2.5 实包缺清单所列声明；试验替换库在绝对配置路径及旧式相对路径上有差异，保留现实现。根命令使用 tsc -b，单跑根 tsc -p 不能证明项目引用已检查。准备生成输入后，tsconfig.path.json 与 tsconfig.test.json 均只剩同一组已延期的 9 条测试错误。

## 8. 根入口与类型忽略复审

- [x] [验证] `packages/vitepress-preset-config/src/config/teek.ts` - 8.1 检查 Teek 赋值和同包移除的忽略，区分源码错误和第三方声明错误。
- [x] [验证] `packages/vitepress-preset-config/src/docs/.vitepress/config.mts` - 8.2 确认文档配置被真实检查且相对源码导入有类型。
- [x] [修改] `package.json` - 8.3 缩短根类型检查入口，保留工作区准备顺序、Vue 声明生成、完整项目引用图和失败退出码。
- [x] [修改] `vitest.config.ts` - 8.4 核对 UI、普通运行及项目选择，保持类型检查与测试运行相互独立。
- [x] [修改] `demos/docs-enhance-docus/package.json` - 8.5 在宿主目录生成 Nuxt 配置。
- [x] [修改] `fork/vitepress-demo-plugin/package.json` - 8.6 保留示例插件构建与 Vue 源码检查。
- [x] [修改] `learn-create-compoents-lib/components/package.json` - 8.7 复用已有构建命令，检查组件后再准备测试应用。
- [x] [修改] `learn-create-compoents-lib/test-app/package.json` - 8.8 生成自动导入和测试应用声明。
- [x] [修改] `learn-create-compoents-lib/test-app/tsconfig.app.json` - 8.9 由编译配置明确声明输出位置，保留检查范围。
- [x] [新增] `tsconfig.check.json` - 8.10 组合原有三个检查入口，对照 TypeScript 的实际项目列表。
- [x] [修改] `pnpm-lock.yaml` - 8.11 复用已有 vue-tsc 版本，避免引入其他依赖变动。
- [x] [修改] `README.md` - 8.12 说明测试与类型检查各自的入口及准备条件。

### 复验结果（基线 0d038087）

- Teek 赋值由包配置和根测试项目检查。文档配置由根测试项目检查，允许直接导入 .mts。用 vue-tsc 依赖的 TypeScript 5.9.3 和根测试项目配置在内存中将原四处忽略换为 `@ts-expect-error`，四处均报 TS2578。Teek 返回类型仍为上游的 `UserConfig<any>`。包内 TypeScript 7.1.2 源码检查通过，额外检查第三方声明时仍有 17 条诊断。
- 根命令按拓扑顺序准备四个项目，测试应用在组件库之后运行，三份声明与基线逐字节一致。新旧 `tsc -b --dry` 的 32 个项目及顺序完全一致。根命令前后均在 vue-tsc 阶段退出 1，仍为延期的 9 条 Docs Enhance 测试诊断。单独执行 `pnpm exec tsc -b tsconfig.check.json --noEmit --force` 退出 2，两个项目报同一组 9 条诊断，未将其计为通过。
- 新旧 Vitest 均发现 10 个项目的同一批 74 个测试文件。UI 在端口 4000 返回 HTTP 200，保持监听。根 Vitest 定向运行 21 项，通知包和 Docs Enhance 另跑 18 项，全部通过。

## 9. 用 Turbo 复用类型准备结果

### 试点

- [x] [验证] `fork/vitepress-demo-plugin/package.json` - 9.1 核对独立示例的冷启动、重复命中和声明恢复。
- [x] [验证] `learn-create-compoents-lib/components/package.json` - 9.2 验证组件源码变化会重跑本包和消费它的示例，不重建无关示例。

### 工作区入口与验收

- [x] [修改] `turbo.json` - 9.3 使用原生任务依赖和缓存，覆盖 Nuxt、组件声明及自动导入文件，防止遗漏跨包输入或复用错误路径。
- [x] [修改] `package.json` - 9.4 使用 Turbo 调度，取消日常强制重检，保留各阶段错误退出和完整的 TypeScript、Vue 检查。
- [x] [验证] `tsconfig.check.json` - 9.5 对照基线项目和文件清单、增量与强制检查的诊断，确认真实源码错误不能被缓存掩盖。
- [x] [修改] `README.md` - 9.6 写明日常命令、缓存范围与必要时的强制复验方式。
- [x] [验证] `openspec/changes/archive/26-1229-03-26-1225-upgrade-typescript-7-1/tasks.md` - 9.7 记录命中、失效、移走产物后的恢复与消费结果，单列已延期诊断。

### 本地复验（基线 4914e558，Turbo 2.11.14）

- 四个示例沿用现有脚本，Docus 复用 Docs Enhance 的普通构建。隔离本地缓存下，`pnpm run pretypecheck` 冷启动 0/5 命中，Turbo 用时 11.538 秒。无改动重跑 5/5 命中，207 毫秒。移走 333 个受管文件再运行，5/5 命中，364 毫秒，全部恢复且 SHA-256 一致。
- 临时修改组件 InputProps 后，仅组件库与测试应用重跑，声明含新增属性。再注入 TS2322，组件检查失败并阻止下游执行。撤回后 5/5 命中，声明恢复。模拟切换脚本目录时只有 Docus 的缓存键改变。
- 前后 32 个项目顺序相同。强制复验中 TypeScript 的 6,471 个不同输入、四组 vue-tsc 文件清单与原始诊断逐项一致。已判定最新的项目新增 TS2322 后，增量检查能检出，恢复后仅余既有诊断。
- 准备阶段耗时不代表完整检查。热缓存下根命令约 12.8 秒，仍因已延期的 9 条 Docs Enhance 测试诊断在 vue-tsc 退出 1。单独执行 TypeScript 7 增量及强制检查均退出 2，两个项目各报同一组 9 条。

## 10. dev 合入后复验

- [x] [修改] `tsconfig.test.json` - 10.1 将分发技能的 `.cjs` 脚本纳入复合项目。普通 pnpm 布局下输入从 470 项增至 471 项，仅增加 `task-view.cjs`，合入后新增的 TS6307 消失。

基线 `053798a2`。`pnpm run typecheck` 仍在 vue-tsc 阶段报告已延期的 9 条诊断。冷启动时 `noEmitOnError` 会阻止生成 Vue 声明，单跑 TS 7 还会缺少 `ProjectDomainDisplay.vue` 的类型。用同一严格配置单独生成该组件声明后，仅这条 TS2307 消失。未提交生成物或放宽检查。

## 11. 根检查的 9 条测试诊断

第 11 至 13 节承接原工具链复核的待办。根检查同时依赖第 14 节的构建信息准备和第 15 节的项目分工。

`tsconfig.path.json` 和 `tsconfig.test.json` 此前重复报告同一组 8 + 1 条。保留原测试断言和严格检查，不排除文件或添加忽略注释。

- [x] [修改] `packages/docs-enhance/tests/core.test.ts` - 11.1 处理第 70、71、80、82 行的 8 条诊断。核实 Markdown-it 查到的是图片且存在，收窄 remark 图片的 data 和 hProperties，保留原文、明暗图和双起点断言。
- [x] [修改] `packages/docs-enhance/tests/state-retry.test.ts` - 11.2 定位第 25 行 unified 注册 remark 插件的 TS2769，核对实际导出与宿主重载。保留暗色布局失败时两种主题一起重试的断言。
- [x] [验证] `tsconfig.check.json` - 11.3 在普通布局、不预置 Vue 声明的检出中，依次运行 `pnpm run build`、`pnpm --filter @ruan-cat/docs-enhance run test`、`pnpm run typecheck` 和 `pnpm exec tsc -b tsconfig.check.json --noEmit --force`。核对各项退出 0、原项目和测试输入仍在、真实组件声明已生成。若冷启动仍报第 10 节的 TS2307，单独定位，不手补声明。

## 12. 独立装包的五组已知失败

沿用 [原始消费矩阵](../26-1228-02-26-1225-migrate-tsup-to-tsdown/agent-evidence/26-1227-tar-consumers.md) 的编译器和宿主，在工作区外重装实际 tar。两轮均退出 1，正例通过 28/33，负例按预期拒绝 33/33。五组正例仍失败，逐项对照未发现新增回归。以下处置只适用于 [已复现的样本](agent-evidence/26-1228-type-consumers.md#五组最小输入)。

- **12.1 Utils 路由与自动导入 · 接受现状。** TS 5.0.4 只导入 Vue Router 即复现全部 9 条，自动导入单独通过。保留公开版本范围。实际项目必须使用该组合且受阻，或路由入口出现新诊断时，再对照上游类型、组合入口和错误参数。
- **12.2 Utils VueUse · 延期。** TS 5.0.4 有 6 条 Vue 声明错误，另有 `useAxios` 模块扩充的 TS2383。TS 5.6.2 对照通过。局部忽略解决不了前 6 条，本轮保留五泛型重载。旧编译器阻塞实际请求封装时再评估。
- **12.3 VitePress 公开入口 · 延期，优先关注。** TS 7.1.2 下 `./config` 与 `./theme` 合查 21 条，上游 `UserConfig` 单独已有 4 条。多个文档站使用这两个入口。真实调用、类型提示或构建受损，或有相关稳定版修复时，分别复验两个入口。
- **12.4 VitePress 非公开 dist · 退役强制验收。** TS 7.1.2 下 11 条中有 7 条来自直接读取内部产物的模块查找。保留相对路径样本供定位，只有排查公开入口的声明生成问题时才按需运行。若将来正式导出该路径，须按公开入口重新验收。
- **12.5 VuePress 预设 · 长期延期。** TS 7.1.2 下原有 22 条，试装 14 个可选包后增至 82 条。现有站点可构建，不批量补依赖。仅在实际站点或受支持的消费者受阻时按其宿主复验。

恢复检查时保留 `strict`、`noEmit`、`skipLibCheck: false`，不引入仓内路径映射或宿主补丁。只有原宿主正例退出 0 且负例仍在错误调用处命中预期诊断，才可将该组标为已修复。新增失败、负例失效或基线不明均须单独核查，不能沿用上述处置。

## 13. 单独复核声明和安装布局

- **13.1 VitePress 第三方声明 · 接受现有包级例外。** 普通布局按原配置检查通过，额外开启完整声明检查退出 2，第 6 节的 17 条均来自第三方。仅保留该包构建的 `skipLibCheck: true`，不恢复补丁。相关稳定依赖升级或出现新诊断时，运行 `pnpm exec tsc -p packages/vitepress-preset-config/tsconfig.build.json --noEmit --skipLibCheck false` 逐项对照，并复验受影响的公开入口。
- [x] [验证] `pnpm-workspace.yaml` - 13.2 用同一锁文件在普通布局与全局虚拟存储分别复验 vue-tsc，核对 `@vue/compiler-core` 对 `@babel/types` 的解析路径和 TS2307。单列仅在特定布局出现的诊断，避免计入第 11、12 节。

**13.2 仅完成 [同锁对照](agent-evidence/26-1228-type-consumers.md#安装布局)，环境故障另行搁置。** Windows 跨盘全局虚拟存储下构建仅 22/23，文档类型检查失败。普通布局验收独立有效。若开发或 CI 必须使用该布局，或普通布局出现同类故障，重新对照两种布局的构建、`vue-tsc` 和 Vue 编译器的 Babel 类型解析。

## 14. 根检查的构建信息与 Nitro 声明

- [x] [修改] `packages/skill-router-mcp/package.json` - 14.1 让根检查准备阶段调用已有的构建信息生成器，覆盖构建缓存命中但缺少生成文件的情况。
- [x] [修改] `turbo.json` - 14.2 构建信息取自当前提交，单独禁用该准备任务的缓存，核对生成的 SHA。
- [x] [修改] `packages/cf-build-notifier/package.json` - 14.3 撤回通知服务的 h3 直接依赖，保持原包清单。
- [x] [修改] `pnpm-lock.yaml` - 14.4 撤回根 h3 条目，确认锁文件与任务基线一致，复验冻结安装。
- [x] [修改] `packages/cf-build-notifier/server.ts` - 14.5 恢复原有 `nitro/h3` 入口，复验通知服务构建与单测。
- [x] [修改] `package.json` - 14.6 撤回根 h3 开发依赖，两个 Worker 继续通过 Nitro 使用 H3。
- [x] [修改] `tsconfig.path.json` - 14.7 去掉重复收录的 Skill Router TypeScript 输入，保留测试项目的完整覆盖，验证声明与错误检出。

### 根检查复验

- 普通 pnpm 布局，Node.js 24.24.0、pnpm 12.31.0、TypeScript 7.1.2。冻结安装通过。移除本次生成的 Vue 声明及测试增量记录后，按 11.3 顺序复验，构建 23/23、Docs Enhance 测试 17/17，根检查和强制检查均退出 0。检查图仍为 32 个项目，两个测试文件仍在输入中。须等根命令完成后再强制检查，提前并跑曾因 `ProjectDomainDisplay.vue.d.ts` 尚未生成触发 TS2307。
- 构建缓存仅恢复 `dist` 与 `.output`，缺少 `runtime/build-info.generated.ts` 时有 3 条 TS2307。移除该生成文件后，根准备任务重新生成的 SHA 与 HEAD 一致。Skill Router 单测 41/41。
- 更正 `4233494a` 的处理方式。两个 Worker 均保留原有的 [Nitro 入口](https://nitro.build/docs/utils#nitroh3)。`tsconfig.test.json` 单独通过。只有跨包的 `tsconfig.path.json` 同时载入两个不同路径的 Nitro 3.0.260610-beta，原顺序报 5 条 TS2883，交换顺序后另一个包报 2 条。
- `ae37cae6` 的根 h3 钉版和显式 `types` 已撤回。两个 Worker 均使用 `nitro/h3`。由 `tsconfig.test.json` 继续检查 Skill Router，`tsconfig.path.json` 继续检查通知服务。单跑后者不再生成 Skill Router 的重复声明。根清单和锁文件与 `55f0e98c` 一致。
- 对照两份配置的 `--listFilesOnly`，排除 node_modules 后，48 个重复的 TypeScript 输入仍全部在测试项目，仓库文件并集保持 520 个，根检查图保持 32 项。删除本次生成的两份路由声明及测试增量记录后，根检查重新生成引用 `nitro/h3` 的声明。临时在 favicon 路由注入 TS2322，根命令退出 1。撤回后根命令与强制检查均通过，两个 Worker 单测 74/74。

## 15. 退役路径项目，分开测试检查与文档声明

第 14 节是历史对照。保留根命令、项目覆盖和公开声明，不要求私有 Worker 在根缓存重复生成路由声明。

- [x] [删除] `tsconfig.path.json` - 15.1 核对别名与产物消费者，将 25 个独有输入交给对应项目。
- [x] [修改] `tsconfig.base.json` - 15.2 收录包构建配置和工具入口。
- [x] [新增] `tsconfig.docs.json` - 15.3 负责文档宿主与 Vue 声明生成。
- [x] [修改] `tsconfig.test.json` - 15.4 从测试入口跟随导入，避免逐个登记或排除应用。
- [x] [修改] `tsconfig.json` - 15.5 切换引用，核对项目图。
- [x] [修改] `package.json` - 15.6 保留根命令，先生成文档声明，再检查项目图。
- [x] [修改] `packages/utils/tsconfig.build.json` - 15.7 更新测试和构建配置归属说明。
- [x] [修改] `README.md` - 15.8 说明新增包的接入方法及验证入口。
- [x] [验证] `tsconfig.check.json` - 15.9 对照文件并集、冷启动、增量、强制检查及故意错误。
- [x] [修改] `tsconfig.vite-node.json` - 15.10 接管技能脚本与钩子模板输入。

### 复验结果

- 与 `73b6f61c` 对照，根图仍有 32 个实际项目。逐项目核对 `--listFilesOnly`，不计 node_modules，受检的 Git 跟踪文件前后均为同一批 595 项。原路径项目独有的 25 个输入中，根工具项目承接 17 个，文档项目承接 7 个，测试项目承接 1 个冒烟脚本。没有找到仓内使用旧路径别名的导入或读取路径项目缓存的消费者。
- 本地输入并集由 858 变为 856。域名组件的生成声明迁到 `.cache/types/docs`，不再匹配 release-toolkit 的两份 `dist/tests/*.d.ts` 生成副本。移除文档项目的 Vue 声明和增量记录后，`pnpm run typecheck` 重新生成 4 份 Vue 声明，根命令和 TypeScript 强制检查均退出 0。Docs Enhance 与两个 Worker 的单测共 91 项通过。
- 隔离样例复用已安装的 Nitro，第三个 Worker 只在根增加项目引用，未调整排除项。原有两个 Worker 和样例同时检查通过。分别在新增测试和未被导入的源码注入类型错误，根 `tsc -b` 两处均报 TS2322，测试因包级和根测试项目共同覆盖而重复报告。该实验验证项目分工，不包含独立安装或部署。样例与临时引用已移除。
