# 实施任务

先读 [总交接](../01-26-1229-add-github-reviewer-runtime/handoff.md)、[当前检查点](./agent-progress.md) 与 [风险](./agent-findings.md)。前置条件为 01、02 的离线验收通过。本阶段完成后仍要区分包级交付与真实环境上线。

**先反查再执行。** 清单全部完成，用户还会在哪里失败？用摘要已发、标签尚未写的中断点检验恢复。核实哪些权限确有必要、自动互答限制会不会中断合理的人工追问。 以实际契约和独立样本检验过严、遗漏或冲突的条件。在授权范围内可直接删减、合并、重排、替换和补充任务及验收，同步受影响工件、记录依据并严格校验。不得为通过测试倒推预期或删除用户承诺。

本组采用上游优先移植。下方许可登记项从首个复制操作起随批更新，末次全面对账。每批在对应测试文件中保留能验证移植一致性和裁剪差异的上游样本，缺文件先补单文件条目。验收时对照固定版本逐项核实来源、调整理由、正反例和许可。若需长证据，存入本变更的 `evidence/YY-MMDD-主题.md`，由进度快照索引。

## 1. 试点批次（Pilot Batch）

- [ ] [新增] `packages/github-reviewer/server/conversations/commands.ts` - 1.1 解析明确提及、定向追问和维护命令，忽略引用、编辑与自身回声。
- [ ] [新增] `packages/github-reviewer/tests/commands.test.ts` - 1.2 分别用 PR、Issue、行评和代码块验证 C1 的命令及非命令输入，单独运行后再接入路由。

## 2. 原线程沟通

- [ ] [修改] `packages/github-reviewer/server/core/events.ts` - 2.1 扩充评论、线程、回复关系及 Issue 版本引用，保留 01 工作键。
- [ ] [修改] `packages/github-reviewer/server/core/router.ts` - 2.2 优先移植 src/router.ts、src/agent/issue-events.ts。区分 issue_comment 与 pull_request_review_comment，登记初诊、追问和复核，拒绝错误对象。
- [ ] [新增] `packages/github-reviewer/server/conversations/authorize.ts` - 2.3 优先移植 src/agent/tools/issue-guards.ts 的操作门槛。按身份、实时权限与工作项判断可执行动作，令牌失败时拒绝管理操作。
- [ ] [新增] `packages/github-reviewer/server/conversations/threads.ts` - 2.4 优先移植 src/author/comments.ts 的讨论上下文。分页回读原发现和回复，核对归属、最新代码、异议和权限后决定是否解决。
- [ ] [新增] `packages/github-reviewer/server/conversations/reply.ts` - 2.5 生成有提交依据的中文回复，按本 App 标记进行写前检查和重投对账。
- [ ] [修改] `packages/github-reviewer/server/runtime/coordinator.ts` - 2.6 维护待补充状态和每版本自动互答上限，重启后保持计数，不吞掉独立人工追问。

## 3. Issue 与回归

- [ ] [新增] `packages/github-reviewer/server/issues/triage.ts` - 3.1 优先移植 src/agent/issue-events.ts 和 src/agent/tools/issue.ts 中适用的处理逻辑，裁掉自动修复。读取固定默认分支版本和本仓相似记录，产生分类、证据、补充问题和建议，更新本 App 摘要。
- [ ] [新增] `packages/github-reviewer/server/issues/labels.ts` - 3.2 优先移植 src/agent/tools/issue.ts 中允许的标签操作。核对白名单、仓库现有标签及人工移除历史，缺失权限或无法判断时跳过，独立恢复失败写入。逐个核对目标、现状和撤销历史，区分未尝试、结果不明和确认成功。
- [ ] [修改] `packages/github-reviewer/server/runtime/workflow.ts` - 3.3 注册对话和初诊步骤，复用 02 的模型预算，接回受控复审，分别处理回复、解决和标签的终态。持久化预期摘要、目标标签和各自写入意图及回执，恢复原任务并逐项汇总终态。
- [ ] [新增] `packages/github-reviewer/tests/conversations.worker.test.ts` - 3.4 对 C1、C2、C4 注入跨仓同号、重复事件、重启、机器人循环、权限变化和扩展能力，检查无越权副作用。
- [ ] [新增] `packages/github-reviewer/tests/triage.worker.test.ts` - 3.5 对 C3 预置源码行、相似事项和标签，核对误判、信息补充、重开、关闭与部分失败。覆盖 C4 的写标签前中断、明确失败、写后未落盘、人工撤销和历史不可读，分别断言最终集合、写入次数和终态。
- [ ] [新增] `packages/github-reviewer/tests/acceptance.worker.test.ts` - 3.6 串行重放下方贯通样本，再并发处理两个安装，核对最终对象、事件计数、预算和隔离。
- [ ] [修改] `packages/github-reviewer/THIRD_PARTY_NOTICES.md` - 3.7 补齐对话与 Issue 模块移植记录，逐文件检查来源和附带声明。
- [ ] [修改] `packages/github-reviewer/README.md` - 3.8 给出配置矩阵、最小权限与可选权限、命令示例、预算与停用、真实验收清单和脱敏回执格式。
- [ ] [新增] `packages/github-reviewer/docs/acceptance.md` - 3.9 按 R1–R4、P1–P5、C1–C4 记录离线及授权环境回执、实际版本与差距，禁止记录原始私有载荷；未实测的项目标为待验证。

## 验收与交接

复跑 01 的四条包级命令以及 `pnpm --filter @ruan-cat/github-reviewer run test`，验证 test 包含单测和构建后的 Worker 测试。三个 change 逐项运行 `openspec validate <变更名> --strict`。以下预期在执行前固定，每一项独立判断。

1. 获准开发 Bot 提交 A，固定样本有一处双方确认的高影响回归。覆盖完整、必要检查均成功且开启阻塞时产生一份 REQUEST_CHANGES 和一条行评。作者追问只收到一条同线程解释。独立重放同一样本，只将一项必要检查改为未知，预期一份 COMMENT，保留回归证据和检查缺口，批准和要求修改均为零。
2. 连推 B、C，A 的迟到回执与重复投递不能覆盖 C。C 修复问题且所需检查通过时，获准的策略产生一份 APPROVE，只解决本 App 的已修复讨论。人工线程保持原状，不合并。
3. 仅评论模式重放上述样本，所有正式审核事件只能是 COMMENT。取消授权后不得新增写入。模拟外部中断后回读无重复项。
4. 新 Issue 缺少步骤，先得到一次追问。补充材料后更新原摘要，引用准确行号，只追加允许的分类标签。另一安装的同号事项无变化。另用一条摘要和一个目标标签的完整报告，摘要发布后、写标签前中断。按中断、首次恢复、再次重投核对两项数量依次为 (1, 0)、(1, 1)、(1, 1)，首次只补标签，再次零写入。
5. 真实试运行需另行获得目标 GitHub App、测试仓库、Cloudflare 环境和喜鹊用量授权。记录安装和绑定、投递号、SHA、可回读的审核与讨论链接、实际标签、模型用量及撤销开关效果。若缺授权或某项平台能力不可用，交付离线结果并明列线上缺口，不宣称首期已经上线或所有能力实测成功。
