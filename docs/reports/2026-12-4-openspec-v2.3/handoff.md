# 交接

## 耐久栏

- 授权：可以改 `ai-plugins/dev-skills/skills/use-openspec`、`ai-plugins/dev-skills/README.md`、`ai-plugins/common-tools/skills/do-long-task`、`ai-plugins/skill-registry.json`、本仓库根 `AGENTS.md`，以及删除本仓库 `.agents/skills/openspec-*`。
- 禁止：无交互 `openspec update`，改 `openspec/config.yaml`，新增 schema。
- 作废：耐久栏曾禁止改另外 6 个仓库。原因：用户后来要求继续，那些仓库已经处理。
- 回滚：用 git 恢复四个 `.agents/skills/openspec-*`、旧的 `skills/openspec/`，并去掉 `use-openspec/`。
- 作废：曾禁止删除本仓库局部技能、曾禁止改根 `AGENTS.md`。原因：这和「局部技能要删除，并同步 AGENTS.md」冲突。

## 执行状态

- 当前 Task：清单内实施已完成。状态口径按 2026-12-05 的 git 重新核对。
- 状态：这次状态口径提交之前，monorepo `origin/dev` 与本机 `dev` 都是 `f1fb4926`，标题是 `📃 docs: 更正发布提示词里过期的 OpenSpec 进度`。`origin/main` 是 `0bd07af0`，标题是 `🐎 ci: 发布流程收回 OIDC`。
- HEAD：核对时本机 `dev` 是 `f1fb4926`。当时 `git status --short` 无输出。作废：曾写这次改正还没提交。原因：状态口径随本目录的文档提交进入 `dev`。
- 作废：曾写 `origin/dev` 与本机 `dev` 是 `77ddfe75`、`origin/main` 是 `b9a1bb05`。原因：`main` 之后还有 CI 提交，文档提交在 rebase 之后位于 `dev` 顶端。`77ddfe75` 仍是 `origin/dev` 和 `origin/main` 的祖先。`b9a1bb05` 仍是 `origin/main` 的祖先，不再是 `origin/main` 本身。
- 作废：曾写不要提交本报告目录和 `docs/prompts/release-ai-plugins/02.md`。原因：调研在 `75a3bb0c`，任务包在 `19d72bae`，提示词进度在 `f1fb4926`。
- 作废：曾写三个仓库的 `opsx` 命令文件还在、六个仓库还没提交。原因：那些文件已手动删除并推送；后又扫到更多仓库，同样删除并推送。
- 核对时间：2026-12-05
- 证据：改正前 `git rev-parse --short` 给出 `HEAD` 与 `origin/dev` 为 `f1fb4926`，`origin/main` 为 `0bd07af0`。`git merge-base --is-ancestor 77ddfe75` 对两边都成立。当时 `git status --short` 无输出。
- 阻塞：无。
- 下一条命令：没有。105 及以后不在本任务内。

## 设计结论

本机 12 个工作流已写入。扫到的 OpenSpec 局部技能和 opsx 命令已删并推送。学习材料目录 `openspec-archive` 保留。核对时 `origin/dev` 是 `f1fb4926`，`origin/main` 是 `0bd07af0`。
作废：曾写 `origin/main` 随后是 `b9a1bb05`。原因：`main` 顶端已是 `0bd07af0`。
