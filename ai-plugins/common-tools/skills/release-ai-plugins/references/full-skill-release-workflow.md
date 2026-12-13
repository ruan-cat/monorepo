# 完整技能迭代发布流程

仅在明确要求完整发布时进入。逐项核对提交、推送、安装、主力机更新与同步授权。缺少授权就停在对应操作前。遇到仓库不明、已有同目标发布、命令不一致或工作流失败时停止并保留脱敏错误。不得扩大修改范围。

主力机固定更新命令如下。

`powershell -NoProfile -ExecutionPolicy Bypass -File D:\store\WorkBuddy\2026-6-30-common\.agents\skills\use-vps\scripts\update-main-skills.ps1`

1. **定位仓库**：本机的 `ruan-cat/monorepo`，多数在 `D:\code\ruan-cat\monorepo`。找不到就停止。此后工作目录都是这个仓库，在 `dev` 上改和推。
2. **发布**：只改本次要维护的技能。版本、changelog、registry 按 `release-ai-plugins`。提交按 `git-commit`，然后 push 到 `dev`。与本次技能发布无关的脏文件不纳入。
3. **看绿灯**：用 gh 看这次 push 的 `CI` 和 `AI Plugins Skill Registry Check`。两条都绿，才安装，才同步 main。有一条是红的，就停下，把失败原文交回。
4. **装回本机，并更新主力机**：两条都绿之后，同一轮并行做下面两件事，然后一起等。
   - 本机按顺序原样执行下面两条。参数保持原样。不要两条一起跑，它们写同一套全局目录。`skills update` 不是这两条命令的替代。出现 `safe-delete` 或 `SAFE_DELETE_BULK_CONFIRM_REQUIRED` 时，也保持原命令，把拦截原文交回。拦截不取消后面的 rebase2main。
     `skills add https://github.com/ruan-cat/monorepo/tree/dev/ai-plugins/dev-skills/skills --skill '*' -g -y -a claude-code -a codex`
     `skills add https://github.com/ruan-cat/monorepo/tree/dev/ai-plugins/common-tools/skills --skill '*' -g -y -a claude-code -a codex`
     这两条只覆盖 `dev-skills` 和 `common-tools`。
   - 主力机执行上面的 PowerShell 脚本。它和本机安装同时开始。脚本失败、超时或 SSH 失败，都把退出码和原文交回，不继续深究服务器。
5. **同步 main**：本机安装和主力机脚本都有退出码之后，按 `rebase2main` 把 `dev` 同步到 `main`，方便 skills.sh 检索。主力机失败不取消这一步。用普通 push。推上 `main` 后 `Release` 若红，停下，把失败原文交回。
6. **核对索引**：本机安装成功以两条命令的退出码和安装摘要为准。再请求一次 `https://skills.sh/api/search?q=ruan-cat/monorepo&limit=50`。索引没跟上最新版本时，写进回报即可。

回报写清：两个工作流的结论、本机两条安装命令的退出码、主力机脚本的退出码、rebase2main 与 `Release` 的结论、skills.sh 索引是否已跟上。主力机失败时附上脚本输出的最后一段原文。

本机安装拦截时记录原文，不换命令、不重试，仍按顺序执行另一条原命令。主力机失败或超时不重试、不登录排错、不改脚本。上述例外均不取消同步 main。超时无退出码时记录超时，禁止伪造退出码。其他失败停止后续操作。核对工作流时绑定本次推送的提交，回报附提交和工作流链接。
