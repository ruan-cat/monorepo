---
name: clone-ruancat-repo
description: >-
  按固定清单快速克隆 GitHub 用户 ruan-cat 的常用仓库（及 tocque/h5mota-web）到约定目录名，
  支持浅克隆与多分支抓取等参数组合。在用户提及「克隆 ruan-cat 仓库」「拉常用仓库」
  「clone-ruan-cat」「初始化本地多仓」「同步阮喵喵 GitHub 仓库」或需要一键复现本机仓库存量时使用。
  命令清单以 references/clone-commands.md 为唯一真实来源。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "0.3.0"
---

# Clone ruan-cat Repo

将维护者约定的 GitHub 仓库克隆到本地，目录名已在命令中写死（如 `01s-11comm`、`monorepo`）。

## 什么时候用，怎么说

- 「把阮喵喵的常用仓库克隆到我的代码目录 `~/code`。」走全量流程，逐条执行并汇总结果。
- 「只把 `11comm` 和 `h5mota-web` 克隆到 `~/code`。」先筛选子集，再按清单顺序执行。
- 「先给我看会克隆哪些仓库和落盘目录。」读取 [命令清单](references/clone-commands.md) 并给出计划，到此停止。
- 「已经克隆完，只看得到默认分支。」转到 [浅克隆与多分支](#浅克隆与多分支) 中的诊断入口。

## 首要原则

1. **命令来源**：只使用 [references/clone-commands.md](references/clone-commands.md) 中的 `git clone` 行，禁止凭记忆改写 URL、depth 或目录名。
2. **工作目录**：在用户期望存放**多个仓库的父目录**中执行；先 `cd` 到该父目录再运行命令。
3. **幂等与冲突**：已有非空目标目录会导致 `git clone` 失败，已有空目录却可能被 Git 接受。对所有已存在的目标先停下，确认跳过、换父目录，或获明确授权后再删除或改名。

## 工作流程

1. 确认父路径（例如 `~/code` 或用户指定的盘符路径）。执行请求必须有明确的父路径与范围。若仅询问或预览，读取清单给出计划后停止，授权执行后再进入后续步骤。
2. 读取 [命令清单](references/clone-commands.md)。若用户只要**子集**，按完整仓库名或完整本地目录名精确匹配，保持清单顺序，并说明省略了哪些条目。例如 `11comm` 不匹配 `11comm-app`。找不到或无法唯一匹配时，先确认选项。
3. 检查本次选中条目的目标路径。已存在的空目录也属于冲突，普通克隆授权不代表可以复用已有目录。先解决冲突或按用户已给出的跳过指示处理，确认父目录后进入该目录，按清单顺序逐条原样执行其余选中的 `git clone`。
4. 网络或权限失败时记录仓库与报错，同批其余仓库可继续。重试前先与用户确认，保留失败后可能留下的目录，按已有目标规则处理。
5. 逐仓核对 Git 根、`origin` 对应的仓库归属和目录名。浅克隆条目用 `git rev-parse --is-shallow-repository` 检查实际状态，历史不足指定深度时仍可能得到完整仓库。多分支条目检查 `git config --get-all remote.origin.fetch` 与远程跟踪引用。报告中不展示带凭据的 URL。汇报成功、失败、跳过和省略条目，到此停止。克隆授权仅覆盖所选命令及约定目的地。

## 浅克隆与多分支

清单中部分仓库使用 `--depth=N` 与 `--no-single-branch`，意在减小体积且保留拉取其它远程分支的能力。  
若克隆后仍出现「看不到远程分支」类问题，再按需使用 **`get-git-branch`** 技能诊断本地 `remote.origin.fetch`。

## 维护规则

- **增删仓库或改克隆参数**：仅编辑 `references/clone-commands.md`。
