# 七份正文的分发约定

本文件只给技能维护者。它不是指令正文，不进入 Magpie 指令组合。

## 目标与顺序

按编号组合已选择的文件。`windows.md` 只加给 Windows PowerShell 目标。

| 顺序 | 相对路径                                    | 目标                               |
| ---- | ------------------------------------------- | ---------------------------------- |
| 1    | `instructions/common/01-language.md`        | 中文沟通和一次一问                 |
| 2    | `instructions/capabilities/02-codegraph.md` | 有索引才用 CodeGraph，不隐式建索引 |
| 3    | `instructions/common/03-git.md`             | 通用提交边界和凭据纪律             |
| 4    | `instructions/capabilities/04-memorix.md`   | 发现工具和授权共识                 |
| 5    | `instructions/common/05-engineering.md`     | 简单任务、按需读取和验证           |
| 6    | `instructions/harnesses/06-workbuddy.md`    | 两个 WorkBuddy 版本共用的会话偏好  |
| 7    | `instructions/platforms/windows.md`         | PowerShell 的路径、超时和进程纪律  |

## 摘要

用交付包里的实际字节计算，不用工作区里未打包的副本代替。

1. 对七份正文分别取 SHA256，并记录字节数。
2. 只因换行符不同造成的哈希变化，单独标成换行转换，不说成正文改写。
3. 缺文件、哈希与清单不一致，或混入说明页时，拒绝标成可分发版本，保留上一份有效清单。

## 不可关联

- 上游或本目录中的维护说明页
- `instructions/` 整个目录
- 仓库根 `AGENTS.md`
- 任何 Agent 的输出文件
- 历史事故和整份 `SKILL.md`

## 上游交付证据

交接时写出下面这些项。没有的计量写「未知」，不填零。本清单不含运行态数据、账号和本机绝对路径。

```text
上游提交：<已审查的提交标识>
技能版本：<metadata.version>
文件：
- <相对路径> sha256:<hex> 字节:<n> 适用：<目标>
验证：<命令> 退出码:<n>
未验证：<列表>
撤回：停用新规则关联，恢复上一版技能和已批准的原文
```

本阶段不自动发布，不改上游仓库。未取得提交授权时，交付清单里的候选提交写「待处理」。工作树不是已发布版本，也不能当作第二阶段的切换依据。撤回仍是停用新规则，恢复上一版技能和已批准的原文。
