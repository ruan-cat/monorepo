# 任务 Worktree 兼容入口

工作树操作已移交 [git-worktree](../../git-worktree/SKILL.md)。沿用现有任务编号、路径和分支，旧脚本转发至同级新技能，禁止为旧任务另建检出。缺少新技能时保留现场并报告。

## 零安装提交

按 [工作树指引](../../git-worktree/references/task-worktree.md#零安装提交) 校验任务目录自己的配置与索引。commitlint 和 Git 钩子要求不变。
