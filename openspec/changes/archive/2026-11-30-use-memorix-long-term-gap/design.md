# 设计：use-memorix long-term 域补齐

> 以下所有 CLI 事实均为 **2026-11-30 在 memorix v1.10.5 上实测**所得，每条标注来源。接手 agent 动手前请先 `memorix --version` 核对版本；版本不同时命令合同以当前 `--help` 为准，并把差异回填本文件。

## 1. 现状剖析：三处摩擦的技术根因

### 1.1 路由黑洞（问题 #1）

`SKILL.md` 第 20 行：

> 它不复制官方七技能的全部流程：`long-term`、`team`、`orchestration`、`transfer` 一律路由官方。

「官方」指 `memorix-memory/SKILL.md`。实测该文件全文 43 行，内容只有：一张 MCP 工具路由表（`memorix_project_context` / `memorix_search` / `memorix_store` 等）、一段 Search Rules、一张 Store Rules 的 type 映射表（decision / problem-solution / gotcha / how-it-works / what-changed / trade-off）。**通篇没有 `long-term`、`scope user`、`portability`、`approve` 任何字样**。

所以 use-memorix 把 long-term 域整个外包给了一个不写 long-term 的地方。用户裁决：**保留这句话，同时补内容**——即 SKILL.md 继续写「路由官方」，但在同一处指向新建 `references/long-term.md` 作为官方缺失时的兜底（与 use-memorix 对官方 setup 的处理方式一致：「它只外包安装与升级，保留日常使用 + 治理 + 捕获的自包含兜底」）。

### 1.2 假失效：search 与 long-term 是两张表（问题 #2）

**这是本变更唯一的「错误内容」，优先级最高。**

技能收尾段（SKILL.md 第 37 行）要求：「对本轮每条 detail 能读到的新记录，用标题原词做向量检索。……零候选或 fuzzy-only 时进入 retrieval 域，准备黄金集草案」。

实测：`memorix search --cwd <root> --query "magpie 路由组排序准则 flash 优先" --json` 返回的全是 observation 表条目（id 为整数如 6432、6426），`matchedFields` 全 `["title"]`——**没有一条是刚写入的 long-term 条目**（它们的 id 是 uuid 如 `221d28ae-...`）。

原因不是 embedding 失效，是 **`search` 命令的实现只查 observation 表**。long-term 记忆存在另一张表，只能通过 `memorix memory long-term list [--all] --json` 读回，**没有专门的 search 子命令**（`memorix help memory` 实测输出里 long-term 只有 list / add / promote / qualify / approve / archive / supersede）。

如果接手 agent 不明就里，照收尾流程用 search 验证 long-term 写入，会稳定得到 0 命中，然后「进入 retrieval 域准备黄金集草案」——这是**假失效**，会把一条根本没坏的记忆写进黄金集当失败案例，污染唯一事实源。与黄金集纪律里的「fuzzy-only 假召回」是同一类陷阱的镜像。

**正确验证路径**（实测有效）：

1. `memorix memory long-term list --all --json` → 解析 `memories[].memory`，核对 id、`state`、`scope`、`portability`。
2. `memorix context --cwd <root> "<任务原句>" --refresh never --brief-json` → 看 `receipt.governance.decisions[]` 里 `kind == "durable-memory"` 的条目，以及 `receipt.omitted[]` 里 `kind == "durable-memory"` 的原因。

### 1.3 生命周期：qualified 是缓刑，approved 才是正式（问题 #3）

实测 `long-term add` 后条目立即进入 `state: "qualified"`（`createdAt` 与 `qualifiedAt` 相差约 5ms，自动晋升），**此时已可跨项目**。但它在 context brief 里的治理判决是：

```log
{"kind":"durable-memory","id":"durable:221d28ae-...","disposition":"compact",
 "reasons":["unknown-freshness","probationary-evidence"],
 "freshness":"unknown","quality":"probationary"}
```

对比一条 `approved` 的条目（同为 magpie 主题，1 小时前另一会话写的 `5d5423b2`）：

```log
{"kind":"durable-memory","id":"durable:5d5423b2-...","disposition":"include",
 "reasons":["current-source-backed-evidence"],
 "freshness":"current","quality":"verified"}
```

差别只在 `approve`。显式 `memorix memory long-term approve --id <uuid> --reason "<理由>" --json` 后，3 条全部变成 `include / current / verified`。

**但要注意**：approve 后 brief 的 180 token 预算**仍可能**把它们放进 `omitted: token-budget`（实测就是如此——budget 180 token 要塞 9 个 selected 条目）。approve 解决的是「优先级」，不是「必进 brief」。技能要写清楚这个边界，否则下一个 agent approve 完发现 brief 还没带出，又会误判。

### 1.4 已知 CLI 坑（只记录，不修）

- `--tags` 在 `long-term add` 时**静默不落库**：传 `--tags "magpie,group-ordering,super,vision"`，approve 回显 `tags: []`。疑似 CLI 未解析该参数。无报错。
- `--scope user` 需要 identity 已就绪：`memorix identity status` 实测返回 `CLI identity: workbuddy-kimi (uuid)`，所以可用。新机器要先 `identity join`。
- `memorix --help` 顶层**没有** `long-term` 子命令。真实路径是 `memory long-term`（memory 动作组下）。旧记忆 `memorix-cli-global-memory-usage` 写的「`long-term add user+portable`」是旧版本口径，已过时。
- Windows 本机：Python `-I` 隔离模式 spawn 不到 `memorix`（`.cmd` 垫片，PATH 解析失败 → `FileNotFoundError`）；`subprocess.run(["memorix", ...])` 同样失败。正解 = shell 先 `--json` 落盘到文件，再用 Python 读文件。另外 Git Bash 内联 `python -c` 多行会被吞（本会话又撞一次），一律写 `.py` 文件跑。

