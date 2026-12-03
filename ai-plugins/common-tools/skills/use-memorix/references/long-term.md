# long-term

用户明确要求全局或跨项目记忆时读本文件。官方 `memorix-memory` 不含这些步骤。下面每条命令都是 2026-11-30 v1.10.5 实测。

## 两表分离

`search` 只覆盖 observation 表。命中 id 是整数。

long-term 在另一张表。id 是 uuid。只能 `list --all --json` 读回。无 search 子命令。

不要把 long-term 的 search 零命中当成检索失效进黄金集。

| 要验证什么         | 命令                                                                      | 看什么                         |
| :----------------- | :------------------------------------------------------------------------ | :----------------------------- |
| observation 命中   | `memorix search --cwd <git根> --query ... --json`                         | 整数 id，`documentType`        |
| long-term 是否写入 | `memorix memory long-term list --all --json`                              | `memories[].memory`            |
| brief 是否带出     | `memorix context --cwd <git根> "<任务原句>" --refresh never --brief-json` | `receipt.governance.decisions` |

## 生命周期

`add` 后自动进入 `qualified`。`createdAt` 与 `qualifiedAt` 几乎同时。此时已可跨项目。brief 里是 probationary / freshness unknown。

显式 `approve` 之后才是 `approved`。brief 里是 include / verified / current。

| 阶段      | `state`     | brief 判读                         | 动作               |
| :-------- | :---------- | :--------------------------------- | :----------------- |
| `add`     | `qualified` | `compact / probationary / unknown` | 用户确认后 approve |
| `approve` | `approved`  | `include / verified / current`     | 无                 |

`omitted: token-budget` 是预算挤出不是失效，approve 后仍可能被挤出，不处理。

| governance 输出                    | 含义                | 动作                               |
| :--------------------------------- | :------------------ | :--------------------------------- |
| `include / verified / current`     | approved，正式证据  | 无                                 |
| `compact / probationary / unknown` | qualified，缓刑证据 | 用户确认后 approve                 |
| `omitted: token-budget`            | 预算挤出，不是失效  | 不处理；brief 预算是配置问题，另案 |
| 条目根本不在 decisions 里          | 任务原句没命中它    | 调整 task 原句重试，不走黄金集     |

## 命令合同

### 写入

```bash
memorix memory long-term add \
  --kind semantic|procedural \
  --scope user \
  --portability portable \
  --title "<标题>" \
  --text "<正文>" \
  [--tags "a,b,c"] \
  [--applicability "<适用范围>"]
```

2026-11-30 v1.10.5 实测。`--kind` 取 `semantic` 或 `procedural`。`--scope user` 加 `--portability portable` 才跨项目。加 `--json` 可拿完整对象。

写入前先跑 `memorix identity status`。`--scope user` 需 identity。

### 读回

```bash
memorix memory long-term list --all --json
```

2026-11-30 v1.10.5 实测。顶层是 `{ project, memories: [ { memory, evidence } ] }`。字段名是 `state`，不是 `status`。

`state` 取值：`candidate` / `qualified` / `approved` / `superseded` / `archived`。

### 晋升

```bash
memorix memory long-term approve --id <uuid> --reason "<理由>" --json
```

2026-11-30 v1.10.5 实测。这是写操作，走全局安全门，写前确认。

### brief

```bash
memorix context --cwd <git根> "<任务原句>" --refresh never --brief-json
```

2026-11-30 v1.10.5 实测。看 `receipt.governance.decisions[]` 里 `kind == "durable-memory"` 的条目，以及 `receipt.omitted[]` 里同一类的原因。

## 已知坑

只记录，不在本技能里修 CLI。

| 坑                                                             | 事实                                                                |
| :------------------------------------------------------------- | :------------------------------------------------------------------ |
| `--tags` 不落库                                                | `long-term add --tags` 静默不写入，回显 `tags: []`，无报错          |
| `--scope user` 需 identity                                     | 先 `memorix identity status`；新机器要先 `identity join`            |
| 顶层无 `long-term` 子命令                                      | 真实路径是 `memory long-term`。旧口径「顶层 `long-term add`」已过时 |
| Windows 下 Python `-I` spawn 不到 `.cmd` 垫片须 shell 落盘再读 | `subprocess` 直接叫 `memorix` 会 `FileNotFoundError`                |
| Git Bash 内联多行 `python -c` 被吞                             | 写成 `.py` 文件再跑                                                 |
