# 第 3 阶段任务

先确认第二阶段证据。隔离试点对照旧版与 7.1.2，核对工作区实际清单，新增路径先补入相应组。 逐条记录命令、结果和提交，跨阶段条件见 [设计](design.md)。发现漏项先按文件补录并重新严格校验。

**启动条件**　用户审核并正式通知后，先按 [Dot 调度和提交约定](../01-26-1225-migrate-tsx-to-vpx/design.md) 核对任务分支、输入 SHA、权限和资源，再开试点。所有重任务在 Dot 上执行。末组为过程证据复核，提交检查逐次执行。

交接读 [进度快照](agent-progress.md) 与 [风险索引](agent-findings.md)。本阶段由 Dot A18 负责最终验收，审核岗统一使用 Extra，effort = X High。通过后由 Dot 负责人更新任务，Codex 只接收短报。

## 1. 试点批次

- [ ] [核查] `packages/skill-router-mcp/tsconfig.json` - 1.1 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `learn-create-compoents-lib/components/tsconfig.json` - 1.2 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/utils/tsconfig.build.json` - 1.3 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。

## 2. 根配置和开发工具

- [ ] [修改] `package.json` - 2.1 固定开发编译器 7.1.2，复核 pnpm exec tsc -v，完成兼容验证后在最终候选将私有根版本改为 5.0.0 并复验。
- [ ] [核查] `tsconfig.base.json` - 2.2 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `tsconfig.json` - 2.3 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `tsconfig.path.json` - 2.4 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `tsconfig.test.json` - 2.5 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `tsconfig.md.json` - 2.6 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `tsconfig.vite-node.json` - 2.7 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [修改] `demos/gh.zou-hong-run.dobang/package.json` - 2.8 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [ ] [修改] `learn-create-compoents-lib/test-app/package.json` - 2.9 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [ ] [修改] `vite-plugins/vite-plugin-ts-alias/package.json` - 2.10 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [ ] [修改] `packages/cf-build-notifier/package.json` - 2.11 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [ ] [修改] `packages/claude-notifier/package.json` - 2.12 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [ ] [修改] `packages/docs-enhance/package.json` - 2.13 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [ ] [修改] `packages/release-toolkit/package.json` - 2.14 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [ ] [修改] `packages/skill-check/package.json` - 2.15 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [ ] [修改] `packages/skill-router-mcp/package.json` - 2.16 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [ ] [修改] `packages/utils/package.json` - 2.17 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [ ] [修改] `packages/vercel-deploy-tool/package.json` - 2.18 固定开发 TypeScript 为同一 7.1.2，保留公开 peer，分包核对 tsc -v 和宿主工具兼容性。
- [ ] [修改] `pnpm-lock.yaml` - 2.19 生成锁文件，冻结重装并比对各 importer、原生平台包及传递版本差异。

## 3. 子项目与类型生成

- [ ] [核查] `demos/gh.zou-hong-run.dobang/tsconfig.json` - 3.1 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `learn-create-compoents-lib/test-app/tsconfig.json` - 3.2 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `vite-plugins/vite-plugin-ts-alias/tsconfig.json` - 3.3 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/cf-build-notifier/tsconfig.json` - 3.4 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/claude-notifier/tsconfig.json` - 3.5 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/docs-enhance/tsconfig.json` - 3.6 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/release-toolkit/tsconfig.json` - 3.7 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/skill-check/tsconfig.json` - 3.8 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/utils/tsconfig.json` - 3.9 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/vercel-deploy-tool/tsconfig.json` - 3.10 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `configs-package/commitlint-config/tsconfig.json` - 3.11 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `configs-package/taze-config/tsconfig.json` - 3.12 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `fork/vitepress-demo-plugin/tsconfig.json` - 3.13 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/domains/tsconfig.json` - 3.14 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/vuepress-preset-config/tsconfig.json` - 3.15 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `tests/tsconfig.json` - 3.16 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `tests/monorepo-1/tsconfig.json` - 3.17 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `tests/useIconEffect/tsconfig.json` - 3.18 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `learn-create-compoents-lib/components/tsconfig.node.json` - 3.19 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `learn-create-compoents-lib/test-app/tsconfig.app.json` - 3.20 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `learn-create-compoents-lib/test-app/tsconfig.node.json` - 3.21 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/generate-code-workspace/tsconfig.node.json` - 3.22 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/utils/tsconfig.types.json` - 3.23 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [核查] `packages/vitepress-preset-config/tsconfig.build.json` - 3.24 按宿主检查解析模式、路径和输入集，仅修复复现的不兼容项，对照 --showConfig 及实际类型检查结果。
- [ ] [验证] `packages/utils/package.json` - 3.25 隔离运行 vue-tsc、TypeDoc 及声明任务，验证打包入口与旧消费者矩阵，列出工具实际使用版本。

## 4. 最终候选与里程碑

- [ ] [修改] `README.md` - 4.1 说明根 5.0.0 的工具版本、脚本调用、升级顺序和回退方法，按文档从干净检出验证命令。
- [ ] [验证] `.github/workflows/ci.yaml` - 4.2 按设计重放完整 CI、工作区叶子检查、文档、脚本、装包矩阵及 Windows 冒烟，记录最终 SHA 和所有失败处置。
- [ ] [验证] `package.json` - 4.3 核对根版本、各包兼容结论、基线与最终 SHA，核查三枚附注标签候选无冲突并记录映射，不执行打标或发布。

## 5. Dot 交接与独立复核

- [ ] [验证] `commitlint.config.cjs` - 5.1 按最终提交图核对每组消息、兼容结论、根版本和任务映射。
- [ ] [验证] `.github/workflows/ci.yaml` - 5.2 A18（Extra，X High）对最终 SHA 核对所有证据、三站重跑、Windows 实测和云资源回收，分别报告失败及未测数量。
