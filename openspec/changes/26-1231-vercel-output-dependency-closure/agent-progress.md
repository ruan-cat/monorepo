# 当前快照

- 检查点：2026-12-31，三项试点完成，3/17。H1 复查 eams 在 8 月与 4 月的历史输入。
- 在途标记：`VC-H1-9BB2-01` 已由 Dot 接单。恢复时先核查原任务、快照和回执，禁止重复派发。
- 已验结论：[P1](evidence/26-1231-pilot.md) 可检出静默错版；[P2](evidence/26-1231-notes.md) 在 notes 重现搬运断链；[P3](evidence/26-1231-eams-nov.md) 在 11 月 eams 原件上已复现 Popper 逻辑别名缺失。
- 限制：喜鹊暂缓，优先 Dot 原生 Luna。串行高内存构建。历史 4.25.0 的显式解引用不适用。没有实施或发布工具修复。
- 下一步：分别核对 `d22d89a` 的组件库前置构建与 entities 子路径、`1b7778f` 的源码别名与 VueUse 多版本。保留每轮首错和独立结论。

- 证据：[历史调查](https://github.com/ruan-cat/monorepo/blob/ae43f2d68a006753f862158ce357d57a3a606810/docs/reports/26-1231-vercel-output-symlinks.md) · [阶段报告](https://github.com/ruan-cat/shadcn-docs-nuxt-production-repro/tree/38650276327c3a4677e3575b4df8a6aaa66d7a88/docs/task-artifacts/reports) · [实验设计](design.md)。
