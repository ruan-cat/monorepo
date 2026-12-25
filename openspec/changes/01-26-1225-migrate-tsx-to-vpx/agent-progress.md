# 01-26-1225-migrate-tsx-to-vpx 交接快照

- 批次 `TC71-179-REAL-02`，输入 `df52d83e13c849693d50785ebf63fd749a01e5b2`，2.3、2.17 运行器和新增文档的范围内独审通过；阶段 01 累计 6/42，后两阶段 0/48、0/52。B04 已实现，产品源码不重写。
- 两次原生分工（执行 `tc71_real01_exec`、独审 `tc71_real01_review`，GPT-6.2 Astra X High）串行在相同 Node 24.24.0/pnpm 12.4.1 冻结候选。执行 CLI 14/15，70/71 断言；独审 11/11 迁移判据，另工具 2/2。仓内 pnpm --dir 帮助、中文空格路径、相对 source/target、根目标解析、dry-run 双树不变、正常复制、缺源 dry-run 退出 1 且无变动；两种独立已构建旧 bin 的 dry-run、复制、skip-clean 及参数错误均复验。未发包，Windows 未测。
- 原有解引用承诺并非全绿：源码 vpx、不变 dist bin 及旧版 tsx loader 对含链接目录的复制均退出 0 但目标仍为链接；独立 Node fs.cpSync({ recursive: true, dereference: true }) 对同形父目录也复现。原测试 `index.test.ts:193` 8/9、退出 1；旧 tsx CLI Unix socket EPERM。B04 前后核心实现和 bin 源字节相同，不将原缺陷归因于运行器迁移，也不关闭负控。完整 CLI/跨平台/原旧 CLI 等价性仍有缺口，后续汇总不得抹掉。
- 回退：[输入提交](https://github.com/ruan-cat/monorepo/commit/df52d83e13c849693d50785ebf63fd749a01e5b2)、[B04 原实现](https://github.com/ruan-cat/monorepo/commit/5bd3ba24b09d8dff78e2c12bade983ec6e9227aa)。下一批 2.4 Vercel 包配置，仅模拟环境。

- 批次 `TC71-179-REAL-01`，输入 `4bf2b36a50015dda13fa736cd3cdac1625baab8d`，仅验收 2.2；阶段 01 累计 4/42，后两阶段 0/48、0/52。B03 已迁移，不重写产品代码。
- 当前 Dot 主对话原生分片 `tc71_real01_exec` 与独立复核 `tc71_real01_review` 均实际执行 GPT-6.2 Astra X High；不恢复此前单独云端任务或自动接力。独立复核前使用同一冻结候选，重任务串行。
- Linux Node 24.24.0、pnpm 12.4.1；`pnpm --filter @ruan-cat/release-toolkit... install --frozen-lockfile` 4/28 项目通过，候选锁 SHA-256 `be01e924fa423f325cca97bd47d3962b78c154bea5f2f7d2bcea09c2bf76d4c2`。实际 `pnpm --filter @ruan-cat/release-toolkit run test` 两人各 16/16、退出 0；隔离副本只改预期 scope，各 15/16、退出 1。
- 合成 Git 仓 12 个提交，实际 changelog 插件输出 10+5+3 行，18/18 次序及短 SHA 与 Git 匹配，两人各退出 0。原版本、exports、runtime dependencies、peer、engines 不变；Windows、真实发布和旧 tsx CLI 未测。2.9–2.11 不代签。回退及证据：[输入提交](https://github.com/ruan-cat/monorepo/commit/4bf2b36a50015dda13fa736cd3cdac1625baab8d)、[B03 原实现](https://github.com/ruan-cat/monorepo/commit/f9b3a8db72707ba5562db7aa02b520609055cb34)。

- 批次 `TC71-P1-B05-5bd3ba24-r1`，输入 `5bd3ba24b09d8dff78e2c12bade983ec6e9227aa`。当时阶段 01 已独审通过 3/42。
- 2.1 的 clear、create-code-workspace、原清单漏列的 VS Code Code Runner，以及 2.6 的仓内私有同步入口改用 vpx。保留根 tsx，待范围内依赖迁移收口。Code Runner 上游会为完整文件名添加双引号，中文空格文件已在命令级验证。
- 真实包命令在临时树中清理九类目标并保留哨兵，两个生成器的输出相同；损坏 package.json 均退出 1。故意令 rimraf 返回 7 时，旧新 clear 都将失败吞为 0。私有同步脚本用模拟 GitHub 响应验证查找、新建、更新及异常行为。没有调用真实发布或清理用户文件。
- 已将 Code Runner 纳入既有 2.1 并重新严格验证。项目工具链使用 Node 24.24.0、pnpm 12.4.1。独立分发的公开 Node 22/25 路径保留旧解释器，Windows 未测。
- 后续按未验收项逐批推进。
- 证据：[唯一草稿 PR](https://github.com/ruan-cat/monorepo/pull/179)、[上一批及回退点](https://github.com/ruan-cat/monorepo/commit/5bd3ba24b09d8dff78e2c12bade983ec6e9227aa)。云机附加不跨轮保留，续跑先核对分支 SHA、批次和在途工作。
