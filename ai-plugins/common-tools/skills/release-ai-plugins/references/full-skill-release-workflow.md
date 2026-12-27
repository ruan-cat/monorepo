# 完整技能迭代发布流程

仅在明确要求完整发布时进入。逐项核对提交、推送、安装、主力机更新与同步授权。缺少授权就停在对应操作前。遇到仓库不明、已有同目标发布、命令不一致或工作流失败时停止并保留脱敏错误。不得扩大修改范围。

## 四步执行

新建 Worktree 不触发安装。先用现有 Node、Python 和 Git 做直接校验，轻量提交复用同仓钩子工具。实际回归需要 Vitest 或构建后的 CLI 时，先核对对应依赖和构建产物。完整发布仍须跑规定测试，不能只因改动是 Markdown 就跳过。

**升版前做累计复核。** 从任务记录定位基线，用 git-commit 的 `scripts/compatibility.mjs --target "<项目>" --base <基线SHA> --tip <已审阅SHA>`（以 Node 调用）列出逐笔标记和净变化线索。对照上次发布的实际行为、旧调用和测试，单独核实本次未提交的版本差异。缺少脚本时用 Git 逐笔 show 并检查整个范围。漏标或误标列出原 SHA 和影响，在获授权的版本说明中补正。禁止强推、改写共享历史或用无关发布提交补感叹号。版本和迁移路径与实际兼容性冲突时，先解决该处再发布。最终提交后对实际交付范围复验。

