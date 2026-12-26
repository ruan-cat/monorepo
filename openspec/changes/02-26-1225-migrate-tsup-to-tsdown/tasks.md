# 第 2 阶段任务

先核对第一阶段证据并保存 12 包旧产物清单。试点用隔离依赖显式指定配置。每包在切换前完成装包对照。 逐条记录命令、结果和提交，跨阶段条件见 [设计](design.md)。发现漏项先按文件补录并重新严格校验。

**启动条件**　用户审核并正式通知后，先按 [Dot 调度和提交约定](../01-26-1225-migrate-tsx-to-vpx/design.md) 核对任务分支、输入 SHA、权限和资源，再开试点。所有重任务在 Dot 上执行。末组为过程证据复核，提交检查逐次执行。

交接读 [进度快照](agent-progress.md) 与 [风险索引](agent-findings.md)。本阶段由 Dot A13 审核构建、视觉与提交，审核岗统一使用 Astra，effort = X High。通过后由 Dot 负责人更新任务，Codex 只接收短报。

## 1. 试点批次

- [x] [新增] `configs-package/taze-config/tsdown.config.ts` - 1.1 显式配置并对照旧产物验证 ESM cli 与声明及 bin 可执行性。
- [ ] [新增] `packages/domains/tsdown.config.ts` - 1.2 显式配置并对照旧产物验证 IIFE 文件名、全局行为和 ESM/CJS 双入口。
- [x] [新增] `packages/skill-check/tsdown.config.ts` - 1.3 显式配置并对照旧产物验证 index 与 cli 的自包含 ESM、无拆包和许可清单。

## 2. 基础包与多格式

- [ ] [修改] `configs-package/taze-config/package.json` - 2.1 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 ESM cli 与声明及 bin 可执行性。
- [ ] [删除] `configs-package/taze-config/tsup.config.ts` - 2.2 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [ ] [修改] `packages/domains/package.json` - 2.3 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 IIFE 文件名、全局行为和 ESM/CJS 双入口。
- [ ] [删除] `packages/domains/tsup.config.ts` - 2.4 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [ ] [新增] `configs-package/commitlint-config/tsdown.config.ts` - 2.5 显式配置并对照旧产物验证 CJS index 与 cli，实际加载 Commitlint 配置。
- [ ] [修改] `configs-package/commitlint-config/package.json` - 2.6 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 CJS index 与 cli，实际加载 Commitlint 配置。
- [ ] [删除] `configs-package/commitlint-config/tsup.config.ts` - 2.7 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [ ] [新增] `vite-plugins/vite-plugin-ts-alias/tsdown.config.ts` - 2.8 显式配置并对照旧产物验证 ESM 插件加载和 vite 外部化，隔离核查旧 TS 4.9。
- [ ] [修改] `vite-plugins/vite-plugin-ts-alias/package.json` - 2.9 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 ESM 插件加载和 vite 外部化，隔离核查旧 TS 4.9。
- [ ] [删除] `vite-plugins/vite-plugin-ts-alias/tsup.config.ts` - 2.10 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [ ] [新增] `packages/release-toolkit/tsdown.config.ts` - 2.11 显式配置并对照旧产物验证四入口双格式、不拆包及 watch 增量更新。
- [ ] [修改] `packages/release-toolkit/package.json` - 2.12 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证四入口双格式、不拆包及 watch 增量更新。
- [ ] [删除] `packages/release-toolkit/tsup.config.ts` - 2.13 新配置通过后删除，确认无旧配置引用并从空目录复建。

## 3. 工具和文档包

