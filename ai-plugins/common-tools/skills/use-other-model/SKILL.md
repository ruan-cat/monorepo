---
name: use-other-model
description: >-
  Use when the user or agent asks to delegate work to another model/provider
  such as OpenCode, Claude Code, MiniMax, Gemini, or an independent reviewer;
  when the goal is token savings, batch or multi-file work, a task expected to
  run longer than 5 minutes, independent verification or security audit,
  model-tier routing, provider/model identity checks, OpenCode default/headless
  model checks, or choosing between MCP tools, a host-native subagent, an
  independent Claude Code session, OpenCode provider mode, and OpenCode
  default/internal-model mode.
  当用户或代理要求“使用其他模型/Provider”、节省 token、批量或多文件处理、预计超过 5 分钟的长任务、
  独立验证/安全审计、模型分层、provider/model 身份检查、OpenCode 默认/无头模型检查，
  或需要在 MCP、宿主原生子代理、独立 Claude Code、OpenCode provider 模式与默认内部模型之间选择时使用。
  Cursor 里委托 Task 子代理、选择可传递的模型 slug、或核对当前会话模型清单时也使用。
  从 Codex 或其他宿主向 Cursor / Grok Build 派任务时，默认调用 Grok Build CLI（grok）。
  用户要求安排子代理时，先核对代理数量和模型层级，重复任务禁止继承高价父模型。
  用户点名 Pi SDK 纯文本快速委托、DeepSeek Harness、dsh headless、pi print，或要把喜鹊接到这两条 CLI 时也使用。
  单个独立支线或后台委托先走固定委托流程。分批并行或喜鹊模型快速选型读独立支线规则。其他未指定路径的任务仍走方案 B。点名 dsh 或 pi 时按已验证的喜鹊地址拼法启动，密钥只来自当次环境。
  方案 B 下，至少两路结果必须互相质疑且窗口可见时，主代理主动开可见的交互式 Claude Code 队伍，走喜鹊旗舰。单独的 claude -p 仍是工人。
  On route B, when two or more results must challenge each other and a person can see the window, the main agent opens an interactive Claude Code team on a Magpie flagship model. A standalone claude -p stays a worker.
  仅要求拟定只读执行任务包、暂不启动代理时也用本技能，只交付任务包，不启动执行。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "4.1.2"
---

# Use Other Model

## 先判断是否需要调度

**先分派，再查表或文件。** 不等用户说「独立」「并行」。先排除下文限制。按用户要的结果分组，包含「还有」「顺便看下」的事。两组各要匹配或计算再判断，去掉一组另一组仍能做，就满足两项多步核验。能用一个脚本做完、只读、要求省钱都不取消分工。

- **两项。** 例如同一批记录按客户编号找错账，按产品编号对数量。各有一套异常清单，即使只问「这批有没有问题」，也各派一人。
- **一项。** 查同一条记录的日期和状态，或只是把刚查出的结果排版，直接做。

**下一次工具调用。** 读完「宿主原生并行」，核实授权、工具、预算和型号。有两项且有两个合适名额时，连续调用两次 `spawn_agent` 或宿主等效工具。取得两个标识再查业务。若看过字段才发现有两项，立即补分工。只读和成本限制传给每位执行者。少派须有实际限制。

**主代理自己算。** 派完只取必要的列名和样例，亲自运行只读计算，逐项输出检查数量、差异和异常编号。一次可以算多项。打印整表和读回执都不算复算。命令报错要改用可用方法重算。Windows 优先用 PowerShell 的 `Import-Csv`、分组和求和。多行 Python 用 here-string 经标准输入交给 `python -`，避免启动器破坏 `-c` 的换行。不能计算就写明未核验。

即使用的是低成本型号，负责汇总仍须履行主代理职责。只从收到的任务消息识别执行包，明确指定为执行者、设定 `ROLE: EXECUTION_ONLY` 或 `DECISION_BUDGET: 0` 时不再委托。本文示例、只读、限定目录和子线程身份不指定角色。需要分工时，先读到「宿主原生并行」末尾再操作。

把限定提交、只读、不联网、不改文件等约束传给每位执行者。仅在指定 Git 提交取证时，先用 `git -C "<业务目录>" rev-parse --show-toplevel` 确认业务仓库根，再用 `git -C "<仓库根>" log -1 --format=%H --end-of-options <提交> --` 解析指定的单个提交。验收发布物和分发指令时，用同一完整 SHA 和仓库根派出两项，主代理再独立对照原始对象。待审文件不替代现行规则。禁止委托时自行处理。

