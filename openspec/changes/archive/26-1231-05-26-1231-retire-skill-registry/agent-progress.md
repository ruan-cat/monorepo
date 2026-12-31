# 退役 Registry 并保留一键发布 · 进度

- 进度 45/45。保留任务树与分支。
- L1～L3 已验。兼容 CI 52862322679 第 1 轮四项通过，Router 独立检查 52862322635 通过。根构建预演 33 项不含 Router。Windows 发布与钩子 230 通过、2 跳过，use-memorix 86 项、目录 42 项、skill-check 149 项、指令同步 55 项、Creator 12 项通过。
- L4 发布提交 `90d4e0338a0b6b126a9f43863ccaca94ce00ef51`。退役变更 04d7c813，插件集 22.0.0，release-ai-plugins 6.0.0，use-other-model 4.1.2。修复期间未重复升版，三次失败均在安装前停止。清单退役前已核对 dev、main 均无绑定旧检查的保护或规则。
- dev · [CI](https://github.com/ruan-cat/monorepo/actions/runs/52867927774) 第 1 轮 tester、Creator、两套 PowerShell 全部成功。按运行 ID、attempt、推送事件、分支和提交核对。Router 无需重部署，实际 list_skills 的 39 个 ID 与此提交相同，加载新旧快照返回各自版本。
- Windows · dev-skills 7、common-tools 24，退出码均为 0。两款变更和 Creator 1.8.0 的入口均与目标 Git blob 一致，旧生成器不再安装。
- 莱卡云 · dev-skills=0、common-tools=0、SSH_RC=0。
- Magpie · --check 返回 0，8 份直连、7 个目标一致，无需写入。
- main · [Release](https://github.com/ruan-cat/monorepo/actions/runs/52868603421) 成功，本地及远端 dev/main 均已回读发布提交，基线 76e01f1b 以来零新增合并提交。
- Codex · common-tools@22.0.0 信任已续期，正反例命中 1/0。共享锁已释放。第三方索引未证实版本，以安装件及生产 MCP 核验为准。
- 后续线程 · 已核对四条等待事项，先放行 git-worktree，其余逐条核对上一个发布与锁释放。协调回执单独跟踪，不重新触发本次发布。保留本任务检出与分支，不归档。
- [任务清单](tasks.md) · [风险](agent-findings.md) · [系列交接](../26-1231-01-26-1231-query-skills-from-github/handoff.md)
