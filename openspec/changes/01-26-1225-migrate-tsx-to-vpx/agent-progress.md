# 01-26-1225-migrate-tsx-to-vpx 交接快照

- 批次 `TC71-P1-B04-f9b3a8db-r1`，输入 `f9b3a8db72707ba5562db7aa02b520609055cb34`。阶段 01 已独审通过 3/42。
- 2.3、2.17 为 utils 的源码运行器及说明。pnpm 12.4.1 候选对帮助、dry-run、实际复制、中文路径、缺少源目录和无效参数各跑一次；六个样本通过，两个失败样本均返回 1。旧加载器同样通过，旧 CLI 的 Unix socket 仍未验证。所有文件操作只针对隔离夹具。
- 完整冻结依赖后通过用户帮助入口。锁文件只为本包增加 3 行，SHA-256 `be01e924fa423f325cca97bd47d3962b78c154bea5f2f7d2bcea09c2bf76d4c2`。`pnpm --filter @ruan-cat/utils run build` 的基线 ESM、CJS 和声明均生成。公开 bin 和引擎声明保持原值。
- 下一批为 vercel-deploy-tool 的离线配置测试。Windows、真实部署及最终消费者矩阵未测。
- 证据：[唯一草稿 PR](https://github.com/ruan-cat/monorepo/pull/179)、[上一批及回退点](https://github.com/ruan-cat/monorepo/commit/f9b3a8db72707ba5562db7aa02b520609055cb34)。云机附加不跨轮保留，续跑先核对分支 SHA、批次和在途工作。
