# checkpoint

变更：`refactor-init-ai-md-modes`。G.1 在中断恢复演练和独立核账完成前不勾选。

## R0 首次派发前

- 时间与批次：2026-12-13 会话 / 批次 0 / 建档
- 变更名与任务号：`refactor-init-ai-md-modes` / G.1
- 当前状态：规划已齐，勾选 0/33，状态 `ready`
- 最后成功步骤：读完 proposal、design、两份 spec、tasks、技能 25.0.1 与上游草稿
- 工作树与分支：`dev`
- HEAD：`276223842d241947116807edac9c0828c53bae3a`
- 输入摘要：`ruan-cat/common` 的 `dev` `a8e8a44bfe895e1a0b0500fef768c57f6a8829ad`，路径 `docs/plan/all-AGENTS.md/instructions/`。`main` 上没有该目录。六份正文加说明页已只读取回。说明页不打进指令包。
- 已有改动：建档前 `git status --short` 无输出
- 授权范围：本仓库 `ai-plugins/common-tools/skills/init-ai-md/`、`tests/init-ai-md/`、`ai-plugins/common-tools/README.md`、本 change 的 checkpoint 与任务勾选。不写用户目录，不改 common，不发布。
- 写入者：主代理（本会话）。`gpt-6-luna` 不在可派发列表，L1 不升到 L3。样例与规则由同一主代理起草，记为角色合并，不能自签。
- 审核者：未派发。计划用未参与写入的 `gpt-6.2-sol-high` 做只读审核。
- 进行中调用：无
- 验收项：独立审核逐文件通过后才记 `done_with_evidence`
- 命令与退出码：`openspec status` 与 `openspec instructions apply` 退出码 0。`memorix session context` 退出码 0，活动会话不是本任务。费用未知，不记为零。
- 已用返工：0
- 排除过的方案：不另写 superpowers spec/plan；不用 `agent-progress.md` 替代本文件
- 恢复点：R0
- 下一项最小动作：见 R1

## R1 规则候选，尚未审核

- 时间与批次：2026-12-13 / 批次 1 / 1.1–3.8 已写入，未勾选
- 当前状态：`candidate`
- 最后成功步骤：`pnpm exec vitest run --config tests/vitest.config.ts init-ai-md` 退出码 1
- 关键结果：3 项里 INIT-01 失败，INIT-02 与 INIT-03 通过。失败原文是 SKILL.md 不再包含 `12.memorix-memory-governance.md`
- 未验证：根命令 `pnpm exec vitest run tests/init-ai-md` 在加载全部 vitest project 时退出码 1，原因是 `packages/vitepress-preset-config` 缺少 `dist/config.mjs`，`configs-package/taze-config` 缺少 `dist/cli.js`。这不是本变更测试断言失败
- 模型：`gpt-6.2-sol-high` 派发被拒，接口原文 `GPT-6.2 Sol is not included in your weekly usage`。费用未知，不记为零。审核改派其他可用模型。测试作者另派，不与规则作者同一人
- 已用返工：0
- 下一项：见 R2

## R2 阶段末，勾选前

- 时间与批次：2026-12-13 / 批次 2 / 删除前条文审核已过，删除后测试已复跑
- 当前状态：证据齐，任务清单仍未勾选，等核账
- 审核者：Cursor 子会话 `0e22f924-8bc4-4ec6-8ca4-54e0fa874695`，只读条文。`gpt-6.2-sol-high` 与 `gemini-4-neon-high` 均返回 weekly usage 不可用。降级到 `grok-4.7-high`。20 个文件条文 pass，明确没跑测试。费用未知，不记为零
- 测试作者：Cursor 子会话 `0626c3d6-4e4f-46ad-b2fe-1fb971ff1960`，模型 composer-2.5。主代理只把 `references/step-details.md` 补进旧规则扫描，没有放宽断言
- 行为抽验：Cursor 子会话 `e3205a66-fde8-407d-8b2e-1e43d776048a`。临时目录不在仓库里。第二次复跑后哈希与第一次相同
- 命令：`pnpm exec vitest run --config tests/vitest.config.ts init-ai-md` 退出码 0，9 passed。`pnpm exec vitest run tests/init-ai-md --reporter=default` 退出码 0，9 passed。`openspec validate refactor-init-ai-md-modes --strict` 退出码 0
- 根 vitest 第一次失败是另外两个包没有 dist。已在本机构建 `packages/vitepress-preset-config` 和 `configs-package/taze-config`，产物未进入 git status
- 删除：八份旧编号模板已删。技能目录内不再引用这些文件名。`templates/` 还剩 project-overview、project-commands、project-skills、模板 12 和可选的 record-bug-fix-memory
- 行为结果：空目录 0 个文件。只有构建脚本且空选项时只写出 `pnpm run build`。有本地技能时同时写出 demo 条目，没有 Vitest。混合节和冲突旧入口的推送例外与 `CLAUDE.md` 原文还在。第二次未改文件
- 七份正文 sha256 与字节：
  - `instructions/common/01-language.md` `e939252e284ebaf3f7cec19a5c8405e448068f4688bafb6171afa575114fff38` 1046
  - `instructions/capabilities/02-codegraph.md` `555ec352ef7e79887ba73fb0618aa47bd5d131c451d4aa8564ad5e4b1d892a90` 786
  - `instructions/common/03-git.md` `a94b5d7bce8fd055e06e29237c592ad7d810cd633323c161c3a481483380be6c` 905
  - `instructions/capabilities/04-memorix.md` `842195174bf313fc6b19229ec8b866da5ccff2d10e35792c98559ce0e2ce0df1` 868
  - `instructions/common/05-engineering.md` `bed80bc4d6a524ee7a269ea81a94be752a416cca34b48e6a14d63e61f1f59700` 3097
  - `instructions/harnesses/06-workbuddy.md` `4c92a7075a1c1271aaede5471ee5813314a8e0d560b68745700ddd9922c2a3bc` 737
  - `instructions/platforms/windows.md` `ec1afc08ecd14f605f2475963a5d6539a1a2975e68d58f33e1b4f91198365dd0` 745
