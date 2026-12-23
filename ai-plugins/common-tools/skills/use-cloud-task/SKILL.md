---
name: use-cloud-task
user-invocable: true
description: >-
  当人在云端 deepseek-harness 面板里手开长任务，需要将会话标题改成 ct- 开头、用 git worktree 做隔离、向 GitHub 新开 PR，并在 PR 打开后删除这一份 worktree 时使用。
  会话名、从工作目录取日期分支、gh pr create 也走本技能。
  开 PR 前直接读这两条原文 URL，不要求本机或云端安装 antfu-create-pr。任一 URL 读不到就停。
  用户要求收紧当前 diff 时再读 antfu-simplify。using-git-worktrees 与 finishing-a-development-branch 不是本技能的依赖。
  监听已有 PR、Release 是否包含合并、dsh-schedule、私聊管理员，走 use-cloud-harness，不走本技能。
metadata:
  author: github.com/ruan-cat/monorepo
  version: "0.2.0"
  dependencies: >-
    https://raw.githubusercontent.com/antfu/skills/main/skills/antfu-create-pr/references/pr-body.md
    https://raw.githubusercontent.com/antfu/skills/main/skills/antfu-create-pr/references/visual-evidence.md
---

# use-cloud-task

人在云端 deepseek-harness 面板里手开一个任务，自己建好 goal。本技能只包住四件事：自动改会话列表的名字、用主检出外面的 worktree 隔离、开出一个普通 PR、拿到 PR URL 后删掉这一次开出的 worktree。业务改什么，按用户当次的要求做，不写在这里。

违反条文就停。停的时候不开 PR，不删 worktree，不改 git 历史。

不写凭据，不写家目录。不调用 `use-cloud-harness` 的谓词、调度和私聊。

## 日常怎么用

