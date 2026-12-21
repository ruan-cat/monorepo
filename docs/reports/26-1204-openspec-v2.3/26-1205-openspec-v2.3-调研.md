# 2026-12-05 OpenSpec 2.3 调研

本文是当天早上的调研快照。后面的实施已经改变了这里的现状。当前状态看同目录 `handoff.md`，不要把下文当成还没做的任务。

- 完成工具：Cursor
- 模型：Grok 4.7
- 证据日期：2026-12-05
- 目录名按任务指定保留为 `docs/reports/26-1204-openspec-v2.3`
- 本文是调研报告。没有改 OpenSpec 技能，没有写 change 工件，没有执行 `openspec update` 的写入。

## 结论

1. 本机全局包 `@fission-ai/openspec` 已从 **1.13.0** 升到 **2.3.0**。`openspec --version` 输出 `2.3.0`。其他全局包还在，构建审批表没有被这次升级改写。
2. 不要在当前 agent 会话里直接跑 `openspec update`。无交互时它不会询问「切到全局」，而是就地刷新项目技能。dry-run 显示本仓库会变更 **27** 个文件，包括覆盖现有 4 个技能，并新增项目级 `openspec` 路由技能和一整套 `.claude/skills/` 副本。
3. 官方 2.1 起，大多数团队的推荐是**全局技能、仓库不再提交技能副本**。例外是只能读仓库、读不到用户主目录的托管代理（文档点名 GitHub hosted Copilot）。
4. 本仓库现在不能直接切全局。`~/.agents/skills/openspec` 和 `ai-plugins/dev-skills/skills/openspec` 是 monorepo 自己的技能，版本 `1.4.0`。官方 2.2 的路由技能也叫 `openspec`。先改名或退役自有技能，再装官方路由。
5. 本机 CLI 配置是 `profile: custom`，工作流名单里**没有** `propose` 和 `update`。所以即便按 dry-run 刷新，也装不上 2.2 核心循环里的 `openspec-propose` 和 `openspec-update-change`。
6. `do-long-task` 的 `agent-progress.md` 和 `agent-findings.md` 不适合做成 schema 工件。它们是执行期状态，不是规划期产物。团队共享的规划差异才 fork 到项目内 `openspec/schemas/`。
7. 归档后触发 git commit 用钩子 `change.archive.completed`，不要用 `change.archive.before`。这是写给 agent 的指令，不是 shell 钩子。直接跑 `openspec archive` 不会执行它。当前项目里的 archive 技能还不认识 `lifecycle`。

## 1. 全局包升级

盘点时的运行时：

```log
where.exe node
C:\Users\pc\.nvmd\bin\node.exe
node -v
v22.23.1

where.exe pnpm
C:\Users\pc\AppData\Local\pnpm\bin\pnpm
C:\Users\pc\AppData\Local\pnpm\bin\pnpm.cmd
C:\Users\pc\.nvmd\bin\pnpm.cmd
C:\Users\pc\.nvmd\bin\pnpm.exe
pnpm -v
12.4.1

pnpm root -g
C:\Users\pc\AppData\Local\pnpm\global\v11
pnpm bin -g
C:\Users\pc\AppData\Local\pnpm\bin
pnpm store path
F:/store/pnpm/store\v11
```

`pnpm config get global-dir` 和 `virtual-store-dir` 都是 `undefined`。实际全局根仍由 `pnpm root -g` 解析到 `v11`。Node `v22.23.1` 满足 2.1 发布说明里的 npm 安装要求（Node 22.20.0 或更新）。

升级前全局清单里的 OpenSpec 是 `@fission-ai/openspec@1.13.0`，`openspec --version` 也是 `1.13.0`。npm `dist-tags.latest` 是 `2.3.0`。这和「刚落到 2.0、上游已是 2.3」的判断一致：本机 CLI 甚至还停在 2.0 之前。

`pnpm root -g` 指向的是哈希目录层，包元数据在 shim 指向的子目录里。升级前已备份到：

`C:\Users\pc\AppData\Local\Temp\openspec-global-backup-20261205-021346`

