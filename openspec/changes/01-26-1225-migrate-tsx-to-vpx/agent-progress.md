# 01-26-1225-migrate-tsx-to-vpx 交接快照

- 批次 `TC71-P1-B02-308fa652-r1`，输入及回退点 `308fa6520307b20eec2edf6e4a8a967b373aa277`。阶段 01 已通过 3/42。A04（gpt-6.2-astra/xhigh）在相同树独立验证六个 CLI 帮助、9 条 Git 检查、顺序反例及 P0 探针，签认 1.1、1.2、5.1。
- 4.1 改为用 vite-plus/register 启动公开和私有巡检。对两个工作流入口分别注入成功和错误夹具，在冻结检出实跑。旧、新加载器各 4/4；返回码依次为 0、2、0、2，模拟请求数依次为 1、1、3、1。两边的摘要与公开检查点一致。真实 Actions、Windows 未测。
- 上一批锁文件的完整冻结安装通过，耗时 50.1 秒。当前锁 SHA-256 为 `4863fc55291b8122a86041fb3dca283ff01936b92802c8fb6a80ddcb4fc76104`。下一步独审此批，并按包集成已验证的工作区脚本。
- Linux x86_64 上临时检出、文件写入及后续调用回读成功。工作盘余 3.0 GiB，临时盘初始 4.9 GiB，可见 9 个 CPU 和 9.7 GiB 内存，cgroup 配额不可读。Node v24.24.0、任务内 pnpm 12.4.1、Git 2.56.1。预置 pnpm 为 11.25.0。18 小时持续运行未测，附加不跨轮保留。
- 隔离安装前核对了固定 dev 的技能目录树和登记表。用 skills 1.12.2 安装 7 个 dev-skills、23 个 common-tools，逐文件比对与 Claude Code 链接全部通过。Codex 使用隔离 HOME 中的通用技能目录。
- 证据：[首批功能提交](https://github.com/ruan-cat/monorepo/commit/308fa6520307b20eec2edf6e4a8a967b373aa277)、[P0 检查点](https://github.com/ruan-cat/monorepo/commit/3cb273e880e0d7912e84b42f0be3f131d1233ae7)、[草稿 PR 与批次索引](https://github.com/ruan-cat/monorepo/pull/179)。