- [ ] [新增] `packages/claude-notifier/tsdown.config.ts` - 3.1 显式配置并对照旧产物验证 CJS、node-notifier 外置、素材复制与 watch。
- [ ] [修改] `packages/claude-notifier/package.json` - 3.2 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 CJS、node-notifier 外置、素材复制与 watch。
- [ ] [删除] `packages/claude-notifier/tsup.config.ts` - 3.3 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [ ] [新增] `packages/vercel-deploy-tool/tsdown.config.ts` - 3.4 显式配置并对照旧产物验证 ESM index 和 cli，vercel 外置且未安装时可安全导入。
- [ ] [修改] `packages/vercel-deploy-tool/package.json` - 3.5 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 ESM index 和 cli，vercel 外置且未安装时可安全导入。
- [ ] [删除] `packages/vercel-deploy-tool/tsup.config.ts` - 3.6 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [ ] [新增] `packages/docs-enhance/tsdown.config.ts` - 3.7 显式配置并对照旧产物验证多入口拆包及补丁版 diagview 内联，严格检查生成声明。
- [ ] [修改] `packages/docs-enhance/package.json` - 3.8 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证多入口拆包及补丁版 diagview 内联，严格检查生成声明。
- [ ] [删除] `packages/docs-enhance/tsup.config.ts` - 3.9 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [ ] [新增] `packages/vitepress-preset-config/tsdown.config.ts` - 3.10 显式配置并对照旧产物验证多入口、主题样式及文档站实际加载。
- [ ] [修改] `packages/vitepress-preset-config/package.json` - 3.11 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证多入口、主题样式及文档站实际加载。
- [ ] [删除] `packages/vitepress-preset-config/tsup.config.ts` - 3.12 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [ ] [新增] `packages/vuepress-preset-config/tsdown.config.ts` - 3.13 显式配置并对照旧产物验证 ESM 入口与原声明策略，检查 VuePress 加载。
- [ ] [修改] `packages/vuepress-preset-config/package.json` - 3.14 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 ESM 入口与原声明策略，检查 VuePress 加载。
- [ ] [删除] `packages/vuepress-preset-config/tsup.config.ts` - 3.15 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [ ] [新增] `packages/utils/tsdown.config.ts` - 3.16 显式配置并对照旧产物验证四组目录、yaml 外置、兼容依赖内联及 CLI，连续构建不互删。
- [ ] [修改] `packages/utils/package.json` - 3.17 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证四组目录、yaml 外置、兼容依赖内联及 CLI，连续构建不互删。
- [ ] [删除] `packages/utils/tsup.config.ts` - 3.18 新配置通过后删除，确认无旧配置引用并从空目录复建。

## 4. 独立检查器

- [ ] [修改] `packages/skill-check/scripts/creator-bundle.mjs` - 4.1 迁移构建调用和模块来源分析，缺失许可证或意外外部引用时拒绝生成，验证负例。
- [ ] [修改] `packages/skill-check/tests/distribution.test.ts` - 4.2 迁移复制与依赖断言，验证无工作区链接的 CLI 可独立运行，异常样本失败。
- [ ] [修改] `packages/skill-check/package.json` - 4.3 替换本包 tsup 开发依赖及 build、已有 watch 调用，保留前后处理，装包验证 index 与 cli 的自包含 ESM、无拆包和许可清单。
- [ ] [删除] `packages/skill-check/tsup.config.ts` - 4.4 新配置通过后删除，确认无旧配置引用并从空目录复建。
- [ ] [生成] `ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs` - 4.5 仅用 pnpm --filter @ruan-cat/skill-check run creator:bundle 重建，运行 creator:check 并核对许可、离线诊断和两次结果一致性。
- [ ] [验证] `ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md` - 4.6 依据源码归属核对回归题，运行 python -X utf8 -B tests/ruancat-skill-creator/review_changes.py 和 python -X utf8 -B -m unittest discover -s tests/ruancat-skill-creator，记录结果。

## 5. 规则与集成

- [ ] [修改] `.agents/skills/package-linter/SKILL.md` - 5.1 同步建包配置示例、依赖和 bin 规则，用多格式和 CLI 样本复核，防止重新引入 tsup。
- [ ] [修改] `pnpm-lock.yaml` - 5.2 用 pnpm 生成锁定结果，检查 12 个 importer 和冻结安装。
- [ ] [验证] `.github/workflows/ci.yaml` - 5.3 按设计云端重放第一阶段和 12 包冷构建、二次构建、装包消费及负例，记录差异和 SHA。

## 6. Dot 交接与独立复核

- [ ] [验证] `demos/docs-enhance-docus/package.json` - 6.1 A10 在 Dot 对照两版生产构建，每版核对 12 个页面组合和附加交互，交付截图、测量和错误记录。
- [ ] [验证] `demos/docs-enhance-fumadocs/package.json` - 6.2 A11 在 Dot 对照两版生产构建，每版核对 12 个页面组合和附加交互，交付截图、测量和错误记录。
- [ ] [验证] `demos/docs-enhance-vitepress/package.json` - 6.3 A12 在 Dot 对照两版生产构建，每版核对 12 个页面组合和附加交互，交付截图、测量和错误记录。
- [ ] [验证] `demos/docs-enhance-content/README.md` - 6.4 A13（Astra，X High）独立审图，复测三站键盘、主题、表格及图形，附差异处置与清理结果。
- [ ] [验证] `commitlint.config.cjs` - 6.5 逐组核对构建包提交范围、消息预检和 PR head，复核 12 包装包证据。