其中有 `v11-pnpm-lock.yaml`、`v11-pnpm-workspace.yaml`、该哈希目录的 `global-package.json`、`modules.yaml`、`hash-pnpm-lock.yaml`。

执行的只有这一条写命令：

```log
pnpm update -g --latest @fission-ai/openspec
UPDATE_EXIT=0
Done in 8.4s using pnpm v12.4.1
@fission-ai/openspec@2.3.0
openspec --version
2.3.0
```

四项独立结论：

| 项         | 结果                                                                                           |
| ---------- | ---------------------------------------------------------------------------------------------- |
| 包升级     | 成功。`1.13.0` → `2.3.0`，退出码 0                                                             |
| 审批策略   | 未改。`v11/pnpm-workspace.yaml` 的 `allowBuilds` 仍是升级前那一组，不含 `@fission-ai/openspec` |
| 构建脚本   | 未出现 node-gyp / MSBuild。OpenSpec 在审批清单里属于默认暂缓项，这次没有触发原生编译           |
| CLI 可运行 | `where.exe openspec` 仍是 `C:\Users\pc\AppData\Local\pnpm\bin\openspec`，版本 `2.3.0`          |

升级后 `pnpm list -g --depth 0` 仍列出原来的其他全局包。没有用 `pnpm up -L -g`，也没有跑 `pnpm approve-builds -g`。

旁路事实，这次没有处理：

- 正在执行的 pnpm 是 `12.4.1`，全局依赖列表里还有 `pnpm@12.6.0`。
- PATH 里 `~\.nvmd\bin\pnpm` 排在真正的 `~\AppData\Local\pnpm\bin\pnpm` 后面。这次解析到了前者之后的正确入口，没有改 shim。

## 2. 本仓库值得更新的位置

`openspec update --dry-run` 在仓库根的退出码是 0。它会动这些路径，**尚未写入**：

| 动作 | 路径                                                                                                                                                |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 覆盖 | `.agents/skills/openspec-apply-change/SKILL.md`                                                                                                     |
| 覆盖 | `.agents/skills/openspec-archive-change/SKILL.md`                                                                                                   |
| 覆盖 | `.agents/skills/openspec-ff-change/SKILL.md`                                                                                                        |
| 覆盖 | `.agents/skills/openspec-new-change/SKILL.md`                                                                                                       |
| 新增 | `.agents/skills/openspec/SKILL.md` 以及 `references/answers.md`、`references/where-things-stand.md`                                                 |
| 新增 | `openspec-explore`、`openspec-continue-change`、`openspec-sync-specs`、`openspec-verify-change`、`openspec-bulk-archive-change`、`openspec-onboard` |
| 新增 | 上述每一份在 `.claude/skills/` 下的副本                                                                                                             |
| 新增 | `.agents/skills/.openspec-target`                                                                                                                   |

dry-run **没有**列出 `openspec-propose` 和 `openspec-update-change`。原因在本机配置，不在 dry-run 漏报。`openspec config path` 指向 `C:\Users\pc\AppData\Roaming\openspec\config.json`，内容是：

```log
profile: custom
delivery: both
workflows: explore, new, continue, apply, ff, sync, archive, bulk-archive, verify, onboard
```

`delivery: both` 已在 2.0 退役，CLI 注明 ignored。`propose` 和 `update` 不在这份 custom 名单里。官方 core 是 `explore`、`propose`、`apply`、`update`、`sync`、`archive`，再加始终安装的路由 `openspec`。`new`、`continue`、`ff`、`verify`、`bulk-archive`、`onboard` 是可选档。

因此「值得更新」要分成三层，不能一把 `openspec update`：

