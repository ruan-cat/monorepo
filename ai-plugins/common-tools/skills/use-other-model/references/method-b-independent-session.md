# 方案 B：启动独立 Claude Code 会话

## 核心架构

下面这张图保留的是 **方案 B 的职责分层**，不是旧参数模板本身。

```plain
┌─────────────────────────────────────────────────────────────┐
│ 主会话 (当前会话)                                            │
│                                                              │
│  1. 分析任务需求                                             │
│  2. 写任务封包 / 验收标准                                    │
│  3. 生成启动模板与系统提示                                   │
│  4. 启动独立 Claude Code 会话                                │
│  5. 读取结果并重新验证                                       │
│                                                              │
└──────────────────────┬───────────────────────────────────────┘
                       │
                       │ 独立执行链路
                       ↓
┌─────────────────────────────────────────────────────────────┐
│ 子会话 (独立 Claude Code 进程)                              │
│                                                              │
│  1. 读取任务封包                                             │
│  2. 读取目标文件                                             │
│  3. 修改文件 / 执行命令                                      │
│  4. 运行验证                                                 │
│  5. 前端任务执行浏览器验收                                   │
│  6. 写 execution log 并退出                                  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## 定位

方案 B 不是“再开一个聊天窗口”，而是启动一个 **无人值守的独立编码代理**。

这个子会话必须具备以下责任：

1. 自己先读任务封包
2. 自己读目标文件
3. 自己修改文件
4. 自己运行验证命令
5. 前端任务自己做浏览器检查
6. 自己写 execution log
7. 完成后退出

如果主代理无法把任务压缩成这样的执行契约，就不要使用方案 B。

### 与模型分层的关系

方案 B 是“如何启动独立会话”的执行路径，不代表必须使用最强模型。默认把它当作**执行型子代理**：使用弱/中模型处理明确 diff、批量操作和可复现验证，并通过任务封包限制范围。

- 复杂认证、代理、运行时根因仍由主代理负责；必要时只委托强模型做独立证据采集和假设挑战。
- 敏感信息、方案 pros/cons 和最终 diff 复核应在工作树冻结后交给独立强审计角色，不能由执行会话自审。
- 无论子会话模型强弱，主代理都必须重新查看 diff、原始输出和验证结果后才能验收。

## 已核实的 CLI 参数

本节基于 **2026-11-28** 在本机运行的 `claude --help` 与 `claude -p --help` 核实，当前版本 **2.1.326 (Claude Code)**。

当前可用的关键参数包括：

- `-p, --print`
- `--permission-mode <mode>`
- `--tools <tools...>`
- `--output-format <format>`
- `--append-system-prompt <prompt>`
- `--setting-sources <sources>`（有效值 `user`、`project`、`local`；PowerShell 禁止传空字符串）
- `--bare`
- `--strict-mcp-config`
- `--disallowedTools <tools...>`

这意味着新的标准模板应优先使用：

- `claude -p`
- `--permission-mode bypassPermissions`
- `--tools default`
- `--output-format json`

而不是继续把 `--dangerously-skip-permissions` 当作默认起点。

## 关键技术点

### 1. 仍然需要绕过嵌套会话检查

方案 B 依旧依赖清掉嵌套会话标记。用当前 shell 的写法：

```powershell
Remove-Item Env:CLAUDECODE -ErrorAction SilentlyContinue
```

```bash
unset CLAUDECODE
```

这一步没有变，变化的是后续默认启动参数已经从旧的 `--dangerously-skip-permissions` 收敛到了 `--permission-mode bypassPermissions`。

### 2. 仍然是“主会话编排，子会话执行”

主会话负责：

- 拆解任务
- 写任务封包
- 生成启动模板
- 读取结果并复核

子会话负责：

- 实际读文件
- 改文件
- 跑命令
- 做验证

### 3. 文件仍然是通信媒介

虽然现在新增了任务封包和浏览器验收模板，但设计模式仍然是文件通信：

```plain
主会话编写:
  ├─ context-packet.md         # 任务封包
  ├─ unattended-system-prompt.txt
  └─ [可选] browser-verification.md

子会话读取和写入:
  ├─ context-packet.md
  ├─ execution-log.md
  └─ result.json
