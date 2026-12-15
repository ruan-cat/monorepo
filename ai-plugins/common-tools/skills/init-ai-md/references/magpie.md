# 公共正文的直连分发

## Windows 主动维护

在技能根执行 `node scripts/sync-instructions.mjs`，每次带一个参数。只读问题用 `--read` 汇总全部正文。更新时仅使用已安装的 `~/.agents/skills/init-ai-md`，确认安装成功、所有现有目标已备份、桌面端已退出。此流程针对已有的五个基础目标及已接入可选客户端的纯指令资料库，使用 Magpie 0.1.6374 的文件结构。

1. `--check` 校验来源、关联和所有启用目标。退出码 0 表示一致，2 表示正文待更新，1 表示检查失败。来源缺失、摘要错误或未知范围时停止。
2. 仅新增或改名且已核对分配时，用 `--link` 备份并更新本机资料库的直连路径，再读回检查。此步直接维护 `library.json`，不删除旧条目、不接管外部路径、不改变已有目标集合。遇到不同版本先核实结构。失败先对照同目录时间戳备份，保留后续改动。
3. 退出码 2 且用户要求同步时，执行 `--sync`。脚本从 Windows 当前用户的 App Paths 查找 Magpie，可用 `MAGPIE_EXE` 指定绝对路径。它调用 `library sync` 并核对受管区和区外内容。出错时检查目标文件是否部分写入，不自动回滚。再运行 `--check` 应为 0。新增客户端请用 [install-skills](../../install-skills/references/connect-client.md)。可选客户端的适用规则维护在 `scripts/optional-clients.mjs`。

维护者在源仓新增正文时，为 `distribution.json` 增加唯一 ID、路径、SHA256 和明确的目标数组，改名保留 ID。同步更新独立交付清单、`tests/init-ai-md/package.test.ts` 的必要路径和适用说明。每次修改后执行 `--refresh` 生成仓库的 `docs/global-ai-instructions.md`。汇总页仅供阅读，永不关联 Magpie。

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
| 7    | `instructions/harnesses/07-codex.md`        | 仅 Codex 的团队设计入口            |
| 8    | `instructions/platforms/windows.md`         | PowerShell 的路径、超时和进程纪律  |

## 摘要

用交付包里的实际字节计算，不用工作区里未打包的副本代替。

1. 对清单内各份正文分别取 SHA256，并记录字节数。带 `prompt` 的入口还要核对 [按需模板](global.md#维护-codex-专属提示词) 的安装路径与 SHA256。模板本身不关联 Magpie。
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