1. **CLI**：已完成，2.3.0。
2. **项目里那 4 个 generated 技能**：值得换成 2.3 文本，因为它们还不处理 `lifecycle`。但覆盖前要先决定 profile，否则刷新结果仍缺 propose / update。
3. **自有技能 `ai-plugins/dev-skills/skills/openspec`**：值得改，而且必须在安装官方路由之前改名或退役。`openspec update` 不会改这个分发目录；它会另写一份项目级 `.agents/skills/openspec`。全局安装则会撞上已经同步出去的 `~/.agents/skills/openspec`。
4. **`do-long-task`**：值得改协作声明，不值得改成 schema。见第 6 节。
5. **`AGENTS.md` 的技能索引**：仍把 4 个项目技能写成保留名单。切到全局技能之后，这段和「author 保持 openspec」的例外会一起过时。这次没有改 `AGENTS.md`。
6. **`openspec/config.yaml`**：已有 `schema` 和中文 `context`。缺的是可选的 `rules`、`operations`、`lifecycle`，不是文件缺失。

2.1 文档写明：CI 或 agent 里没有提问，update 在技能**当前所在的位置**刷新。交互终端才会出现：

```log
Where should OpenSpec keep this project’s skills?
❯ Keep in this project
  Switch to global
```

所以「切到全局并删掉仓库副本」必须在真实终端里选 Switch to global，或显式 `openspec init --scope global`。不能把这次 dry-run 当成已经切到全局。

## 3. 2.3 对外的技能

来源：<https://openspec.dev/docs/skills>、<https://openspec.dev/docs/profiles>、仓库 `Fission-AI/OpenSpec` 的 `skills/` 目录、本机 `openspec config list`。

路由不在 core / optional 二选一里，每个 profile 都会装：

| 技能目录                       | 职责                                   | 档位     |
| ------------------------------ | -------------------------------------- | -------- |
| `openspec`                     | 路由。提问、查状态、按顺序转交别的技能 | 始终安装 |
| `openspec-explore`             | 先想清楚，默认不写代码                 | core     |
| `openspec-propose`             | 一次生成该 schema 的全部规划工件       | core     |
| `openspec-apply-change`        | 按 tasks 实现                          | core     |
| `openspec-update-change`       | 修订已有规划工件                       | core     |
| `openspec-sync-specs`          | 把 delta spec 合并进 `specs/`，不归档  | core     |
| `openspec-archive-change`      | 归档                                   | core     |
| `openspec-new-change`          | 只建空骨架                             | optional |
| `openspec-continue-change`     | 一次只写下一个就绪工件                 | optional |
| `openspec-ff-change`           | 一次写完实现所需的规划工件             | optional |
| `openspec-verify-change`       | 只读核对，不改文件、不归档             | optional |
| `openspec-bulk-archive-change` | 批量归档                               | optional |
| `openspec-onboard`             | 用一个真实 change 走通                 | optional |

默认新项目安装到 `~/.agents/skills/`。项目级安装才写入 `.agents/skills/`，Windows 上还会给 `.claude/skills/` 放副本，因为 Git 带不走目录联接。setup 文档写的就是这个布局。

和本仓库现状的缺口：

| 官方技能                       | 本仓库 `.agents/skills`                                   | 本机 custom profile                             |
| ------------------------------ | --------------------------------------------------------- | ----------------------------------------------- |
| `openspec` 路由                | 无。全局 `~/.agents/skills/openspec` 是 monorepo 自有技能 | 路由会随任意 profile 安装，但现在还没装官方那份 |
| `openspec-explore`             | 无                                                        | 在名单里                                        |
| `openspec-propose`             | 无                                                        | **不在名单里**                                  |
| `openspec-update-change`       | 无                                                        | **不在名单里**                                  |
| `openspec-apply-change`        | 有，`generatedBy: "1.8.0"`                                | 在名单里                                        |
| `openspec-sync-specs`          | 无                                                        | 在名单里                                        |
| `openspec-archive-change`      | 有，`generatedBy: "1.8.0"`                                | 在名单里                                        |
| `openspec-new-change`          | 有，description 仍写 experimental                         | 在名单里                                        |
| `openspec-continue-change`     | 无                                                        | 在名单里                                        |
| `openspec-ff-change`           | 有，`generatedBy: "1.8.0"`                                | 在名单里                                        |
| `openspec-verify-change`       | 无                                                        | 在名单里                                        |
| `openspec-bulk-archive-change` | 无                                                        | 在名单里                                        |
| `openspec-onboard`             | 无                                                        | 在名单里                                        |

