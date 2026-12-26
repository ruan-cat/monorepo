# 记忆基本操作

本文件是 context / search / detail / store / resolve 的权威日常入口。**默认一律 memorix CLI**；即使宿主导出了 memorix MCP，也不要用 MCP 代替下表命令。本文件不复制易漂移的 MCP tool schema。

## 路由表

| 用户意图           | 默认命令（CLI）                                                                                                             | 授权       |
| :----------------- | :-------------------------------------------------------------------------------------------------------------------------- | :--------- |
| 获取项目工作上下文 | `memorix context --cwd <当前工作区绝对路径> "<当前任务原句>" --refresh never --brief-json`                                  | 只读，自动 |
| 搜索记忆           | `memorix search --cwd <当前工作区绝对路径> --query ... --json`                                                              | 只读，自动 |
| 查看单条详情       | `memorix memory detail --cwd <当前工作区绝对路径> --id ...`                                                                 | 只读，自动 |
| 存储记忆           | `memorix memory store --cwd <git 项目> --entity <实体> --type <类型> --title "<标题>" --topic-key <主题键> --text "<正文>"` | 写前确认   |
| resolve / archived | `memorix memory resolve --cwd <当前工作区绝对路径> ...`                                                                     | 写前确认   |

context、search、detail 属于纯读取，直接执行，不需要额外确认。store、resolve 属于写入，每次都要先展示目标与载荷摘要，再等确认。

`context` 和走同一条实现的 `resume` 必须前台执行，并带上任务原句、`--refresh never`、`--brief-json`。闭环是退出码 0，并且读到回执里的 `task`、`brief`、`receipt`。进程应随之结束。不要放到后台。省略 `--refresh never` 时，默认 `auto` 会在代码索引为空、没有扫描时间或索引超过 10 分钟时，于同一进程里做全库扫描。全库扫描不属于这次只读，需要时走 health 域并单独确认。读完回执后仍缺某一条，再用 search，命中后再 detail。

## 读取路径

1. 先执行本文件「项目绑定硬门」，再看 handoff 和记忆条目。
2. 先搜当前工作区，第一跳不带 `--quality`（`balanced`），禁止用 `--quality fast`。口语、省略对象或只记得症状时直接走下文「技术补查」，一次传入原问和改写。其余请求用 `memorix search --cwd <当前工作区绝对路径> --query "<自然语言原问、完整标题或标识符>" --json`。指定检索词原样查，不猜标题。
3. 全文索引覆盖 title、narrative、facts、concepts。query 写成标题原词，仍可能命中正文。不要把「没命中标题」说成「正文没查」。
4. `matchedFields` 只含 `fuzzy` 的条目按 0 命中。先核对脚本已读的详情。手工查时按排名先读前三条有效候选，用命中根和整数 id 读 detail。零命中、仅 fuzzy 或已读详情均不相关时先走第 5 步。部分命中只补缺项，按原问排名继续核对尚未读过的候选至前十。每个子问题都要有原文依据，已覆盖就停。
5. 原问零命中、只有 fuzzy 或已读详情均不相关时，核对同根同句的 thorough 结果。若尚未执行，只补 `memorix search --cwd <当前工作区绝对路径> --query "<同一句>" --quality thorough --json` 并核实新增详情。确认同一事件但缺原因或做法算部分命中，先按第 4 步补缺。仍缺证时，在跨仓或报告未找到之前必须完成原问 thorough。已执行过的查询不重复。
6. `thorough` 之后当前项目仍缺相关证据且允许跨仓时，打开全局技能 `pr-ruancat-repo/references/target-repos.md`。对每一行「本地目录」在磁盘上存在、且不是当前工作区的仓库，用同一条 query 先跑不带 `--quality` 的 `memorix search --cwd "<该目录>" --query "<同一句>" --json`。该根仍无有效证据，再对这个根跑同一 query 的 `--quality thorough`。格子是 `未检出` 的行跳过。不要让用户先点名仓库。不要只再搜 1 个仓库。这一档的 `balanced` 和 `thorough` 都跑完之前，不要说找不到。
7. 本技能不抄那份清单里的路径。路径过期只改 `pr-ruancat-repo` 的清单，不写进本文件。
8. 一次 search 只覆盖这个 `--cwd` 的 git 根，以及 `~/.memorix/data/.project-aliases.json` 里已经与它同组的项目 id。别名表不是路径清单。
9. 允许范围内的 `thorough` 仍缺相关证据时，把 query 换成任务里已有且未查过的一个专名或文件名。没有就停止，不用推测词凑数。每个根先不带 `--quality`，仍无有效证据再 `--quality thorough`。顺序是当前项目，仅在允许跨仓时再查清单里其余存在的根。然后停止。
10. 对新增候选逐条 detail，已核过的同仓同编号无需重读。读取失败单列为未核实，权限不足时停止该路径。结论写上来源仓库名。搜索结果是索引摘要，不足以判断内容是否真相关。

