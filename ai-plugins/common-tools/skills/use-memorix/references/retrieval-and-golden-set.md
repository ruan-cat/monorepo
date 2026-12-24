# Embedding、项目黄金集与检索捕获

本文件负责检索质量治理：embedding 诊断、项目黄金集、ZCode 自动捕获、非 ZCode 交互采集、审核与联邦导出。

## Embedding

| 动作                               | 授权   |
| :--------------------------------- | :----- |
| 查看 provider / 模型 / 维度 / 状态 | 自动   |
| 用黄金集跑评测并解释结果           | 自动   |
| 改 provider、换模型、下载模型      | 需确认 |
| 清缓存、重建索引、执行 repair      | 需确认 |

### 2.5.0 检索排查

日常查找先走 [普通记忆读取](memory-operations.md#读取路径) 或 [跨项目偏好读取](long-term.md#跨项目偏好读取)。下面的 fast 对照只用于标题漏检诊断。先记录实际版本、项目、原问、检索档位和返回的 retrieval、matchedFields，未返回的字段标为未知。

- 已知整数 id 时，在来源根读 detail。能读到但排在后面，记录目标名次及前十是否包含它。区分向量近邻和词法补项，同一记录只算一次。无差别反馈时不要自行按不同通道的原始分数重排。
- 完整标题可查、自然问法漏掉，分别保留两次结果。检查索引代次、记录更新与向量刷新是否一致。题集重判固定快照、版本以外的变量和同一问法，分别比较首位、前三、前十、正文读齐和回答采纳。只凭一次排名不能判断模型好坏。
- 多目标只找到一条算部分命中。负例单看误引，冷启动和预热分开记录。排查不自动重建索引、切模型、改配置或重写记忆。

### 用户级检索策略

`~/.memorix/config.toml` 与项目 `memorix.toml` 都能写 `[retrieval]`，项目覆盖用户。环境变量 `MEMORIX_RETRIEVAL_CJK` / `MEMORIX_RETRIEVAL_ASCII` 再覆盖文件。非法值忽略。`--quality fast` 是 `fulltext (fast profile)` 对照，不是第三个 `cjk` 取值。

```toml
[retrieval]
cjk = "vector"
ascii = "hybrid"
```

- `cjk = "vector"`：CJK 占比大于 0.3 时用 Lance 近邻序，分数 `1/(1+名次)`，词法分不参加这次排序。
- `cjk = "hybrid"`：不走这条让序。项目级 `cjk=hybrid` 只用于默认 `mode=vector` 且 fast 已以 title 命中的情况。
- `ascii = "hybrid"`：CJK 占比不超过 0.3 时走 `ascii`。
- `--quality fast`：不计算 query 向量，模糊容差关掉，走精确词法。用来对照，不用来改配置。
- 查看当前文件可以读。改项目段落必须先展示将写入的段落，得到确认后再写。不要改用户级。
- 不要把 embedding 的 `base_url` 改成原生 embed 路径。不要把进程级驻留改成几分钟。这两件不是 `[retrieval]` 的事。

判定顺序（不要跳步）：

1. 数据是否真的缺失：用 `memory detail` 查具体 id，而不是靠 search 未命中。
2. 项目绑定是否正确：`memorix status --cwd <当前工作区绝对路径>`。不带 `--cwd` 的项目 id 不能用来判断。
3. 索引是否健康：`doctor` 与索引状态。
4. 是否只是 fuzzy-only 假召回：看 `matchedFields`。
5. 同一句再跑 `memorix search --cwd <git 根绝对路径> --query "<标题原词>" --quality fast --limit 10 --json`。
6. 才是 fallback / generation 链路是否降级。

| 默认档                                                                   | fast                            | 下一步                                                                                    |
| :----------------------------------------------------------------------- | :------------------------------ | :---------------------------------------------------------------------------------------- |
| 不在前 10，或 `matchedFields` 只有 `fuzzy`；`retrieval.mode` 是 `vector` | 期望 id 在前 10，字段含 `title` | 先核对向量新鲜度和路由。仅在同题对照证明有益后，才提议项目级 `cjk = "hybrid"`，确认后再写 |
| 默认档已经是 `hybrid`，fast 仍以 title 命中                              | 同上                            | 停。这句没走 `cjk=vector`。再改 `cjk` 没有抓手。报告「默认混合排序盖住了全文命中」        |
| 两档都漏，`memory detail` 能读到，项目号一致                             | 两档都漏                        | 维持现行收尾漏检，可以准备黄金集草案                                                      |
| `memory detail` 读不到                                                   | 不必跑                          | 先核对根、身份、权限和状态，未证实缺失前不补写                                            |

`#6492` 这句 CJK 占比 0.28，不超过 0.3，走 `ascii`。它已经是 hybrid，再改 `cjk` 没有抓手。fast 第 1，字段含 title。

common 21 句只在进程里把 hybrid 打开。有提示卡的名次没有升降。不要据此改用户级配置。

不要因为一次 lexical 命中失败就改 provider。任何 provider / 缓存 / 索引修复都必须精确到动作级确认。

detail 能读到正文、当前项目的向量查询却没有这条时，先比较正文项目和向量行的 project id。两边不一致，就不要写黄金集，也不要再存一条相同正文。历史对照在 `bad-lessons/`，先过新鲜度门。

## 项目黄金集

### 创建时机

只在普通项目首次出现**真实检索失效**时才提出初始化。真实失效是可复核的判断，不是空想例子。创建 tracked 文件与合并 `.gitignore` 前要确认。目录已经存在时不要再初始化；本轮刚写入记录的漏检按「收尾漏检」准备草案。

### 收尾漏检

存储轮已经结束，并且下面四条全部成立时，才进入这里：

- 这条是本轮刚 `memory store` 成功的记录。
- `memory detail` 能读到正文。
- 正文所在项目与向量行的 project id 一致。
- 用标题原词做的向量检索是零候选，或命中的 `matchedFields` 只有 fuzzy。
- 同一句 `--quality fast` 也没有 title。fast 已有 title 时停在通道对照，不写「数据缺失」草案。

项目 id 不一致：只向用户报告，不准备草案，不补第二条记忆。fallback-generation 本身不构成收尾漏检；同一结果若已经是零候选或 fuzzy-only，仍按上面的条件进入。

1. 当前 git 根没有黄金集目录：只提出初始化。创建 tracked 文件前必须确认。不要把草案写进 common 的 `docs/memorix/retrieval-golden-set/`。
2. `.memorix/golden-set/cases.json` 已在当前 git 根：展示一条 case 草案，确认后才写入。草案沿用下面的 case 最小化：脱敏后的标题原词作 query，`failureKinds` 取 `zero-candidate` 或 `fuzzy-only`，`expected.mustMatch` 至少一项，observation id 只放 `localHints.observationIds`。不写结果正文、token、绝对主目录。
3. 「做好存储」不是写入黄金集的授权。用户确认写入，或明确跳过这一条之前，不得报告收尾完成。
4. 不跨仓库写 common 的研究目录，也不另存一条相同记忆。

### 目录合同

```text
.memorix/
├── hooks.json                         # 既有软保留路径，必须保留
└── golden-set/
    ├── README.md                      # tracked
    ├── cases.json                     # tracked；项目 canonical
    └── .local/                        # ignored
        ├── inbox/
        ├── promoted/
        ├── rejected/
        └── logs/
```

`.gitignore` 只增量加入：

```gitignore
.memorix/golden-set/.local/
```

不得忽略 `README.md` 或 `cases.json`，不得删除或忽略 `.memorix/hooks.json`。

### 冻结 schemaVersion

```text
memorix-golden-set-case/v1
memorix-retrieval-candidate/v1
memorix-golden-set-bundle/v1
```

这三个字符串由 `src/golden-set/contracts.mjs` 唯一导出。下游只能逐字消费，不得自创平行版本。

### case 最小化

- query 保存脱敏后的原文。
- 期望以 topicKey、entity、type、标题关键词、concept 关键词等语义锚点为主；`expected.mustMatch` 至少一项。
- observationId 只能放在 `localHints.observationIds`，仅作本机提示。
- 不保存结果正文、完整 observation、token、header、绝对主目录或数据库路径。
- `project.repository` 必须是 `owner/repository` 形式，不是 URL 或本机路径。
- `id` 单项目内唯一，小写 kebab-case；`failureKinds` 至少一项且不重复。

## 检索捕获

### host 边界

| host                                                                  | 自动 hook | 交互式采集 |
| :-------------------------------------------------------------------- | :-------- | :--------- |
| ZCode                                                                 | 支持      | 支持       |
| Claude Code / Codex / Cursor / Antigravity / Trae / Qoder / WorkBuddy | 不支持    | 支持       |

WorkBuddy 只能作为 `host: "workbuddy"` 走交互式 preview/apply，没有 hook，不安装模板，不宣称自动支持。

### 结构判定（冻结）

归一化字段固定为 `candidateCount`、`topN[].channel`、`fallbackUsed`、`generationStatus`；只读 `tool_response.structuredContent`。

```ts
zeroCandidate = enabled(candidateCount) && candidateCount === 0;
fuzzyOnly = enabled(topN.channel) && candidateCount > 0 && topN.every((item) => item.channel === "fuzzy");
fallbackGeneration =
	enabled(fallbackUsed, generationStatus) &&
	(fallbackUsed === true || ["fallback", "generated", "generation-error"].includes(generationStatus));
```

- fuzzy-only 必须有至少一个 candidate；空集合不得因 `every()` 真空真而命中。
- channel 缺失、混合或未知时禁用 fuzzy-only，不猜测。
- fallback-generation 只接受上述布尔与枚举；未知字符串禁用该规则，不做 substring 匹配。
- 三条规则都不可用时整体 fail-open：exit 0，不产生 candidate。
- 禁止回退到 `tool_response.content`、console 文本或正则解析自然语言。

### 捕获产物

- 自动 hook 必须是 `host: "zcode"` + `captureMode: "automatic-hook"`。
- `candidateId` 由 validator 重算：`sha256(sourceProject + "\n" + captureDate + "\n" + query.redactedOriginal)`。
- `captureDate` 为 `YYYY-MM-DD`，`capturedAt` 为可解析 ISO 8601，两者 UTC 日期一致。
- top-N 最多 5 条，只存 `ref`、`channel`、`score`、`matchedFields`。
- 写入 `.memorix/golden-set/.local/inbox/<candidateId>.json`；已存在即跳过。
- hook 不移动候选、不写 `cases.json`、不调用 Memorix、不跑 shell、不联网、不起后台进程。

### 非 ZCode 交互采集

```bash
node scripts/capture-interactive.mjs --host codex --project-root . --repository owner/repo \
  --query "..." --result-json ./result.json
```

默认只输出脱敏 preview；只有 `--apply --approval-token CAPTURE_INTERACTIVE_CANDIDATE` 才写同一 inbox schema。

### 留存

- 本地 candidate 保留 30 天，最多 500 条。
- 达到 500 条时停止新增并 fail-open，不自动删除。
- 清理由 operator 先预演（数量与日期边界），确认后执行。

## 审核与联邦导出

1. 审核候选时用 one-shot CLI 复跑同一脱敏 query，拿到当前真实结果。
2. 依据真实结果补 `expected`，人工确认后写入 tracked `cases.json`。
3. accepted 只在审核动作中发生；promoted 目录不是项目 canonical。
4. reject 的候选移入 `rejected/`，保留理由，不删除证据。
5. 联邦导出一次只导一个 accepted case，必须显式授权。

bundle 合同：

```text
sourceProject   owner/repository
sourceCommit    导出时产品项目的完整 Git commit SHA
case            不含 localHints 的 case
```

禁止把 `localHints`、observationId、候选日志、绝对路径、结果正文写进 bundle。本技能只生成 bundle，不写 common 仓库；跨仓回流需另行确认。

## 失败分支

| 现象                       | 处理                                                                     |
| :------------------------- | :----------------------------------------------------------------------- |
| hook 没产生候选            | 先看 `.local/logs/` 诊断，确认 structuredContent 是否存在                |
| 候选重复                   | 同项目 + 同脱敏 query + 同捕获日天然去重，属预期                         |
| 候选含敏感内容             | 立即停止审核，修正脱敏器并重跑，不入库                                   |
| 黄金集评测与人工判断不一致 | 回到 detail 看真实正文，修正锚点，不改判分器                             |
| 正文在，向量查询没有这条   | 先对正文项目和向量行项目。不一致就读 `bad-lessons/` 的新鲜度，不写黄金集 |
| 导出被拒                   | 检查是否残留 localHints 或非法 identity                                  |
