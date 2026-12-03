## Context

见 `proposal.md` 的 Why。现行正文在 `ai-plugins/common-tools/skills/use-memorix/references/retrieval-and-golden-set.md` 第 14–37 行：`cjk=vector` 只解释成「中文走向量近邻序」，判定顺序五步，第五步之后才允许动 provider / 缓存 / 索引。`SKILL.md` 收尾段要求用标题原词做向量检索，零候选或 fuzzy-only 就进黄金集草案。

本机实测用的是已安装的 memorix 1.10.5，不是 `D:\code\store\memorix__AVIDS2` 的工作区。2026-12-03 `git fetch upstream` 之后，该工作区分支 `fix/vector-label-and-neighbor` 仍比 `upstream/main`（`96ed8b77`）超前 4 个提交。已安装包的 `dist` 里有 Lance 近邻分数 `1 / (1 + hits.length)`，没有 `promoteOverlappingNeighbors`。

## Goals / Non-Goals

**Goals:**

- 让下一个 agent 能用三步分清：数据没有、通道选错、排序器把全文命中盖住。
- 项目级 `cjk=hybrid` 只作为「默认 `mode=vector` 且 `--quality fast` 已有 title」的确认后动作。
- 和 `2026-11-30-use-memorix-long-term-gap` 改同一段收尾文字时不互相覆盖。

**Non-Goals:**

- 不改 memorix 排序器，不发 memorix 版本，不把本地超前的 4 个提交合进 upstream。
- 不改用户级 `cjk`，不把 SmallAliceWeb 的 `memorix.toml` 写进本仓库。
- 不跑 `skills add`，不在本变更里发布插件。
- 不把 2026-12-02 的原始 JSON 复制进 monorepo。

## Decisions

### 1. 诊断插在第 4 步和第 5 步之间

保持现有 1–4 步。新增一步，放在「才是 fallback / 改 provider」之前：

同一句再跑 `memorix search --cwd <git 根绝对路径> --query "<标题原词>" --quality fast --limit 10 --json`。

`--quality fast` 在源码里是质量档，不是第三个 `cjk` 取值。`quality === 'fast'` 时模式写成 `fulltext (fast profile)`，不计算 query 向量，模糊容差关掉，走精确词法。它用来对照，不用来改配置。

判读：

| 默认档                                                                   | fast                            | 下一步                                                                                                            |
| :----------------------------------------------------------------------- | :------------------------------ | :---------------------------------------------------------------------------------------------------------------- |
| 不在前 10，或 `matchedFields` 只有 `fuzzy`；`retrieval.mode` 是 `vector` | 期望 id 在前 10，字段含 `title` | 展示项目级 `memorix.toml` 的 `[retrieval]`，`cjk = "hybrid"`，`ascii` 保持 `"hybrid"`。确认后再写。不改用户级文件 |
| 默认档已经是 `hybrid`，fast 仍以 title 命中                              | 同上                            | 停。这句没走 `cjk=vector`。再改 `cjk` 没有抓手。报告「默认混合排序盖住了全文命中」                                |
| 两档都漏，`memory detail` 能读到，项目号一致                             | 两档都漏                        | 维持现行收尾漏检，可以准备黄金集草案                                                                              |
| `memory detail` 读不到                                                   | 不必跑                          | 这是数据没有，不是通道问题                                                                                        |

2026-12-02 的两档对照就是这张表的前两行。SmallAliceWeb 23 题里 22 题落在第一行。问句「本机 3000 端口的 IPv4 不是 Nitro」（#6492）落在第二行：CJK 字符 7、总长 25、占比 0.28，不超过源码里的 0.3，所以写 toml 前后都是 `mode=hybrid`；fast 第 1，字段 `title+narrative`，分数 144.9856。

### 2. 正文要写清 vector 让开的是哪条通道

`cjk=vector` 且查询 CJK 占比大于 0.3 时，`wantLanceOrder` 为真。Lance 有近邻就把结果换成近邻序，分数是 `1 / (1 + 名次)`，不再使用 Orama 那组 `hybridWeights`。这就是「全文通道让开」：精确标题的词法分不再参加排序。

`cjk=hybrid` 不走这条约序。CJK 重的 Orama hybrid 仍把文本权重设成 0.2、向量 0.8。源码注释写「BM25 切不了中文，所以更信向量」。同一份源码的 Orama tokenizer 已经给中文补了单字和二字。实测里这 0.2 的文本分足够把 22 条纯中文标题放到第 1。所以注释说满了，向量通道本身没有被这次实验否定。

向量负责换一种说法还能碰上。词法负责标题原词。默认中文档只留前者。embedding 不是白做；被拿掉的是两路合并。

common 当天 21 句把 `MEMORIX_RETRIEVAL_CJK=hybrid` 只放进那个进程。有 `observationIdHint` 的名次没有升降。没有 hint 的几题头名还换偏了，例如 `cjk-search-miss` 从 #6016 换成 #6482。因此技能继续禁止未经确认改用户级 `cjk`，并加一句：单个项目的标题抬升不能写成全局默认。

### 3. 收尾段只加通道对照，不改 long-term 边界

`SKILL.md` 收尾段现在把「标题原词向量检索」的零候选或 fuzzy-only 直接送进黄金集。补一句：先做上面的 fast 对照。fast 已有 title 时，这是路由或排序问题，本轮不写「数据缺失」的黄金集草案。两档都漏，才进入 `retrieval-and-golden-set.md` 的收尾漏检。

`2026-11-30-use-memorix-long-term-gap` 会在同一段加上「observation 用 search，long-term 不走 search」。本变更只改 observation 这一支。落地时若那段已经被另一变更改过，把 fast 对照接在 observation 的 search 之后，不要把 long-term 的 `list` / `approve` 句子删掉。版本号取落地时文件里的版本加一个补丁，不写死 4.0.5。

### 4. 排序器的下一步不进本变更

本地源码在 `lanceOrderUsed` 时会再取一轮词法候选，调用 `promoteOverlappingNeighbors`。该函数从窗口第 2 名开始换，注释写明第 1 名保持不动。已安装的 1.10.5 没有这个函数。即便用上本地分支，精确标题也不能从第 1 名的零重叠近邻手里把位置要回来。

若以后改 memorix，抓手是：CJK 的 vector 档像 `searchPersistentSemantically` 那样做词法和近邻的倒数排名融合，并允许标题重叠严格更高的候选替换第 1 名。那是 memorix 仓库的变更，不是这个技能变更的任务。

## Risks / Trade-offs

- [实施者把 4.0.5 写死，和 long-term 变更撞车] → 任务要求读当前 `metadata.version` 再加一，并在 diff 里保留对方段落。
- [技能写成「hybrid 永远更好」] → 正文必须同时写下 #6492 和 common 21 句名次不变。
- [agent 看到 fast 命中就自己写 toml] → 保留「展示段落、确认后再写」。
- [本地超前提交被当成已发布行为] → 正文只描述已安装 1.10.5 的 `mode` 和 `matchedFields`。`promoteOverlappingNeighbors` 不写进操作步骤。

## Migration Plan

改技能源码和 `ai-plugins/common-tools/CHANGELOG.md` 的一条说明。回滚就是还原这些文件。不迁移用户配置，不要求已有 `memorix.toml` 删除或保留。

## Open Questions

无。排序器改造已明确排除在本变更之外。
