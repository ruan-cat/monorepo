# 社区指南与分工

本技能是创建、接力、整合和回收的统一入口。以下指南按需参考，已安装时可读取相应 SKILL.md。缺失时不安装、不等待，不再启动第二套创建或清理流程。

| 遇到的情况         | 参考                                                                                                                                | 在本流程中怎么做                                                                           |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 客户端已经隔离     | [obra · using-git-worktrees](https://github.com/obra/superpowers/blob/main/skills/using-git-worktrees/SKILL.md)                     | 核对当前目录、分支和会话归属，已匹配就复用。平台创建的目录交给平台回收。                   |
| 接力、来源不清     | [sentimony · worktree-isolation](https://github.com/sentimony/skills/blob/main/skills/worktree-isolation/SKILL.md)                  | 记录基线、路径、任务编号与创建者。只有归属和授权都明确才写入或清理。文档等轻量任务零安装。 |
| 并行开发、独立评审 | [neolabhq · git-worktrees](https://github.com/neolabhq/context-engineering-kit/blob/main/plugins/git/skills/git-worktrees/SKILL.md) | 一条活动任务分支对应一个检出。按目录查看进度，不切换主目录的分支，不暂存其他任务的改动。   |

选择器只负责查看。选择、关闭或列表消失均不代表任务已经交付。交付结果以本技能脚本的状态及 Git 核验为准。
