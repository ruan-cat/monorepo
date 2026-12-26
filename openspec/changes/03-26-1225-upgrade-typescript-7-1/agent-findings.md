# 类型与集成风险

## 已验证的边界

- 33 份配置的三项原生检查均已返回 0。根配置和练习应用入口只组织引用，完整类型检查通过生成的 Nuxt 配置与真实 Vue 声明覆盖叶子项目。复现步骤、输入对照和剩余模板限制见 [根项目复验](agent-progress.md#根项目复验)。
- 旧 tsup 与新 tsdown 的三站真实浏览器结果、消费入口和许可检查详见 [第二阶段](../02-26-1225-migrate-tsup-to-tsdown/agent-progress.md)。应用预设站的注册补丁后，原来的 compiler-sfc 失败已消除。
- Windows 上 Vitest 多进程同时执行时出现过超时。多个文档站同时执行 Nolebase Git Changelog 插件也曾竞争同一 Git 配置锁。复测保持原断言和超时，限制并发，不修改 CI 门禁。

## 仍需处理

- 运行 `pnpm run typecheck` 前须构建工作区。只运行根 `tsc -p` 不会检查引用图。两份未渲染的 Markdown 模板仍须由实际渲染宿主处理。
- 原始装包正例 28/33，五组历史诊断单独延期。见 [五组延期项和完整包指纹](../02-26-1225-migrate-tsup-to-tsdown/agent-evidence/26-1227-tar-consumers.md)。修补依赖后的宿主结果只用于归因，不替换原始统计。新的失败位置不在本次延期范围。
- VueUse 的五泛型重载在 [TypeScript #58756](https://github.com/microsoft/TypeScript/issues/58756) 描述的场景受影响。上游形式的独立样本在 5.5.4 仍报 TS2383，5.6.2 通过。保留已有重载和公开 peer 范围。`skipLibCheck`、`noCheck` 与工作区别名不得用于装包验收。
- pnpm peers check 尚有 @types/node、@vitest/ui、katex、unplugin-vue-router、vitepress、vue-tsc 六类提示。TS 7.1.2 的直接工作区编译器与旧版工具内部依赖已分开核实。
- 原始规划要求的 Linux 完整 tester 仅在推送 dev 后运行。当前 PR 的 Linux 和 Windows 检查、独立 Windows 全量回归分别记录。不能把跳过的 job 计入通过数。仅记录三个标签候选，未创建、移动或推送标签。
