# 当前快照

- 检查点：2027-01-02，P1、P2、P3、H1、H2 调查完成，5/17。H3 开工。没有进入公共工具实现、退役补丁或发布阶段。
- 在途标记：`VC-H2-CE61-01` 已复核。Dot 回报已恢复源目录、停止进程并回收专属树。H3 `VC-H3-ALICE-API` 已接单。Dot 配置为 1 名 GPT-6.2 Astra High、2 名 GPT-6 Luna Low。首条命令已验证临时读写成功，缺少 cgroup 导致返回码 1，不能据此判定构建失败。`VC-H3-ALICE-DOC` 尚未派发。恢复时先按标记查原会话、进程、产物和回执，核实前不判定已启动或完成，也不重复派发。喜鹊待核实，继续优先使用原生 Luna。
- 已验结论：[P1](evidence/26-1231-pilot.md) 能识别静默错版。[P2](evidence/26-1231-notes.md) 在 notes 重现搬运断链，保留链接原文的对照两版均通过。
- 反例：[P3](evidence/26-1231-eams-nov.md) 和 [H1](evidence/26-1231-eams-history.md) 的三份 eams 重建原件在搬运前就缺 Popper 逻辑名。历史 entities 与 VueUse 首错未复现，暂停同条件重跑。
- 最新证据：[H2](evidence/27-0101-lab.md) 两种原件均保留 entities 6 和 7。隐藏源后三组 Content 各 13/13，浏览器 SVG 和预加载仍有异常。按 [交接职责](handoff.md) 分开核对两处记忆，旧 workerd 推断以 R54 订正为准。
- 下一步：SmallAliceWeb 旧 API 先核对共享实现与只读查询路径，先查工具版本变化（`0f3f719`），再用同一份原件对照搬运开关（`0509a6f`）。禁止调用 GET sync 或访问外部数据。文档站按 `9c3a3ce` 前后分查 H3、Popper、内存及搬运是否实际执行。

- 证据：[历史调查](https://github.com/ruan-cat/monorepo/blob/ae43f2d68a006753f862158ce357d57a3a606810/docs/reports/26-1231-vercel-output-symlinks.md) · [阶段报告](https://github.com/ruan-cat/shadcn-docs-nuxt-production-repro/tree/38650276327c3a4677e3575b4df8a6aaa66d7a88/docs/task-artifacts/reports) · [实验设计](design.md)。
