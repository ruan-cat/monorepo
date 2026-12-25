# 01-26-1225-migrate-tsx-to-vpx 交接快照

- 批次 `TC71-P1-B05-5bd3ba24-r1`，输入 `5bd3ba24b09d8dff78e2c12bade983ec6e9227aa`。阶段 01 已独审通过 3/42。
- 2.1 的 clear、create-code-workspace、原清单漏列的 VS Code Code Runner，以及 2.6 的仓内私有同步入口改用 vpx。保留根 tsx，待范围内依赖迁移收口。Code Runner 上游会为完整文件名添加双引号，中文空格文件已在命令级验证。
- 真实包命令在临时树中清理九类目标并保留哨兵，两个生成器的输出相同；损坏 package.json 均退出 1。故意令 rimraf 返回 7 时，旧新 clear 都将失败吞为 0。私有同步脚本用模拟 GitHub 响应验证查找、新建、更新及异常行为。没有调用真实发布或清理用户文件。
- 已将 Code Runner 纳入既有 2.1 并重新严格验证。项目工具链使用 Node 24.24.0、pnpm 12.4.1。独立分发的公开 Node 22/25 路径保留旧解释器，Windows 未测。
- 下一批为 Vercel 包的离线配置和帮助，再按纯文档、工作流、分发边界分别提交。
- 证据：[唯一草稿 PR](https://github.com/ruan-cat/monorepo/pull/179)、[上一批及回退点](https://github.com/ruan-cat/monorepo/commit/5bd3ba24b09d8dff78e2c12bade983ec6e9227aa)。云机附加不跨轮保留，续跑先核对分支 SHA、批次和在途工作。