本轮刚写入、要做收尾验证的记录，只搜写入时那个 `--cwd`。不要为了收尾去扫清单。

### 技术补查

仅在当前根按 [最短路径](../SKILL.md#只读查找的最短路径) 查普通 observation。与旧版先读前三条再决定是否改写的流程不同，现在首次调用就传入两句。短而精确的查询、完整标题、标识符、偏好读取、已有充分证据和写后验证均跳过。

1. 从原问和已核实的上下文提取对象、动作与症状，保留否定、条件和例外。据症状推导 1–3 个候选机制词，合成一条技术查询。例如「只截取输出前几行，测试怎么就失败了」可查「截取输出前几行 测试失败 管道提前关闭 退出码」。这些词只是假设，不编造专名、版本或结论。无法形成不同且忠实的查询就跳过。
2. 脚本依次执行原问 balanced、原问前五无有效候选时的同句 thorough、不同改写的一次 balanced。已知首次调用就要深查时加 `--thorough`。只在隔离测试中用 `--cli` 指向可信的绝对 `.js` 或 `.mjs` 路径。没有脚本时按相同顺序手工执行第 2、5 步的 CLI。改写只查一次，不做 thorough，不向其他根复制。
3. 每路取前五，剔除纯 fuzzy，以 `projectId` 和整数 id 联合去重。原问优先 balanced，不足时由 thorough 补充。保留原问前三个有效结果（不足三条全留），按改写排名补到五条，再按原问剩余排名回填。不混排分数。
4. 核对 `queries` 中的实际查询和质量档，再按 `candidates` 的来源及编号核对 `details`。`missingRefs` 或来源不明的正文记为未核实。缺证时复用原问的 `entries` 和 `remaining`，按读取路径第 4、5 步续查，已有详情不重读。第 6、9 步仍按原范围和顺序执行。改写不能替代原问或证明结论。失败保留脱敏错误原文，不循环，不补写，权限不足立即停止该路径。

### 判读规则

- `matchedFields` 只含 `fuzzy` 的条目按 0 命中处理，不要当成证据。
- 对原问或指定检索词说找不到之前，同一 `--cwd`、同一 query 必须已经跑过 `--quality thorough`。`--quality fast` 只用于刚写入记录的收尾对照，不能代替 `thorough`。
- 判断某主题是否已入库，用 `memory detail --id <N>`，不要用 search 未命中去反证「不存在」。detail 要带那条命中所在仓库的 `--cwd`。
- 搜索结果里的分数与通道只说明排序，不说明事实正确性；结论必须回到详情正文。
- 跨项目 observation 走上面的清单档，并在结论里标注来源仓库。long-term 是另一张表，没有 search；任务涉及用户惯例时按 [跨项目偏好读取](long-term.md#跨项目偏好读取) 核对，用户限定本仓就不扩到清单。不要把 observation 检索改写成 long-term。
- 写入仍只用当前工作区的 `--cwd`。在别的仓库搜到一条旧记忆，不把新记忆写进那个仓库。

## 写入路径

### 项目绑定硬门

分区由 `--cwd` 上的任务 git 根决定，不由 agent 自称的工作区或进程当前目录决定。同一个数据目录下，两个 git 根是两条记忆分区。

1. 写入前运行 `memorix session context --cwd <当前工作区绝对路径>`，确认打印出的项目 id 与根目录等于当前工作区。不带 `--cwd` 的结果不能当作这次核对。
2. 有一项对不上就停写，向用户展示 CLI 打印出的项目 id 与根目录。
3. 会读出或写入项目分区的命令都必须带同一条 `--cwd`，包括 `status`、`session context`、`context`、`search`、`memory detail`、`memory store`、`memory resolve`。
4. 不调用 `memorix_session_start`，也不运行 `memorix session start`，除非用户明确说要开会话且已确认。`memory store --cwd` 不创建会话。

store 之前必须能说清四件事：

| 字段         | 要求                                                   |
| :----------- | :----------------------------------------------------- |
| `entityName` | 归属实体，稳定、可复用，不用一次性临时词               |
| `type`       | gotcha / decision / problem-solution / what-changed 等 |
| `title`      | 5–10 个词，能独立读懂                                  |
| `narrative`  | 发生了什么、为什么、如何验证、以后要记住什么           |

补充约定：

- 有明确演进主题时用 `--topic-key` 做 upsert。同一 git 项目、同一主题键更新原记录。没有这个键才新建。
- 进度类写入用 `progress.feature/status/completion`，不要把进度写进 narrative。
- 不写密钥、token、连接串、完整用户主目录；路径用占位符。
- 写入前展示「实体 / 类型 / 标题 / 摘要 / 影响范围」，用户确认后才调用。

### 并发写入与字段卫生

多个 agent 可以同时读同一个数据目录。写入仍只落在 `--cwd` 指向的那一个项目分区。

- `filesModified` 只传这次真实写入的文件。正文里的文件名、只读路径和命令表达式会被收进这个字段。写完用 detail 回读。字段里出现没有写过的路径时，停止，把这份字段给用户看，不要再插入一条去解释。
- `--topic-key` 写成「用途/对象」。不要用裸实体名。裸实体名会让下一次写入覆盖别人的那一行，而不是新增。
- 同一项目、同一实体已经有活动记忆时，不追加第二条去纠正。先 detail 已有 id，向用户确认是更新那一条，还是停止。
- 不 resolve、不归档不是本对话写入的 id。不在正文里宣布别人的编号已归档或禁止引用。
- 方案和判据写成仓库相对路径加章节。不用 A/B/C/D/E。不把别的 observation 编号写成依据。
- 废止一句旧结论时，新正文不重复那句旧口号，也不重复错误路径。
- 删除 observation 行不会把下一号拨回去。日常写入不改编号计数器。要复用被删区间，另得用户确认，改计数器，重启进程，再复读最大号和下一号。

resolve 之前必须展示：目标 id、当前状态、目标状态、后继关系（若有）。resolve 不改内容，只改状态；归档场景另受 retention 域硬门约束。

## CLI 命令合同

日常读写只用本节命令。不要先补一次 `session start`。`memory store` 不创建会话；`session start` 会关掉该项目上一个活动会话，只有用户明确要开会话时才跑。

1. 先读 `memorix --version`。除存储以外的命令，再读 `memorix <command> --help`，参数以这次帮助为准，不照抄旧文档。
2. 存储走下面这条命令。`memorix memory store --help` 打印的是 memory 动作总览，不列出 `--entity` 和 `--topic-key`。`memorix remember --help` 只列出 `--title`、`--type`、`--visibility`、`--json`。这两份帮助都不是主题键更新的参数合同。

```bash
memorix memory store --cwd <git 项目> --entity <实体> --type <类型> --title "<标题>" --topic-key <主题键> --text "<正文>"
```

- `memorix remember` 不是 upsert 入口。它不转发 `--entity` 和 `--topic-key`。
- 主题键只在 `--cwd` 指向的那个 git 项目里查找。指错项目会插入新记录。

示例（只读）：

```bash
memorix context --cwd <当前工作区绝对路径> "<当前任务原句>" --refresh never --brief-json
memorix search --cwd <当前工作区绝对路径> --query "shim 劫持" --json
memorix memory detail --cwd <当前工作区绝对路径> --id 123
```

## 失败分支

| 现象                             | 先查                                                                       | 不要做                                                                 |
| :------------------------------- | :------------------------------------------------------------------------- | :--------------------------------------------------------------------- |
| 搜不到预期记忆                   | 当前项目、清单档是否跑完、query 用词、是否 fuzzy-only                      | 直接重建索引或改 embedding；只再搜 1 个仓库就停；改走 long-term search |
| 详情 id 不存在                   | 是否跨项目、是否已 archived                                                | 反复 search 猜 id                                                      |
| 写入报 schema 错                 | 当前 `--help` 的必填字段                                                   | 猜字段名、塞文本兜底                                                   |
| 写入成功但检索不到               | detail 是否可读、正文项目与向量行项目 id、零候选还是 fuzzy-only            | 立刻重复写入；项目 id 不一致时写黄金集；排除未完成就报告收尾完成       |
| 帮助里看不到主题键               | 存储以本文件的存储命令为准                                                 | 改走 `memorix remember`，或据此判定 CLI 不能更新                       |
| long-term 写入后 `search` 零命中 | 两表分离，按 [全局记忆](long-term.md) 用 `long-term list` 读回并检查 brief | 走黄金集、重复写入或改状态                                             |

跨域问题（索引健康、embedding、存储）转到 health 与 retrieval 域处理，不在本文件内顺手改配置。本轮刚写入的记录若 detail 可读、项目 id 一致，且是零候选或 fuzzy-only，记忆域停在这里：不补第二条，下一轮只读 retrieval 域的「收尾漏检」。
