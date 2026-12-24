# long-term

用户要沿用个人习惯、查跨项目规则或明确保存全局记忆时读本文件。用户只想决定记忆适用于当前项目还是所有项目。项目记忆走 [项目写入路径](memory-operations.md#写入路径)。范围已明确就不再问，范围确实不明时只澄清项目或全局。

全局保存只需一次经授权的写入。`user + portable` 决定跨项目适用范围，`qualified` 已能正常使用。证据等级由系统管理，让用户再选强弱会把一次保存变成额外的审核。不要自动晋升，不主动询问、弹框、提示或推荐 `approve`，包括在写前确认、写后回执和排障时。

## 跨项目偏好读取

用户说“照我平常的方式做”也可以触发只读核对。以当前项目和当前用户为准，不需要先知道保存偏好的仓库。

1. 核对 Git 根和身份。已有同根、同任务的 context 回执就复用，否则运行下方第一条命令。核对退出码、`task`、`brief` 和 `receipt`，原句保留限制条件。
2. 在 2.5.0 的 `receipt.selected` 中取相关的 `durable:<uuid>`，逐条原样传给第二条命令。简报可能截断，先读正文、适用条件和来源证据，再决定能否采用。多个偏好分别核对，不用相似条目填补缺项。
3. 核对用户、项目范围、可见性、有效状态、撤回和来源。条件不符、已被替代、权限不足或来源失效就不采用，不绕过限制换身份查。当前明确要求优先。只向用户概括已核实的规则及例外，缺项单列。

```bash
memorix context --cwd "<当前 Git 根>" "<任务原句>" --refresh never --brief-json
memorix memory long-term show --cwd "<当前 Git 根>" --id "durable:<uuid>" --json
```

未选中时先看下文的 decisions 和 omitted。若有冷启动或超时迹象，等首个进程退出后，同根同句串行复查一次，分开记录首查和复查。仍空只能说明本次未带出。核查已知记录可用下文 list 定位，列表可见不代表当前任务获准采用。旧版若明确拒绝前缀，先核对版本和帮助，2.4.0 的 show 用同一引用的裸 UUID。没有引用不要编造 ID。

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
3. 用任务原句检查 brief 中同一条记录，按上文展开并核实。正常命中后简短报告「已保存为全局记忆，当前项目已读回」，到此结束。只有在另一独立项目也实际读回，才报告跨项目验证通过。缺少证据时区分写入结果与本次 brief 是否带出。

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