## 2. 命令合同（v1.10.5，2026-11-30 实测）

### 2.1 写入

```bash
memorix memory long-term add \
  --kind semantic|procedural \
  --scope user \
  --portability portable \
  --title "<标题>" \
  --text "<正文>" \
  [--tags "a,b,c"]        # 实测不落库，见 1.4
  [--applicability "<适用范围>"]
```

- `--kind`：`semantic`（决策/事实）或 `procedural`（流程/规范）。
- `--scope user` + `--portability portable` = 跨所有本地项目生效。实测清单 43 条里 `user` 27 条、`project` 16 条，`user + portable` 是跨项目唯一组合。
- 返回 `Created long-term memory <uuid>.`，加 `--json` 可拿完整对象。
- 正文长时走文件：`--text "$(cat file.txt)"`，避免 shell 引号炸裂。

### 2.2 读回

```bash
memorix memory long-term list --all --json
```

结构：顶层 `{ project, memories: [ { memory: {...}, evidence: [...] }, ... ] }`。`memory` 对象字段：`id`（uuid）、`originProjectId`、`ownerId`、`scope`、`kind`、**`state`**（不是 `status`）、`portability`、`title`、`content`、`facts`、`tags`、`applicability`、`origin`、`createdAt`、`updatedAt`、`qualifiedAt`、`approvedAt`、`lastValidatedAt`、`accessCount`、`lastAccessedAt`。

`state` 实测取值：`candidate` / `qualified` / `approved` / `superseded` / `archived`。

### 2.3 晋升

```bash
memorix memory long-term approve --id <uuid> --reason "<理由>" --json
```

写操作，走 use-memorix 全局安全门「写确认」。

### 2.4 验证 brief 是否带出

```bash
memorix context --cwd <git根> "<任务原句>" --refresh never --brief-json
```

看 `receipt.governance.decisions[]` 和 `receipt.omitted[]`。判读表：

| governance 输出                    | 含义                   | 动作                               |
| ---------------------------------- | ---------------------- | ---------------------------------- |
| `include / verified / current`     | approved，正式证据     | 无                                 |
| `compact / probationary / unknown` | qualified，缓刑证据    | 用户确认后 approve                 |
| `omitted: token-budget`            | 预算挤出，**不是失效** | 不处理；brief 预算是配置问题，另案 |
| 条目根本不在 decisions 里          | 任务原句没命中它       | 调整 task 原句重试，不走黄金集     |

## 3. 改动设计

### 3.1 `SKILL.md`

**a. 触发路由表**（第 23–33 行）加一行：

| 用户信号                      | 进入域    |
| ----------------------------- | --------- |
| 用户明确要求全局 / 跨项目记忆 | long-term |

**b. 七域渐进路由表**（第 77–85 行）加一行：

| 域        | reference                 | 何时加载                                                            |
| --------- | ------------------------- | ------------------------------------------------------------------- |
| long-term | `references/long-term.md` | 用户明确要求全局 / 跨项目记忆；approve 时机；long-term 写入后的验证 |

**c. 第 20 行保留「路由官方」不动**，在它后面补一句：「官方 `memorix-memory` 当前不含 long-term 内容（2026-11-30 实测 v1.10.5），`references/long-term.md` 是自包含兜底。」

**d. 第 37 行收尾段**：在「用标题原词做向量检索」之前加限定：「**observation 用 `search`；long-term 不走 search**（它只覆盖 observation 表），改为 `long-term list` 读回 + `context --brief-json` 看 `governance.decisions`，详见 `references/long-term.md`。两者判读不同，不要把 long-term 的 search 零命中当成检索失效进黄金集。」

**e. 全局安全门表**（第 43 行）加一行：`long-term add / approve` → 写前确认。

**f. Resource Index** 加 `references/long-term.md`。

**g. `metadata.version`** → `4.0.5`。

### 3.2 `references/memory-operations.md`

「失败分支」表加一行：

| 现象                             | 先查                     | 不要做                               |
| -------------------------------- | ------------------------ | ------------------------------------ |
| long-term 写入后 `search` 零命中 | 这是两表分离，结构上必然 | 走黄金集；改走 `long-term list` 读回 |

### 3.3 新建 `references/long-term.md`

内容 = 本文件 §1.2（两表分离）+ §1.3（生命周期）+ §1.4（已知坑）+ §2（命令合同）。写成操作手册体例，与既有 reference 风格一致（表格 + 短句，不堆长段落）。

## 4. 不做的事

- 不删「路由官方」句子（用户裁决：保留路由 + 补内容，双轨）。
- 不修 `--tags` 不落库（CLI 问题，另案）。
- 不动 `memorix-cli-global-memory-usage` 这条过时记忆（记忆库问题，接手 agent 可在 tasks 里决定是否另案 resolve）。
- 不在本变更里执行 `skills add` 同步到 6 个 agent 目标——那是用户硬通道，由用户触发。
- 不放宽 context brief 的 180 token 预算（配置修改，另案）。