```

保留这层图例说明的目的，就是让使用者快速看懂“谁负责什么、通过什么交接”。

## 方案 B 的默认契约

### 1. 默认启动模式

- 三条同时成立时，第一个进程改走 `SKILL.md` 的「交互式 Claude 队伍」：可见交互式 `claude`，无 `-p`，无 `-WindowStyle Hidden`，喜鹊旗舰档。下面的非交互条款只在任一条件不成立时使用。
- 任一条件不成立时，使用 **非交互** 的 `claude -p`
- 让子会话收到完整任务后一次性执行
- 输出写入 JSON 结果文件和 execution log

### 2. 默认权限模式

- 使用 `--permission-mode bypassPermissions`
- 因为方案 B 的本质就是无人值守执行
- 仅在高风险场景下才主动降权

### 3. 默认工具集

- 使用 `--tools default`
- 不要再把工具能力留给子会话临场猜测

### 4. 默认输出格式

- 使用 `--output-format json`
- 这样主代理更容易读取执行结果和状态

### 5. 默认系统提示

- 通过 `--append-system-prompt` 注入硬约束。Windows 和 Bash 启动模板都必须带这个参数，不能只写在用户提示里。
- 系统提示固定为：读完任务包后，立刻执行其中的命令，并把结果写入指定文件。做完就退出。不要停下来等下一步指示。
- 用户提示的第一句写要做的事，例如「执行任务包中的命令」。第一句不要写成「不要读某某文件」。上次这样写，模型就拒绝读任何文件，任务没有开始。

### 6. 默认渠道与启动套选择

- 用户当次没有另点渠道时，方案 B（Claude Code 走喜鹊）就是本技能的默认路径，不自动改走 MCP、OpenCode 或 Cursor Task。
- 需要仓库里的 `CLAUDE.md` / `AGENTS.md` 项目说明时，用通用套（plain `claude -p`，不带 `--bare`）。
- 只有任务包明确写了「批量小任务」或「瘦启动」时，才用批量瘦启动套（带 `--bare --strict-mcp-config --disallowedTools WebSearch`）。不要把 `--bare` 设成所有方案 B 的默认。

## 必备输入

启动前主代理至少要准备：

0. **Magpie key（按执行环境获取）**
   - 本机已授权任务先读取 `MAGPIE_KEY`，Windows 未继承时再取当前用户同名环境变量。缺失才询问配置位置。详见 [启动模板](claude-code-launch-templates.md#密钥与环境变量)。
   - 首个进程启动前确认凭据可用，同批后续子进程复用。不回显或落盘。云上每次执行仍需重新索取，不复用本机或上次凭据。
   - 云上 `dshsvc` 用 QQ 私聊交互：出站 `dsh-admin-dm` 私聊管理员发问并记秒级时间戳，入站 `dsh-admin-key-read` 只取 `is_group=0 / session_id=管理员 / private_direction=0（收到的）/ timestamp>发问时刻` 的最新一条（按 `sequence`），`private_direction=1` 是发出的问句不能当回复，有限轮询、超时即停；用户没回复就停止，不读 `/etc/dsh-magpie.env`、不读现成 key。
   - 读回的 key 只写当次进程环境变量，不落盘、不回显完整值。细节见 use-vps 技能的 dsh-admin-key-read 模板与主代理任务包冻结合同。

1. **Provider 配置**
   - 见 `environment-variables.md`

2. **任务封包**
   - 见 `context-packet-template.md`

3. **启动模板**
   - 见 `claude-code-launch-templates.md`

4. **前端浏览器验收模板**
   - 如果任务涉及 UI、页面、组件、样式、交互
   - 见 `frontend-browser-verification-template.md`

5. **失败分流预案**
   - 见 `failure-routing.md`

## 标准工作流

### Step 1: 先判断任务级别和预算

- 简单任务：5 分钟以内
- 中等任务：10-20 分钟
- 复杂任务：20-45 分钟

如果任务超过 45 分钟仍无法拆分，不要直接硬上。

### Step 2: 写任务封包

写入项目前先按 [委托证据生命周期](artifact-lifecycle.md) 取得本次任务目录，模板使用返回的 `dir`。
主代理必须先写完整的任务封包文件。

封包内至少要写：

1. Working directory
2. Branch
3. Read first
4. Allowed edits
5. Do not do
6. Verification commands
7. Browser verification target
8. Required output log
9. Completion rule

### Step 3: 前端任务补浏览器验收要求

如果任务涉及页面或 UI，必须再补一份浏览器验收模板：

- URL
- 首屏加载标准
- 视觉对比目标
- 核心交互步骤
- 失败时如何记录

浏览器不可用时也必须写明原因。

### Step 4: 生成无人值守系统提示

系统提示至少要覆盖：

- 你是 unattended coding agent
- 不要反问，除非任务封包本身冲突
- 先读文件，再改代码，再跑命令，再验证
- 前端任务必须做浏览器检查
- 完成后立即退出

### Step 5: 使用标准启动模板

三条同时成立时不要套下面的 `-p` 骨架，改走 `SKILL.md` 的「交互式 Claude 队伍」。下面的骨架只用于 `claude -p`。直接使用 `claude-code-launch-templates.md` 里和当前 shell 对应的那一套。PowerShell 读 PowerShell 段，bash 读 Bash 段。不要因为某一段写在前面就拿去另一边执行。

PowerShell 骨架：

```powershell
$claudeArgs = @(
  "-p",
  "--permission-mode", "bypassPermissions",
  "--tools", "default",
  "--output-format", "json",
  "--append-system-prompt", "<硬约束系统提示>",
  "<主提示>"
)
& claude @claudeArgs
```

Windows 后台启动不要执行上面的 `& claude`。执行 `claude-code-launch-templates.md` 里带 `-WindowStyle Hidden` 的 `Start-Process`。不带 `Hidden` 时，每个进程一扇空黑窗。

bash 骨架：

```bash
claude -p \
  --permission-mode bypassPermissions \
  --tools default \
  --output-format json \
  --append-system-prompt "<硬约束系统提示>" \
  "<主提示>"
