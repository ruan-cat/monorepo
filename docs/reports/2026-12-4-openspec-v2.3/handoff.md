# 交接

## 耐久栏

- 授权：可以改 `ai-plugins/dev-skills/skills/use-openspec`、`ai-plugins/dev-skills/README.md`、`ai-plugins/common-tools/skills/do-long-task`、`ai-plugins/skill-registry.json`、本仓库根 `AGENTS.md`，以及删除本仓库 `.agents/skills/openspec-*`。
- 禁止：无交互 `openspec update`，改 `openspec/config.yaml`，新增 schema。
- 作废：耐久栏曾禁止改另外 6 个仓库。原因：用户后来要求继续，那些仓库已经处理。
- 回滚：用 git 恢复四个 `.agents/skills/openspec-*`、旧的 `skills/openspec/`，并去掉 `use-openspec/`。
- 作废：曾禁止删除本仓库局部技能、曾禁止改根 `AGENTS.md`。原因：这和「局部技能要删除，并同步 AGENTS.md」冲突。

## 执行状态

- 当前 Task：清单里的局部 OpenSpec 副本已经删完并推送。
- 状态：monorepo `origin/dev` 是 `77ddfe75`。`origin/main` 是 `b9a1bb05`，这个提交在 `77ddfe75` 之后，标题是 `📢 publish: release package(s)`。`77ddfe75` 是 `origin/main` 的祖先。
- HEAD：本机 `dev` 是 `77ddfe75`。
- 作废：曾写 `dev` 和 `main` 都是 `77ddfe75`。原因：2026-12-05 再次 `git rev-parse --short origin/main` 为 `b9a1bb05`。
- 作废：曾写三个仓库的 `opsx` 命令文件还在、六个仓库还没提交。原因：那些文件已手动删除并推送；后又扫到更多仓库，同样删除并推送。
- 核对时间：2026-12-05
- 证据：再次扫描只剩 `SmallAliceWeb/reports/.../openspec-archive`，那是学习材料，不是技能。
- 阻塞：无清单内的未删技能副本。
- 下一条命令：没有下一条删除。不要提交本报告目录和 `docs/prompts/release-ai-plugins/02.md`，除非明确要求。

## 设计结论

本机 12 个工作流已写入。扫到的 OpenSpec 局部技能和 opsx 命令已删并推送。学习材料目录 `openspec-archive` 保留。`77ddfe75` 的 Release 已成功。`origin/main` 随后是 `b9a1bb05`。