1. **先看限制。** 原样执行命令、简单小改、禁止委托时由当前代理直接做。只问方案就停在方案。只读盘点或查漏遗留资源、核实通知默认不新增线程、子代理、工作树、分支或任务目录，不唤醒其他线程，不转入清理。业务表查漏按上面的分组规则。明确只准一个复核者就只开一个，限定只读、禁止再委托。只读授权不含写入。委托范围或权限冲突时暂停冲突项，不用其他渠道绕过限制。
2. **拆出独立工作。** 多项目、批量、独立核验、技能迭代发布或预计超过 5 分钟时，列出每项的输入、允许动作、产物和验收依据。取决于同一份未完成改动的检查等输入冻结。同一共享文件、Git 索引、推送、发布或删除操作只交一个负责人串行执行。主代理保留业务判断与最终验收。
3. **先分派，再查业务。** 两份互不依赖、各需多步且可单独验收的确定性工作，按 [独立支线委托](references/independent-side-task.md) 主动安排胜任的 Fast 子代理各做一份，主代理继续无依赖的主线。只读核验允许分工，技能发布也可以有多个核验者。现成查询只返回同一结论所需的字段时直接做。只有一条支线看下方快速流程。

一句话里的多个异常清单也要分组。例如“报销超标的、考勤少算的都捋出来”共用一个动作，按两项核对。同一笔订单的多个字段仍直接查。

### 宿主原生并行

用户未指定其他路径、宿主和授权允许时，按下列顺序执行。先确认可用模型、工具、空位、回收入口与预算。Codex 先查直接工具 `collaboration.spawn_agent` 或 `spawn_agent`，不要仅在延迟清单中搜索。不得自动外发、追加付费或扩大读写权限。

**限定低成本时先筛价格，再选速度。** 用当前可用清单中明确标为低价（如 `affordable`）或已有可靠费用依据的型号。只写 Fast、默认或通用不足以入选。明确传入获准的型号，回收核实实际型号。不匹配就停止扩展，不能记作低成本通过。

1. **一次备齐。** 先列数量和每个实际型号，按同一基线分好范围，准备好各自的任务包。固定动作遵守下文的弱执行合同，给执行者具体步骤、停止条件和回执格式。只有一个空位就派一项，主代理同步做另一项。没有合适路径时说清限制，继续可独立完成的工作。
   - **交接整项工作时写明职责。** 已获准让一名负责人调度、且允许下一层时，在原任务前写明「你负责分工、回收和验收。请先从宿主清单读取当前调度规则，按实际条件决定是否分工」，附上真实的名额、成本和层级限制。不要只传业务目标让对方猜角色。普通执行者不再派单，技能发布的一级核验者和弱执行者仍禁止再委托。
   - 宿主列出的其他会话摘要只用于发现线索。复用必须能对上本任务、绝对路径、输入版本和可复核的原始证据。缺任何一项就按未核验处理，不能因此省掉本轮派单。
2. **连续启动。** 需要两份独立核验且有两个空位时，创建两个子代理。拿到第一项标识立即发第二项，中间不查业务、不等待。主代理自己做的工作不计作第二次派单。开始自己的核验前检查两个任务标识及回收入口。少一项要有实际限额、启动错误或授权依据，不能猜测只剩一个空位。
3. **先亲自取证。** 派完两项后，不要直接等待。针对每项结论各做一次能检验它的独立检查，记录原始输入和实测值。输入已就绪时先做完两项检查再等待，依赖新产物的检查留到产物返回后。主代理继续其他无依赖工作。
   - 用自己的计算输出逐项对照，缺哪项就补算哪项。无异常也输出检查数量和零差异，不为凑命令条数重复计算。
   - 先按请求确认每份材料的来源、对象和字段。核对技能目录时，有登记表时双向核对登记项和实际入口；无登记表时从同一 Git 树独立枚举正式入口，逐项对照实际分发集合。核对指令分发时按正文路径、目标客户端从原始字节重算摘要。技能数不能证明指令覆盖范围。查过提交号、列过文件名、看过执行者的命令都不能证明内容一致。
4. **逐项收回。** 按任务标识核对终态、实际型号、结果和范围。创建成功、等待调用返回或空状态都不能证明执行完成。只跟进缺少回执的项，优先接收宿主完成通知。收齐后逐项独立复核，把每份回执和自己的实测值对照。只转述执行者结论、命令或成功通知的项保留待核验。
   - **还有执行者在运行，就继续等。** 按标识记录每项终态。派出两项只收回一项时，用另一项的原标识继续等待。空返回和单次等待超时都不减少待收数量，不因等待次数多就结束或重派。用户取消、真实截止或宿主不可恢复时，明确列出未完成项。
   - 自查为空、数值不符或命令报错，先查完整路径和解析方式。核对 Git 文件清单时，若自查为 0、回执为非零，先用 `git -C "<仓库根>" ls-tree -r --full-tree --name-only <SHA>` 复查范围，再核对实际条目。只重验有矛盾的项。仍不一致就并列实测值并标未核验，不挑一个数字报通过。
5. **如实报告。** 汇总前对照派出数、已收回数和已复核数。只有每项成功返回且有独立证据，才能报告全部验收通过。每项给出自己核对的对象和结果。执行者漏项时，能在原权限下查到就自行补验。无法查证就保留缺口，要求独立执行者时，自查不能替代所缺的回执。能确认两项运行时间有重叠才称并行。只有创建记录就只报已派出。已验收的证据在条件未变时复用，保留操作前的必要即时复核。

宿主确无创建工具时，说明未派单。若业务允许自行处理，可并发运行相互独立的只读工具并分别验收，报告为工具并发。用户要求独立执行者时保留该缺口，不用主代理自检替代。