```

### Step 6: 读取结果和 execution log

主代理至少需要读取：

- JSON 结果
- execution log
- 如果命令失败，还要读 stdout/stderr

### Step 7: 主代理重新验证

这一步不能省。

主代理必须重新：

1. 查看 `git diff`
2. 运行关键验证命令
3. 前端任务确认浏览器结果

只有这一步完成后，才能说任务完成。

## 浏览器验收规则

前端任务默认最少包含：

1. 打开本地 URL
2. 观察首屏是否加载
3. 检查是否有明显布局错误
4. 执行至少一个核心交互
5. 把观察结果写入 execution log

如果子会话跳过了这一步，主代理要把它视为 **验收不完整**，而不是“基本完成”。

## 超时与预算

建议主代理按阶段设置超时：

| 阶段       | 建议时长 |
| ---------- | -------- |
| 启动会话   | 2 分钟   |
| 编码执行   | 30 分钟  |
| 构建/测试  | 5 分钟   |
| 浏览器验收 | 5 分钟   |

复杂任务的 orchestrator 超时建议至少 15 分钟，通常按 30 分钟起配。

## 回退策略

### 启动失败

- 跑 `claude --help`
- 核实参数是否可用
- 核实 provider 环境变量
- 必要时退回兼容模式

### 执行失败

- 看 JSON 结果
- 看 execution log
- 看 stdout/stderr

### 浏览器验收失败

- 先记录具体视觉或交互问题
- 再决定继续委托，还是主代理直接接管

### 中文 403「此 API Key 已过期」

- 出现中文 403「此 API Key 已过期」时，先核对是不是用户设置里的 `env` 盖住了 base URL。
- 不换模型，也不要重试同一条不带 `--setting-sources local` 的命令。
- 喜鹊自己的鉴权失败是英文 401，不是这句中文 403。

### 连续两轮失败

- 停止使用外部模型
- 主代理直接接管

详细流程见 `failure-routing.md`。

## 何时不该使用方案 B

1. 任务目标仍然模糊
2. 无法明确允许修改范围
3. 无法定义验证命令
4. 前端任务却没有浏览器环境和替代证据
5. 主代理没有时间重新复核

这些情况都说明当前更适合直接执行，而不是委托。
