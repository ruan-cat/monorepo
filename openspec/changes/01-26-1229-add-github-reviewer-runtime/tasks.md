# 实施任务

先读 [总交接](./handoff.md)、[当前检查点](./agent-progress.md) 与 [风险](./agent-findings.md)。依赖顺序为运行基架 → PR 审核 → 讨论与 Issue。只在收到实施任务后勾选。每批先写可失败的用例，再完成对应实现。若需要额外文件，先在本清单按单文件补项并严格校验。

**先反查再执行。** 清单全部完成，用户还会在哪里失败？按安装隔离与恢复是目标。检查额外的持久化组件能否用已有机制替代，用只完成一半的事件检验去重。 以实际契约和独立样本检验过严、遗漏或冲突的条件。在授权范围内可直接删减、合并、重排、替换和补充任务及验收，同步受影响工件、记录依据并严格校验。不得为通过测试倒推预期或删除用户承诺。

本组采用上游优先移植。下方许可登记项从首个复制操作起随批更新，末次全面对账。每批在对应测试文件中保留能验证移植一致性和裁剪差异的上游样本，缺文件先补单文件条目。验收时对照固定版本逐项核实来源、调整理由、正反例和许可。若需长证据，存入本变更的 `evidence/YY-MMDD-主题.md`，由进度快照索引。

## 1. 试点批次（Pilot Batch）

- [ ] [新增] `packages/github-reviewer/server/core/events.ts` - 1.1 优先移植 src/router.ts、src/review/contracts.ts。定义 R1、R3 的最小事件、工作键和业务键，禁止包含源码、密钥或安装令牌。
- [ ] [新增] `packages/github-reviewer/server/core/router.ts` - 1.2 优先移植 src/router.ts 的纯判定，去掉 Astro 专属分支。实现纯函数，按安装、仓库、事件类型和动作返回处理或跳过原因，未注册能力不运行。
- [ ] [新增] `packages/github-reviewer/tests/router.test.ts` - 1.3 优先移植 上游路由测试中适用的夹具，增加触发差异断言。用两个安装、重复投递、普通 PR 评论和无关事件核对路由及稳定键，先以仓内 Vitest 在 Node 环境单独运行该文件。

## 2. 私有包和构建

- [ ] [新增] `packages/github-reviewer/package.json` - 2.1 参考 skill-router-mcp 声明私有 ESM 包、显式依赖和 prepare、dev、typecheck、build、test:unit、test:worker、test 脚本，禁止隐式部署。
- [ ] [修改] `pnpm-lock.yaml` - 2.2 用仓库固定版本 pnpm 生成依赖记录，审阅共享变更，不升级无关包。
- [ ] [新增] `packages/github-reviewer/tsconfig.json` - 2.3 配置严格类型检查和 Worker 绑定类型，涵盖服务、测试和命名导出。
- [ ] [新增] `packages/github-reviewer/nitro.config.ts` - 2.4 设置 cloudflare_module、serverDir、nodeCompat、deployConfig，接入受控的命名类导出。
- [ ] [新增] `packages/github-reviewer/wrangler.toml` - 2.5 声明独立 Worker、DO、迁移和 Workflow，核对构建后配置及实际入口。
- [ ] [新增] `packages/github-reviewer/server/runtime/exports.ts` - 2.6 从单一模块导出协调器和工作流，按设计接到 Nitro 构建，不覆盖默认 fetch。
- [ ] [新增] `packages/github-reviewer/vitest.unit.config.ts` - 2.7 仅收集 Node 单测，检查零用例会失败。
- [ ] [新增] `packages/github-reviewer/vitest.worker.config.ts` - 2.8 加载产物和本地绑定，排除真实外部请求，包内独立运行。
- [ ] [新增] `packages/github-reviewer/THIRD_PARTY_NOTICES.md` - 2.9 按来源和固定提交登记复用代码、适用许可全文和本地修改。

## 3. 接收与持久调度

- [ ] [新增] `packages/github-reviewer/server/github/app.ts` - 3.1 组合 @octokit/app、octokit，按安装创建最小权限客户端，隔离缓存及撤销状态。
- [ ] [新增] `packages/github-reviewer/server/routes/github/webhook.post.ts` - 3.2 通过 @octokit/webhooks 对原始字节验签，按 R2 应答并等待持久接收，不等待审核。
- [ ] [新增] `packages/github-reviewer/server/runtime/coordinator.ts` - 3.3 优先移植 src/coordination/queue-coordinator.ts、src/review/coordinator.ts。移植 Factory 协调器，登记任务、去重、合并最新提交、保留人工队列，实现期限恢复和完成通知核对。区分事件已接收与全部动作已完成，恢复时保留分步进度和重试余额。
- [ ] [新增] `packages/github-reviewer/server/runtime/workflow.ts` - 3.4 优先移植 src/review/workflow.ts 的持久步骤与回调。移植 WorkflowEntrypoint 分步执行、重试上限和终态回报，测试替身只在测试装配。
- [ ] [新增] `packages/github-reviewer/tests/runtime.worker.test.ts` - 3.5 覆盖 R1、R2 的产物加载、签名、权限、计时和故障注入，断言调用次数。
- [ ] [新增] `packages/github-reviewer/tests/coordinator.worker.test.ts` - 3.6 覆盖 R3、R4 全部场景，断言恢复前后实例、待办、外发次数与终态。注入首项写入后中断，重投两次，核对原任务唯一、第二项确实补齐且各只成功一次。
- [ ] [新增] `packages/github-reviewer/README.md` - 3.7 写清配置名、权限、启动方式、重送、停用、回滚及后续能力注册点，示例不含实际密钥。

## 验收与交接

试点在主体配置之前单独验证路由输入输出。主体完成后从仓库根分别运行 `pnpm --filter @ruan-cat/github-reviewer run typecheck`、`pnpm --filter @ruan-cat/github-reviewer run test:unit`、`pnpm --filter @ruan-cat/github-reviewer run build` 和 `pnpm --filter @ruan-cat/github-reviewer run test:worker`。核对测试数量非零、R1–R4 正反例、生成入口与绑定实际可用。保留命令、版本和失败样本。仅类型通过或仅模拟对象调用不能通过 R1。真实云端验收单列，未运行明确标记。