**收齐后的核验要留证。** 对数据核对任务，等待前先按原始数据算出各组编号、差额和要求的合计。最后一份回执到达后，再执行一次只读比对，把每份回执实际报告的编号、数值和合计作为输入，和自己的计算结果按键核对，输出漏报、多报、错值和合计差异。可复用同版本计算，禁止用自己的结果替代收到的回执。缺明细就标明证据不足，按原始记录补查。发现冲突时说明原报、正确值和依据，未解决的部分不要报通过。无执行权限时说明限制。

## 快速委托

用户说“另开一个代理，我继续主线”时，按 [固定委托流程](references/quick-delegation.md) 的五步做。遇到指定工具再按需查对应路径。无需判断自己属于强模型还是弱模型。

凡实际委托且需要写入项目级证据，主代理都按 [委托证据生命周期](references/artifact-lifecycle.md) 建目录和收尾，适用于所有模型和启动路径。低成本模型执行确定性任务时，主代理选定实际型号并填好弱执行包，执行者只收到包内指令。

批量、分组和模型榜单查询走下方独立支线规则。用户明确指定的路径、授权边界和停止条件始终有效。

## 什么时候用，怎么说

| 用户的请求                                 | 主代理怎么处理                                                                                                                                                        |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 「只解释怎么把支线交出去，先别启动。」     | 只说明流程或起草卡片，不启动、不创建任务目录。                                                                                                                        |
| 「另开一个代理整理这份说明，我继续主线。」 | 按 [固定委托流程](references/quick-delegation.md) 限定一个一级代理，记下任务 ID 与回收方式。                                                                          |
| 「这几组都是确定的替换，分给便宜模型跑。」 | 先列数量和型号，再按 [独立支线](references/independent-side-task.md) 及 [弱执行合同](references/weak-executor-contract.md) 分组；没有合适型号就停，不能继承高价模型。 |
| 「只执行下面这条安装命令。」               | 按原命令和用户授权直接处理，技能安装可查 `install-skills`，不额外派单。                                                                                               |
| 「用 Pi SDK 快速并发分类这三段文本。」     | 走 [Pi 纯文本快速委托](references/pi-batch.md)，每题独立，连续批次只复用进程。                                                                                        |
| 「上次委托超时了，帮我看结果。」           | 先核对原任务和现有产物；未确认状态前不另启任务。                                                                                                                      |

委托的授权只覆盖用户指定的工作。只问方案、只查模型或只查看已有委托的回执，都不构成启动新代理、修改文件或发布的授权。用户点名宿主时走下文对应分支，不能把不同调用路径当成同一个已验证执行环境。

## 目标

把合适的任务可靠地委托给其他模型或独立 reviewer，同时保留主代理的最终责任、失败分层和可复核证据。

这是一项**委托路由技能**，不是第二套 agent 平台。主文件只保留稳定入口、硬边界和快速检查；任务合同、状态机、验证细节、失败分流和启动模板按需读取 `references/`。

## 触发路由

分批并行或喜鹊快速选型，先读 [独立支线委托](references/independent-side-task.md)。单支线快速流程和分批模式优先于下文默认方案 B。用户指定的路径、数量、模型和下列重复任务成本限制始终优先。确定性执行委托沿用弱执行合同。

先对上用户信号，再打开右边那一个文件。一次只进一条路径。

| 用户信号                                    | 进入                                                                   |
| :------------------------------------------ | :--------------------------------------------------------------------- |
| 单次 MCP 调用                               | A：`references/method-a-mcp-tools.md`                                  |
| 独立 Claude Code 会话、`claude -p`          | B：`references/method-b-independent-session.md`                        |
| 指定了 OpenCode provider / model            | C：`references/opencode-provider-launch-templates.md`                  |
| OpenCode 默认模型、headless、没写 `--model` | D：`references/opencode-headless-launch-templates.md`                  |
| Cursor Task 子代理、要指定模型              | E：`references/cursor-host-subagents.md`                               |
| 从外部委托 Cursor / Grok Build              | Grok Build CLI：`references/grok-build-cli.md`                         |
| 点名 Pi SDK 快速委托或批量处理纯文本        | [Pi SDK](references/pi-batch.md)                                       |
| 点名 dsh、deepseek-harness、`pi -p`         | `references/dsh-pi-magpie-gate.md`                                     |
| 方案 B 下，两路结果需互相质疑且窗口可见     | 「交互式 Claude 队伍」                                                 |
| 弱模型执行已经压平的清单                    | `references/weak-executor-contract.md`                                 |
| 失败、重试、验收                            | `references/failure-routing.md`、`references/evidence-verification.md` |

Cursor 宿主内调用 Task 时走 E。slug 必须来自当前会话的模型清单；本技能里的清单只是 2026-11-24 的快照，冲突时会话清单为准。不在清单里的型号禁止传递，也禁止用别的型号顶替。