1. **准备**。在 Windows 的 `ruan-cat/monorepo` 按 [任务 Worktree](../../git-worktree/references/task-worktree.md) 并行开发和测试。已有本轮修改原地继续。需要安装时使用 `use-pnpm` 的任务进程入口，主检出不切换布局。升版前分别核对本地和远端 dev，记下完整 SHA。在任务目录按 [本地版本准备入口](../SKILL.md#本地版本准备入口) 明确传入本轮技能，先预演再按授权 Apply。核对测试、清单、版本、CHANGELOG、Registry 和技能目录。若写入中断，按 [中断恢复](../SKILL.md#技能目录与中断恢复) 核对已有内容，禁止重复升版。
2. **审阅提交**。按 `git-commit` 只提交本次已验证的发布文件。记录这笔提交的完整 SHA，核对 `git show --stat $sha`、实际 diff 和 `git log --oneline main..$sha`。默认目标是远端 dev 的直接普通子提交，main 可快进。允许本地 dev 在其后继续提交。目标之前还有未推提交、分叉或部分已发布时按后文逐项核实，不要压缩历史或重复发布。
3. **运行**。在同一仓库根用 Node 24.24.0 执行以下预检，确认 SHA 和同步范围。脚本在读取远端分支前运行 `generate-skill-catalog.mjs --check`，先检查 Registry 再核对目录。任一失败就停止，不自动修复、不推送、不安装。完整授权且预检通过才加 `--apply`。脚本自动执行后文第 2 步的推送及第 3～6 步，不再手动重复。

```powershell
# 从主检出 dev 执行，先确认任务目录的脚本与审阅提交一致。
$entry = Join-Path "<任务目录绝对路径>" "ai-plugins/common-tools/skills/release-ai-plugins/scripts/complete-release.mjs"
$sha = "<本轮已审阅的 40 位提交 SHA>"
$base = "<升版前已核对的 40 位 dev 基线 SHA>"
node $entry $sha --integrate $base
# 仅在已获完整授权、预检通过后单独执行
node $entry $sha --integrate $base --apply
```

4. **核对**。按下方回报字段核对脚本输出。脚本非零或中断时，先查远端 dev/main SHA、相应工作流、残留进程和专用 stash，再决定尚未执行的步骤。已推送的提交禁止重新从头跑。索引只返回名称时写“已收录，版本未知”。

## 共享目录和模型接管

任务分支推送在授权范围内时，可在发布前用 `git-worktree` 的 `publish` 备份已审阅提交，核对远端 SHA。短期检查点且授权覆盖回收时，首次使用 `publish --temporary`，发布复验后由 finish 安全回收并确认远端引用消失。完整发布不运行普通 deliver。它不能代替 dev 发布，已共享提交出现分叉时停止并核对交付路径，不强推。使用 git-worktree 的 `task-worktree.mjs start` 创建时保留编号，不另跑普通 integrate 或 deliver。发布及复验成功后从主检出用 `node "<git-worktree技能根>/scripts/task-worktree.mjs" finish --task <本轮编号> --tip <已审阅发布SHA>`，失败保留现场。旧检出按原核验流程处理。

脚本固定审阅链并同步 main，不替调用者判断任务目录归属。发布成功后回读本地与远端 dev、main，分别从发布前的对应基线核对提交图和新增 merge 数为 0。再按 [任务 Worktree 回收](../../git-worktree/references/task-worktree.md#回收) 处理本轮自建临时检出与本地分支，分开验证路径、登记和分支引用。不能只删目录就报已清理。失败、归属不明或尚未交付时保留现场，不自动删远端。

默认只接受远端 dev 的一个普通子提交。若用户明确把此前仅本地交付的改动一起发布，逐笔核对远端 dev 之后的提交、实际差异、归属和授权。仅限完整线性历史。预检与执行都在 `--apply` 之前加 `--include <按从旧到新排列的完整SHA，逗号分隔>`，不包含最终提交。带 `--integrate` 且本地 dev 与远端一致时，清单从基线之后的第一笔任务提交开始，直到最终提交的父提交，不含基线。若本地 dev 已领先远端，清单末尾必须是已审阅的本地 dev 基线。脚本从实时远端逐笔核对父提交。出现其他工作、漏项、分叉、已推送或基线漂移时停止，禁止自动扩围、重写历史或强推。

独立任务无需提前合入。预检不移动 dev，执行时在同一把发布锁内重新检查本地和远端基线，使用 `--ff-only --no-autostash --no-overwrite-ignore` 快进到审阅提交。排队期间基线变化时，在自己的任务目录对齐最新 dev，保留业务改动，重新核定插件版本及共享生成物，复验并重新审阅。不能仅替换参数、覆盖别人的版本或把旧版再升一次。

已在 dev 的提交（包括快进成功但确认尚未推送的情况）从 dev 根目录使用本仓脚本，预检和执行均省略 `--integrate $base`。已推送时只核实剩余阶段。交付后按任务 Worktree 规则核对去留，失败时保留可恢复的路径和 SHA。

例如发布 init-ai-md 时，use-memorix 有三份草稿或已暂存，保留原样。准备时明确传入 `-Skill` 或 `-NewSkill`，不要自动发现其他人的技能。Apply 独占写入期间保护共享清单、日志和生成物。共享版本文件已有待提交内容或版本已被占用时，只暂停这次写入，等基线更新后重新预演。生成器读取工作区，提交前检查两份生成物是否混入其他草稿，禁止代为提交。

完整发布预检和执行通过同级 `rebase2main/scripts/sync-main.mjs` 与独立同步互斥。遇到锁自动等候最多 30 分钟，取得锁后按原 SHA 重新预检。校验器只从提交提取生成器和必要输入到临时目录，结束即清理。不要要求其他会话清空暂存区、停止编辑、交接发布窗口或另建仓库。只有本入口允许保留普通暂存和本地 dev 的后续提交，推送与 main 快进始终使用原 SHA，不切分支、不做 stash。

锁超时、索引冲突、专用队列占用、分支切换、目标脱离 dev 历史、远端基线不符或工作流失败时停止受影响的操作。交接原提交、最后成功步骤和脱敏错误。先核对远端实际 SHA 和工作流，已生效的步骤不得重新执行。禁止抢锁或改用最新 HEAD 补推。

skills.sh 只作信息提示。单次请求最多 3 秒，超时、空结果、缺字段或网络异常均不重试、不等待收录、不影响发布退出码，不推断发布失败或已同步。以远端 SHA 和对应工作流为准。

## 自动执行顺序和异常规则

预检确认主力机 common 仓库的 origin 为 `https://github.com/ruan-cat/common.git` 后，使用以下固定更新命令。

`powershell -NoProfile -ExecutionPolicy Bypass -File D:\code\ruan-cat\common\.agents\skills\use-vps\scripts\update-main-skills.ps1`

1. **定位仓库**：核对本机 `ruan-cat/monorepo` 的主检出、任务检出和 origin。修改在任务检出，整合与推送在主检出 dev，找不到对应仓库时停止。
2. **发布**。只改本次要维护的技能。版本、CHANGELOG、Registry 和技能目录按 `release-ai-plugins` 验收。手工核对时在仓库根运行 `node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --check`，失败则停止。提交按 `git-commit`，经上述预检后再 push 到 `dev`。与本次技能发布无关的脏文件不纳入。
3. **看绿灯**：用 gh 看这次 push 的 `CI` 和 `AI Plugins Skill Registry Check`。两条都绿，才安装，才同步 main。有一条是红的，就停下，把失败原文交回。
4. **装回本机，并更新主力机**：两条都绿之后，同一轮并行做下面两件事，然后一起等。
   - 本机按顺序原样执行下面两条。参数保持原样。不要两条一起跑，它们写同一套全局目录。`skills update` 不是这两条命令的替代。出现 `safe-delete` 或 `SAFE_DELETE_BULK_CONFIRM_REQUIRED` 时，也保持原命令，把拦截原文交回。拦截不取消后面的 rebase2main。
     `skills add https://github.com/ruan-cat/monorepo/tree/dev/ai-plugins/dev-skills/skills --skill '*' -g -y -a claude-code -a codex`
     `skills add https://github.com/ruan-cat/monorepo/tree/dev/ai-plugins/common-tools/skills --skill '*' -g -y -a claude-code -a codex`
     这两条只覆盖 `dev-skills` 和 `common-tools`。
   - 主力机执行上面的 PowerShell 脚本。它和本机安装同时开始。脚本失败、超时或 SSH 失败，都把退出码和原文交回，不继续深究服务器。
   - **Windows 公共指令**。完整发布默认检查本机已有 Magpie 分配，无需人工判断这次是否改了指令。安装时保持桌面端退出。两端返回、提交范围复核且本机两组安装均成功后，先核对全局安装的同步脚本、辅助文件和清单与本次提交一致。调用 [init-ai-md](../../init-ai-md/references/magpie.md) 的 `--check`。0 表示一致，2 才执行一次 `--sync` 并再次 `--check`。未配置资料库或安装被拦截时明确记录跳过。缺件、目标范围变化、同步报错或复核仍有差异则停止，独立核对 dev、安装和本机分发结果，不能重跑整次发布。不要自动增加客户端、重建关联或同步服务器的 Magpie。
5. **同步 main**：本机安装和主力机脚本都有退出码之后，按 `rebase2main` 把 `dev` 同步到 `main`，方便 skills.sh 检索。主力机失败不取消这一步。用普通 push。推上 `main` 后 `Release` 若红，停下，把失败原文交回。
6. **核对索引**：本机安装成功以两条命令的退出码和安装摘要为准。再请求一次 `https://skills.sh/api/search?q=ruan-cat/monorepo&limit=50`。索引没跟上最新版本时，写进回报即可。

回报写清两个工作流的结论、本机两条安装命令的退出码、主力机脚本的退出码、Windows Magpie 结果（一致、已同步并复核、跳过原因或失败步骤）、rebase2main 与 `Release` 的结论、skills.sh 索引是否已跟上。主力机失败时附上脚本输出的最后一段原文。

本机安装拦截时记录原文，不换命令、不重试，仍按顺序执行另一条原命令。主力机失败或超时不重试、不登录排错、不改脚本。上述例外均不取消同步 main。超时无退出码时记录超时，禁止伪造退出码。其他失败停止后续操作。核对工作流时绑定本次推送的提交，回报附提交和工作流链接。