自有技能还把这 4 个定为「保留」，把 `openspec-explore`、`openspec-sync-specs`、目录名 `openspec` 等算成冗余并建议询问删除。这和 2.2 core 相反：core 要 explore、sync 和路由，默认反而不要 new / ff。

## 4. 2.0 到 2.3 值得用的东西

发布说明来自 GitHub releases `v2.0.0`（2026-11-11）、`v2.1.0`（2026-11-17）、`v2.2.0`（2026-11-24）、`v2.3.0`（2026-12-02）。

| 版本 | 值得学的行为                                                                                                                                     | 和本仓库的关系                                                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| 2.0  | 只装技能，删除 `/opsx:*`。同一份技能放 `.agents/skills/`，Claude Code / Kiro 用链接或 Windows 副本。`delivery` 失效                              | 自有技能正文仍是 `/opsx:*` 表。项目技能的调用名已经是 `$openspec-*` / `/openspec-*`，这部分跟上了 |
| 2.1  | 全局技能成为默认推荐。`openspec init --tools` 在新仓库改为装到本机；要进仓库必须 `--scope project`。`openspec update` 在已有项目技能时才询问去留 | 本仓库仍是 2.0 式的项目副本。配置里没有 `skillsScope`                                             |
| 2.2  | `/openspec`（Codex 为 `$openspec`）路由到具体技能。技能可带 `references/`，update 会把 reference 和技能一起刷新                                  | 自有 `openspec` 占用了这个名字，内容不是路由                                                      |
| 2.3  | Lifecycle actions。update 在「项目已有自己的技能」时不再改全局技能。update-change 改为指向 archive 工作流，而不是 CLI archive 命令               | 本仓库 `config.yaml` 没有 `lifecycle`。项目技能的 instructions 解析清单里没有 `lifecycle.before`  |

值得马上用的是这四件，而不是把 12 个技能都背下来：

1. 用 `/openspec` 或 `$openspec` 说人话，让路由选择技能。前提是装的是官方路由，不是现在这份自有技能。
2. 把项目约定写进 `config.yaml` 的 `context`、`rules`、`operations`，不要再改官方技能正文。`openspec update` 会整目录替换内置技能。
3. 用 lifecycle 做检查点动作：重叠 change、issue 状态、归档后的提交。
4. 规划文档形状真的不同时，再 `openspec schema fork`。update **不会**刷新 `openspec/schemas/`，fork 是快照。

2.0 发布说明写的是工作流本身没变，变的是安装面和命令面。2.3 才把「什么时候做一件额外的事」做成一等配置。

## 5. Lifecycle 入门，以及归档后的 git commit

官方现在把这套叫 lifecycle actions。钩子是其中的检查点名字。文档：<https://openspec.dev/docs/lifecycle-actions>。

它不是后台进程，也不是 CI。agent 在工作流开始时读取 `openspec instructions <operation> --json`，响应里带上 `lifecycle.before` 和 `lifecycle.completed`。agent 用自己的工具去执行 `instructions`。没有单独的 `command:` 字段。直接执行 `openspec new change` 或 `openspec archive` **不会**跑这些动作。

六个内置钩子：

| 钩子                       | 时机                                             |
| -------------------------- | ------------------------------------------------ |
| `change.create.before`     | 创建 change 之前                                 |
| `change.create.completed`  | change 已创建、还没写规划工件                    |
| `change.apply.before`      | 开始或恢复实现之前，且工作已经就绪               |
| `change.apply.completed`   | 跟踪的任务完成，或没有任务跟踪时实现结束         |
| `change.archive.before`    | 用户已确认归档之后，同步 spec 和移动目录**之前** |
| `change.archive.completed` | 目录已经移进 archive **之后**，即使没有同步 spec |

模式只有两种：`auto` 直接做；`suggest` 先问再做。

归档后提交应该挂在 `change.archive.completed`。`change.archive.before` 触发时，变更目录还没挪走，这时提交会把「尚未归档」的树提交出去。

