# 01-26-1225-migrate-tsx-to-vpx 交接快照

- 批次 `TC71-P0-B01-49f0422f-r1`。唯一分支 `upgrade/ts71-tsdown-vpx`，实施输入 `49f0422feee0b280e5e323aa2b440d1f26a1964d`，dev 基线 `a23ff0d442bdd272647049509bc75331b5a9427c`。根包 4.1.1。对照 SHA 同实施输入。
- 阶段 01 已验收 0/42。A01 盘点了六个帮助入口，A02 准备动态加载试点，A03 核对独立分发与可选 peer。三个执行分片以 `gpt-6.2-astra/xhigh` 显式请求并返回首条结果；运行时未另行回显型号。A04 已用同档启动并独立核对了输入 SHA。轻任务总并发上限 4，安装串行。
- Linux x86_64 上临时检出、文件写入及后续调用回读成功。工作盘余 3.0 GiB，临时盘初始 4.9 GiB，可见 9 个 CPU 和 9.7 GiB 内存，cgroup 配额不可读。Node v24.24.0、任务内 pnpm 12.4.1、Git 2.56.1。预置 pnpm 为 11.25.0。18 小时持续运行未测，附加不跨轮保留。
- 隔离安装前核对了固定 dev 的技能目录树和登记表。用 skills 1.12.2 安装 7 个 dev-skills、23 个 common-tools，逐文件比对与 Claude Code 链接全部通过。Codex 使用隔离 HOME 中的通用技能目录。
- P0 的 PR 正文写入已回读。Shell 推送预检退出 128，未取得 GitHub 身份。此检查点由授权连接器写入；恢复时先核对 PR head、批次标记、任务分支和在途工作，再继续 1.1/1.2。
- 证据：[草稿 PR 与当前 SHA](https://github.com/ruan-cat/monorepo/pull/179)、[原锁文件](https://github.com/ruan-cat/monorepo/blob/49f0422feee0b280e5e323aa2b440d1f26a1964d/pnpm-lock.yaml) 的 SHA-256 为 `2a3109249114e51b67b1f9eacd7f886af77c3bd938af56cc34e52e0adab217c2`、[技能登记](https://github.com/ruan-cat/monorepo/blob/a23ff0d442bdd272647049509bc75331b5a9427c/ai-plugins/skill-registry.json)。
