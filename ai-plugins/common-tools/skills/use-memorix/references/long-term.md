# long-term

用户明确要求全局或跨项目记忆时读本文件。用户只想决定记忆适用于当前项目还是所有项目。项目记忆走 [项目写入路径](memory-operations.md#写入路径)。范围已明确就不再问，范围确实不明时只澄清项目或全局。

全局保存只需一次经授权的写入。`user + portable` 决定跨项目适用范围，`qualified` 已能正常使用。证据等级由系统管理，让用户再选强弱会把一次保存变成额外的审核。不要自动晋升，不主动询问、弹框、提示或推荐 `approve`，包括在写前确认、写后回执和排障时。

## 两表分离

`search` 只覆盖 observation 表。命中 id 是整数。

long-term 在另一张表。id 是 UUID。用 `list --all --json` 读回，无 search 子命令。

不要把 long-term 的 search 零命中当成检索失效进黄金集。

| 要验证什么         | 命令                                                                      | 看什么                         |
| :----------------- | :------------------------------------------------------------------------ | :----------------------------- |
| observation 命中   | `memorix search --cwd <git根> --query ... --json`                         | 整数 id，`documentType`        |
| long-term 是否写入 | `memorix memory long-term list --all --json --cwd <git根>`                | `memories[].memory`            |
| brief 是否带出     | `memorix context --cwd <git根> "<任务原句>" --refresh never --brief-json` | `receipt.governance.decisions` |

## 保存与验证

1. 按入口核对当前 Git 根和项目绑定，执行 `memorix identity status` 确认身份。展示全局目标、标题、正文摘要和适用范围，确认载荷后才执行下方 `add`。未绑定身份时停止，不自行加入身份或改存项目记忆。
2. 用返回的 UUID 在 `list --all --json` 中定位同一条，核对内容、`scope=user`、`portability=portable` 和 `state=qualified`。读不到、字段不符或状态异常时如实报告，停止写入，不重复添加或改状态。
3. 用任务原句检查 brief 中同一条记录。正常命中后简短报告「已保存为全局记忆，跨项目可用」，到此结束。缺少证据时区分写入结果与本次 brief 是否带出。

| brief 输出                                 | 判读与收尾                                                   |
| :----------------------------------------- | :----------------------------------------------------------- |
| `compact / probationary / unknown`         | `qualified` 正常命中，验证完成                               |
| `include / verified / current`             | 已有 `approved` 记录命中，保持原状                           |
| `omitted: token-budget`                    | 已读回，因预算本次未带出，记录原因后结束                     |
| 同一条记录未出现在 decisions 或 omitted 中 | 调整任务措辞只读复查，仍未命中就报告未验证到召回，不走黄金集 |

## 命令合同

### 写入

```bash
memorix memory long-term add \
  --cwd "<当前工作区绝对路径>" --json \
  --kind semantic \
  --scope user \
  --portability portable \
  --title "<标题>" \
  --text "<正文>"
```

偏好、事实用 `--kind semantic`，操作流程用 `--kind procedural`。可按已确认的载荷追加 `--tags "a,b,c"` 或 `--applicability "<适用范围>"`。`--json` 返回的 `memory.id` 用于读回。

### 读回

```bash
memorix memory long-term list --all --json --cwd "<当前工作区绝对路径>"
```

2026-11-30 v1.10.5 实测。顶层是 `{ project, memories: [ { memory, evidence } ] }`。字段名是 `state`，不是 `status`。

`state` 取值：`candidate` / `qualified` / `approved` / `superseded` / `archived`。

### brief

```bash
memorix context --cwd <git根> "<任务原句>" --refresh never --brief-json
```

2026-11-30 v1.10.5 实测。看 `receipt.governance.decisions[]` 里 `kind == "durable-memory"` 的条目，以及 `receipt.omitted[]` 里同一类的原因。

### 仅用户本人明确要求晋升

只有用户本人主动明确要求将指定全局记忆晋升为 `approved` 时进入。确认保存、强调重要、要求长期记住或询问状态含义都不授权晋升。先读回目标，再按全局安全门单独确认 UUID 和理由。执行后读回同一 UUID 核对 `state=approved`。

```bash
memorix memory long-term approve --cwd "<当前工作区绝对路径>" --id <uuid> --reason "<理由>" --json
```

## 已知坑

只记录，不在本技能里修 CLI。

| 坑                                                             | 事实                                                                |
| :------------------------------------------------------------- | :------------------------------------------------------------------ |
| `--tags` 不落库                                                | `long-term add --tags` 静默不写入，回显 `tags: []`，无报错          |
| `--scope user` 需 identity                                     | 先 `memorix identity status`；新机器要先 `identity join`            |
| 顶层无 `long-term` 子命令                                      | 真实路径是 `memory long-term`。旧口径「顶层 `long-term add`」已过时 |
| Windows 下 Python `-I` spawn 不到 `.cmd` 垫片须 shell 落盘再读 | `subprocess` 直接叫 `memorix` 会 `FileNotFoundError`                |
| Git Bash 内联多行 `python -c` 被吞                             | 写成 `.py` 文件再跑                                                 |