当前项目技能还不会执行它。本仓库 `openspec-archive-change` 会跑 `openspec instructions archive --json`，并处理 `context` 和 `operationGuidance`，全文没有 `lifecycle`。上游 2.3 的 `skills/openspec-apply-change/SKILL.md` 已写明：有 `lifecycleError` 就停；有 `lifecycle.before` 就按 `lifecycle.handling` 执行；`lifecycle.completed` 在实现结束时执行一次。apply 还写明不要改用 `openspec lifecycle actions` 去临时取动作，动作只来自这次 instructions 读取。archive 技能同样要更新之后，配置才会被执行。

本机 `openspec lifecycle actions` 的输出是：

```log
No lifecycle actions are configured.
```

下面是归档完成后、先询问再按 git-commit 技能提交的配置形状。它应该写进 `openspec/config.yaml` 的 `lifecycle`，并且只在技能已更新、由 agent 走 archive 工作流时生效。这次没有写入该文件。

```yaml
lifecycle:
  actions:
    commit-archived-change:
      title: 归档后提交这次 change
      description: 只提交刚归档的 OpenSpec 目录，不提交无关改动。
      instructions: |
        仅在 change.archive.completed 之后执行。
        先看 git status 和 git diff。
        只暂存这次归档移动的 openspec/changes/archive/ 下该 change，以及同步过的 openspec/specs。
        工作区里还有无关改动时，不要把它们放进同一次提交，先说明并停下。
        使用仓库的 git-commit 技能写提交说明并提交。不要 --no-verify，不要 amend，不要 push。
        提交失败就报告原文并停下，不要重置。
  triggers:
    - on: change.archive.completed
      action: commit-archived-change
      mode: suggest
```

`mode: suggest` 是因为提交会进历史。若改成 `auto`，agent 仍受自己的工具权限约束，但不会先问这一步。官方还说明：动作可以要求暂停，OpenSpec 不把动作结果当成门禁；必须挡住合并的检查交给 CI。

`do-long-task` 如果以后要在自己的编排点取动作，文档给的扩展是自定义钩子 `custom.`，并用 `openspec lifecycle actions --at <hook>` 读取。那是给自有编排器用的，不是把进度文件塞进 schema。

## 6. 自定义 schema 与 do-long-task

文档：<https://openspec.dev/docs/customize-schemas>、<https://openspec.dev/docs/schemas>。

查找顺序是：

1. 项目 `openspec/schemas/`，随仓库提交，团队共用。
2. 本机 `%LOCALAPPDATA%\openspec\schemas`（macOS / Linux 为 `~/.local/share/openspec/schemas`，或 `$XDG_DATA_HOME`）。
3. 包内置。同名时更具体的位置获胜。

本机实测：

```log
openspec schemas
spec-driven
  proposal → specs → design → tasks

openspec schema which spec-driven
Source: package
Path: ...\@fission-ai+openspec@2.3.0\...\schemas\spec-driven
```

没有项目 schema，也没有用户级 schema 盖住内置。

schema 决定的是**规划工件**：有哪些、生成什么文件、依赖谁、用哪份模板。内置 `spec-driven` 只有 `proposal`、`specs`、`design`、`tasks`。`openspec schema fork spec-driven` 会在项目里复制一份，不改 `config.yaml`。改完要 `openspec schema validate`，再把 `schema:` 指到新名字。已创建的 change 仍用它诞生时的 schema。

`do-long-task` 1.5.1 里那两份特殊文件是：

- 执行中的 change：`openspec/changes/<change>/agent-progress.md` 与 `agent-findings.md`
- 已归档：`openspec/changes/archive/**/<change>/` 下的同名文件

简易任务包是另一族，同级的 `spec.md`、`plan.md`、`handoff.md`，共三份，而且技能明确禁止把简易包改写成 OpenSpec。

这两份进度文件不该成为 schema artifact。理由：

