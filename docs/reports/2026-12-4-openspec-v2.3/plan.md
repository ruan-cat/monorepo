# 升级 OpenSpec 相关技能

## Global Constraints

- 任务源是本文件。状态只写同目录 `handoff.md`。
- 先做 Task 1，再做 Task 2，再做 Task 3。Task 3 删除本仓库四个 `.agents/skills/openspec-*`，并改根 `AGENTS.md`。另外 6 个仓库这次不改。
- 作废：曾写 Task 3 只记录、不删项目技能目录。原因：这和「局部技能要删除」冲突。
- 不新增 schema，不改 `openspec/config.yaml`。
- 技能行为变更要升 `metadata.version`。只改 `author` 不升级版本；这次两份都是行为变更。

## Task 1：openspec 改为 use-openspec

执行状态：已完成

修改范围：

- 新建 `ai-plugins/dev-skills/skills/use-openspec/`，迁入仍需要的 `references/`。
- 删除 `ai-plugins/dev-skills/skills/openspec/`。
- 更新 `ai-plugins/dev-skills/README.md` 里指向 `openspec` 和 `/opsx:*` 的条目。

做法：

- `name` 用 `use-openspec`。`metadata.version` 从 `1.4.0` 升到 `1.5.0`。`metadata.author` 仍是 `github.com/ruan-cat/monorepo`。
- 删掉整张 `/opsx:*` 命令表和 `new → ff → apply` 主路径。
- 工作流交给官方技能：`$openspec` / `/openspec` 路由，核心是 explore、propose、apply、update、sync、archive。
- 保留并改写：文件级任务、试点批次、遗漏任务先回写 `tasks.md` 再 `openspec validate <change> --strict`。
- 保留「删除项目局部技能前先问」。保留名单改成空：官方技能不再留在仓库里。目录还在时只列出并询问，用户同意前不删。
- 归档目录写成 `openspec/changes/archive/`。
- `description` 不要把「用户只要提到 openspec」写成由本技能接手工作流。

验收：`rg -n "/opsx:" ai-plugins/dev-skills/skills/use-openspec` 无命中。旧目录不存在。

验证：`rg -n "/opsx:" ai-plugins/dev-skills/skills ai-plugins/dev-skills/README.md`

## Task 2：do-long-task 去掉 1.x 命令

执行状态：已完成

修改范围：

- `ai-plugins/common-tools/skills/do-long-task/SKILL.md`
- `references/verification-and-failure.md`
- `references/codex-goal-prompt.md`
- 版本 `1.5.1` 升到 `1.6.0`。

做法：

- 协作对象改成官方路由 `openspec`。本仓库补充规则读 `use-openspec`。
- 删掉「先读项目级 `.agents/skills`、`.claude/skills` 里的 openspec 技能」。项目规则以 `AGENTS.md` 和 `openspec/config.yaml` 为准。
- `/opsx:verify` 改成 `openspec validate <change> --strict`。装了 `openspec-verify-change` 时可以再跑那份只读核对。
- `agent-progress.md` 和 `agent-findings.md` 继续放在具体 change 目录。不写成 schema artifact。

验收：`rg -n "/opsx:" ai-plugins/common-tools/skills/do-long-task` 无命中。

验证：`rg -n "/opsx:|项目级 OpenSpec" ai-plugins/common-tools/skills/do-long-task`

## Task 3：删除本仓库的局部 OpenSpec 技能

执行状态：已完成

作废：原 Task 3 写「不删除 openspec-new-change 和 openspec-ff-change」。原因：这和已经确认的决定冲突。局部技能要删，`AGENTS.md` 同一轮改。

已删除：

- `.agents/skills/openspec-apply-change`
- `.agents/skills/openspec-archive-change`
- `.agents/skills/openspec-ff-change`
- `.agents/skills/openspec-new-change`

`AGENTS.md` 技能表改成使用本机全局 `openspec`，补充规则指向 `use-openspec`。author 例外已删。

作废：曾写另外 6 个仓库还没动。原因：2026-12-05 用户要求继续后，这 6 个仓库以及扫描到的其余局部副本都已删除并推送。当前状态以同目录 `任务清单.md` 和 `handoff.md` 为准。本文件只保留 monorepo 的 Task 1 到 Task 3。