从任意宿主把 Cursor / Grok Build 当作执行代理时，先运行 `grok usage` 或 `grok usage --json`，确认仍有可用额度后，再在后台启动 `grok`，固定传入 `--model 'grok-4.7[fast=true]'` 和 `--effort xhigh`。额度用尽或无法确认时不启动，并说明原因；不自动开启付费。单次任务走无头模式，需要在同一会话双向通信时走 `grok agent stdio`。按 [Grok Build CLI](references/grok-build-cli.md) 冻结工具范围和轮次预算，核对原始进程的终态后再独立验收产物。只有用户明确要求可见桌面操作时才走桌面，优先复用已打开的窗口。

默认方案 B：已获外发授权且没有命中其他路由时，走方案 B（Claude Code 走喜鹊）。单独的 `claude -p` 默认模型是 `group/super`。「交互式 Claude 队伍」三条同时成立时，主代理改开可见的交互式 lead，默认模型改为喜鹊旗舰档。用户当次点名执行载体或路径时按路由表执行。

## 子代理数量与模型层级

主动调度和用户指定委托都在启动前先写两列：代理数量、每个代理的模型 slug。没有这两列就不得启动。只有下文允许继承且宿主不展示型号时才记“继承，型号未知”。

同一轮要启动 2 个及以上代理，且每个代理执行的是同一份已经压平的定点修改、格式转换或按清单执行：禁止省略 `model` 让子代理继承父代理。必须使用当前会话清单里的廉价弱执行 slug。清单里没有廉价 slug 时停止并说明，禁止用父代理顶上。

需要独立判断的排查、根因和最终验收留在主代理，或只安排一个强模型。不要按仓库数量复制高价模型。

已有明确的独立采证任务时按上方步骤直接派单，不要求用户选择模型。只有业务意图确实无法区分「多个廉价执行」和「一个强模型排查」，且会改变费用或授权时，先问清这一项再启动。

方案 B 的 Windows 和 Bash 启动模板必须带 `--append-system-prompt`。系统提示写给子会话：读完任务包后立刻执行其中的命令，做完就退出，不要停下来等下一步。用户提示的第一句写要做的事，例如「执行任务包中的命令」。第一句不要写成「不要读某某文件」，否则子会话会拒绝读文件。细节见 `references/claude-code-launch-templates.md`。

## 核心原则

1. **质量与确定性优先于 token 节省**
   - 边界清楚、可独立验收时才委托。
   - 单次查询和同一结论的琐碎步骤直接做。两项多步核对按开头的分工规则执行。控制成本时选用已核实的低价型号，遵守实际预算，不凭预计耗时短取消分工。

2. **能启动不等于能完成**
   - 退出码 0、agent 自报 success、单个测试通过都不能单独证明任务完成。
   - provider/model、权限、工具错误、预期产物和独立验证必须按层核对。

3. **执行者不能兼任最终验收者**
   - 执行 agent 只能提出候选状态。
   - verifier 状态由独立只读 reviewer、确定性校验或主代理生成。
   - 人工接受状态只能由用户/人类决定。

4. **优先最小官方命令，不扩张 launcher**
   - 先运行 CLI 官方、最小、可观察的命令或 smoke check。
   - 没有原始失败证据，不新增复杂进程树、状态机、脱敏、cleanup 或自定义执行协议。

5. **对外分发 skill 站在安装后目录视角，并且运行时自包含**
   - 示例只使用技能目录内相对路径。
   - 不写本机绝对路径、开发期报告、monorepo 内部测试/CI 路径或用户私有目录。
   - 任何正常执行必需的规则、模板、失败边界、验证条件和当前设计依据，都必须位于本 `use-other-model/` 目录的 `SKILL.md`、`references/` 或 `scripts/` 中。
   - 源 monorepo 的 `.agents/`、`docs/reports/`、hardening archive 和根级 AI 记忆只能作为开发期证据，不能成为独立安装后的运行时依赖。
   - 外部技术报告只允许作为可选背景；网络不可用时仍必须能从本技能目录完成正常流程。
   - 当前硬门的因果记忆见 `references/design-memory.md`；维护或扩展本技能时不需要回源 monorepo archive 才能理解当前设计。

## 什么时候委托

### 适合

- 批量或多文件操作、格式转换、重复性编辑。
- 预计超过 5 分钟且任务边界可封包的工作。
- 可并行的独立子任务。
- 独立验证、蓝军复核或安全审计。
- OpenCode provider/model、默认模型、variant、headless 链路检查。
- 需要在 MCP、Claude Code 独立会话与 OpenCode 路径之间做选择。

### 不适合

- 一眼能完成的单文件短改或查询。
- 需求仍在变化、必须频繁向用户追问的任务。
- 无法列出读写范围、验收命令或完成条件的任务。
- 把复杂根因、安全判断、架构取舍或最终合并决定下放给弱执行模型。

用户已经给出完整 `opencode run` / `claude -p` / `skills add` 命令时，默认尊重原命令，不为了“更稳”自动扩张成 wrapper、agent team、发布流程或同步 fallback。

## 交互式 Claude 队伍

本节适用于选中方案 B 的任务。

本节由人正在用的这场会话里的主代理执行。技能文件不会自己启动进程。主代理不绑定某一种桌面或云端 harness。用户没写出功能名，也没写出「开队伍」，都不是跳过本节的理由。