- schema 工件在 propose / ff / continue 阶段按依赖生成。进度和发现发生在 apply 期间，那时还没有可记录的执行结果。
- 把它们放进 `requires` 会让「规划未完成」和「还没开始写代码」缠在一起。`openspec validate` 会把缺文件当成规划缺口。
- 它们要跟着具体 change 进 archive。这是 do-long-task 已经写明的路径门禁，不是一种新的规划文档。
- 官方把「这次 change 要交付的工作」放 `tasks.md`，把「agent 平时怎么干活」放 `operations`，把「检查点上的一件离散动作」放 `lifecycle`。进度文件属于干活方式，不是新的规划种类。

适合 fork schema 的情况只有一种：规划文档集合本身要变，例如去掉 `design`、改 tasks 模板的章节、增加一份真正要在实现前写完的文档。那种 schema 应放在**本仓库** `openspec/schemas/`，因为中文工件和 monorepo 约束是团队约定，提交后别人和 CI 才能看见。用户级目录只适合「每台机器自己的、不进仓库的」工作流。不要用同名 `spec-driven` 去遮蔽内置，除非目的就是在这个项目里替换默认。fork 之后不会自动跟上上游 schema，下次要再 fork 一个新名字再移植差异。

`do-long-task` 后续如果要改，改的是协作对象，不是 schema：

- 现在它写「先使用全局技能 `openspec`」。那份技能仍在教 `/opsx:*`。官方路由同名，不能并存。
- 它要求业务项目里的项目级 OpenSpec 技能优先。切到全局之后，这条要改成读取官方全局技能，而不是假设 `.agents/skills/openspec-*` 一定存在。
- 文件级任务、试点批次、中文，放到 `config.yaml` 的 `rules.tasks` 和 `context`。12 月 3 日那份调研已经给过这个落点。进度文件继续由 do-long-task 自己创建，最多用一段短的 `operations.apply.guidance` 提醒 agent 去写，不要新增 artifact id。

## 7. 重名、过时与误导

### 7.1 重名是实的

| 名字                            | 现在是谁                                                                                                                                | 官方 2.2 / 2.3 是谁                    |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `openspec`                      | `ai-plugins/dev-skills/skills/openspec`，`metadata.version: "1.4.0"`，已装到 `~/.agents/skills/openspec`，source 为 `ruan-cat/monorepo` | 路由技能，目录同样是 `skills/openspec` |
| `openspec-apply-change` 等 4 个 | 仓库 `.agents/skills/`，`generatedBy: "1.8.0"`                                                                                          | 同名官方技能，update 会覆盖 `SKILL.md` |

官方技能名和仓库里这 4 个项目技能同名，是设计如此：update 用同名覆盖来刷新。危险的是自有路由占用了 `openspec`。官方安装器按目录名写入 `~/.agents/skills/<name>/`。不改名就切全局，自有正文会被官方路由替换，或者两个来源抢同一个目录。

自有技能里「目录名 `openspec` 算冗余，询问删除」只针对**项目** `.agents/skills`。它明确不改全局目录。所以它不会自己让出全局名字，而官方 update 在项目模式下又会**新增**一份项目级 `openspec/SKILL.md`。届时同一个仓库里会有两套「openspec」：项目里的官方路由，和全局仍在的自有技能。agent 先命中哪一份，由各客户端的技能加载顺序决定，不能靠目录名区分。

### 7.2 全面过时

这些说法和 2.0–2.3 的发布说明或现行文档相反，继续照做会装错或删错。

| 位置                           | 现在的说法                                                           | 2.3 的事实                                                                                                |
| ------------------------------ | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 自有 `SKILL.md` 触发词和命令表 | `/opsx:new`、`/opsx:ff`、`/opsx:apply` 等仍是工作流命令              | 2.0 已删除 `/opsx:*`。对应物是 `/openspec-propose`、`/openspec-apply-change` 等；Codex 用 `$`             |
| 自有 `SKILL.md` 推荐流程       | `new → ff → apply → verify → archive`                                | core 是 `explore → propose → apply → archive`。`new` / `ff` / `verify` 是可选                             |
| 自有 `SKILL.md` 保留名单       | 项目里只留 new、apply、archive、ff；explore、sync、`openspec` 算冗余 | explore、sync、路由属于默认安装。清理这份名单会删掉核心工作流                                             |
| 自有 `SKILL.md` 目录树         | `openspec/archive/` 表示已归档                                       | 归档目录是 `openspec/changes/archive/YYYY-MM-DD-<name>/`                                                  |
| `references/configuration.md`  | 「不要使用全局安装方式污染用户环境」，优先 `npx` / `pnpm exec`       | 2.1 推荐大多数团队 `Switch to global`。`npx @fission-ai/openspec@latest` 只能临时跑 CLI，不能代替技能安装 |
| 本机 `delivery: both`          | 1.x 的 skills / commands / both                                      | 2.0 起该键无效果                                                                                          |

