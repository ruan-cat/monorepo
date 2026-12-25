# 01-26-1225-migrate-tsx-to-vpx 交接快照

- 批次 `TC71-P1-B03-856849f9-r1`，输入 `856849f99b50ffc0b5636bdb4f0072e811ab3780`。阶段 01 已独审通过 3/42。B02 的 4.1 与本批 2.2、2.9–2.11、2.15 等待独审。
- release-toolkit 的测试脚本和三个开发解释器入口使用本地 vpx，并更新包内测试说明。直接执行示例改用 pathToFileURL 比较，含空格或中文的路径也能进入测试。
- `pnpm --filter @ruan-cat/release-toolkit run test` 在 Node 24.24.0 和 pnpm 12.4.1 的冻结检出通过 16/16。故意改错预期后返回 1。用 12 条及 1 条合成提交覆盖 changelog 样本与短历史分支。包版本、exports、peer 和 engines 保持原值。
- 锁文件仅增加 release-toolkit 的三个 importer 行，SHA-256 `124dc242feb7ec111c12def6ba121e1ef4c85da04f7178f7ae4095ba9fb84d53`。旧 tsx CLI 的 Unix socket、Windows 仍有缺口。公开发布文档示例的 Node 25 兼容路径待核对。
- 下一批为 utils、Vercel 两个包各自的独立提交，继续使用临时目录和脱敏配置验证。
- 证据：[唯一草稿 PR](https://github.com/ruan-cat/monorepo/pull/179)、[上一批及回退点](https://github.com/ruan-cat/monorepo/commit/856849f99b50ffc0b5636bdb4f0072e811ab3780)。云机附加不跨轮保留，续跑先核对分支 SHA、批次和在途工作。