- 「我在 deepseek-harness 面板手开了这次任务，goal 已写好。请用独立 worktree 做完改动，开 PR 后把链接给我。」按下面的顺序运行，回报 PR URL 和本次检出的清理结果。
- 「这次手开的云任务完成后要开 PR，提交前请收紧当前 diff。」在验证和提交前按 [依赖](#依赖) 只简化用户指定范围内的改动。
- 「只确认已有 PR 的合并是否进了 Release」或「自动化任务醒了，按任务包继续」走 `use-cloud-harness`。由手开任务和自动化唤醒的来源决定流程，即使两者最终都会开 PR。

## 执行顺序

1. 按 [身份](#身份) 确认 Linux，按 [取名](#取名) 计算两个名字，再 [改会话名](#改会话名)。平台不符时结束本技能，按仓库规则继续用户的业务任务。取不出分支名、改名工具缺失或改名失败时，停在 Git 操作之前。
2. 按 [worktree](#worktree) 识别当前检出及基线，再做用户要求的改动。遇到该节的路径、分支或 upstream 门槛就停。
3. 按 [依赖](#依赖) 及 [开 PR](#开-pr) 完成验收，逐路径暂存，提交、推送、开 PR。任一必需的 PR 参考读不到、检查失败、暂存越界或提交及推送失败时，停在开 PR 之前。
4. 核对新 PR 的 URL、base、head 和适用的图片后，按 [删除这一次的检出](#删除这一次的检出) 清理。开 PR 失败时保留任务检出，按 [开 PR](#开-pr) 一节处理截图临时检出。清理被拒绝时保留现场，回报已取得的 PR URL 和失败路径。

这张图只回答：两份 PR 参考没读完，还开不开 PR。

```mermaid
flowchart TD
  startNode([开始]) --> ident{"uname 是 Linux？"}
  ident -->|否| stopNode[结束本技能]
  ident -->|是| renameNode[改会话名]
  renameNode --> treeNode[开 worktree]
  treeNode --> readRefs[读两份 PR 参考]
  readRefs --> prNode[开出 PR]
  prNode --> cleanNode[删这一次的检出]
```

## 依赖

只有开 PR 时有依赖。写正文之前，直接读取这两条原文并读完。不要到本机或云端的技能目录里找文件。Windows 和 Linux 都走同一条 URL。

- https://raw.githubusercontent.com/antfu/skills/main/skills/antfu-create-pr/references/pr-body.md
- https://raw.githubusercontent.com/antfu/skills/main/skills/antfu-create-pr/references/visual-evidence.md

任一 URL 读不到就停在开 PR。回复里写上打不开的 URL。不要凭记忆写正文。不要读 `antfu-create-pr/SKILL.md` 后半段的 `rebase -i` 和守 CI。

`using-git-worktrees` 和 `finishing-a-development-branch` 不是依赖。worktree 和删除按本技能下面的步骤做。不要去读它们，也不要执行它们的询问、原生工具、收尾菜单和「开 PR 后保留目录」。

用户明确要求简化、收紧或删减当前 diff 时，再读 `antfu-simplify/SKILL.md` 并按它消融。没这么要求就不要读，也不要做消融。消融时的基线仍是本技能记下的 upstream。那份技能写着没另说就不提交。这次目标是开 PR 时，消融做完后仍按本技能提交并开 PR。

## 身份

这次会话已经在 deepseek-harness 里。不要再连接 `127.0.0.1:3080`，不要用超时去判断 harness 是否可用。

只确认不是 Windows 上误加载了本技能：

```bash
uname -s
```

输出必须是 `Linux`。不是就结束本技能。不要开 worktree，不要改会话名，不要删目录。用户的任务按那个仓库自己的规则继续，保持当前分支。不要把「本技能不适用」说成任务失败。

不要去跑 `use-cloud-harness`，不要算 PR 与 Release 谓词。

## 取名

从用户给出的工作目录路径取名字。已有目录和显式指定的路径原样保留。派生的新分支和 worktree 目录用 `YY-MMDD`，年份取后两位，月、日各补足两位。

- 识别路径段中的完整日期（含未补零的月日）或 `YY-MMDD`。已有短日期直接沿用，提取英文名时去掉已识别的日期，避免重复前缀。
- 分支名是 `<日期>-<英文>`，只保留小写英文、数字和 `-`。英文从那段目录名里的英文和数字来。
- 会话标题是 `ct-<日期>-<短名>`，沿用输入日期原有位数。短名可以有中文，从用户已经建好的 goal 目标里取几个字。没有 goal 时，从用户第一条要求里取几个字。
- 路径里没有日期：分支和 worktree 使用云端当天的短日期，会话标题仍用原来的年月日格式，月和日不补零。

例子：目录 `2026-12-2-learn-codex`，goal 是「学习 codex 基础操作」。分支 `26-1202-learn-codex`。会话标题 `ct-2026-12-2-学习codex基础操作`。

取不出英文分支名就停。不要用 `task`、`update`、`fix` 这种空名字。

## 改会话名

开工后第一步调用当前会话的 `set_session_title`，参数只有 `title`，值是上一节的会话标题。这个工具只改当前会话，内部走 harness 已有的 `rename()`。

工具不在当前工具列表里就停。把「改名工具未安装」写进回复。禁止执行 `dsh session rename`，禁止编造别的改名命令，禁止改 harness 的 profile，禁止重启 deepseek-harness。手改会话名不算做完。

标题改完再动 git。

### 改名包

`set_session_title` 来自 npm 包 `@ruan-cat/dsh-tool-set-session-title`。它装在 web profile 的 `dsh.profile.bundles` 里，调用 harness 已有的 `rename()`。源码在 monorepo 的 `packages/dsh-tool-set-session-title`。`0.2.1` 相对 `0.2.0` 只改了发布方式，工具行为相同。

单次任务只做存在性检查：当前工具列表里有 `set_session_title` 就调用。没有就停。不要在任务里升级包，不要改 profile，不要重启 harness。

维护者要核对或升级时另开一次，不要插进正在跑的任务。核对用：

```bash
dsh --profile web --dump-config
```

输出里要有 `id: tool-set-session-title`。版本看 profile `node_modules` 里这个包的 `package.json` 的 `version`。要换版本：

```bash
dsh plugin --profile web add @ruan-cat/dsh-tool-set-session-title@<版本>
```

然后重启 `deepseek-harness`。重启会打断当前会话。升级前先确认没有正在跑的云任务。不要用 `file:`。`link:` 只在包还没发到 npm 时用过，现行安装走上面的插件命令。

## worktree

检测「已经在链接工作区里」用下面的命令，包括 submodule 判断。

```bash
git rev-parse --show-toplevel
git rev-parse --git-dir
git rev-parse --git-common-dir
git rev-parse --show-superproject-working-tree
```

`--git-dir` 和 `--git-common-dir` 解析后的路径不同，且不是 submodule：已经在 worktree 里。分支名已经等于目标分支就留在这里。否则停，不要再 `git worktree add`。

还在主检出时：

```bash
git rev-parse --abbrev-ref --symbolic-full-name @{upstream}
```

没有 upstream 就停。去掉第一个 `/` 和它左边的远程名，得到基线。例如 `origin/dev` 的基线是 `dev`。不要用 `gh repo view --json defaultBranchRef`，不要假设基线是 `main`。

```bash
git fetch -p
git worktree add "<主检出父目录>/<仓库目录名>-<分支名>" -b "<分支名>" "<远程>/<基线>"
```

分支或目标路径已经存在就停，不复用。不要把 worktree 放进仓库目录，不要为它改 `.gitignore`。不要在这一步跑 `npm install` 或整库测试。然后进入该 worktree 做用户要求的改动。

## 开 PR

先读完上面两条 URL 再写正文。栏目取舍以 `pr-body.md` 为准：永远写 `Summary`、`User prompts`、`Verification`。变更图、架构与行为、风险、上线说明、截图只在能让评审更快时才加。不要为了填标题编内容。小改动就这三块。

正文句子用简体中文，标题用这些英文字段。用 ASCII 连字符。

- `## Summary`：先写问题或能力，再写做法。有要关闭的 issue 时，每条单独一行 `- close #N`。不关闭的写 `- refs #N`。
- `## User prompts`：第一行写本次会话实际报告的模型和 harness。不知道就写 `unknown`，不要猜。后面只记用户说过的要求、约束和纠正，按原顺序，不写代理的推断。
- `## Verification`：按改动类型给证据。修 bug 要同一输入的前后输出。命令输出贴真实输出。没跑的检查写明没跑。不要写「已修复」「安全」而不指出证据。
- `## Architecture and behavior`：只有顺序、异步或状态变化用图比散文快时才写。图的节点要能对上真实模块。本该有图但这次没有运行流变化时，写 `Not applicable:` 加一句原因，不要省掉这句话。
- `## Visual changes`：只有用户看得见的界面变化才写。

改动做完，先跑这次改动对应的检查。检查失败就停，不开 PR，不删 worktree。不要为了能开 PR 关掉测试。

有界面变化时，按 `visual-evidence.md` 拍前后对照，基线改用本技能记下的 upstream，不用 `origin/main`：

```bash
git merge-base <远程>/<基线> HEAD
git worktree add --detach "<主检出父目录>/<仓库目录名>-<分支名>-pr-base" <merge-base>
```

同一视口、同一主题、同一数据拍基线和当前分支。看过每一张图。空白、加载中、拍错页面，而且这不是改动本身要展示的状态，就停，不开 PR。图片放在被 gitignore 的目录，不提交进仓库。

只暂存这次任务真正改过的路径。每个路径单独一条：

```bash
git add -- <一个路径>
git diff --cached --name-only
```

暂存区里出现密钥、令牌或这次任务没碰的路径，就停，不要提交。

```bash
git commit -m "<Conventional Commits>" -- <同一批路径>
git push -u origin <分支名>
```

PR 标题用 Conventional Commits：小写、祈使、不加句号。不要把 `ct-...` 会话名当成 PR 标题。

```bash
gh pr create --base <拉分支前记下的基线> --title "<标题>" --body-file <正文文件>
```

有截图就为每个文件加 `--attach`，路径必须和正文里的路径一致。`gh` 没有 `--attach` 时，读取 https://raw.githubusercontent.com/antfu/skills/main/skills/antfu-create-pr/scripts/upload-github-attachment.sh 并按其用法上传，把打印出的附件 URL 写进正文。读不到或上传失败就停，不把图片提交进仓库。

开完核对返回的 URL、base 和 head。有截图时打开 PR 确认图片能渲染。不要用匿名 GET 或 HEAD 去探附件 URL。不要等 CI。不要 `rebase -i`。不要 force push。不要推基线分支。钩子拒绝提交时，不要加 `--no-verify`。

`gh pr create` 失败就停。留下任务 worktree。截图用的临时 detached 检出如果已经建出来，只删那一个临时路径。

## 删除这一次的检出

先离开目录再删。删除被拒绝就不要 `--force`。不要展示收尾菜单，不要本地合并，不要因为 PR 开了就留着任务目录。

只有 PR URL 已经拿到，才删除。先删截图临时检出（如果建过），再删任务 worktree。

```bash
cd <主检出>
git worktree remove <...-pr-base>
git worktree remove <任务 worktree>
```

删除被拒绝就停，把 `git status --porcelain` 的结果写进回复。不要加 `--force`。不要删除别的 worktree，不要删除主检出。

更早的残留目录不在本技能里扫。上面两个路径是这一次自己创建的，不算残留。

## 这些说法都不算做完

| 说法                                                         | 实际                                                          |
| ------------------------------------------------------------ | ------------------------------------------------------------- |
| 再 curl 一次 3080，确认 harness 还活着                       | 会话已经在 harness 里。不要探 3080。只看 `uname` 是不是 Linux |
| 两份 PR 参考我上次读过了                                     | 这一次开 PR 前要重新读那两条 URL。读不到就停                  |
| 本机没有 antfu-create-pr，所以开不了 PR                      | 不看本机文件。读上面的 raw URL                                |
| 先去读 using-git-worktrees 或 finishing-a-development-branch | 它们不是依赖。按本技能的 worktree 和删除步骤做                |
| 顺手改一下 use-cloud-harness                                 | 那份技能只监听已有 PR。本技能不改它                           |
| 会话名我等下手工改                                           | 手改不算做完。没有 `set_session_title` 就停                   |
| 任务里顺手把改名包升到最新                                   | 停。单次任务只调用已安装的工具。升级会重启 harness            |
| `dsh session rename` 应该能用                                | 这条命令不存在。`dsh session` 会被当成 profile 名             |
| 所有名字都照抄原日期                                         | 保留输入和标题，派生的分支与 worktree 使用短日期              |
| 先问要不要开 worktree                                        | 身份通过就开。不要问                                          |
| 用 GitHub 默认分支当 base 或截图基线                         | 不算。用拉分支前的 upstream                                   |
| 每个 PR 都写架构图和截图                                     | 没有内容就不要编。界面改动拍失败就不开 PR                     |
| `git add -A` 更快                                            | 停。按路径 `git add --`                                       |
| 开完 PR 先看 CI 再删目录                                     | PR URL 到手就删这一次的检出。不等 CI                          |
| 顺手把旧 worktree 也删了                                     | 只删这一次创建的任务检出和截图临时检出                        |
| 删除失败就 `--force`                                         | 停，把未提交文件列出来                                        |
| 监听某个已有 PR 是否合并发版                                 | 走 `use-cloud-harness`                                        |
| 用户没说简化，也先消融一遍                                   | 只有用户要求收紧当前 diff 才读着 `antfu-simplify` 做          |
