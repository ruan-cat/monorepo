# 当前快照

- 检查点：2026-12-31，P1、P2、P3 和 H1 调查完成，4/17。尚未修改公共工具、退役补丁或发版。
- 在途标记：`VC-H1-9BB2-01` 已复核，Dot 回报本批两棵构建树已清理。无在途构建。喜鹊仍待核实，优先 Dot 原生 Luna，单机串行构建。
- 已验结论：[P1](evidence/26-1231-pilot.md) 能识别静默错版。[P2](evidence/26-1231-notes.md) 在 notes 重现搬运断链，保留链接原文的对照两版均通过。
- 反例：[P3](evidence/26-1231-eams-nov.md) 和 [H1](evidence/26-1231-eams-history.md) 的三份 eams 重建原件在搬运前就缺 Popper 逻辑名。历史 entities 与 VueUse 首错未复现，暂停同条件重跑。
- 下一步：H2 已只读回查 R53、R22、R46、R52，未运行新实验。先锁定任务文件名和 `experiments/control.json` 的 Nuxt 4 基线。按设计 2.3、5.1 区分 standalone 和 Vercel，验证真实正文、指纹路由与 404。

- 证据：[历史调查](https://github.com/ruan-cat/monorepo/blob/ae43f2d68a006753f862158ce357d57a3a606810/docs/reports/26-1231-vercel-output-symlinks.md) · [阶段报告](https://github.com/ruan-cat/shadcn-docs-nuxt-production-repro/tree/38650276327c3a4677e3575b4df8a6aaa66d7a88/docs/task-artifacts/reports) · [实验设计](design.md)。