三条同时成立才开可见的交互式 lead：

1. 至少两路可以并行的工作。
2. 一路的结果必须被另一路质疑或对照之后，才能进入最终答案。各写各的文件、互不引用，不算这一条。
3. 人看得到即将打开的窗口。没有可见终端时，这一条不成立。

缺任何一条就走 `claude -p`，或当前 harness 自己的子任务。不要为了凑队伍把独立改文件升成 lead。三条已经成立时直接开，不要再用「先问再派」把这场队伍停住。先按下面的目录对上旗舰 id，再用一句话说为什么这次要开，并带上这个 id。不再问第二次。

启动的是可见的交互式 `claude`，参数里没有 `-p` / `--print`。只在这个进程上设置 `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`，不写进 `~/.claude/settings.json`。窗口必须可见。后台模板的 `-WindowStyle Hidden` 和 stdout 重定向只用于 `claude -p`。Windows 上没有 tmux 时队友留在这个可见终端的进程内，不要改成分屏。

`-p` 不能升成 lead。2026-12-11 的探测：`-p` 加上这个环境变量后，模型文本可以声称队友已回复，但 `~/.claude/teams/` 没有新目录。模型自述不是队伍证据。证据是这场 lead 新建的 team 目录，或它留下的任务列表。

渠道仍是方案 B。`--setting-sources local`。源站只写 `https://magpie.ruan-cat.com`。按方案 B 的本机或云端规则取得密钥，只向本次执行注入。这次执行结束前留在那里，供这场 lead 和后续 `-p` 继承。不写入 `~/.claude/settings.json`，不写入启动脚本，不写进仓库。`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` 只设在 lead 那个进程上。这场执行里的 lead 和 `-p` 都结束后，清理本次临时注入，不删除用户原有环境变量。四个模型变量写同一个 id：`ANTHROPIC_MODEL`、`ANTHROPIC_DEFAULT_OPUS_MODEL`、`ANTHROPIC_DEFAULT_SONNET_MODEL`、`ANTHROPIC_DEFAULT_HAIKU_MODEL`。

lead 默认是喜鹊旗舰档：kimi、deepseek pro、minimax M4、glm 5.4。启动前在本机请求 `GET https://magpie.ruan-cat.com/v1/models`，请求头 `x-api-key` 用当次密钥。这是目录地址，可以带 `/v1/models`。`ANTHROPIC_BASE_URL` 仍然只写源站。不要把响应或密钥写入仓库，也不要为了查目录改走 dsh 或 pi。用户没点名时按上面四档的顺序对 id：某一档只接受对得上该档、且 id 不含 `flash` 的项。该档对上多条时，用这一档里字典序第一条，并在那一句原因里写出选中的 id。四档都对不上就停，写出相近 id。不要改填 `group/super`，也不要改填 flash。用户点名时四个变量一起换成那个 id。

同一场交互式进程里的队友用这套旗舰变量。单独的 `claude -p` 仍是：用户没点名就用 `group/super`。便宜工人在队伍外面另开 `-p`。

首条消息写进任务目录的文本文件，内容包含要开的队友、各自负责的范围、交回候选结论。队友不要改同一个文件。Windows 上再写一个不含密钥的启动脚本，用变量把整段消息交给 `claude --setting-sources local`。然后开一扇可见的 `powershell` 执行该脚本，并保持窗口。不要用 `Start-Process -ArgumentList` 直接传带空格的消息：PowerShell 5.1 会拆开，对方只能看到第一个词。脚本路径含空格时，把引号写进对应参数本身。Linux 上在人正在看的终端里执行同一条 `claude`，没有 `-p`。

lead 交回的是候选。最终验收仍由这场主会话的主代理做。主代理收不到队伍内部的实时消息，只在 lead 结束后收结果。

## A-E 路由

| 路径                          | 适用场景                                         | 最低证据                                                       |
| ----------------------------- | ------------------------------------------------ | -------------------------------------------------------------- |
| **A：MCP 工具**               | 简单任务、单次调用                               | connector/tool、实际参数、真实结果                             |
| **B：独立 Claude Code 会话**  | 多步骤编码、批量操作、需要独立读写与验证         | 实际命令、工作目录、permission/tools、原始输出、退出码         |
| **C：OpenCode provider 模式** | 显式 provider、API key/baseURL、`provider/model` | provider/model/variant/session、认证链路、结构化事件、退出原因 |
| **D：OpenCode 默认内部模型**  | 默认模型 smoke check、headless、未指定 `--model` | 默认选择链、variant/session、可观察到的实际模型身份、原始事件  |
| **E：宿主原生子代理**         | 宿主原生 Task/Agent 工具且支持指定模型           | 子代理类型、实际模型身份、任务封包、原始返回与退出状态         |

硬规则：

