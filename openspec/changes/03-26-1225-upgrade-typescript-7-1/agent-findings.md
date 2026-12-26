# 类型与集成风险

## 已验证的边界

- 33 份配置分别复核了输入、解析和类型诊断。原生 `--noEmit` 返回 0 的有 22 份，其中测试应用根配置只组织项目引用。项目引用的 app 叶子与组件库、fork 演示插件共 3 份原生检查不能直接解析 Vue SFC，改用真实 Vue 宿主复验通过。没有增加 `skipLibCheck`、`noCheck` 或删除输入来消除报错。
- 旧 tsup 与新 tsdown 的三站真实浏览器结果、消费入口和许可检查详见 [第二阶段](../02-26-1225-migrate-tsup-to-tsdown/agent-progress.md)。应用预设站的注册补丁后，原来的 compiler-sfc 失败已消除。
- Windows 上 Vitest 多进程同时执行时出现过超时。多个文档站同时执行 Nolebase Git Changelog 插件也曾竞争同一 Git 配置锁。复测保持原断言和超时，限制并发，不修改 CI 门禁。

## 仍需处理

- 原生检查 11 份返回非零。除上述 3 份 Vue 宿主项目外，6 份根配置存在模板、跨项目文件、输出覆盖或类型问题。Markdown 项目仅供 Volar 识别，纯 tsc 报 TS18003；vite-node 试验配置的 rootDir 指向不存在的 utils。Utils 的试验性 CommonJS 配置与 import.meta 等冲突，正式声明配置通过。VitePress 预设独立类型检查剩余第三方声明诊断，不能用生产构建通过代替。
- 外部装包的 33 组严格类型正例仍有 7 组出现诊断，含可选宿主、非公开相对路径和旧版 TS 的 Vue 类型兼容问题。逐条新旧对照见 [消费报告](../02-26-1225-migrate-tsup-to-tsdown/agent-evidence/26-1226-tar-consumers.md)。公开范围不缩窄，未经处置不签最终里程碑。
- pnpm peers check 尚有 @types/node、@vitest/ui、katex、unplugin-vue-router、vitepress、vue-tsc 六类提示。TS 7.1.2 的直接工作区编译器与旧版工具内部依赖已分开核实。
- 原始规划要求的 Linux 完整 tester 仅在推送 dev 后运行。当前 PR 的 Linux 和 Windows 检查、独立 Windows 全量回归分别记录。不能把跳过的 job 计入通过数。仅记录三个标签候选，未创建、移动或推送标签。