### 7.3 部分过时

这些文件已经会调用 1.8 时代的 CLI 合同，但缺 2.3 的生命周期，描述也还停在 experimental。

| 位置                                              | 已经跟上的部分                                                                                            | 仍然过时的部分                                                                                                                                    |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.agents/skills/openspec-apply-change/SKILL.md`   | 调用 `openspec instructions apply --json`；认识 `contextFiles`、`context`、`operationGuidance`、`--store` | 返回值说明里没有 `lifecycle`、`lifecycleError`、`lifecycle.handling`。`generatedBy` 仍是 `1.8.0`                                                  |
| `.agents/skills/openspec-archive-change/SKILL.md` | 调用 `openspec instructions archive --json`，处理 operation guidance                                      | 同样没有 lifecycle。description 仍写 “experimental workflow”                                                                                      |
| `.agents/skills/openspec-new-change/SKILL.md`     | 技能名已经是 2.x 的 `openspec-new-change`                                                                 | description 和正文开头仍写 “experimental artifact workflow”。它在 2.3 里是可选档，不是默认入口；默认入口是 `openspec-propose`                     |
| `.agents/skills/openspec-ff-change/SKILL.md`      | 技能名正确，`generatedBy: "1.8.0"`                                                                        | 可选档。自有总控仍把它放进主路径。上游 ff 技能已包含 lifecycle 的 create 检查，本地这份没有                                                       |
| `do-long-task`                                    | 两份状态文件的路径门禁、简易包三文件、`tasks.md` 是 OpenSpec 的任务源                                     | 协作声明把自有 `openspec` 当成工件链的解释者。那份解释者还在教已删除的斜杠命令                                                                    |
| `openspec/config.yaml`                            | `schema: spec-driven` 和中文 `context` 仍然有效，而且会被 `openspec instructions` 注入                    | 没有 `rules` / `operations` / `lifecycle`。这是空着的能力，不是错误配置。它也还没有 `skillsScope`，所以 update 无法从文件得知该留在项目还是切全局 |

### 7.4 还没有过时、不该随官方技能删掉的

- `do-long-task` 对 `agent-progress.md` / `agent-findings.md` 的位置约束。官方 schema 不生成这两个文件。
- `config.yaml` 里「工件和回复使用中文」。这是项目事实，应留在 `context`，不要写进会被 update 覆盖的技能。
- 自有技能里的文件级任务格式和试点批次。内容可以留下，载体应改成 `rules.tasks`，而不是继续写在 `/opsx:apply` 章节里。

## 8. 以后只装全局技能，算不算官方做法

算，而且 2.1 升级文档的原话是大多数团队推荐 Switch to global。setup 页「Install the skills once for every project」把新项目的默认写成装到本机。每个队友拉取「删除仓库技能」的提交后，自己再跑一次 `openspec update` 并在本机装上。脚本要使用 `openspec init --tools <ids>`；想继续提交到仓库必须加 `--scope project`。

保留项目技能的官方理由只有一类：读取方只能看见仓库，看不见你的主目录。文档举的例子是 GitHub hosted Copilot。只跑 `openspec validate` 的 CI 不需要技能。

这不等于现在就可以把本仓库 4 个目录删掉。顺序是：

1. 先处理名字冲突。自有 `openspec` 改名或退役，并同步 `~/.agents/skills/openspec`。官方路由独占 `openspec`。
2. 把本机 profile 重置为 `core`，或在 custom 里补上 `propose` 和 `update`。否则全局安装结果和 dry-run 一样，缺这两份核心技能。
3. 在交互终端跑 `openspec update`，选择 Switch to global。agent 会话里的 update 不会问这个问题，只会按 dry-run 把 27 个文件写进仓库。
4. 提交被删除的项目技能，以及 `.claude/skills/` 里如果曾经提交过的副本。队友更新 CLI 之后各自在本机安装。
5. 改 `AGENTS.md` 的索引和 do-long-task 的协作声明。团队约定改写入 `openspec/config.yaml`。

`openspec update --dry-run` 在覆盖前能看见差异。自有技能若把额外文件放进官方技能目录，update 会整份替换。额外约定不要放进 `openspec-apply-change/` 这种目录。

## 9. `openspec/config.yaml` 算不算没写对

仓库根已经有这个文件，不是缺失。当前生效内容是：

```yaml
schema: spec-driven
context: |
  语言要求：本项目内的所有 OpenSpec 任务、工件（artifacts）及回复必须使用**中文**编写。
