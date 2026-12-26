# agent-browser 命令手册

> 本文是 use-agent-browser 技能的参考层：可直接复制的命令配方。所有命令语法以 `agent-browser skills get core` 的当前版本输出为最终权威——本文写法经过实测核对，但 CLI 演进后以 core 内容为准（历史上就出现过 `wait --time` 写法过期、改为裸毫秒参数的先例）。

## 1. 安装与自检

```log
npm i -g agent-browser              # 或 pnpm i -g agent-browser（pnpm 全局故障时遵循 use-pnpm 技能）
agent-browser install               # 首次准备浏览器
agent-browser install --with-deps   # Linux 补齐系统依赖
agent-browser doctor                # 启动链路自检；doctor --fix 自动修复
agent-browser upgrade               # 版本漂移时升级
agent-browser skills list           # 查看当前版本全部内置技能
agent-browser skills get core       # 动手前必读；--full 附完整命令参考与模板
```

任务超出普通网页时加载专项技能：`agent-browser skills get electron|slack|dogfood`（Electron 桌面应用、Slack 工作区、探索性测试/QA）。

## 静默后台标签

使用 [普通任务命令](../SKILL.md#普通任务命令)，`browser-task.mjs` 已封装探测和后台操作。`browser-route.mjs` 仅用于单独诊断，不是必跑步骤。复用浏览器会共享站点存储，敏感数据或需要隔离时显式选择独立实例。

以下内容接在同一 `--project <root> --task <taskId> --` 后：

- `get title`、`get url`、`get text [选择器]`、`snapshot`、`snapshot -i`。后台快照为可见 DOM 文本与交互元素引用，不是完整无障碍树。重新快照后用新引用。
- `fill @e1 文本`、`click @e2`、`press ArrowDown`、`wait 500`。支持 CSS 或当前引用。仅普通文本框和单页按钮等；后台按键为 DOM 事件（Control+k、/、上下箭头、Enter、Escape），不等价于真实键盘。先核实操作不会弹窗或导航。链接、表单、文件、密码和触发系统界面的操作走隔离模式。
- `screenshot preview.png` 只取视口；空白或超时不算成功，不为补图激活标签。后台不支持 eval、切换标签、二次 open 或高级截图选项。需要其他能力时在任务允许范围内另建隔离任务。
- `close` 只关闭本任务创建且仍隐藏、无焦点、地址和归属一致的标签。进程间保存绑定，复用失败不切实例。后台页一旦检测到用户接手即保留，禁止激活、清空、强关、关闭用户 Chrome 或删除外部 profile。只断开本次调试连接。
- 脚本默认只读探测本机 9222 的 Chrome 协议，按 `background:true` 创建目标并精确绑定。不得用 `--pin-tab`、`open` 原生 CLI、`tab switch` 或 `bringToFront` 替代后台保护。禁止模拟焦点或篡改页面可见性。原生 CLI 的 `--pin-tab` 只防串页，不保证不抢焦点。

## 2. 标准工作流

普通页面从 [普通任务命令](../SKILL.md#普通任务命令) 创建任务并使用包装器。下方可能激活页面的原生 CLI 示例仅供明确允许可见的高级分流。每条命令均显式绑定本次会话。

### 普通任务工件命令

以下各行接在 `node scripts/browser-task.mjs --project <root> --task <taskId> --` 后。

| 命令                                                           | 任务目录中的位置                                       |
| -------------------------------------------------------------- | ------------------------------------------------------ |
| `screenshot preview-home.png --full`                           | `screenshots/preview-home.png`                         |
| `download @e3 report.pdf`                                      | `downloads/report.pdf`                                 |
| `record start walkthrough.webm --cursor`，取证后 `record stop` | `recordings/walkthrough.webm`，要求 PATH 中已有 FFmpeg |
| `trace start`，取证后 `trace stop dev-trace.json`              | `traces/dev-trace.json`                                |

Windows 的普通 `download` 只点指定元素一次，沿用启动时设置的任务下载目录。包装器等待完成并核对本次新增的唯一完整文件，有需要时按指定名称保存。目标已存在、下载未确认或新增多个文件时报告失败并保留现场。普通任务统一使用 `download <选择器> <文件名>`，自行指定 `wait --download` 路径属于高级分流。

每条命令运行结束后再执行下一条。截图和 trace stop 省略文件名时分别使用 `screenshot.png` 和 `trace.json`。重复采集时显式选择新文件名。关闭会话前停止录制或 trace，确认工件所在位置和实际结果；截图证据须查看。Windows 的短临时目录由任务独占，和截图、下载、录屏、trace 所在任务目录同级。Windows 预计原生 profile 路径超过 128 字符时，由包装器在独占短目录内创建并登记 `p/`。关闭成功且身份和内容复核通过后回收 `p/`。若收尾发现异常或残留，按输出保留现场并标记失败。

隔离任务使用项目内 `.use-agent-browser/<taskId>/`，包装器将 `TEMP`、`TMP`、`TMPDIR` 只应用于子进程。Linux 通过本用户专属的短链接访问项目内 `runtime/tmp/`，避免深目录耗尽 Unix 套接字路径长度。其他非 Windows 平台直接使用 `runtime/tmp/`。Windows 使用同一工件根下专属的 `.tmp-<taskId 末尾 16 位十六进制>` 短目录，缩短 Chromium 缓存路径。短目录归属写入任务内 `runtime/windows-temp.json`。Chrome 默认使用上游创建和自动回收的临时 profile。Windows 预计原生 profile 绝对路径超过 128 字符时，改用本任务短目录中新建的 `p/` 并在 `runtime/windows-profile.json` 登记身份，以缩短 Chromium 内部缓存路径。daemon IPC 元数据及浏览器安装缓存沿用上游位置。普通任务使用独立配置，用户级配置、持久 profile、登录态、CDP、扩展及共享 daemon 走 [会话与登录态分流](references/command-cookbook.md#3-会话profile-与登录态)。外接浏览器无法由 CLI 改写外部进程的临时目录，显式保存工件并记录归属。

Linux 云机每次都要用同一用户、相同任务 ID 和相同参数执行 `close`，包括打开失败、取消和超时后的收尾。仅在命令结束、会话释放且临时数据和短入口均已清空后标记成功。异常退出、发现残留或无法判断时保留记录，按 [Linux 云机收尾](references/command-cookbook.md#linux-云机收尾) 报告并审计。禁止用共享的默认会话兜底。

Windows 在 `close` 成功后复核短目录身份。如使用 `p/`，包装器核对其创建身份，检查是否有链接或保护项，只回收本次自建且通过复核的 profile，再移除空短目录。发现归属异常、保护项或其他残留时保留现场并报告路径，以失败退出。任务完成并确认会话已释放后标 `completed`，默认保留 7 天。失败或收尾无法确认时标 `failed`，用户指定保留时标 `keep`。这些状态仅登记，不执行删除。已有无标记目录维持原状。

### Linux 云机收尾

- 无桌面时每条命令在 `--` 前传 `--headless`。只使用任务所有者账户。包装器忽略不属于当前用户的 `XDG_RUNTIME_DIR`，在限制非特权用户命名空间且系统安装了受信任 Chrome 时优先选用系统 Chrome。保留沙箱。如果仍报 `No usable sandbox`，停止并报告实际浏览器版本和运行账户，不放宽主机安全策略。
- Chromium 会在临时目录下创建 `SingletonSocket`。脚本在 `/tmp` 下独占创建权限为 0700 的短目录，其中只有指向项目 `runtime/tmp` 的链接 `t`。这样即使项目路径很深，profile 仍由原生浏览器管理。不要把现有 profile、登录态或用户浏览器接进来。
- 启动后无论成功或失败都在收尾路径尝试本任务的 `close`。失败时报告 `taskId`、实际项目目录和短入口。确认所有写入结束后再标 `failed`，仍有后台任务时保持 `active`。若会话还有可能恢复，不要提前结束标记。
- 正常关闭后检查 `runtime/linux-runtime.json`、`runtime/tmp` 和本次短入口均已移除。遇到掉电或强制终止，按原账户和原任务核对进程、目录身份与链接，未核清前保留。交给 `cleanup-agent-resources` 只读审计，不扫整个 `/tmp`，不跟随陌生链接。7 天是成功任务的证据保留期，过期后仍需审核计划并授权。

高级场景如保存 HAR、PDF、性能 profile、自定义绝对输出路径、远程 provider 或复用用户的 Chrome，先按实际授权选对应原生 CLI/MCP 入口，显式指定方向、会话和任务工件绝对路径。危险的全局操作如 `close --all` 不属于任务收尾。

```log
agent-browser --session <task> open <URL>                # URL 原样使用，禁止改写
agent-browser --session <task> wait --load networkidle   # 导航后先等待
agent-browser --session <task> get title                 # 读标题确认真实加载，防 404/保护页
agent-browser --session <task> snapshot -i               # 交互快照，取 @eN 元素引用
agent-browser --session <task> click @e1                 # 或 fill @e2 "text"、select、press、scrollintoview
agent-browser --session <task> wait 1000                 # 固定等待用裸毫秒参数，不是 --time
agent-browser --session <task> screenshot <绝对工件路径>
agent-browser --session <task> eval "简单表达式"
agent-browser --session <task> close                     # 任务结束必须收口
```

要点：

- 每次导航后固定节奏「等待 → 读标题 → 再操作」，不连续盲操作。
- `snapshot -i` 输出可访问性树与 `@eN` 引用；在自动化脚本中解析引用：`grep -oP '@e\d+' snapshot.txt`。
- 元素找不到时先重新 `snapshot -i`（页面变化后旧 `@eN` 引用会失效），不要对着过期引用反复点击。

## 3. 会话、profile 与登录态

```log
agent-browser --session <name> open <URL>                          # 命名会话
agent-browser --session <name> --restore open <URL>                # 启动并恢复状态
agent-browser session id --scope worktree --prefix <app>           # 稳定的 worktree 作用域会话 ID
AGENT_BROWSER_SESSION=<name> agent-browser open <URL>              # 环境变量设定当前 shell 默认会话
agent-browser --namespace <task> open <URL>                        # 隔离 daemon socket 与恢复状态目录（或 AGENT_BROWSER_NAMESPACE）
agent-browser --profile <name> open <URL>                          # 复用用户 Chrome profile（涉及用户数据，先授权）
agent-browser profiles                                             # 列出可用 Chrome profile
```

- 并发隔离纪律：默认 `default` 会话全机共享（CLI 自带 core 技能明言），多 agent / 多会话并发必须用 `--session` 或 `--namespace` / `AGENT_BROWSER_NAMESPACE` 隔离，杜绝守护进程争用与页面互踩。
- 复用现成浏览器（0.41.0 起）：`--executable-path <path>`（或 `AGENT_BROWSER_EXECUTABLE_PATH`）指定浏览器可执行文件；`--auto-connect` 接管已运行 Chrome；`--profile <name|path>` 复用登录态或持久化自定义 profile。MCP 形态下 `--executable-path`、`--allowed-domains`、`--args`、`--config` 等全局旗标必须在 MCP server 的环境变量或 config 中设置，工具 `extraArgs` 会拒绝。
- Chrome 连接器模式（连接用户本机 Chrome）：需要 Chrome 扩展 + Native Messaging 就绪；Chrome 未运行时返回 "Browser is not available"——等待用户打开 Chrome 或明确授权，不得擅自拉起用户浏览器。
- 无头/自动化环境与会话：本机接管的实例必须登记端口、profile 目录、PID 与关闭策略（见案例集 `cases-process-governance.md`）。

### MCP 形态的工具集选择

MCP 挂载形态（`agent-browser mcp`）按场景裁剪工具集，避免全量工具挤占上下文：

```log
agent-browser mcp --tools core,network,state,tabs   # 日常推荐：导航/快照/交互 + 网络 + 状态 + 多 tab
agent-browser mcp --tools all                       # 全量：含 debug / react / mobile 等专项
agent-browser mcp --tools core                      # 轻量：仅导航/快照/交互/截图
```

- 纯页面验收选日常推荐档；需要拦截/HAR/cookies/storage 持久化时补 network/state；调试 React 应用才考虑全量。
- 具体工具集清单以 `agent-browser mcp --help` 与 `skills get core` 当前输出为准。

## 4. Windows 接管与降级配方

```log
# 配方 A（首选）：接管本机 Chrome —— 可证明浏览器来源、可见窗口验收
"C:\Program Files\Google\Chrome\Application\chrome.exe" --user-data-dir=<临时目录> --remote-debugging-port=9222
agent-browser --cdp 9222 open <URL>

# 配方 B：headless 降级 —— 自动启动反复失败时
chrome --headless=new --remote-debugging-port=9222
agent-browser connect 9222

# 配方 C：追加启动参数 —— 自动启动 exit code 3 / 无 DevToolsActivePort 时
agent-browser --args "--no-sandbox" open <URL>

# 配方 D：复用现成浏览器 —— 不依赖自带下载 Chrome / 接管已运行 Chrome（0.41.0 起）
agent-browser --executable-path "C:\Program Files\Google\Chrome\Application\chrome.exe" open <URL>
agent-browser --auto-connect snapshot
```

- 动画密集页面（GSAP / Three.js / ECharts 循环动画）禁止使用配方 B：JS 驱动动画在无头模式以最高帧率运行，会打满 CPU。
- Chrome 安装路径因机器而异，以 `agent-browser doctor` 输出为准。
- 版本纪律：任务前 `agent-browser --version` 核查不低于 0.41.0（旧版本处于上游「守护进程静默挂起」行为段）；升级后读 `~/.agent-browser/{session}.version` sidecar 确认旧 daemon 是否仍在服役，先 `doctor` 再开新会话。
- MCP 工具族全线 30s 超时的传输层故障分流（只读取证 → CLI 探活 → CDP 兜底）见 `transport-failure-triage.md`。

## 5. 等待配方

| 场景          | 命令                                                                                                          |
| :------------ | :------------------------------------------------------------------------------------------------------------ |
| 普通导航      | `wait --load networkidle`                                                                                     |
| 明确元素出现  | `wait_for_selector`                                                                                           |
| 固定间隔      | `wait 1000`（裸毫秒）                                                                                         |
| 动画/大屏稳定 | 先 `set viewport 1920 1080`，等 loading 消失与入场动画自然完成（首屏 8s 量级），再用 `eval` 轮询 DOM 数值序列 |

动画页轮询模板（`eval` 取数值序列，连续两次一致视为稳定；示例节奏：每 0.3s 采样一次、最多 40 次 ≈ 12s）：

```log
agent-browser eval "Array.from(document.querySelectorAll('.count-card .value')).map(el => el.textContent.trim()).join(',')"
```

SSR 水合判定模板：

```log
agent-browser eval "!!document.querySelector('#__nuxt').__vue_app__"     # true = 已水合
agent-browser eval "import(entrySrc + '?v=diag').catch(e => String(e))"  # 动态重执行 entry 抓真实模块错误
```

## 6. 调试配方

```log
agent-browser network requests        # 请求列表（按实际命令名以 skills get core 为准）
agent-browser console                 # console 输出
agent-browser errors --clear          # 清空后复验页面错误
agent-browser get count img           # 细粒度 DOM 统计
agent-browser get attr @e1 href       # 取元素属性
agent-browser get url                 # 当前 URL
```

- console 捕获不可靠或需要导入链定位时：playwright-core `connectOverCDP` 直连，监听 `Network.requestWillBeSent` 取 `params.initiator.url` 定位真实导入方——只定位到「哪个包崩了」不够，必须定位「谁导入了它」，否则会修错依赖。
- 接口验证记录 method、URL、status、关键响应字段；只捕获本轮触发的请求。
- 交互模拟纪律：先用 `snapshot -i` 确认按钮/表单/入口真实存在，再通过页面已有入口触发（click / fill / press）；不绕过 UI 直接改内部变量冒充用户行为——那证明的是脚本，不是页面。

### 受控验收：network route mock

对 AI 对话等不可预测的外部流式接口，用 network route 把真实请求替换为固定、可结束的流式响应（如 AI SDK 的 data-stream 格式），实现不依赖真实后端、可重复的纯前端受控验收：

```log
agent-browser network route <pattern> <固定可结束的响应>   # 具体语法以 skills get core 当前版本为准
```

- mock 响应必须带终止帧，否则页面永远处于流式状态，无法验收「完成」态。
- 受控 mock 只覆盖 UI 渲染与交互闭环；「真实后端/真实模型响应」的结论必须另做真实链路验收，两类证据分开记录，不得互相替代。

## 7. 无障碍验收三件套：axe + 语义树 + 真实键盘

agent-browser 已内置 axe-core 审计，标准无障碍验收不需要另写扫描脚本；但 axe 不能证明键盘顺序、焦点回收或视觉焦点是否可见，必须组合三类证据：

1. **规则扫描**：在稳定页面执行 `a11y --json --tags wcag2a,wcag2aa`（必要时追加 `--selector` 只看目标子树），登记 `violations` 与 `incomplete`；`incomplete` 必须人工解释，不能直接当通过。
2. **语义树**：重新执行 `snapshot -i`，核对 `role=search/listbox/option/status/alert/separator` 与 `aria-label`、`aria-expanded`、`aria-selected`、`aria-pressed`、`aria-busy` 是否出现在预期节点上。
3. **真实键盘**：使用 `focus` 与 `press Tab/Enter/Space/ArrowUp/ArrowDown/Escape` 走完用户路径；不要用 `dispatchEvent` 冒充键盘操作。用短 `eval` 只读取 `document.activeElement`、`aria-*` 与 Portal 节点数量，记录焦点顺序与关闭后的回收目标。

```log
agent-browser --session <name> a11y --json --tags wcag2a,wcag2aa
agent-browser --session <name> snapshot -i
agent-browser --session <name> focus "input[aria-label='<搜索框>']"
agent-browser --session <name> press Tab
agent-browser --session <name> press Space
agent-browser --session <name> press ArrowDown
agent-browser --session <name> press Escape
agent-browser --session <name> console --clear
```

- 页面专属断言只在通用 axe / 语义树不足时添加；优先用一次性 `eval -b` 读取，不把临时脚本提交到仓库。
- axe 报告第三方或站点基线问题时，记录选择器、是否影响目标子树与处置结论，不能用「全站已有警告」掩盖新增问题。

## 8. 常见命令速查

| 命令                                    | 用途                                               |
| :-------------------------------------- | :------------------------------------------------- |
| `open <URL>`                            | 打开页面（URL 原样）                               |
| `snapshot -i`                           | 可访问性快照 + @eN 引用                            |
| `click / fill / select / press @eN`     | 元素交互                                           |
| `scrollintoview @eN`                    | 元素滚入视口（截图前必做）                         |
| `set viewport <w> <h>`                  | 设置视口（带空格，不是 set-viewport）              |
| `screenshot [name]`                     | 截图（普通任务写 `screenshots/`）                  |
| `wait --load networkidle` / `wait 1000` | 条件等待 / 固定等待                                |
| `get title / url / count / attr`        | 细粒度读取探针                                     |
| `eval "expr"`                           | 页面内脚本（复杂脚本走 stdin/base64 入口）         |
| `--session <name> --restore`            | 命名会话与状态恢复                                 |
| `--namespace <name>`                    | 隔离 daemon socket 与恢复状态目录（并发必备）      |
| `--executable-path` / `--auto-connect`  | 指定浏览器可执行文件 / 接管已运行 Chrome（0.41.0） |
| `--cdp <port>` / `connect <port>`       | CDP 接管 / 连接已有浏览器                          |
| `doctor` / `upgrade` / `close`          | 诊断 / 升级 / 收口                                 |
