# 从这里接手 Vercel 依赖闭包专项

**每次续接先回到这三个问题。** 原始产物能否脱离仓库运行？只改搬运能否逆转故障？哪些补丁因此可以安全退役？每次切换批次、出现反证或恢复会话时，在对话里简述当前假设、已经证实的范围和下一个最小验证。不要创建定时提醒。

## 1. 当前边界

2026-12-31 评审决定由 `monorepo` 维护公共工具，由 `shadcn-docs-nuxt-production-repro` 保存实验证据。八仓范围、Dot 分工、低成本调研和分环境验收已写入本变更。当前阶段只交规划与阶段报告供审阅。未启动新一轮 Dot、未进入实现、未改消费仓补丁。旧会话的操作权限不能沿用为后续发布依据。

## 2. 第一次安全检查

在包含该变更的公共仓工作树根执行以下只读命令。预期变更根指向本检出，四个规划工件齐备，严格校验通过。CLI 显示规划完成不代表实验完成。

```sh
git status --short --branch
git rev-parse HEAD
openspec status --change 26-1231-vercel-output-dependency-closure --json
openspec validate 26-1231-vercel-output-dependency-closure --strict
```

若当前检出没有变更，先查原任务分支 `task-vercel-closure-plan-b7552312` 与实际归属，不在另一个检出创建同名变更。规划基线为 `469bc99b5fd05c05e6474b454cad9a88cfdf80c7`，接手时重新取当前 HEAD。

1. 先读 [提案](proposal.md)、[实验设计](design.md) 和 [可移植性契约](specs/vercel-output-portability/spec.md)，明确哪些是决定、证据和待验证假设。
2. 读取 [唯一任务清单](tasks.md)。检查 `agent-progress.md`、`agent-findings.md` 所在目录与变更一致，再读 [当前快照](agent-progress.md) 和 [会改变行动的发现](agent-findings.md)。
3. 打开 [实验仓阶段报告和可编辑源稿](https://github.com/ruan-cat/shadcn-docs-nuxt-production-repro/tree/38650276327c3a4677e3575b4df8a6aaa66d7a88/docs/task-artifacts/reports)。下载 HTML 后阅读，GitHub 预览只展示源码。报告中的勾选不改变本清单。核对 [原始调查表](https://github.com/ruan-cat/monorepo/blob/ae43f2d68a006753f862158ce357d57a3a606810/docs/reports/26-1231-vercel-output-symlinks.md#L115-L155) 及实验仓对应提交。历史样本与当前仓库可能已经不同。
4. 尚在审阅时到此为止。明确启动后按 P1 起步，先验证 Dot 内部 Astra、喜鹊等模型与云端浏览器的实际能力。已有运行标识先在原会话核对状态。每次只推进一个清单项，批内可并行采证。

## 3. 交接、反证与暂停

- **反问自己的证据。** 即使全部文件一致，副本也可能仍从祖先仓库解析依赖。即使路由可导入，也可能返回错误版本或空内容。用仓库外、源隐藏、不同主版本标记和目标文章独立检验。若 eams 在原件就失败，立即撤回该样本的复制归因。
- 历史锁文件、平台命令、工具版本和分发包完整性都要重新核对。文档之间的一致可能来自共同误判。不能从“已内联后成功”推导“所有内联都多余”。
- 每项结束先复核失败和未测的分母，再在清单标记。覆盖更新快照，去重并修正过期发现。把详细证据放入实验仓，写明完整提交与文件位置，公共仓保留短摘要和下一步。
- 受阻时保留样本与证据，记录最后可复跑的命令、缺项、恢复条件和负责人。权限不明、隔离不可信、同类失败连续三次或产品取舍改变时暂停对应操作。不要重装共享依赖、重复派单或降低断言。仅当用户另行决定时才进入发版或生产变更。
