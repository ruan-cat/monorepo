# 当前快照

- 检查点：2027-01-02，P1、P2、P3、H1、H2、[H3](evidence/27-0102-alice.md) 调查完成，6/17。隔离样本仍有失败，未核实当前线上状态。本阶段未实施公共工具变更、合并、部署或发版。
- 批次：`VC-H3-ALICE-API`、`VC-H3-ALICE-DOC` 已验收，H4 尚未派发。
- 已验结论：[P1](evidence/26-1231-pilot.md) 能识别静默错版。[P2](evidence/26-1231-notes.md) 在 notes 重现搬运断链，保留链接原文的对照两版均通过。
- 反例：[P3](evidence/26-1231-eams-nov.md) 和 [H1](evidence/26-1231-eams-history.md) 的三份 eams 重建原件在搬运前就缺 Popper 逻辑名。历史 entities 与 VueUse 首错未复现，暂停同条件重跑。
- 上批证据：[H2](evidence/27-0101-lab.md) 两种原件均保留 entities 6 和 7。隐藏源后三组 Content 各 13/13，浏览器 SVG 和预加载仍有异常。按 [交接职责](handoff.md) 分开核对两处记忆，旧 workerd 推断以 R54 订正为准。
- H3 结论：API 的 J 诊断有 20 个入口断链、40 个可加载但越界、90 个独立。文档站两版隔离 HTTP 分别通过 4/5 和 2/5，后版原件缺 Popper 逻辑名。禁止调用 GET sync 或访问外部数据。
- 候选维护：[实验候选台账](https://github.com/ruan-cat/shadcn-docs-nuxt-production-repro/blob/4d5a055241ddd1940bf384f6433a24f84cfef63f/evidence/27-0102-r64-candidates.md) 中 C01 已回读为 `candidate`。本机向量回填队列有积压。下次先核资源与原记录，复核 C01 语义召回，优先处理 C02 的共享入口反例及 C09 的祖先依赖反例。其余按同一主题查重，只有实际回读为 `candidate` 才计入原生候选。
- 下一步：先确认 H4 的 Windows 隔离环境，核对 Junction、绝对链接、越界、缺目标和环，再与 Linux 等价样本对照。

- 证据：[历史调查](https://github.com/ruan-cat/monorepo/blob/ae43f2d68a006753f862158ce357d57a3a606810/docs/reports/26-1231-vercel-output-symlinks.md) · [阶段报告](https://github.com/ruan-cat/shadcn-docs-nuxt-production-repro/tree/38650276327c3a4677e3575b4df8a6aaa66d7a88/docs/task-artifacts/reports) · [实验设计](design.md)。