- C 与 D 不互相替代；显式 provider/model 走 C，默认内部模型走 D。
- OpenCode 直启与原生临时子代理默认互斥；只有用户明确要求嵌套时才组合。
- E 优先使用可指定模型的原生工具。无法指定时仅在允许同级继承且符合成本限制时使用，不能把父模型复制给多份重复任务。其他路径仍须各自获准。Cursor 的可传递 slug、`subagent_type` 和禁止顶替规则只以 `references/cursor-host-subagents.md` 为准。
- E 的返回仍然是 `AGENT_PROPOSED_*` 候选状态；异步（后台运行 + 完成通知）委托不减少主代理的验收义务，主代理收到完成通知后必须立即执行验收。
- “模型可发现”不等于“本次 session 已选中”。同名模型需要区分 `provider/model`。
- A-E 是调用路径，不代表模型强度。复杂诊断、安全审计和最终判断仍交给强模型/主代理。
- 点名 dsh 或 pi 不是新的默认字母路径。Pi SDK 快速委托见 [纯文本路径](references/pi-batch.md)。原 CLI 路径只读 `references/dsh-pi-magpie-gate.md`，并使用那里已经验收的地址拼法。不要自行在源站后面加 `/v1`，也不要换一套网关。
- 方案 B、C、D 和 dsh/pi 都按当前 shell 选整套写法：赋值、找命令、临时目录、传参、停进程、读 JSON。不要只改第一行赋值，后面仍抄另一种 shell。PowerShell 不跑 bash 的 `export` 和 `/tmp`。bash 不跑 `$env:` 和 `pwsh -File`，除非这次环境里真有 `pwsh`。

详细能力合同、角色边界和身份等级见 [`references/delegation-contract.md`](references/delegation-contract.md)。

## 弱执行模型硬门

弱执行者只能承担**已经被主代理压平的 execution 任务**，不能运行整套 skill 决策流程。该限制适用于领取执行包的角色。低价格本身不能决定角色或能力。主代理无法独立冻结步骤或验收时，不下放未解决的判断。

只有同时满足以下条件才允许使用弱执行模型：

- 目标文件集合可以在启动前精确列出。
- 修改能写成确定性的逐步动作，不需要架构、根因、安全或产品判断。
- 验证命令已经冻结。
- 不需要执行过程中询问用户。
- 任意意外情况都可以安全停止并交回主代理。

主代理须先确认委托路径、工具可用性、范围和失败策略，再生成 `Weak Executor Packet`。能力有限时只采用已确认步骤，不能补全的决定交回用户。弱执行模型收到的包必须包含 `DECISION_BUDGET: 0`、`EXACT_ACTIONS`、`STOP_IF` 和固定 `RETURN` schema。

弱执行模型禁止：

- 自己选择委托路径、模型层级或实现方案。
- 自己读取本 skill 的 references 来补全流程。
- 自己扩大读写范围、换工具、换 provider/model 或安装依赖。
- 自己恢复未预定义的失败。
- 自己修改验收规则或写 `verifier_status` / `human_accepted`。

任何未在 packet 中明确给出答案的选择，都返回 `BLOCKED`，不继续推理解决。

完整弱模型合同与固定 packet 见 [`references/weak-executor-contract.md`](references/weak-executor-contract.md)。

## 启动前固定执行卡

按顺序执行，不得跳过：

1. **建立证据目录**
   - 凡本技能产生项目级证据，主代理都从技能安装目录运行 `node scripts/artifact-marker.mjs create --project "<git-root>" --slug <slug>`，使用返回的 `dir`，并记录 `taskId`。
   - 任务目录为 `<git-root>/.use-other-model/task-YYYYMMDD-<slug>-<随机小写十六进制>/`。`.use-other-model/.gitignore` 必须为单独一行 `*`；由脚本初始化和验证，见 [委托证据生命周期](references/artifact-lifecycle.md)。
   - context、prompt、原始输出、stderr、execution log 和派生摘要都放在该任务目录。

2. **冻结角色与范围**
   - 明确 `execution` / `diagnostic` / `audit`。
   - 冻结 `working_directory`、读写 allowlist、`expected_changed_files`、forbidden paths/actions、验收命令和预期产物。
   - 完整 schema 见 [`references/context-packet-template.md`](references/context-packet-template.md)。

3. **完成 preflight**
   - 工作目录与允许路径必须真实可达；跨工作区路径必须显式列入读白名单。
   - 显式 provider 路径记录完整 `provider/model`；默认模型身份拿不到时保持 unknown，不猜测。
   - 只检查凭据/认证配置是否存在，不读取或记录秘密值。
   - 记录实际 permission mode、工具范围和可观察到的自动加载 skill。
   - `verify_commands`、测试、评分、verifier、CI 和 acceptance schema 在执行前冻结。
   - CLI 不支持 allowlist/dry-run/read-only 等能力时，记录能力缺口并用外部校验补齐，不伪造参数。

4. **按模型能力编译执行包**
   - 中/强 execution agent 可以使用完整 Task Packet。
   - 弱 execution agent 必须由主代理把完整合同压平成 `Weak Executor Packet`；弱模型不得自己读取 references、选路或补计划。

5. **运行最小 smoke check**
   - 按需从所选路由的 reference 读取命令模板。
   - `--auto` 不是默认开关；只读任务不开启，写任务只有在用户明确授权、范围可枚举且可回滚时使用。