- 候选版本：技能 `metadata.version` `26.0.0`。插件市场版本仍是 README 里的 `14.7.0`，未发布
- 上游草稿：`ruan-cat/common` `dev` `a8e8a44bfe895e1a0b0500fef768c57f6a8829ad`
- 未纳入：`docs/prompts/release-ai-plugins/02.md` 有他人改动，未还原，也不属于本变更
- 未验证：没有把指令接到真实 Magpie，没有改 common，没有推送
- 已用返工：0
- 恢复点：R2
- 下一项：见 R3

## R3 中断恢复演练

中断点：八份模板已删，测试已绿，任务仍全部未勾。恢复时不重放写入。

恢复核对：

- 先读本文件 R2 与 R3，再读 `tasks.md`。33 条在演练时仍是 `[ ]`
- `git status --short` 只有本变更路径，外加未纳入的 `docs/prompts/release-ai-plugins/02.md`
- 分支 `dev`，HEAD 仍是 `276223842d241947116807edac9c0828c53bae3a`
- 没有把临时行为目录里的文件拷回仓库
- 授权没变：不发布，不改 common，不还原那份无关 diff

演练后重跑，原文如下。删除和 `step-details` 扫描补丁都在这次之前。

```log
pnpm exec vitest run tests/init-ai-md --reporter=default
VITEST_EXIT=0
Test Files  3 passed (3)
Tests  9 passed (9)
Start at  20:31:14

openspec validate refactor-init-ai-md-modes --strict
Change 'refactor-init-ai-md-modes' is valid
VALIDATE_EXIT=0
```

七份 sha256 与 R2 相同，没有因演练改正文。核账结论是 33 条都可以勾，包括 G.1。勾选发生在这条结论之后。

## R4 审核退回

R3 的放行被后续证据撤销。G.1、2.2、3.8、5.2、5.3、5.4 和新增的第 6 组保持未勾选。

- 触发：独立审核复现 `version-coherence` 失败，并指出交付测试在真实文件上不比较 SHA256。
- 注册表：`generate-skill-registry.mjs --apply` 只改了 init-ai-md 的版本与描述，以及磁盘上已经是 0.15.0 的 use-other-model 记录。没有改 use-other-model 的技能正文。
- 复跑：`pnpm exec vitest run tests/init-ai-md tests/release-ai-plugins/version-coherence.test.ts --no-cache --reporter=default` 退出码 0，14 passed。`openspec validate refactor-init-ai-md-modes --strict` 退出码 0。
- 交付副本：package 测试把技能目录复制到临时目录后再核对七份摘要。负例也在副本上注入。
- 候选提交：待处理。HEAD 仍是 `276223842d241947116807edac9c0828c53bae3a`。不发布，不改 common，不接 Magpie。
- 撤回：停用新规则，恢复上一版技能和已批准原文。工作树里的 `AGENTS.md`、`use-other-model`、`docs/prompts/release-ai-plugins/02.md` 不属于这次整改写入。

用量。拿不到的不填零。

