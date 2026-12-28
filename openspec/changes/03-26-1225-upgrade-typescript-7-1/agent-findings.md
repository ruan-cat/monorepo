# 类型与集成风险

## 合入后的状态

- **普通布局的根类型检查已通过。** Docs Enhance 的 9 条诊断已解决，测试与文档声明已分开。见 [项目分工与复验](tasks.md#15-退役路径项目分开测试检查与文档声明)。[装包与布局复验](agent-evidence/26-1228-type-consumers.md) 记录了 5 组独立消费故障、17 条第三方声明诊断和 Windows 跨盘全局虚拟存储的额外失败。
- [根项目复验](agent-progress.md#根项目复验) 中 33 份配置的成功结果属于早期快照。后续入口按 32 个项目核对引用图，另行检查 Vue 声明。两个统计口径分开保留。
- [第二阶段](../archive/26-1228-02-26-1225-migrate-tsup-to-tsdown/agent-progress.md) 的站点手动注册已撤去。后续跟踪 Vue 编译器临时依赖规则、Twoslash 的 Shiki 版本差异和 load-tsconfig 缺失声明，复验条件见任务清单第 6、7 节。
- Windows 上 Vitest 多进程同时执行时出现过超时。多个文档站同时执行 Nolebase Git Changelog 插件也曾竞争同一 Git 配置锁。复测保持原断言和超时，限制并发，不修改 CI 门禁。

## 仍需处理

- 运行 `pnpm run typecheck` 前须构建工作区。只运行根 `tsc -p` 不会检查引用图。两份未渲染的 Markdown 模板仍须由实际渲染宿主处理。
- [原始装包矩阵](../archive/26-1228-02-26-1225-migrate-tsup-to-tsdown/agent-evidence/26-1227-tar-consumers.md) 与重新打包的 12 个包均为正例 28/33、负例 33/33。5 组失败的诊断位置和错误码相同。改变依赖的宿主只用于归因，不替换原始统计。新的失败位置不在本次延期范围。
- VueUse 的五泛型重载受 [TypeScript #58756](https://github.com/microsoft/TypeScript/issues/58756) 影响。固定本次 Utils tar 与主宿主，5.5.4 仍报 TS2383，5.6.2 通过且错误请求字段被拒绝。保留已有重载和公开 peer 范围。`skipLibCheck`、`noCheck` 与工作区别名不得用于装包验收。
- pnpm peers check 尚有 @types/node、@vitest/ui、katex、unplugin-vue-router、vitepress、vue-tsc 六类提示。TS 7.1.2 的直接工作区编译器与旧版工具内部依赖已分开核实。
- 原始规划要求的 Linux 完整 tester 仅在推送 dev 后运行。PR 的 Linux 和 Windows 检查、独立 Windows 全量回归分别记录，跳过的 job 不计入通过数。

## 迁移标记

`toolchain/v4.1.1-before` 指向迁移前的 `a23ff0d4`，`toolchain/v5.0.0-after` 和 `@ruan-cat-monorepo/root@5.0.0` 均指向合入点 `053798a2`。
