---
name: use-memorix
user-invocable: true
description: >-
  Use when 用户要在日常开发中真正用起 Memorix：用中文原问找历史决策、跨项目沿用个人偏好、读写记忆、恢复会话与交接、准备归档或清理、检查 health 与存储、
  全量覆盖旧结论、记忆清洁、单条物理删除及残留向量验收，排查 CodeGraph / dashboard / embedding、初始化项目黄金集、审核或捕获检索候选、精简 Memorix hooks，
  以及（仅在用户明确要求时）校准已安装的 MCP、mode 选择、Node ABI、shim 劫持、WorkBuddy 启动链、
  跨仓库核对记忆落点、多个 agent 并发写同一实体，或 filesModified 混入未改文件。
  跨项目找 observation 时，必须先读取依赖技能 pr-ruancat-repo 的 references/target-repos.md，不在本技能写克隆路径。
  日常 search 第一跳不带 --quality（balanced）。原问或指定检索词为零、只有 fuzzy 或详情均不相关时，必须再跑 --quality thorough，然后才能说找不到。禁止把 --quality fast 当作第一跳或当作已经尽力。
  云端 Memorix 写入中断、回执丢失或要跨 Agent 交接时也使用。Agent 托管操作号，用户无需记编号。
  也用于 Memorix 查历史或写入后本机 Ollama 高负载、向量回填仍在运行的排查与调度。
compatibility: 依赖技能 pr-ruancat-repo。跨项目 observation 的本机路径只读该技能的 references/target-repos.md。
metadata:
  author: github.com/ruan-cat/monorepo
  version: "4.9.0"
  dependencies: "pr-ruancat-repo use-other-model"
---

# use-memorix

## 本机向量计算先看负载

先核对远程模式和实际 embedding 端点。远端按 [远程操作](references/remote-operations.md) 执行，不回退。本地模式下，先复用本轮已核实的正文和已有报告。已知项目与编号就按来源根读 detail，别重新搜标题。偏好、指定检索和写后验收仍按各自规则。

