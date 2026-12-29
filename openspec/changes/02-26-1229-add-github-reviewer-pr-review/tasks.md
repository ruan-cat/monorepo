# 实施任务

先读 [总交接](../01-26-1229-add-github-reviewer-runtime/handoff.md)、[当前检查点](./agent-progress.md) 与 [风险](./agent-findings.md)。前置条件为 01 的 R1–R4 离线验收通过。先运行纯裁决试点，正式动作仅在受控策略和模拟客户端中开启。

**先反查再执行。** 清单全部完成，用户还会在哪里失败？用必要检查未知且回归已确认的交叉场景检验裁决优先级。复核模型个数、行评上限和预算是否让用户漏掉重要问题。 以实际契约和独立样本检验过严、遗漏或冲突的条件。在授权范围内可直接删减、合并、重排、替换和补充任务及验收，同步受影响工件、记录依据并严格校验。不得为通过测试倒推预期或删除用户承诺。

本组采用上游优先移植。下方许可登记项从首个复制操作起随批更新，末次全面对账。每批在对应测试文件中保留能验证移植一致性和裁剪差异的上游样本，缺文件先补单文件条目。验收时对照固定版本逐项核实来源、调整理由、正反例和许可。若需长证据，存入本变更的 `evidence/YY-MMDD-主题.md`，由进度快照索引。

## 1. 试点批次（Pilot Batch）

- [ ] [新增] `packages/github-reviewer/server/review/verdict.ts` - 1.1 优先移植 src/review/verdict.ts 的裁决逻辑。按 P4 编写无副作用的裁决函数，返回动作和可读原因。按首个命中项返回，必要检查未知或未完成时仅评论，已知失败单独处理。
- [ ] [新增] `packages/github-reviewer/tests/verdict.test.ts` - 1.2 对照裁决表测试三个动作、开关交叉、零文件、冲突、缺失检查、未解决问题，单独运行并核对每个分支。固定双模型确认回归且允许阻塞，只变更必要检查状态。缺失、不可读、旧 SHA、运行中均仅 COMMENT，成功或明确失败均要求修改。去掉回归后，仅 CI 失败只能评论。另测无必需项与清单读取失败。

## 2. 输入与模型

- [ ] [修改] `packages/github-reviewer/server/core/router.ts` - 2.1 为 P1 注册自动审核动作、受信 Bot 和草稿过滤，保留 01 去重语义。
- [ ] [新增] `packages/github-reviewer/server/review/policy.ts` - 2.2 从安装配置与可信目标分支读取仓库策略，限制触发者、内容外发、可写动作和预算。
- [ ] [新增] `packages/github-reviewer/server/review/diff.ts` - 2.3 优先移植 src/review/diff.ts 及其测试语义。移植补丁与可评论行映射，支持 LEFT、RIGHT、重命名、删除和分页缺口。
- [ ] [新增] `packages/github-reviewer/server/review/context.ts` - 2.4 优先移植 src/review/setup.ts、src/review/follow-up.ts。生成 P2 覆盖清单、基线回退和前次讨论证据，限制按 SHA 读取的上下文。
- [ ] [新增] `packages/github-reviewer/server/models/magpie.ts` - 2.5 实现可配置喜鹊端点、模型、超时和用量解析，拒绝空响应，脱敏分类错误。
- [ ] [新增] `packages/github-reviewer/server/runtime/budget.ts` - 2.6 用安装级持久预留实现并发、调用与 Token 上限及过期释放。
- [ ] [修改] `packages/github-reviewer/server/runtime/exports.ts` - 2.7 暴露预算协调类，保持原有命名导出和默认入口有效。
- [ ] [修改] `packages/github-reviewer/wrangler.toml` - 2.8 追加预算绑定与新迁移，禁止改写已有迁移或写入凭据。
- [ ] [新增] `packages/github-reviewer/server/review/agent.ts` - 2.9 优先移植 src/review/agents/pull-request-reviewer.ts 和同目录 tools 的受控逻辑。移植审核提示、受控读取、结构化提交和独立复核逻辑，限制工具和调用轮数。
- [ ] [新增] `packages/github-reviewer/server/review/findings.ts` - 2.10 优先移植 src/review/contracts.ts、src/review/result.ts。校验结构、源码依据和定位，合并重复项，区分新增与旧问题，限制行评数量。

## 3. 发布与验证

- [ ] [新增] `packages/github-reviewer/server/review/publish.ts` - 3.1 优先移植 src/review/publish.ts、src/review/markdown.ts。复读当前版本，提交正式 Review 并按本 App 标记对账，返回 review 和 thread 标识。
- [ ] [新增] `packages/github-reviewer/server/review/steps.ts` - 3.2 优先移植 src/review/workflow.ts 的审核步骤。接入准备、初审、复核、裁决、发布与回读步骤，仅在成功后推进基线。
- [ ] [修改] `packages/github-reviewer/server/runtime/workflow.ts` - 3.3 注册 PR 能力，持久步骤输出只传必要引用和结构化字段，停用后不继续写入。
- [ ] [新增] `packages/github-reviewer/tests/review-context.test.ts` - 3.4 对 P1、P2 使用预先列明文件名、行号与旧问题的固定样本，断言读取范围与缺口。
- [ ] [新增] `packages/github-reviewer/tests/magpie.test.ts` - 3.5 对 P3 注入畸形 JSON、缺 usage、429、超时、伪造证据和重复意见，核对计费、过滤与日志。
- [ ] [新增] `packages/github-reviewer/tests/review.worker.test.ts` - 3.6 在产物中重放 P1–P5，核对三个事件值、提交 ID、正文、线程、调用数、额度竞争与发布后中断。交叉样本核对 COMMENT 恰一次、两个正式动作各零次，正文含检查缺口与回归证据。
- [ ] [修改] `packages/github-reviewer/THIRD_PARTY_NOTICES.md` - 3.7 记录审核代码和提示词逐项来源，保留适用的两份许可及额外依赖声明。
- [ ] [修改] `packages/github-reviewer/README.md` - 3.8 写明喜鹊配置、仓库策略与默认值、三种裁决的开启及回退、实测和未测边界。

## 验收与交接

使用 01 规定的四条包级命令，回归 R1–R4 并验证 P1–P5。逐项核对模拟 GitHub 请求方法、目标、身份、commit_id、event、次数和错误终态。未经授权不得将真实仓库内容提交给喜鹊。真实验收在授权测试仓库使用无敏感样本，比对三种 Review 的 GitHub 返回状态与最新 SHA，记录链接和用量，清楚标明尚未验证的动作。