6. **执行任务并保留原始证据**
   - stdout、stderr、JSON/JSONL 原样保存。
   - 派生摘要单独保存，不覆盖或“美化”原始输出。
   - 重试不得覆盖上一轮证据。

7. **独立验证**
   - 精确比较 changed files 与 `expected_changed_files`。
   - 检查越界路径、秘密值、危险动作和验收规则篡改。
   - 同时核对退出码、结构化工具/权限事件、预期产物和冻结验证命令。
   - 只有 `VERIFIER_PASS` 才能向用户报告“候选完成”。

8. **清理与收口**
   - 只清理秘密值和明确应删除的临时凭据；证据按任务策略保留。
   - cleanup 风险独立报告，不能被前面步骤的成功掩盖。
   - 确认原进程终止、全部证据写入结束且主代理独立验收通过后，运行 `node scripts/artifact-marker.mjs finish --project "<git-root>" --task "<taskId>" --state completed`。默认从结束时保留 30 天，显式延长用 `--days 90`。
   - 确认终止后，失败用 `--state failed`，明确要求保护证据用 `--state keep`，均无到期时间。仍在后台、状态未知或待验收时保持 `active`。旧任务无标记时保留原样。

完整 preflight、prompt 合同、状态机和 verifier 规则见：

- [`references/delegation-contract.md`](references/delegation-contract.md)
- [`references/evidence-verification.md`](references/evidence-verification.md)
- [`references/failure-routing.md`](references/failure-routing.md)

## 角色边界

| 角色         | 默认模型层级 | 负责                            | 不负责                             |
| ------------ | ------------ | ------------------------------- | ---------------------------------- |
| 主代理       | 强           | 规划、复杂根因、整合、最终验收  | 不外包完成声明与合并决定           |
| 执行型子代理 | 弱/中        | 明确 diff、批量操作、按清单执行 | 不扩需求、不做架构/根因/安全签字   |
| 诊断协作者   | 强           | 独立采证、候选假设、复现        | 不替主代理定案                     |
| 审计型子代理 | 强且独立     | 冻结工作树后的只读复核          | 不修改实现、不沿用执行者结论当证据 |

补充：弱 execution agent 只能使用 `Weak Executor Packet`，`decision_budget = 0`；诊断、审计、路由、preflight 与最终验收不得下放给弱执行者。上表的主代理对所承接的完整业务目标负责，不绑定某一种 harness。用户指定或主动调度选中宿主原生子代理时，按宿主能力与权限预检，主代理仍负责验收。

推荐顺序：

`主代理冻结范围 → 编译执行包 → 执行/诊断取证 → 主代理整合 → 工作树冻结 → 独立审计 → 主代理最终验收`

## 方案 B 的额外硬边界

方案 B 是 unattended coding agent，不是普通问答会话：

- 先写 context packet，再启动子会话。
- 子会话要能读文件、改文件、运行冻结的验证命令、写 execution log，然后退出。
- 弱模型使用方案 B 时，仍然只拿主代理生成的 Weak Executor Packet，不把完整 SKILL / references 交给它自行解释。
- 默认启动模板、浏览器验收模板和详细执行契约按需读取：
  - [`references/method-b-independent-session.md`](references/method-b-independent-session.md)
  - [`references/claude-code-launch-templates.md`](references/claude-code-launch-templates.md)
  - [`references/frontend-browser-verification-template.md`](references/frontend-browser-verification-template.md)

本机执行已授权的喜鹊任务时优先读取 `MAGPIE_KEY`，Windows 当前进程未继承时再查当前用户的同名环境变量，缺失时用平台提问框询问配置位置。云上 `dshsvc` 走 QQ 私聊交互（出站 `dsh-admin-dm` + 入站 `dsh-admin-key-read`，有限轮询超时即停）。确认凭据可用后才启动第一个进程。三条同时成立时，第一个进程是「交互式 Claude 队伍」里的可见 `claude`，无 `-p`、无 `-WindowStyle Hidden`，模型用喜鹊旗舰档。任一条件不成立时，第一个进程才是 `claude -p`。同次执行复用，云端下一次执行重新问。只向当次调用进程传递凭据，不回显、不写入项目。方案 B 用 `--setting-sources local` 避开用户设置对 base URL 的覆盖，地址只写源站 `https://magpie.ruan-cat.com`。进程树清理只结束本次 PID 树（Windows 记 PID 后 `taskkill /PID /T`，Linux 只对独立进程组发信号），不按进程名扫全机。Windows 上 `claude -p` 的 `Start-Process` 必须带 `-WindowStyle Hidden`。无控制台宿主里少了它，每个后台 `claude.exe` 都会弹出一扇空黑窗。交互式 lead 不用这套后台模板，见「交互式 Claude 队伍」。批量瘦启动套（带 `--bare`）只在任务包写明「批量小任务」或「瘦启动」时用，不是默认。细节见 [`references/claude-code-launch-templates.md`](references/claude-code-launch-templates.md) 与 [`references/environment-variables.md`](references/environment-variables.md)。

### Launcher 复杂度红线

