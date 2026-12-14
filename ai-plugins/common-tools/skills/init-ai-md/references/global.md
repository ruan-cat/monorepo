# 全局模式

用户要求调整跨项目习惯时只读本流程。写入前显示已授权源仓、分支和将要修改的相对路径。

在已授权源仓修改 `instructions/`，并负责更新对应的分发清单、交付校验和全文阅读页。不写本机 Agent 输出，不写当前项目的 `AGENTS.md`，不把结果写回技能安装副本。没有已授权源仓时停止本模式，项目模式仍可单独继续。

每次修改正文或目标后，按 `magpie.md` 核对清单和摘要。由执行技能的代理从源仓技能根运行 `node scripts/sync-instructions.mjs --refresh` 自动更新全文页，再从仓库根运行 `pnpm exec vitest run tests/init-ai-md`。将全文页与源文件一起交付，不要求用户手动生成。只读提问不运行刷新。

## 指令集

只组合目标机器需要的文件。编号是建议顺序，不是一次全选。

| 相对路径                                    | 适用                                                 |
| ------------------------------------------- | ---------------------------------------------------- |
| `instructions/common/01-language.md`        | 需要中文沟通的 Agent                                 |
| `instructions/capabilities/02-codegraph.md` | 使用 CodeGraph 的编程 Agent                          |
| `instructions/common/03-git.md`             | 能执行 Git 或云端操作的 Agent                        |
| `instructions/capabilities/04-memorix.md`   | 已配置 Memorix 的 Agent                              |
| `instructions/common/05-engineering.md`     | 负责编码或排障的 Agent                               |
| `instructions/harnesses/06-workbuddy.md`    | WorkBuddy 中文版和 WorkBuddy AI 国际版的共用会话偏好 |
| `instructions/platforms/windows.md`         | 仅 Windows 且使用 PowerShell                         |

非 Windows 不接收 `windows.md`。说明页、历史事故和整份技能正文不进入组合。分发证据见 `magpie.md`。

仓库自己的推送、发布、部署授权和凭据不得写入这些文件。

## 按需入口

这些内容不常驻在每个项目里。用户正在做对应的事，或明确要求写入全局源时才打开。

- 报告：格式留在提出报告约定的那个项目。全局文件不放报告模板。
- 发版：不默认 Changesets。目标项目已有发版工具时，指向那个项目的现有流程，不在这里重写步骤。
- superpowers：用户正在跑 `brainstorming`、`writing-plans` 或 `executing-plans` 时再遵守下面四条。用户当次明确例外时听用户的。
  1. `docs/superpowers/specs` 和 `docs/superpowers/plans` 用简体中文。技能名、路径、命令、分支名、包名可以留英文。
  2. 任务还没做完，用户也没承认做完之前，不要写「已完成」。用户认可方案，不算做完。
  3. 技能正文写了 commit，也不要提交。用户在当前对话明确说提交之后，只暂存这一轮涉及的文件。
  4. `executing-plans` 不建 git worktree。在当前分支做。当前是 `main` 而且存在 `dev` 时，先切到 `dev`。当前是 `main` 且没有 `dev` 时，用问题框问。有未提交改动时，不要覆盖。

同时要求改全局并清理项目旧段时，先交付这里的版本，等下游实测。清理交给 `migration.md`，不在同一次写入里做。
