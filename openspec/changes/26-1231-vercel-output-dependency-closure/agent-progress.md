# 当前快照

- 检查点：2027-01-02，P1、P2、P3、H1、H2 调查完成，5/17。[H3](evidence/27-0102-alice.md) API 已验，文档站待验收，H3 总项未完成。没有进入公共工具实现、退役补丁或发布阶段。
- 在途标记：`VC-H3-ALICE-API` 已验收。`VC-H3-ALICE-DOC` 正在串行重建，八包原图解析遇到 403，已改用四包对照。续接先核实原会话、进程、产物和回执，避免重复派发。
- 已验结论：[P1](evidence/26-1231-pilot.md) 能识别静默错版。[P2](evidence/26-1231-notes.md) 在 notes 重现搬运断链，保留链接原文的对照两版均通过。
- 反例：[P3](evidence/26-1231-eams-nov.md) 和 [H1](evidence/26-1231-eams-history.md) 的三份 eams 重建原件在搬运前就缺 Popper 逻辑名。历史 entities 与 VueUse 首错未复现，暂停同条件重跑。
- 最新证据：[H2](evidence/27-0101-lab.md) 两种原件均保留 entities 6 和 7。隐藏源后三组 Content 各 13/13，浏览器 SVG 和预加载仍有异常。按 [交接职责](handoff.md) 分开核对两处记忆，旧 workerd 推断以 R54 订正为准。
- 下一步：回收文档站 `9c3a3ce` 前后的对照，分查 H3、Popper、内存及搬运是否执行。API 的 J 诊断有 20 个入口断链、40 个可加载但越界、90 个独立。禁止调用 GET sync 或访问外部数据。

- 证据：[历史调查](https://github.com/ruan-cat/monorepo/blob/ae43f2d68a006753f862158ce357d57a3a606810/docs/reports/26-1231-vercel-output-symlinks.md) · [阶段报告](https://github.com/ruan-cat/shadcn-docs-nuxt-production-repro/tree/38650276327c3a4677e3575b4df8a6aaa66d7a88/docs/task-artifacts/reports) · [实验设计](design.md)。