一次性 launcher 只负责准备路径、调用 CLI、保存真实输出、返回退出码。出现以下任一迹象先停下：

- 为一次 CLI 调用新增大量函数或复杂进程树治理。
- 无直接命令失败证据就引入 `ProcessStartInfo`、异步管道、手工引号协议或自定义状态机。
- launcher 自己伪造 `result.json` 的 success/blocked/partial 状态。
- 把脱敏、批量 kill、cleanup、长期状态写入 launcher。
- 把 `ANTHROPIC_MODEL` 当成所有 Claude Code 任务的通用硬门禁。

只有“标准模板已真实失败 + 原始 stdout/stderr/退出码可复现 + 新代码与失败证据一一对应”时，才允许突破红线。

## 失败与重试

失败必须先分层，再处理：

- `PREFLIGHT_BLOCKED`
- CLI 启动失败
- provider/auth 失败
- tool/permission 失败
- task execution 失败
- artifact/verifier 失败
- browser verification 失败
- cleanup 风险

同一任务**最多一次失败重试**，且必须改变失败层或输入条件，例如先修正路径/权限后再重试。相同命令、上下文和权限条件下原地轮询属于无效重试，主代理接管。

**弱模型例外更严格**：只有 packet 已经预定义具体失败信号与下一动作时，弱模型才可执行一次固定恢复；任何未预定义失败立即 `BLOCKED`，不得自行换方案。

详细信号、第一动作和回退规则见 [`references/failure-routing.md`](references/failure-routing.md)。

## 预算

任务封包记录时间预算；能获取真实 token 消耗时同时记录 token budget/usage，获取不到写 `unavailable`。

- 简单：5 分钟以内
- 中等：10–20 分钟
- 复杂：20–45 分钟
- 预计超过 45 分钟：先拆任务

预算不足不能成为放宽 write allowlist、关闭 verifier 或重复同参数重试的理由。

## 安全边界

- 不在 prompt、context、日志或结果中复制 API key、认证 header、私有 token；只引用环境变量名。
- 执行 agent 不修改测试、评测、评分、verifier、CI 或 acceptance schema 来让自己通过，除非这些文件本身就是用户明确目标且另有独立验收。
- 不自动 commit、push、发版、部署、数据库迁移、生产运维、长期记忆写入或外部任务状态修改，除非用户明确授权并由对应专门流程处理。
- 不默认访问兄弟工作区、用户目录或全盘文件。
- 前端任务不能用 build/test 替代浏览器验收；浏览器不可用时明确标记 blocked。

## 最小验收清单

- [ ] 工作目录、路径、模型身份、权限和验收规则在调用前已冻结。
- [ ] 跨工作区不可达时在模型调用前得到 `PREFLIGHT_BLOCKED`。
- [ ] 弱模型任务满足 weak-executor 适用门槛，且实际收到 `DECISION_BUDGET: 0`、`EXACT_ACTIONS`、`STOP_IF` 和固定 `RETURN` schema。
- [ ] 弱模型没有自行读取 references、选择委托路径、扩 scope、换 provider/model 或恢复未预定义失败。
- [ ] 退出码 0 但存在权限拒绝、工具错误、缺失产物或 verifier 失败时，没有标成功。
- [ ] changed files 精确匹配预期集合且全部位于 write allowlist。
- [ ] 原始 stdout/stderr/JSONL 独立可复核，派生摘要未覆盖原始证据。
- [ ] 执行者没有写 `verifier_status` / `human_accepted`，也没有改冻结验收规则。
- [ ] 重试最多一次且改变失败条件；弱模型只执行预定义恢复。
- [ ] 主代理亲自查看最终 diff，并完成与任务风险匹配的独立验证。
- [ ] 异步委托（后台运行 + 完成通知）在收到通知后已由主代理完成验收；未验收的委托不报告完成。

完整状态机和确定性检查见 [`references/evidence-verification.md`](references/evidence-verification.md)。

## 按需读取

- **弱执行模型编译** → `references/weak-executor-contract.md`
- **A：MCP** → `references/method-a-mcp-tools.md`
- **B：Claude Code 独立会话** → `references/method-b-independent-session.md` + `references/claude-code-launch-templates.md`
- **C：OpenCode provider** → `references/opencode-provider-launch-templates.md`
- **D：OpenCode 默认/headless** → `references/opencode-headless-launch-templates.md`
- **E：Cursor 宿主 Task** → `references/cursor-host-subagents.md`
- **外部委托 Grok Build CLI** → `references/grok-build-cli.md`
- **点名 dsh 或 pi** → `references/dsh-pi-magpie-gate.md`
- **任务封包** → `references/context-packet-template.md`
- **失败分流** → `references/failure-routing.md`
- **独立验证** → `references/evidence-verification.md`
- **前端浏览器验收** → `references/frontend-browser-verification-template.md`
- **环境变量识别** → `references/environment-variables.md`
- **维护/设计原因** → `references/design-memory.md`
- **案例与背景** → `references/case-study-git-commits.md`、`references/technical-reports.md`
- **完整 reference 导航** → `references/README.md`
