# 2026-12-05 AGENTS.md 里的 OpenSpec 局部技能

本文是当天早上的检索快照。下文里的硬编码后来已经改掉并推送。当前状态看同目录 `handoff.md`。

- 完成工具：Cursor
- 模型：Grok 4.7
- 检索范围：上一轮 29 个 Git 根里的 `AGENTS.md`、`CLAUDE.md`、`GEMINI.md`
- 模式：`openspec-*-change` 与 `/opsx:`

## 命中

只有 7 份 `AGENTS.md` 写死了项目内的 4 个技能路径。`CLAUDE.md` 和 `GEMINI.md` 的命中数是 0。抽查到的 `CLAUDE.md` 是「去读 AGENTS.md」的存根。

| 仓库                                               | 硬编码位置                                                                                |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `D:\code\ruan-cat\monorepo`                        | 技能表 4 条路径；第 601 行还有 author 例外，这 4 个技能保持 `metadata.author: openspec`   |
| `D:\code\ruan-cat\01s-11comm`                      | 技能表 4 条，第 12.3 节又列了一次，共 12 处匹配                                           |
| `D:\code\ruan-cat\eams-component-lib`              | 技能表 4 条                                                                               |
| `D:\code\ruan-cat\learn-nitro-starter-with-vercel` | 技能表 4 条                                                                               |
| `D:\code\ruan-cat\notes`                           | 技能表 4 条                                                                               |
| `D:\code\ruan-cat\SmallAliceWeb`                   | 技能表 4 条                                                                               |
| `D:\store\WorkBuddy\2026-6-30-common`              | 第 97–100 行，4 条路径。dry-run 对这个仓库的项目文件数是 0，但这 4 个目录和这段文字都还在 |

其余 Git 根要么没有这三份记忆文件，要么文件里没有这些技能名。`skills-lock.json` 在 monorepo、`01s-11comm`、`SmallAliceWeb`、WorkBuddy 里存在，正文没有 `openspec-` 登记。

## 已确认

删除这些 Git 项目里的 OpenSpec 局部技能时，同步改对应的 `AGENTS.md`。两件事算同一次变更。不先改名单、把技能目录留着，也不只删目录、把名单留着。

## 维护规则

切到全局技能时，这 7 份 `AGENTS.md` 和那 4 个技能目录一起改。只删这些技能的列表项和 monorepo 第 601 行的 author 例外。存根 `CLAUDE.md`、`GEMINI.md` 不动。`skills-lock.json` 不动。

删掉路径之后，各留一句：OpenSpec 工作流用本机全局技能 `openspec`，不要再读仓库里的 `.agents/skills/openspec-*`。

不要把现在这 4 个名字扩成 12 个再写进 `AGENTS.md`。原地 `openspec update` 会往仓库里加技能；全局安装则把技能移出仓库。两套清单不能叠在同一段里。

顺序是：自有技能改名为 `use-openspec` 并让出 `~/.agents/skills/openspec`，官方路由装上，然后同一次提交里删项目技能目录和这 7 份名单。先改 `AGENTS.md`、目录还在，agent 会按旧路径找；先删目录、名单还在，agent 会去读已经不存在的文件。