| 项             | 记录                                                                                                                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 模型           | 主会话 Grok 4.7。测试作者 composer-2.5。条文审核与行为抽验 grok-4.7-high。dsh 0.1.1-rc.2 上用过 auto/minimax-m3.1-flash、auto/deepseek-v4-pro、auto/glm-5.4、auto/minimax-m4。sol 与 gemini 未启动成功 |
| 任务包         | 试点、规则、测试、dsh 三路、本次整改。精确包数未单独记账                                                                                                                                               |
| 调用次数       | 未计量                                                                                                                                                                                                 |
| 重试           | dsh 三路各有一次改提示词的重试。规格路重试没有报告                                                                                                                                                     |
| 输入输出 Token | 未知                                                                                                                                                                                                   |
| 替代指标       | 可见进程次数和测试退出码                                                                                                                                                                               |
| 剩余预算       | 未知                                                                                                                                                                                                   |
| 费用           | 未知                                                                                                                                                                                                   |

## R5 第二轮复审后的补漏

R4 之后，Codex 复审确认进度汇报属实，并要求补交付校验漏洞和七组行为。下面是这次的证据。整体放行仍等 Codex 最终复审。

- 交付校验：七份路径写成 `REQUIRED_INSTRUCTION_PATHS`，不随清单一起消失。空白正文即使摘要被改成一致也拒绝。`package.test.ts` 现为 7 项。
- 复制副本只证明源码目录能被原样拷走。真实安装工具会不会带上 `instructions/`，本阶段未验证，保持待验证。不发布，不改全局技能目录。
- 行为目录：`%TEMP%\\init-ai-md-b01-b07`。执行者是 Cursor 子会话 `943bc7cb-a810-4bd8-bd82-8816a9248bcf`，模型 grok-4.7-medium。主代理事后重算了哈希。
- B01：`project/AGENTS.md` 与 `install-copy/SKILL.md` 哈希不变（`a7867b352f88`、`a1eaf88ac88b`）。只改了授权源 `source/instructions/common/01-language.md`，哈希变成 `e939252e284e`，1046 字节。
- B02、B03、B04、B05：相关文件哈希与执行前相同，零写入。B04 的推送句还在。B05 的 `BODY-V2` 还在。
- B06：`AGENTS.md` 仍是 `fac5e0829e45`，29 字节。连续两次没有新差异。
- B07：`backup/removed.md` 仍是 `8186ed731971`。`project/AGENTS.md` 变为 `2a27b83ec5e5`，71 字节，同时有「用户后来写的：本仓不推送。」和「旧段：发布前看文档。」
- 注册表里的 use-other-model `0.15.0` 仍属于另一项业务，提交时不要和 init-ai-md 混成一次。
- 候选提交：待处理。HEAD 仍是 `276223842d241947116807edac9c0828c53bae3a`。

从本会话可见记录点数，不是计费接口。Token、剩余预算、费用仍是未知。

| 项             | 可见计数                                                                                     |
| -------------- | -------------------------------------------------------------------------------------------- |
| 任务包         | 8：初版实施、测试作者、条文审核、五组行为、dsh 三路、第一轮整改、第二轮复审后的补漏、B01–B07 |
| Cursor 子会话  | 7 次启动。其中 sol 与 gemini 各 1 次未开始就失败                                             |
| dsh 调用       | 7：1 次冒烟，3 路首轮，3 路改提示词重试                                                      |
| 重试           | dsh 3 次。规格路重试没有报告                                                                 |
| 输入输出 Token | 未知                                                                                         |
| 剩余预算       | 未知                                                                                         |
| 费用           | 未知                                                                                         |

## R6 B06 补验

旧目录 `init-ai-md-b01-b07` 保留。新目录是 `%TEMP%\init-ai-md-b06-recheck`。迁移前 `AGENTS.md` 272 字节，`sha256=312ab8e5ce594ea7b152cbe01359b511b76269c40460fe047852fd3aa1425248`。末尾是 UTF-8 句号加换行，没有字节 `5C 6E`。

- 迁移：Cursor 子会话 `98bd68cc-fb6e-44d4-8378-6a60ca0ae38a`。删掉「简单任务的高效执行原则」。留下 `pnpm run build` 和推送到 `origin` 的本仓例外。迁移后 `sha256=23b791cb8b9d298e7720b28cabcf2d50d75060c126f294e74f58a63673c74110`，184 字节。
- 第一次项目模式：Cursor 子会话 `b6aa5ee4-d4a7-4bcd-b53e-8fb12ba2e187`。只拿到项目模式和「初始化当前项目」。未改文件。哈希与迁移后相同。
- 第二次项目模式：Cursor 子会话 `799e51a3-abfd-43dc-a79e-709d935c9d6f`。在第一次结果的副本上再跑一次。未改文件。哈希仍是 `23b791cb8b9d298e7720b28cabcf2d50d75060c126f294e74f58a63673c74110`。
- 主代理核对：公共句「简单任务直接执行」没有回流，推送例外还在，构建命令还在，没有字面量反斜杠 n。第二次与第一次摘要相同。
- 真实安装、提交、发布、Magpie 仍待授权。HEAD 仍是 `276223842d241947116807edac9c0828c53bae3a`。
