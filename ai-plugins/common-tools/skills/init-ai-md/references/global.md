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
| `instructions/harnesses/07-codex.md`        | 仅 Codex，在用户要求设计 AI 团队时读取模板           |
| `instructions/platforms/windows.md`         | 仅 Windows 且使用 PowerShell                         |

非 Windows 不接收 `windows.md`。说明页、历史事故和整份技能正文不进入组合。分发证据见 `magpie.md`。

仓库自己的推送、发布、部署授权和凭据不得写入这些文件。

## 从 28.x 升级主动调度入口

29.0 的公共工程指令会按业务目标主动读取 `use-other-model`。同步前核对目标端能找到 3.0 的调度规则。缺少技能时跳过派单，保留当前代理能独立完成的工作。需要保持单人执行时说「只由当前代理处理，禁止委托」。

验收时在新会话中直接提出多项目复测请求，不点名技能。分别检查读取记录、实际派单和结果回收。再用只读盘点作对照，确认没有额外创建资源。清单一致只能证明文件已分发。

## 维护工程实践

`pilot-05-engineering` 给五个基础客户端分发公共正文。日常排障由正文触发，按需读随技能安装的 [工程实践指南](prompts/engineering-practices.md) 对应章节，无需调用本技能。保留触发条件、必查证据、停止盲改和授权边界。即使附件不可读，也能按正文排查。不要把指南全文放进 Magpie 或项目模板。

修改入口或指南时分别更新 `distribution.json` 的 `sha256` 和 `prompt.sha256`。只改指南也需更新安装包。核对安装路径、文件摘要与实际可读性。评测时给执行者实际分发的正文和可用附件，隐藏题集和答案。用工具记录检查复杂任务是否主动查证、本地小错是否跳过指南。分发校验通过只证明文件一致。

## 维护 Codex 专属提示词

「只给 Codex 更新团队设计提示词」走全局模式。「帮我为客户回访设计一个 AI 团队」由 Codex 按已分发的入口处理，不调用本技能改规则。

Magpie 按客户端分配。保留 `pilot-07-codex` 和 `targets: ["codex"]`，不探测模型。短入口写触发意图、跳过场景、安装路径与缺失处理。完整提示词放在技能内的 [Astra 6.3 模板](prompts/codex-astra-6-3.md)，由用户提供的 @AnatoliKopadze 团队搭建提示词改编。模板只在需要时读取，不进入常驻正文或项目模板。

- 修订同版时只改模板和 `distribution.json` 中的 `prompt.sha256`。脚本按原始字节校验模板，即使入口没变也要更新安装包才能生效。
- 换版时把新模板放到 `references/prompts/`，同步改入口中的版本与路径、清单的 `prompt.relativePath` 和摘要、本节链接与测试。只指向一个现行版本，旧版由 Git 保留。不要把模板单独登记为 Magpie 正文。
- 暂停时保留原 ID、路径和目标，将短入口换成停用说明，移除 `prompt` 字段和对应模板引用。退役时清理失效文件与链接，按题集规则保留历史用例。现有 `--link` 不删除关联，彻底移除需另行核对并解除已安装端的对应关联。

凡改入口都按 [分发流程](magpie.md) 更新入口摘要、独立清单、测试和全文页。授权分发后，分别核验 Codex 入口和安装副本中的模板。只看到 Magpie 受管区一致，不能证明模型实际读取过模板。

## 按需入口

这些内容不常驻在每个项目里。用户正在做对应的事，或明确要求写入全局源时才打开。

- 报告：格式留在提出报告约定的那个项目。全局文件不放报告模板。
- 发版：不默认 Changesets。目标项目已有发版工具时，指向那个项目的现有流程，不在这里重写步骤。
- superpowers：用户正在跑 `brainstorming`、`writing-plans` 或 `executing-plans` 时再遵守下面四条。用户当次明确例外时听用户的。
  1. `docs/superpowers/specs` 和 `docs/superpowers/plans` 用简体中文。技能名、路径、命令、分支名、包名可以留英文。
  2. 任务还没做完，用户也没承认做完之前，不要写「已完成」。用户认可方案，不算做完。
  3. 技能正文写了 commit，也不要提交。用户在当前对话明确说提交之后，只暂存这一轮涉及的文件。
  4. `executing-plans` 遵循 [公共 Git 指令](../instructions/common/03-git.md)。复用本任务的 Worktree，新独立写入默认隔离。不能为实施计划直接切换主工作区分支或搬走已有草稿。

同时要求改全局并清理项目旧段时，先交付这里的版本，等下游实测。清理交给 `migration.md`，不在同一次写入里做。