本机 Ollama 或算力归属不明时，先从技能目录运行 `node scripts/local-budget.mjs`。用户反馈卡顿、CPU 或内存紧张、已有计算、状态不明时先停新增计算。按 [本机调度](references/memory-operations.md#本机调度) 用 `node scripts/local-budget.mjs --` 替换下文可能计算向量的命令前缀 `memorix`。同机串行，单条写入也可能启动跨项目回填。写后先看回执和后台状态，再安排检索。

仅有 `due` 积压时，先分清任务数和缺失向量数。已确认的单条本地存储可按 [延后回填](references/memory-operations.md#延后回填) 先写正文、保留向量待办。覆盖前仍须 [检查原记录](references/memory-care.md#全量订正)。暂缓时指出已核实内容、未跑的步骤和恢复条件。负载恢复后从缺口续查，不把暂缓算作零命中、验收通过或改用 fast 的理由。下文「自动」只说明读权限。

## 只读查找的最短路径

查当前项目的旧事，只记得症状、用口语描述或省略了对象时，先按下文 [自主检索](#自主检索agentic-retrieval) 确定改写，再从本技能目录调用一次。先取任务仓库的 Git 根绝对路径，别把技能目录当成项目根。

```sh
node scripts/dual-search.mjs --cwd "<任务 Git 根>" --query "<用户原问>" --rewrite "<对象和症状 + 1–3 个可能的机制词>"
```

本机计算时将上面的 `node scripts/dual-search.mjs` 换成 `node scripts/local-budget.mjs -- dual-search`，参数不变。原问照抄，改写也保留否定、例外、技术名词和英文报错。机制词只提供线索，想不到不同且忠实的说法就省略 `--rewrite`。不用先手动搜索或等前三条返回。完整标题、标识符和指定检索词直接按 [读取路径](references/memory-operations.md#读取路径) 原样查，偏好、恢复和写后验证走各自入口。

脚本先查原问 balanced，零有效候选自动同句 thorough，再查一次改写并批量读详情。核对 `details` 正文，证据齐就停。仍缺证时先检查 `queries`，按 [技术补查](references/memory-operations.md#技术补查) 只补缺失步骤，不重跑整条命令。失败保留脱敏报错，权限不足立即停。

### 自主检索（Agentic Retrieval）

口语查旧事时，Agent 负责根据证据决定下一步，脚本负责检索和去重。先保留原问，把对象、动作和现象改写成一条有区分度的技术查询。推测词只用于搜索，不把猜测的产品名、版本或原因当事实。

默认自行处理。简单单问、指定原词或未授权时不委派。仅当用户授权委托、问题模糊或成批且委托能减少歧义或重复劳动时，先打开必需的 [use-other-model](../use-other-model/SKILL.md)，按其路由执行 [改写或候选初筛](references/memory-operations.md#委托改写或初筛)。只传获准的最少脱敏文本，禁止查库、写入和再次委托。依赖缺失、无法隔离或委托失败就自行处理。

主 Agent 亲自执行检索、展开详情、核对正文中的项目、条件和有效决定并作答。能回答就停。若只找到相关背景，提取一个能区分当前问题的新线索，按 [反馈补查](references/memory-operations.md#反馈补查) 补缺。没有新证据就不循环换词，仍须完成适用的原问 thorough 和范围检查。旧决定与撤销记录冲突时先核实，不按排名直接执行。

**选记录与引用分两步。** 选记录时，优先展开说的是同一件事、最可能补齐答案的候选。近义表达可以命中，片段截断不等于没找到。已有完整详情就直接核对，不重复读取。

引用时，正文必须支持用户问的关系。只提到相同对象、却没有涉及所问动作或条件的记录不能作答；也不要把两件不相干的事拼成一条决定。核对后仍缺证就明确说哪一项未证实。

## 定位

`use-memorix` 是本仓库的 Memorix 日常权威入口：先判断领域与安全门，再按需加载一个 reference 执行。

- 它不取代 Memorix 官方 setup/升级：安装与七技能升级由官方负责。
- `team`、`orchestration`、`transfer` 路由官方。全局记忆先按 [long-term](references/long-term.md) 的授权和收尾规则执行，官方 `memorix-memory` 未覆盖的命令由该文件兜底。
- 日常使用、治理和捕获均能独立完成。委托仅辅助整理检索词和候选顺序。

## 核实来源

- 复用本轮已核实的根、身份和正文。已有充分证据时跳过补查。
- 询问惯例、沿用个人做法，或交办一件需要遵循既有偏好的事，先用完整任务原句取 context。看到相关的 `durable:<uuid>`，下一步先原样运行 `memorix memory long-term show --cwd "<当前 Git 根>" --id "durable:<uuid>" --json`。操作名保留 `long-term show` 两段，不能缩成 `show`，也不能用整数详情命令代替。先开齐相关引用，再为缺少的项目事实补查 search 和 detail。只有摘要、命令失败或未打开时，不得引用该条。
- 从实际回包复制编号，逐条核对原文。工具支持批量时可合并同一根的读取。多项要求逐项对应证据，读齐就停止。不要把背景相似、方向相反或缺少关键条件的资料列为依据。
- 回答前逐项检查“对象、条件、结论”是否相符。只引用能直接回答该项的最少记录，缺证就留空。相似案例不能证明本项目也有相同决定。
- 答案保留关键参数、否定词和例外。引文单独从已打开的正文复制一小段连续原文，保留标点和大小写，不用标题、改写或省略号。逐字对照后再发。来源编号照抄本次查询返回的完整引用（包括 durable: 前缀），不混用相邻记录的编号。

## 常见请求

- 「把旧决策改成现在的结论」「收尾时清查过时记忆」「硬删后检查所有模型的向量」。先读 [订正、清洁与验收](references/memory-care.md)。只读核对本任务相关的历史与本轮条目，按新增、覆盖、保留、待核实、拟硬删分类。相似度只用于找候选。覆盖保留原 ID，只写当前有效内容。删除和残留向量清理各自逐条确认，不能用新记忆标记旧项失效。日常查询不做清理。

- 「换了仓库，还是按我以前的习惯处理这次交付。」在当前根用任务原句取 context，按 [跨项目偏好读取](references/long-term.md#跨项目偏好读取) 展开相关引用，核对适用范围和例外。若还要查某个项目当时做了什么，另走 [普通记忆读取](references/memory-operations.md#读取路径)。

- 「恢复上次关于构建缓存的工作，我想接着查。」在当前 Git 根前台运行 `memorix context --cwd "<当前工作区绝对路径>" "<当前任务原句>" --refresh never --brief-json`，核对退出码及 `task`、`brief`、`receipt`。需要追查某条记忆时再搜索。请求恢复本身只需读取。
- 「查一下之前的 `cacheKey` 决策，当前项目找不到就看看其他仓库。」按 [读取路径](references/memory-operations.md#读取路径)，先核对项目绑定，再在当前根执行 `memorix search --cwd "<当前工作区绝对路径>" --query "cacheKey" --json`。零命中、只有 fuzzy 或候选原文均不相关时，用原 query、原 `--cwd` 加 `--quality thorough` 重查。本仓 thorough 仍无有效命中时不能直接说找不到：按读取路径的清单档逐仓查其余存在的根（每仓先默认、空或纯 fuzzy 再 thorough）；全空再换一个专名或文件名，从当前根开始按同一顺序复查。命中后带该记录所在根执行 `memorix memory detail --cwd "<命中所在工作区绝对路径>" --id <编号>`，结论标注来源仓库。
- 「把这个结论更新进项目记忆，先给我看写入摘要。」按 [写入路径](references/memory-operations.md#写入路径) 核对当前项目 id 与 Git 根，准备实体、类型、标题、正文摘要、影响范围及主题键。等用户确认后，在同一路径用 `memory store`，随后 detail 回读并执行下文的检索收尾。存储与开启会话各自授权。
- 「把这个偏好存成全局记忆。」范围已明确，核对身份并确认写入载荷后，用 `memory long-term add --scope user --portability portable`。默认的 `qualified` 已可跨项目使用，按 [全局记忆](references/long-term.md) 回读并核对 brief 后结束。不让用户选强弱，不主动询问、弹框、提示或推荐晋升，不自动晋升。
- 「只看这几条旧记忆能不能归档。」走 [retention](references/retention-and-archive.md) 给出候选依据和缺失证据。进入实际归档前还需候选硬门、快照或预演、最终确认。

其他请求走下表。命令行参数与项目绑定要求见 [运行时事实来源优先级](#运行时事实来源优先级) 和 [全局安全门](#全局安全门读自动写确认)。

## 触发路由

| 用户信号                                                                | 进入域    |
| :---------------------------------------------------------------------- | :-------- |
| 想精简 hooks、setup 后降噪、问哪些事件该删                              | setup     |
| 用户已装 MCP 且要排障、mode 不对、Node ABI、shim 劫持、WorkBuddy 断连   | platform  |
| 存一条记忆、搜记忆、看详情、resolve、当前项目没有就跨仓库找 observation | memory    |
| 恢复上次会话、开始/结束 session、交接、handoff                          | session   |
| 准备归档、清理候选、判断 stale / orphan                                 | retention |
| doctor、WAL、VACUUM、CodeGraph、dashboard、数据库大小                   | health    |
| embedding 评测、黄金集、检索失效、ZCode 候选捕获、联邦导出              | retrieval |
| 沿用个人惯例、查全局偏好或明确要求写入长期记忆                          | long-term |

一次只进一个域；跨域时按「先诊断、再写入」顺序拆成两轮，不把多个写操作混在一次确认里。

跨项目找已有 observation 走 memory 域，步骤在 `references/memory-operations.md` 的「读取路径」。本技能不写克隆根、不写目录别名、不写任何仓库绝对路径。路径只读全局技能 `pr-ruancat-repo` 的 `references/target-repos.md`。第一跳不带 `--quality`，这是 `balanced`。对原问或指定检索词，同一 `--cwd`、同一 query 为零、只有 fuzzy 或详情均不相关时，必须再跑 `--quality thorough`，然后才能离开这个根。允许跨仓且当前项目完成原问 thorough 和适用的技术补查后仍没有经原文核实的相关命中，才按清单里磁盘上还在的目录各搜；每个根同样先 `balanced` 再 `thorough`。未检出的行跳过。`fast` 只用于刚写入记录的收尾对照，不能代替 `thorough`。这一档跑完之前不要说找不到。写入仍只锁当前工作区的 `--cwd`。long-term 是另一张表，没有 search，不拿它代替这次跨项目 observation 检索。

写入后只读验证，不重复存储。long-term 用 `memory long-term list` 读回，核对 context 的选中引用并用 `memory long-term show` 展开 后按 [全局记忆](references/long-term.md) 收尾。`search` 只覆盖 observation 表，long-term 不走 search 或黄金集。

以下收尾仅适用于本轮刚写入、detail 能读到的 observation。用 `search` 标题原词做向量检索。这轮收尾只为刚写入的记录：零候选或 fuzzy-only 之前，先对同一句跑 `--quality fast`，用来对照词法通道。fast 已有 title 时，这是路由或排序问题，本轮不写「数据缺失」黄金集草案。找一条已经存在的记忆时，fast 不算尽力；同一 query 在该根上是 0 或只有 fuzzy，必须再跑 `--quality thorough`。两档都漏，才进入 reference 的收尾漏检。正文项目与向量行项目 id 不一致，只报告，不写黄金集，也不补第二条。两边一致，且两档都漏（`matchedFields` 只有 fuzzy 视为 0 命中）时，记忆轮结束；下一轮只进入 retrieval 域，按 `references/retrieval-and-golden-set.md` 的「收尾漏检」准备当前 `--cwd` git 根的 `.memorix/golden-set/cases.json` 草案。fallback-generation 不单独触发。用户确认写入或明确跳过之前，不得报告收尾完成。

## 全局安全门：读自动，写确认

| 操作                                               | 默认行为               | 授权粒度                         |
| :------------------------------------------------- | :--------------------- | :------------------------------- |
| context / search / detail / status / doctor 纯读取 | 自动                   | 无需确认                         |
| embedding 诊断与黄金集评测                         | 自动，只读             | 无需确认                         |
| store / resolve / session start / end / handoff    | 先展示目标与载荷摘要   | 每次写入确认                     |
| long-term add                                      | 展示全局目标与载荷摘要 | 写前确认                         |
| long-term approve                                  | 仅用户本人明确要求晋升 | 对目标和理由单独确认             |
| setup / upgrade                                    | 不自动执行             | 每次确认，官方命令拥有执行权     |
| probe                                              | 不自动执行             | 每次确认，即使预期只读           |
| archive                                            | 不自动执行             | 候选硬门 + 快照/预演 + 最终确认  |
| 单条硬删除 / 清除残留向量                          | 不自动执行             | 独立备份、精确预演、分步逐条确认 |
| cleanup / purge                                    | 不自动执行             | 预演后单独确认                   |
| VACUUM / WAL checkpoint / 存储修复                 | 不自动执行             | 展示数据库与影响后确认           |
| config 修改、embedding provider/缓存/索引修复      | 不自动执行             | 精确字段级或动作级确认           |
| dashboard 启动                                     | 不常驻自动启动         | 每次启动确认，并报告停止方式     |
| 项目黄金集初始化、ZCode hook 首次安装              | 不自动                 | 展示将写入的文件后确认           |
| 收尾漏检写入已有 cases.json                        | 先展示草案             | 每次单独确认；做好存储不是授权   |
| 已安装薄启动器升级                                 | 无条件自动升级         | 仅限带 canonical marker 的启动器 |

`context` 的日常闭环是前台执行 `memorix context --cwd <当前工作区绝对路径> "<当前任务原句>" --refresh never --brief-json`。退出码 0 且读到回执后，进程应已结束。不要后台执行，也不要省略 `--refresh never`。`resume` 走同一条实现，同样带上这三个参数。细节见 `references/memory-operations.md`。

写操作前必须能回答三件事：写哪个库/哪个文件、写什么内容摘要、如何回滚或验证。答不出就不要写。

平台事实：项目分区由 CLI `--cwd` 决定；**默认路径是 memorix CLI**，不指导、不默认推荐安装 Memorix MCP。即使工具列表里仍有 memorix MCP，日常读写仍走 CLI，不用 MCP 的 search/store/resolve/detail 代替。

**远程写入与交接**

先看用户级 `~/.memorix/remote.json` 的启用状态，不显示配置或设备密钥。缺省或明确关闭时沿用本地流程。远程启用后，先结合 [远程操作](references/remote-operations.md) 核实 CLI 能力和目标。配置损坏、断网、撤权或能力不足就停止，不能改走本地或另一个项目。

远端 store、resolve、archive 仍需原有确认。确认后由 Agent 用 `scripts/remote-write.mjs` 发起并保管操作号。丢回执先用 `recover` 查结果，不问用户要编号，不凭空另起一次写入。解除或归档前提醒旧主题修订正文会被清除，执行预演并保留原归档硬门。远端新会话可并行，交接只共享明确提交的项目摘要。

**项目分区核对（写入前）**

远端按上面的远程操作核对历史项目 ID。服务没有开放业务会话时用只读检索核对，不能套用下方本地会话命令或假定本地 ID 相同。未确认的远端操作即使缺少配置也禁止转到本地。

1. 运行 `memorix session context --cwd <当前工作区绝对路径>`，确认打印出的项目 id 与根目录等于当前工作区。不带 `--cwd` 的结果不能当作这次核对。
2. 有一项对不上就停写，向用户展示 CLI 打印出的项目 id 与根目录。不能靠进程当前目录猜分区。
3. 只读与已确认的写入一律带同一条 `--cwd`，包括 `status`、`session context`、`context`、`search`、`memory detail`、`memory store`、`memory resolve`。
4. `memorix memory store --cwd` 不创建会话。仅在本地模式，`memorix session start --cwd` 会关掉该项目上一个活动会话。用户没有明确说要开会话时，不调用 `memorix_session_start`，也不运行 `memorix session start`；用户只确认存储时用 `memory store --cwd`，不跑 `session start`。
5. 用户**明确**要求开会话且已确认后，才运行 `memorix session start --cwd <同一路径>`（CLI）。不因工具列表里有 MCP 而去调用 `memorix_session_start`；若用户点名必须用 MCP 开会话，见 `references/activation-and-workspace.md` 的非默认分支。

多个 agent 写同一实体、`filesModified` 回读、主题键形状和编号不回收，见 `references/memory-operations.md` 的「并发写入与字段卫生」。跨工作区与遗留开锁提示词，见 `references/activation-and-workspace.md`。该文件与本技能正文冲突时以正文为准。

没有活动会话时，只读 `memorix session context --cwd <当前工作区绝对路径>` 仍然有效。不带 `--cwd` 的 `0 active` 不能用来判断当前工作区。存储走 `memory store --cwd`，不要求先开会话。用户明确要开会话时单独确认，不要在同一条消息里混认 `store`、`session end` 或 `archive`。`0 active` 本身不是索引错误，也不是归档失败。归档是否成立只看 retention 域的候选硬门。本对话没有调用过 `session start` 时，不得声称自己的会话被其他代理关掉。见 `references/session-and-reasoning.md` 的「收尾时没有活动会话」。

## 七域渐进路由

| 域        | reference                                | 何时加载                                                                      |
| :-------- | :--------------------------------------- | :---------------------------------------------------------------------------- |
| setup     | `references/setup-and-hooks.md`          | hooks 降噪、setup/升级后的回归检查                                            |
| platform  | `references/platform-and-mcp.md`         | 用户已要求时的 MCP 校准、mode、ABI、shim、WorkBuddy 启动链                    |
| memory    | `references/memory-operations.md`        | context/search/detail/store/resolve 的读写与判读                              |
| session   | `references/session-and-reasoning.md`    | session 生命周期、handoff、reasoning 路由                                     |
| retention | `references/retention-and-archive.md`    | 归档候选、快照/预演、cleanup 边界                                             |
| health    | `references/health-and-storage.md`       | doctor/status、WAL、VACUUM、CodeGraph、dashboard                              |
| retrieval | `references/retrieval-and-golden-set.md` | embedding、黄金集、ZCode 捕获、审核、联邦导出、收尾漏检草案                   |
| long-term | `references/long-term.md`                | 读取个人惯例，或用户明确要求写入、晋升全局记忆。跨项目找 observation 不进此域 |

不要一次性加载上表全部 reference；先按上表选一个，执行后再决定是否需要第二个。

## 官方 Memorix 技能路由

以下七个官方技能必须保持可见，本技能只做边界路由与只读审计，不复制、不覆盖、不隐藏：

| 官方技能                  | 职责                           | 本技能的路由方式                     |
| :------------------------ | :----------------------------- | :----------------------------------- |
| `memorix-memory`          | 基础记忆读写与长期记忆         | 基础操作用本技能兜底，高级用法交官方 |
| `memorix-sessions`        | 会话生命周期与 handoff 细节    | 结构交给官方，安全门由本技能把守     |
| `memorix-reasoning`       | reasoning 记录与审阅           | 直接路由官方                         |
| `memorix-orchestrate`     | orchestration 编排与多技能协同 | 直接路由官方                         |
| `memorix-git-memory`      | Git 事实与提交派生记忆         | 直接路由官方                         |
| `memorix-mini-skills`     | 轻量技能组合                   | 直接路由官方                         |
| `memorix-troubleshooting` | 官方排障流程                   | 本技能 platform 域不足以定位时路由   |

高级能力归属：

| 高级能力                 | 权威所有者                 | 边界                                |
| :----------------------- | :------------------------- | :---------------------------------- |
| long-term 长期记忆沉淀   | 官方 `memorix-memory`      | 全局写入与验证按本技能 long-term 域 |
| team 团队协作记忆        | 官方 `memorix-orchestrate` | 需要团队空间、共享可见性时路由官方  |
| orchestration 多技能编排 | 官方 `memorix-orchestrate` | 编排协议、角色划分不在本技能复制    |
| transfer 跨项目/跨库迁移 | 官方 `memorix-sessions`    | 搬运策略与校验由官方技能给出        |

官方技能缺失、不可读，或宿主不支持 skill 路由时，本技能用自身 reference 提供基本操作兜底，并明确告知「这是兜底，不是官方完整流程」。

## 运行时事实来源优先级

1. 当前安装包的 `memorix --version`。
2. 当前命令的 `memorix <command> --help`。
   主题键更新不从 `memorix remember --help` 推断，也不从缺少 `--topic-key` 的 `memorix memory store --help` 推断。CLI 存储以 `references/memory-operations.md` 的存储命令为准。其它命令仍以当前 `--help` 为准。
3. 当前安装包内文档与官方七技能。
4. 本技能中不易漂移的治理规则（安全门、归档硬门、host 边界）。
5. 历史报告或旧输出只作背景，不作为当前命令合同。`bad-lessons/` 里的文件属于历史报告。引用前必须通过该目录 README 的新鲜度门；门没过就当这些文件不存在。

本技能不写死当前安装版本、工具数量、dashboard 默认端口或 setup 检查项数量；这些一律以当前 runtime 输出为准。

## 硬性禁止

- 不自动执行 setup、probe、archive、cleanup、VACUUM、配置修复、索引修复、dashboard 常驻启动、embedding 修复。
- 不用 stale / age / low-evidence / orphan 任一单项发起归档。
- 不把 `MEMORIX_DATA_DIR` 指向项目 `.memorix/`；项目 `.memorix/` 只承载 `hooks.json` 与 `golden-set/`。
- 不在 hook 链上调用 Memorix、跑 shell、联网、起后台进程或写 tracked case。
- 不把检索结果正文、凭据或用户主目录写进 tracked 资产。黄金集 case 的 query 只用脱敏后的标题原词，observation id 只放 localHints。
- 不隐藏或改写官方七技能，不声称本技能拥有官方 setup/升级所有权。
- 不用静态 JSON、registry 或 `skills add` 冒充插件真假验证。
- 不在 CLI `--cwd` 核对通过之前写入；不默认用 MCP 做日常读写。
- 不在本技能写入克隆根、目录别名或仓库绝对路径。跨项目 observation 检索先读 `pr-ruancat-repo/references/target-repos.md`，不把那张表抄进来。
- 不把「切全局 scope」当成 observation 的全库搜索。跨项目 observation 走清单上的多次 `--cwd`。沿用个人惯例时可只读核对 long-term；写入和晋升仍需明确授权。
- 不把 `filesModified` 留给自动抽取，写完不回读。
- 不追加第二条记忆去纠正同一实体里已有的结论。
- 不把「写完检索不到，不补第二条」当成收尾完成。零候选或 fuzzy-only 仍要进入下一轮 retrieval 草案；确认前不写 `cases.json`。
- 不擅自处置其他对话写入的 observation。仅限同项目、本任务直接相关、来源与管理权可核实的条目，按 [清洁流程](references/memory-care.md) 逐条确认。跨会话归档仍须满足归档硬门，不以 resolve 代替。禁止在正文里宣布别人的编号作废。

## Resource Index

| 路径                                          | 用途                                      |
| :-------------------------------------------- | :---------------------------------------- |
| `references/`                                 | 七域渐进路由明细                          |
| `references/long-term.md`                     | 全局记忆的写入、读回与停止条件            |
| `bad-lessons/`                                | 会过期的糟糕经验。先过 README 的新鲜度门  |
| `references/activation-and-workspace.md`      | 开锁提示词 × 跨工作区的四条走法与失效条件 |
| `scripts/dual-search.mjs`                     | 当前项目原问、技术改写与批量详情          |
| `scripts/local-budget.mjs`                    | 本机负载、共享队列检查与单次串行执行      |
| `scripts/memory-care.mjs`                     | 本地单条检查、原生硬删与向量残留清理      |
| `scripts/install-mcp.ts`                      | 仅用户明确要求装 MCP 时的配置校准入口     |
| `fallback/install-mcp.ps1`                    | Windows PowerShell 兜底入口（含 BOM）     |
| `fallback/install-mcp.sh`                     | Bash 兜底入口（jq / no-jq）               |
| `scripts/golden-set-operator.mjs`             | 黄金集 init/accept/cleanup/export         |
| `scripts/install-zcode-hook.mjs`              | ZCode 检索候选捕获安装（需授权）          |
| `scripts/capture-interactive.mjs`             | 非 ZCode 宿主的交互式候选采集             |
| `scripts/zcode-retrieval-capture.mjs`         | ZCode PostToolUse 捕获 runtime            |
| `src/golden-set/contracts.mjs`                | 三个冻结 schemaVersion 与 validator       |
| `src/golden-set/redaction.mjs`                | 可注入 `{ homeDir, projectRoot }` 脱敏    |
| `src/golden-set/capture.mjs`                  | structuredContent 归一化与候选构建        |
| `src/golden-set/operator.mjs`                 | init/accept/cleanup/export 纯函数         |
| `src/golden-set/zcode-install.mjs`            | `.zcode/config.json` 定点合并             |
| `templates/hooks/`、`templates/hooks-global/` | 去噪后的 hooks 模板                       |
| `templates/golden-set/`                       | 项目黄金集 tracked 模板                   |
| `templates/zcode/`                            | 检索捕获配置片段与薄启动器模板            |