```

这是合法的最小项目配置。`openspec init` 就会生成 `schema: spec-driven`。`context` 会在创建工件、apply、archive 时注入。没有 `rules` 和 `operations` 只表示还没追加写法约束和动作约束，工作流仍按内置 spec-driven 跑。

2.3 的配置分工是：

| 字段          | 管什么                                   |
| ------------- | ---------------------------------------- |
| `schema`      | 用哪套规划工件                           |
| `context`     | 每次都给的项目事实，例如语言和技术栈     |
| `rules`       | 某个工件怎么写，只在创建该工件时追加     |
| `operations`  | apply / archive 怎么做                   |
| `lifecycle`   | 六个钩子上的离散动作                     |
| `skillsScope` | 交互 update 之后记住技能留在项目还是全局 |

本文件把中文要求放在 `context`，位置是对的。它还没记录技能安装范围，也还没把文件级任务、试点批次从自有技能搬过来。那是迁移时要补的内容，不是「从没写 config 所以 OpenSpec 不工作」。

本机另有用户级 `C:\Users\pc\.config\openspec\config.json`，里面只有 telemetry 标记。CLI 实际读取的是 `C:\Users\pc\AppData\Roaming\openspec\config.json`。项目行为以仓库 `openspec/config.yaml` 为准，profile 以 Roaming 那份为准。两套配置不要混成一个文件。

## 10. 这次没有做的事

- 没有执行不带 `--dry-run` 的 `openspec update`。
- 没有改 profile，没有删除项目技能，没有改 `ai-plugins/dev-skills/skills/openspec`，没有改 `do-long-task`，没有改 `openspec/config.yaml`。
- 没有把 lifecycle 示例写进仓库。
- 没有调用 `memorix memory store`。按 use-memorix，写入要单独确认。
- 12 月 3 日调研（<https://qq-bot-task.ruan-cat.com/g/879189040/1219043956/2026-12-03/20261203-063512-bfaa15>）写过「本机没有全局 openspec CLI」。2026-12-05 的实测是否定的：当时已有 `1.13.0`，现为 `2.3.0`。该文关于 `/opsx` 删除、全局技能推荐、`config.yaml` 字段分工的结论，和这次官方文档一致；它注明当时没有读 lifecycle 专页。lifecycle 的钩子名、时机和「不是 shell 钩子」以本文第 5 节为准。

## 参考

- <https://github.com/Fission-AI/OpenSpec/releases/tag/v2.0.0>
- <https://github.com/Fission-AI/OpenSpec/releases/tag/v2.1.0>
- <https://github.com/Fission-AI/OpenSpec/releases/tag/v2.2.0>
- <https://github.com/Fission-AI/OpenSpec/releases/tag/v2.3.0>
- <https://openspec.dev/docs/upgrade-2-1>
- <https://openspec.dev/docs/setup>
- <https://openspec.dev/docs/skills>
- <https://openspec.dev/docs/profiles>
- <https://openspec.dev/docs/lifecycle-actions>
- <https://openspec.dev/docs/customize-schemas>
- <https://openspec.dev/docs/schemas>
- <https://openspec.dev/docs/configuration>
