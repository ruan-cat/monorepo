# 2026-12-05 OpenSpec 多仓库 dry-run

本文是当天早上的预演快照，记录的是当时会改哪些文件。那些写入后来已经按别的方式做完。当前状态看同目录 `handoff.md`。

- 完成工具：Cursor
- 模型：Grok 4.7
- CLI：`openspec 2.3.0`
- 命令：`openspec update --dry-run --json <项目根>`
- 这次只预演。抽查 `notes` 和 `01s-08mes` 的 `git status`，技能目录没有新改动。

## 范围

扫过两个根目录里的 Git 仓库，跳过 `node_modules`、`dist` 一类目录。

- `D:\code\ruan-cat`：27 个 Git 根
- `D:\store\WorkBuddy\2026-6-30-common`：仓库自己，再加上 `.local\qq-bot-task-repo`
- 合计 29 个，全部退出码 0
- `D:\code\ruan-cat\_eams-quarantine-20261111` 和 `_repro-nm-quarantine` 没有 `.git`，也没有 `openspec/`，没有当作项目预演

一次命令仍然只处理一个项目根。这里是对 29 个根各跑了一次。

没有在终端里选择 Switch to global。所以这份清单是「在技能现在所在的位置刷新」，不是「删掉项目技能、改成全局安装」。

## 三类结果

| 类                   | 仓库数 | 项目内文件                               |
| -------------------- | ------ | ---------------------------------------- |
| 同一组 14 个技能文件 | 11     | 各 14                                    |
| 比这 14 个更多       | 6      | 27 到 136                                |
| 项目内 0 个文件      | 12     | 0，笔记写明会刷新本机 `~/.agents/skills` |

逐文件原文在 `dry-run-batch/file-lists.md`。每个仓库的原始 JSON 在同目录 `*.json`。计数在 `summary.tsv`。

### 11 个仓库，文件完全相同

`01s-08mes`、`01s-09oa`、`01s-10wms`、`01s-12psi`、`ai-chat-demo-by-meoo`、`dfsw-assets-admin`、`drill-docx`、`eams-component-lib`、`gzpc-big-screen`、`learn-openx-ui`、`resume`。

每个仓库都会动这 14 个路径：

```log
add    .agents/skills/.openspec-target
update .agents/skills/openspec-apply-change/SKILL.md
update .agents/skills/openspec-archive-change/SKILL.md
add    .agents/skills/openspec-bulk-archive-change/SKILL.md
add    .agents/skills/openspec-continue-change/SKILL.md
add    .agents/skills/openspec-explore/SKILL.md
update .agents/skills/openspec-ff-change/SKILL.md
update .agents/skills/openspec-new-change/SKILL.md
add    .agents/skills/openspec-onboard/SKILL.md
add    .agents/skills/openspec-sync-specs/SKILL.md
add    .agents/skills/openspec-verify-change/SKILL.md
add    .agents/skills/openspec/SKILL.md
add    .agents/skills/openspec/references/answers.md
add    .agents/skills/openspec/references/where-things-stand.md
```

`01s-10wms` 多一条 `legacy-artifacts` 笔记。对它再跑 `--dry-run --force`，项目内路径没有增加。

### 6 个仓库，在这 14 个之外还有别的目录

| 仓库                              | 合计 | 多出来的目录                                                                                                                                                                                                              |
| --------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `monorepo`                        | 27   | 上面 14 个，再加同样一份 `.claude/skills/` 共 13 个 add                                                                                                                                                                   |
| `SmallAliceWeb\drill-docx`        | 14   | 技能已经比较全，10 个是 update，另外 add 路由 `openspec` 和两份 reference                                                                                                                                                 |
| `notes`                           | 49   | `.agents/skills` 14 个；再 delete `.cursor/commands` 5、`.cursor/skills` 10、`.gemini/commands` 10、`.gemini/skills` 10                                                                                                   |
| `SmallAliceWeb`                   | 44   | `.agents/skills` 14 个；再 delete `.cursor/skills` 10、`.gemini/commands` 10、`.gemini/skills` 10                                                                                                                         |
| `01s-11comm`                      | 100  | `.agents/skills` 14；`.claude/skills` add 13、`.trae/skills` add 3 加 update 10；delete `.claude/commands` 10、`.codex/skills` 10、`.cursor/commands` 10、`.cursor/skills` 10、`.gemini/commands` 10、`.gemini/skills` 10 |
| `learn-nitro-starter-with-vercel` | 136  | `.agents/skills` 14；`.devin`、`.kiro`、`.qoder`、`.trae` 有 add/update；delete `.cursor/skills`、`.gemini`、`.github/skills`、`.windsurf` 下的旧副本                                                                     |

这 4 个带大量 delete 的仓库，以及 `stars-list`，都有 `legacy-artifacts` 笔记。`--dry-run --force` 的项目内路径集合和默认预演相同，没有再多出文件。`learn-nitro-starter-with-vercel` 另有 `legacy-tool-directories`：非交互 update 会按计划移动旧工具目录；在终端里运行时会先问，拒绝的话那些文件留在原地。

### 12 个 Git 根，项目内 0 个文件

`hzx10`、`learn-openapi-template-with-cloudflare`、`qq-bot-task`、`shadcn-docs-nuxt-production-repro` 及其 5 个 worktree（`r22`、`r32`、`r55`、`r56`、`r57`）、`stars-list`、`D:\store\WorkBuddy\2026-6-30-common`、`D:\store\WorkBuddy\2026-6-30-common\.local\qq-bot-task-repo`。

它们的笔记是：

```log
global-skills: Update will also refresh the OpenSpec skills installed for this machine in ~/.agents/skills.
```

真执行 update 时，这些仓库自己的文件不变，但会刷新同一份本机 `~/.agents/skills`。11 个这样的仓库触发的是同一份全局目录，不是每个仓库各写一份。预演 JSON 没有把 `~/.agents/skills` 里的具体文件逐条列出来。`stars-list` 同时有 `legacy-artifacts`，`--force` 预演仍然是 0 个项目内文件。
