# git worktree 清洁字段

在技能安装目录运行 `node scripts/worktree-cleanup.mjs`。默认是 dry-run。标准输出是一份 JSON，不在仓库里写文件。

## 顶层

| 字段                      | 含义                                                               |
| ------------------------- | ------------------------------------------------------------------ |
| `ok`                      | 没有失败项，且点名的路径能在 `git worktree list` 里对上。          |
| `mode`                    | `dry-run` 或 `apply`。                                             |
| `repo` / `mainWorktree`   | 主检出。                                                           |
| `currentWorktree`         | 调用者当前目录所属的 worktree。对不上这个仓库时为 `null`。         |
| `namedWorktree`           | `--worktree` 解析后的路径。没点名时为 `null`。                     |
| `namedMatch`              | 点名的路径是否出现在 `git worktree list`。                         |
| `processObservation`      | `known` 或 `unknown`。`unknown` 时不删除任何选中的 worktree。      |
| `processObservationError` | 快照失败原因。成功时为 `null`。                                    |
| `worktrees`               | 当前仓库已登记的全部 worktree。                                    |
| `summary.failed`          | 删除失败、分支处理失败，或点名没有对上的次数。被门禁留下不算失败。 |

## 每条 worktree

| 字段                      | 含义                                                                                                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layout`                  | `main`、`sibling-branch`、`sibling-pr-base`、`internal`、`other`。                                                                                                    |
| `selected`                | 这次会不会进入删除门禁。                                                                                                                                              |
| `keepReason`              | `main`、`current`、`needs-path`、`layout`。选中时为 `null`。                                                                                                          |
| `decision`                | `keep`、`would-remove`、`blocked`、`removed`、`failed`、`removed-branch-failed`。                                                                                     |
| `blockers`                | `locked`、`dirty`、`ignored-data`（所有未经核实的忽略项，包括 node_modules）、`status-error`、`process-observation-unknown`、`protected`、`listener`、`live-parent`。 |
| `stopPids`                | 观测到的孤儿 PID。存在阻碍时不得据此停止进程。                                                                                                                        |
| `directoryRemoved`        | 目录已经用 `git worktree remove` 删掉。                                                                                                                               |
| `branchAction`            | `none`、`delete-local`、`rename`、`skipped`、`failed`。                                                                                                               |
| `branchFrom` / `branchTo` | 本地分支原名和 `leftover/<原名>-<短sha>`。                                                                                                                            |
| `error`                   | git 或停止进程的失败原文。留下目录且没有出错时为 `null`。                                                                                                             |

## 收尾阻碍

- `managed-task` 对预览和执行都有效，通用脚本不停止占用进程、不移除目录、不改分支。`managedTask` 给出任务号，标记异常或只剩登记时为 null。按 `next` 运行 git-worktree 的 status，交给原负责人复核，不能把这一条阻碍当成可忽略的通用例外。涉及临时产物时，由负责人按 git-worktree 的「临时产物」小节处理，通用入口不删除未知忽略项。
- 完整技能发布期间可能同时看到原任务检出和派生的 detached 检出。用 git-worktree 的 status 核对 `parentTask` 和原任务号，两者相符时由同一负责人验收后用 `finish --released` 一并收尾。通用清理不得接管其中任何一处。
- `not-contained` 表示无法证明未受管检出的 HEAD 已进入主检出祖先链。即使目录干净、上游已推送也保留。先确认原任务、目标和实际交付。
- `registration-error`、`checkout-changed` 或 `still-occupied` 表示登记异常、执行时检出变化或重查仍有占用。保留并复查。退出码 0 也可能包含被阻止的条目。

## 谁会被选中

- `sibling-branch`：主检出的直接同级目录，名字等于 `<仓库目录名>-<分支>`。`--apply` 时整批处理。
- `sibling-pr-base`：直接同级、detached，并且名字以 `-pr-base` 结尾。`--apply` 时整批处理。没有本地分支要删。
- `internal`：位于主检出的 `.worktrees/` 或 `worktrees/` 下面。必须 `--worktree` 点名这一条才处理。
- `other`：平台原生 worktree、分支名里含 `/` 因而多了一层目录、以及其他路径。只出现在报告里。
- 主检出和调用者当前所在的 worktree 不选。

## 退出码

| 码  | 含义                                                                                       |
| --- | ------------------------------------------------------------------------------------------ |
| 0   | dry-run 完成，或 apply 里没有失败项。被门禁留下的 worktree 仍在。                          |
| 1   | 有删除失败、分支没能改名或删除，或 `--worktree` 对不上。其他已通过的同级目录仍会继续处理。 |
| 2   | 参数非法，或仓库读不出来。不会删除目录。                                                   |
