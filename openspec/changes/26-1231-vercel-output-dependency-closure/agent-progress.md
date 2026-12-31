# 当前快照

- 检查点：2026-12-31，P1 和 P2 已签收，2/17。P3 只复核 eams 11 月最后一轮 Popper，输入 `c5529ec`。
- 当前任务：`VC-P3-9BB2-01` 已由 Dot 接单。断线先回读原会话、进程和原件，不要重复派发。
- 最近验证：[P2 真实 CLI](evidence/26-1231-notes.md) 覆盖 48 个位置，旧版 15/24 通过独立检查，恢复版 24/24。未访问生产。
- 限制：喜鹊暂缓，优先 Dot 原生 Luna。实际 CPU、内存配额未知，串行构建。P3 的旧 CLI 不支持 A2，按不适用记录。
- 下一步：先验原件、别名和 `placements` 的实际导出，再按复制策略和三态对比。若早于复制失败，保存首错与反证。

- 证据：[历史调查](https://github.com/ruan-cat/monorepo/blob/ae43f2d68a006753f862158ce357d57a3a606810/docs/reports/26-1231-vercel-output-symlinks.md) · [阶段报告](https://github.com/ruan-cat/shadcn-docs-nuxt-production-repro/tree/38650276327c3a4677e3575b4df8a6aaa66d7a88/docs/task-artifacts/reports) · [实验设计](design.md)。
