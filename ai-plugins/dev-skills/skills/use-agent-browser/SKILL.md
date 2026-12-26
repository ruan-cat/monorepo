---
name: use-agent-browser
description: >-
  规范化使用 agent-browser（AI 浏览器自动化 CLI/MCP）完成页面打开、元素交互、截图取证与 Web 调试：
  安装与 doctor 诊断、open/snapshot/@ref 工作流、等待与视口策略、Windows 启动失败降级链
  （--no-sandbox、CDP 接管、headless 连接）、MCP 传输层故障三岔口分流（只读取证 → CLI 探活 → CDP 兜底）、
  四层超时模型、并发会话与 namespace 隔离、浏览器复用与版本核查、截图证据规范与进程收口、
  默认静默探测本机 Chrome 9222，后台复用或自动无头启动，显式可见时保留展示、仿人指针 --input-mode human、highlight 元素高亮、
  tab 聚合（--pin-tab 单窗口多 tab / session=窗口）、Linux 容器内的剪贴板验收（Xvfb）与沙箱/headed 判定。
  当需要打开网页、浏览器自我验收、视觉验证、E2E 冒烟、前端页面调试、登录态操作、
  想让 agent 的浏览器「可见、光标会动、元素高亮、标签聚合」，
  或用户提到 agent-browser、agent browser、浏览器自动化、snapshot 截图取证、可视化有头浏览器，
  或遇到 MCP 浏览器工具全线超时、agent-browser 连接失败时使用。
  Use when driving the agent-browser CLI/MCP for browser acceptance, visual verification,
  silent background Chrome reuse, isolated headless fallback, opt-in visible sessions, human-like pointer movement, tab aggregation,
  web debugging, Windows startup-failure fallbacks, or MCP transport-failure triage.
  Also use on Linux containers for clipboard verification (Xvfb), --no-sandbox config, and headed/DISPLAY checks.
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "1.10.0"
---

# use-agent-browser

## 概述与边界

- agent-browser 是基于 Chrome/CDP 的浏览器自动化 CLI（同名 MCP 形态为 `agent_browser_*` 工具族），通过可访问性快照与 `@eN` 元素引用驱动页面操作。
- 本技能规定执行纪律、失败分流与证据规范；命令细节以 CLI 自带内容为最终权威，动手前先运行 `agent-browser skills get core`（内容随安装版本下发，永不过期）。
- 工具优先级：agent-browser 为浏览器验收一等工具；确实不可用时才降级到 Chrome DevTools 类 MCP，并在记录中保留失败路径。
- 边界：不承担残留进程的批量清理（遵循 `cleanup-agent-resources` 技能，如已安装）；不承担视觉回归测试框架建设（无头像素对比方案在动画密集页面上已证伪）。

## 什么时候用，怎么说

- 「打开我给的本地预览地址，只确认首页标题和主要按钮，别点。」用隔离会话读取标题和快照，返回页面实际显示的内容。
- 「打开本地预览，看看移动端主标题有没有被裁掉，给我一张截图。」按指定视口取证并查看截图，报告可见结果和截图位置。
- 「打开本地帮助页，点进常见问题，确认目标章节能显示。」用最新快照定位链接，导航后核对标题和目标章节，报告实际落点。
- 「只告诉我 MCP 全超时先查什么，暂时别跑命令。」说明 [传输层故障三岔口](references/transport-failure-triage.md) 的第一步和判断依据。若目标是建设长期截图基线或像素回归，按项目既有测试框架处理。

## 默认静默，先选浏览器

桌面测试先运行 `agent-browser skills get core` 和 `agent-browser --version`，再从技能根运行 `node scripts/browser-route.mjs`。默认只读探测本机 9222，用户指定其他调试端口时把端口作为唯一参数。不要扫描其他端口或自动连接日常浏览器。只问用法时不探测。

- `background-cdp`：优先复用用户专门打开的测试 Chrome。按 [后台标签流程](references/command-cookbook.md#静默后台标签) 创建本任务后台页并绑定唯一 target。不要切换标签、操作前台或使用系统鼠标、键盘、剪贴板。退出时不关闭用户 Chrome。
- `headless`：没有可用测试 Chrome，直接走下方独立无头流程，无需用户开浏览器。若明确限定只能复用现有浏览器或依赖既有登录态，缺失时报告阻塞，不换实例。Linux 云机默认隔离无头。
- 端口响应不能证明归属。无法确认是专用实例、需要隔离或后台无法安全完成时，仅在任务允许时改用独立无头。依赖可见窗口的动画或登录任务不能静默完成时停止说明，不中途弹窗。只有明确要求展示才用 `--headed`。

## 普通页面的最短执行路径

以下隔离入口用于单页面读取、视觉取证和用户指定的普通页面导航。开工前读完下方「不可跳过纪律」。完整产品验收再按 [验收纪律](references/acceptance-discipline.md) 跑能力探针和矩阵。

1. 确认用户给定的原始 URL、需要观察的内容以及是否准许交互。只问用法时直接回答。只读时按需打开页面、读取快照或截图。遇到意外跳转、登录墙或与请求无关的外部页面，记录实际 URL 和可见状态后结束本次检查。
2. 按纪律核对 `agent-browser skills get core`、版本和适用的自检要求。本地服务先对目标地址做 5 秒探活，失败时保留结果并报告阻塞。从技能根用 `artifact-marker.mjs create` 创建任务，再用 `browser-task.mjs` 执行本次所有普通浏览器命令。包装器自动绑定独立会话，默认无头。首次导航提示 background-cdp 时按上文分流，不要反复 open。
3. 通过包装器执行 `open`、等待、`get title` 和 `snapshot -i`。遇到 HMR 页面挂起，按同节的 dev server 探针确认页面状态。读取不可交互的正文时补普通 `snapshot`。只执行任务明确需要的点击或导航，页面变化后重取快照。每次导航后核对标题和实际 URL，再判断是否到达目标页面。
4. 只在需要视觉结论或用户要求截图时取图。按用户指定的视口设置尺寸，将目标滚入视口，截图写入本次任务的 `screenshots/` 并打开查看。拿不到图就报告已取得的其他证据和视觉结论的验证状态。
5. 观察达到请求范围后，用同一包装器运行 `close` 并复查本次会话释放，再用 `artifact-marker.mjs finish` 登记任务结局。回报实际 URL、关键观察、截图路径（如有）以及未验证项。遇到启动错误或超时，分别跳到下方「启动失败分流」或「传输层故障三岔口」。若本次任务限制了可用浏览器、会话或权限，到该限制即停，记录已取得的证据。

### 普通任务命令

从技能目录执行。项目参数填写目标 Git 根绝对路径。首次创建产物根时，标记器会建立 `.use-agent-browser/.gitignore` 并写入单行 `*`。既有目录必须已满足该约定，缺失或不匹配时保留旧数据并报告。将创建命令输出 JSON 中的 `taskId` 原样填入后续命令。

```text
node scripts/artifact-marker.mjs create --project <root> --slug preview-check
node scripts/browser-task.mjs --project <root> --task <taskId> -- open <URL>
node scripts/browser-task.mjs --project <root> --task <taskId> -- get title
node scripts/browser-task.mjs --project <root> --task <taskId> -- snapshot -i
node scripts/browser-task.mjs --project <root> --task <taskId> -- screenshot preview-home.png
node scripts/browser-task.mjs --project <root> --task <taskId> -- close
node scripts/artifact-marker.mjs finish --project <root> --task <taskId> --state completed
```

同一任务逐条调用，CLI 标准输出和退出码直接返回。按目标需要选择截图、下载、录像或 trace。仅文件名作为输出参数，随后可接截图或录像选项。路径和命令见 [普通任务工件命令](references/command-cookbook.md#普通任务工件命令)。确定使用隔离无头时在每次调用的 `--` 前加 `--headless` 跳过复探；明确要求展示时每次加 `--headed`。同一任务不换模式。

普通任务使用项目内 `.use-agent-browser/<taskId>/`，包装器将 `TEMP`、`TMP`、`TMPDIR` 只应用于子进程。Linux 通过本用户专属的短链接访问项目内 `runtime/tmp/`，避免深目录耗尽 Unix 套接字路径长度。其他非 Windows 平台直接使用 `runtime/tmp/`。Windows 使用同一工件根下专属的 `.tmp-<taskId 末尾 16 位十六进制>` 短目录，缩短 Chromium 缓存路径。短目录归属写入任务内 `runtime/windows-temp.json`。Chrome 默认使用上游创建和自动回收的临时 profile。Windows 预计原生 profile 绝对路径超过 128 字符时，改用本任务短目录中新建的 `p/` 并在 `runtime/windows-profile.json` 登记身份，以缩短 Chromium 内部缓存路径。daemon IPC 元数据及浏览器安装缓存沿用上游位置。普通任务使用独立配置，用户级配置、持久 profile、登录态、CDP、扩展及共享 daemon 走 [会话与登录态分流](references/command-cookbook.md#3-会话profile-与登录态)。外接浏览器无法由 CLI 改写外部进程的临时目录，显式保存工件并记录归属。

Linux 云机每次都要用同一用户、相同任务 ID 和相同参数执行 `close`，包括打开失败、取消和超时后的收尾。仅在命令结束、会话释放且临时数据和短入口均已清空后标记成功。异常退出、发现残留或无法判断时保留记录，按 [Linux 云机收尾](references/command-cookbook.md#linux-云机收尾) 报告并审计。禁止用共享的默认会话兜底。

Windows 在 `close` 成功后复核短目录身份。如使用 `p/`，包装器核对其创建身份，检查是否有链接或保护项，只回收本次自建且通过复核的 profile，再移除空短目录。发现归属异常、保护项或其他残留时保留现场并报告路径，以失败退出。任务完成并确认会话已释放后标 `completed`，默认保留 7 天。失败或收尾无法确认时标 `failed`，用户指定保留时标 `keep`。这些状态仅登记，不执行删除。已有无标记目录维持原状。

## 渐进式加载地图（references）

SKILL.md 只保留入口纪律；以下参考文件按需加载，全部位于本技能目录内：

| 文件                                       | 内容                                                                                                                                                            | 何时加载                                                  |
| :----------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------- |
| `references/command-cookbook.md`           | 命令手册：安装自检、标准工作流、会话/profile/namespace 与浏览器复用、MCP 工具集选择、Windows 接管与降级配方、等待与调试配方、受控验收 mock、速查表              | 执行命令前不确定写法，或需要配方模板时                    |
| `references/transport-failure-triage.md`   | 传输层故障三岔口：四层超时模型、三层进程拓扑、MCP 全灭分流决策树（只读取证 → CLI 探活 → CDP 兜底）、状态文件取证、版本与 Chrome 复用、open 前探活、上游已知问题 | MCP 工具全线超时、CLI 连不上 daemon，或升级版本前后排查时 |
| `references/verification-templates.md`     | 验收与报告模板：视觉验证报告、生产验收八要素、流式四状态、smoke→矩阵→fullscreen 节奏、三层验收链路、验证口径、证据 supersede、工件登记、截图命名                | 需要产出验收记录或写报告时                                |
| `references/acceptance-discipline.md`      | 验收纪律：四层 checkpoint 会话分层与时间盒、失败边界止损表、常见合理化借口、Red Flags、提交前证据落盘门禁                                                       | 规划验收节奏，或失败后判断是否止损时                      |
| `references/cases-windows-startup.md`      | 案例集：exit code 3、分离诊断、CDP 接管、headless 降级、Chrome 连接器、typed MCP 超时、实例可用性预检、dev server open 挂起与强杀 EOF                           | Windows 启动/连接失败分流时                               |
| `references/cases-evidence-misjudgment.md` | 案例集：加载≠视觉、截图时机、快照≠截图、READY/200/保护页、console 第一信号、流式部分成功、单样本外推、归档缺图、URL 改写、移动视口门禁                          | 下验收结论前自检证据强度时                                |
| `references/cases-waiting-animation.md`    | 案例集：headless CPU 炸弹、动画冻结无效、load 不可靠、等待策略表、SSR 诊断链、WebGL 假象                                                                        | 被测页面含动画/SSR/WebGL 时                               |
| `references/cases-shell-tooling.md`        | 案例集：PowerShell eval 脏文件、@eN 引号、`--` 透传、set viewport 命令名、wait 写法时效、参数固化、hash 路由入口形态                                            | shell 层写法存疑或 eval 失败时                            |
| `references/cases-linux-clipboard.md`      | 案例集：Linux 容器内无 sudo 的 `--with-deps`、`args` 类型、`doctor` 假失败、无 `DISPLAY` 的假 headed、无 X 剪贴板的假复制结论、`readText` 挂起与真实按键读法    | Linux 上验收剪贴板/有头/沙箱行为时                        |
| `references/cases-process-governance.md`   | 案例集：进程拓扑与 prewarm 池、循环批量卡死、登记红线、清理边界、归属误判、配置≠拉起、三态归属、多版本共存 daemon 归属                                          | 涉及进程归属、残留或清理决策时                            |
| `references/midscene-boundary.md`          | 与 VLM 方案的边界：什么场景才值得引入 Midscene 这类 VLM 驱动工具，本技能为何坚持零模型调用                                                                      | 用户问「要不要上 Midscene / 视觉模型」时                  |

## 不可跳过纪律

1. **先读 core，再动手。** 首次使用或升级后，先 `agent-browser skills get core`；任务超出普通网页（Electron 应用、Slack、探索性测试）时按需 `agent-browser skills get electron|slack|dogfood`。
2. **URL 原样使用。** 用户给定的 URL 禁止自行去后缀、编码、改写或「优化」；精确 URL 失败后，记录 HTTP 状态与路由证据，再提出受证据约束的替代路径。
3. **安装后先自检。** `agent-browser install`（Linux 追加 `--with-deps`）；`agent-browser doctor` 通过再进入验收；`agent-browser upgrade` 处理版本漂移。任务前 `agent-browser --version` 核查不低于 0.41.0——旧版本处于上游「守护进程静默挂起」行为段；升级后旧 daemon 可能仍在服役，先 `doctor` 再开新会话。
4. **证据落临时目录。** 截图写入被 Git 忽略的任务目录并带步骤与来源命名（dev / preview / production）；确需版本化证据时，经用户确认后复制进对应 evidence 目录并单独说明。
5. **同一方法失败 ≥2 次即换本质不同的方案**，按启动失败分流链推进，禁止原地反复重试。MCP 工具族全线 30s 超时属传输层故障，直接按「传输层故障三岔口」分流，禁止反复重试 MCP（每次白耗 30s）、禁止先杀 daemon。
6. **并发会话一律隔离。** 默认 `default` 会话全机共享（CLI 自带 core 技能明言），多 agent / 多会话并发时必须用 `--session <name>` 或 `AGENT_BROWSER_NAMESPACE=<task>` 隔离，杜绝守护进程争用与页面互踩。
7. **open 前先探活。** 对任何本地 dev server，先 `curl -s -m 5 http://127.0.0.1:PORT/` 确认首屏可快速返回再 `open`；冷启动页面用 `wait --load networkidle` 接管等待，不把首次 open 押在宿主 30s 窗口上。
8. **部分证据不包装成完整成功。** 流式回答、登录、取消等链路按状态逐项报告；HTTP 200、READY、加载统计不得替代完整链路结论。
9. **先探针，后矩阵。** 每个环境先做 ≤5 分钟能力探针（headed launch、前台 visibility、截图、network、close），通过后再进产品核心矩阵；整轮验收按「能力探针 → 产品核心矩阵 → 故障/资源补证 → 独立复核」四层推进，禁止把一次长跑当成整体验收。

## 标准工作流

下方仅供明确要求可见演示时使用，静默流程不得照抄这些原生 CLI 示例。普通任务使用上方包装器，将命令部分传在 `--` 之后。

```log
# 差异化约定：--input-mode 无 config/env 通道（每 session 首条命令必带；粘性未验证，重要交互命令可重复带，幂等无成本）；--session 非粘性，必须每条命令都带
# （也可先 export AGENT_BROWSER_SESSION=<task> 一次性生效；--namespace 同理按需每条带或走 env）
agent-browser --session <task> --input-mode human open <URL>
# 档位 A（单窗口多 tab 聚合）改用：--session <task> --cdp 9222 --pin-tab --input-mode human open <URL>
agent-browser --session <task> wait --load networkidle
agent-browser --session <task> get title                # 防 404：读标题确认页面真实加载
agent-browser --session <task> snapshot -i              # 交互快照，取 @eN 元素引用
agent-browser --session <task> click @e1                # 或 fill @e2 "text"、select、press
agent-browser --session <task> wait 1000                # 固定等待用裸毫秒参数，不是 --time
agent-browser --session <task> screenshot <绝对工件路径>
agent-browser --session <task> eval "简单表达式"
agent-browser --session <task> close                    # 任务结束必须收口
```

- 每次导航后：等待 → 读标题 → 再操作，不连续盲操作。
- 视觉判定必须将目标元素滚动到视口后截图并实际查看；`naturalWidth`、资源加载数只证明加载状态。
- 命令细节与配方模板见 `references/command-cookbook.md`。

**dev server 等待语义（2026-10-31 实证）**：VitePress / Nuxt 等 dev server 页面因 HMR 长连接，`open` 与 `wait --load networkidle` 的完成判定可能永不收敛——命令挂起但页面早已加载。正确姿势：发射 `open` 后不等待其返回，直接 `get title` / `snapshot -i` 探针确认加载状态再操作。**禁止强杀卡住的 open 进程**：强杀会损坏会话状态，后续命令全部报 EOF；用 `close --session <name>` 重建会话即愈。

延迟健康基线（2026-10-31 实测）：会话预热（daemon 拉起 + Chrome 启动 + 首帧）约 2~~5s 一次性成本；稳态每条命令（snapshot / click / get title）约 0.5~~1s。命令明显超过 30s 无返回即按「传输层故障三岔口」分流，不算正常延迟。

## 会话、profile 与登录态

**高级分流的原生 CLI 开工绑定**：新任务第一条命令前先绑定会话，此后同一 shell 内漏写 `--session` 也不会掉回全机共享的 `default`。

```log
export AGENT_BROWSER_SESSION=<task>            # bash / Git Bash
$env:AGENT_BROWSER_SESSION = "<task>"          # PowerShell
```

- **显式旗标照旧保留**：`agent-browser --help` 的 Configuration 块明文给出 4 层优先级（低 → 高）——`~/.agent-browser/config.json` < 项目级 `./agent-browser.json` < 环境变量 < CLI 旗标。env 可作开工绑定的默认值，但跨终端 / 子进程调用时不会跟随，建议每条命令仍带 `--session` 作双保险。
- **收工核对**：`agent-browser --session <task> close` 之后，复查 `~/.agent-browser/` 下本会话的 `.pid` / `.port` 已释放，确认没把 `default` 会话留在运行态。

- 命名会话：`--session <name>`；恢复状态：`--session <name> --restore`；稳定会话 ID：`agent-browser session id --scope worktree --prefix <app>`。
- 并发隔离：多 agent / 多会话并发时，除 `--session` 外可用 `--namespace <name>`（或 `AGENT_BROWSER_NAMESPACE` 环境变量）隔离 daemon socket 与恢复状态目录；默认 `default` 会话全机共享，禁止并发共用。
- 复用用户 Chrome profile：`--profile <name>`（涉及用户数据，先获得授权）。
- 复用现成浏览器（0.41.0 起）：`--executable-path <path>` 指定浏览器可执行文件、`--auto-connect` 接管已运行 Chrome；MCP 形态下这些全局旗标必须在 MCP server 的环境变量或 config 中设置（`extraArgs` 会被拒绝）。避免任务中途触发 Chrome 在线下载切换（监控 `~/.agent-browser/browsers/`），需要固定来源时用 `--executable-path` 钉死。
- Chrome 连接器模式（用户本机 Chrome + 扩展 + Native Messaging）：Chrome 未运行时连接器返回 "Browser is not available"——等待用户打开 Chrome 或明确授权启动，不得擅自拉起用户浏览器。

## 显式可见时的可视化与标签聚合

默认隔离配置为 `{"headed": false}`。高级原生 CLI 根据可见性要求显式使用 `--headed`。用户级配置须由用户单独授权调整。优先级链（低 → 高）：user 级 `~/.agent-browser/config.json` < 项目级 `./agent-browser.json` < 环境变量 < CLI 旗标。**项目级 `./agent-browser.json` 只接受白名单键**（`headed` / `json` / `debug` / `userAgent` / `hideScrollbars` / `annotate` / `colorScheme` / `maxOutput` / `screenshotQuality` / `screenshotFormat` / `idleTimeout`）；`executablePath` / `args` / `plugins` 写进项目级会被**忽略并告警**，需要写全量键时写在 user 级、或用 `--config <path>` 显式加载（`--config` 指向缺失/非法文件会直接报错退出，实测 exit=1）。键名 camelCase；未知键静默忽略；可加 `"$schema": "https://agent-browser.dev/schema.json"` 获得 IDE 补全。等价环境变量 `AGENT_BROWSER_HEADED=1`；临时覆盖用 `--headed` / `--headed false`。Windows 上有头走**交互桌面**（headless 走私有桌面），且**有头会话豁免 daemon 空闲回收**，不会看着看着被回收。

**仿人指针 `--input-mode human`（无 config/env 通道；粘性未验证）**：

- 取值 `instant`（默认）/ `smooth` / `human`；`human` = 真实指针平滑仿人移动（弯曲路径），肉眼可见光标在动。
- **写进 config.json 无效**（三重证据：官方 schema `https://agent-browser.dev/schema.json` 无 `inputMode` 键且 `additionalProperties: true`；`AGENT_BROWSER_INPUT_MODE` 环境变量不存在；实测写入未知键被静默忽略）。必须**每个会话首条命令**带上，重要交互命令可重复带。
- **粘性未验证**：`--help` 对 `--input-mode` 只写 `Session pointer movement: instant (default), smooth, human`，**未标注 sticky**（对比 `--pin-tab` 明确写「Sticky per session」）；会话内是否记忆该值外部不可观测。执行上按「每个 session 首条命令必带」处理，重要交互命令上可重复带（幂等、零成本），**不要依赖粘性**。
- 与 core 技能里的**逐命令** `--human`（如 `click @e1 --human`、`drag … --human`）不是一回事：本节的 `--input-mode human` 是会话级默认指针模式。
- 该旗标在版本匹配的 `skills get core` 内 0 记载（文档薄区），语义以 `agent-browser --help` 为最终权威。

**元素高亮 `highlight`**：`agent-browser highlight <sel>` 为一次性调试命令（Debug 组），无 config/env/持续开关——需要视觉取证时逐次调用；配 `--annotate`（编号标注截图）标注给视觉模型或人看。

**tab 聚合三档**（原生 Chrome 彩色 tab group 不可达：`--help` / schema / 官方文档三重 0 命中，CDP `Target.createTarget` 无 group 参数，Chrome UI 层特性 CLI 无法触达）：

| 档位                                 | 形态                                              | 命令 / 配置                                                                                                                | 隔离代价                                                       | 适用场景                                |
| :----------------------------------- | :------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------- | :-------------------------------------- |
| **A 单窗口多 tab**（最接近分组体感） | 一台专用 Chrome 一个窗口，多 session 各钉一个 tab | 自起 Chrome（独立临时 profile + `--remote-debugging-port=9222`，登记 PID/端口负责清理）→ 每 session `--cdp 9222 --pin-tab` | cookies/storage **共享**，仅 tab 选择隔离                      | 多任务并发、希望一眼看到全部 agent 活动 |
| **B 单任务单窗口**                   | 每 session 自带浏览器实例（默认行为）             | `browser-task.mjs` 默认模式                                                                                                | 无共享，隔离最干净                                             | 任务隔离优先、验收类任务                |
| **C 用户 Chrome 内混开**             | 接管用户日常浏览器                                | `--auto-connect` / `--cdp <用户端口>`                                                                                      | tab 混入用户窗口；须授权（见上文纪律：不得擅自拉起用户浏览器） | 必须复用用户登录态时                    |

- 档位 A 硬性要求：**共享 Chrome 时每 session 首条命令就必须带 `--pin-tab`**（上游 #1530：否则各会话在共享活动 tab 上互踩）；可 `AGENT_BROWSER_PIN_TAB=1` 环境变量化，或写进 config.json（schema 含 `pinTab: boolean`）。
- `--profile <name>` 只是登录态复用，**不是分组手段**（Windows 上还要求先关掉正在运行的 Chrome）。
- 组不了 Chrome 原生彩色分组就别假装有——需要「分组」语义时用档位 A 的窗口聚合 + tab 标题加任务前缀表达，并在记录中写明用的是哪种档位。
- **#1348 风险（0.41.0 未验证修复）**：Windows 11 非 TTY 上下文（PowerShell `-File`、bash `2>&1` 重定向等 agent 典型调用方式）拉起 `--headed` 可能不弹窗——与「agent 自主唤起可见窗口」正面相关。首次在有头模式跑任务时先做可见性探针（窗口是否出现 / 截图；判定方法见本节「本机已落地状态」的可见性判据），不弹窗立即走兜底 `--cdp <port>` 接管你手动启动的 Chrome，不反复重试 `--headed`。

**档位 A 落地配方（明确展示时：单窗口多 tab 的有头 Chrome）**

```log
# 1) 自起专属 Chrome：独立临时 profile + 固定调试端口；登记 PID / 端口 / profile 目录，收尾负责清理
chrome.exe --user-data-dir="<临时 profile 目录>" --remote-debugging-port=9222

# 2) 每个任务一个 session，首条命令就必须带 --cdp 与 --pin-tab
#    上游 #1530：不首条带，多会话会在共享活动 tab 上互踩
export AGENT_BROWSER_SESSION=<task>        # PowerShell: $env:AGENT_BROWSER_SESSION = "<task>"
export AGENT_BROWSER_PIN_TAB=1             # 等价于每条命令带 --pin-tab
agent-browser --session <task> --cdp 9222 --pin-tab --input-mode human open <URL>
agent-browser --session <task> snapshot -i   # 之后照「标准工作流」推进

# 3) 收尾三件套：close 各 session → 按登记 PID 结束本次 Chrome → 删除临时 profile 目录
agent-browser --session <task> close
```

- 代价：同窗口各 session 的 cookies / storage **共享**，只有 tab 选择隔离；需要登录态隔离的任务改走档位 B。
- 收尾三件套是硬性要求不是可选项：PID、端口、`user-data-dir` 必须登记在案，只关自己启动的实例。

**历史启动环境（仅供排障，不是当前默认值）**：`~/.agent-browser/config.json` 已写入 `{"$schema":"https://agent-browser.dev/schema.json","headed":true}`，新开会话默认有头，无需再传 `--headed`。

- **有头窗口存在性判据（可见与否另需桌面截图）**：主判据 = 窗口标题 + 进程列表 + 桌面截图，任一成立即认定「有头窗口存在」。`eval "document.visibilityState"` / `eval "document.hasFocus()"` **不可作为有头判据**——窗口存在但被遮挡 / 最小化 / 未聚焦时前者可能返回 `hidden`，后者只要用户切到别的应用就恒为 `false`（2026-11-02 本机已抓到反例：`MainWindowTitle` 有值，两读数分别为 `hidden` / `false`）。
- **#1348 口径**：上述反例只能证明「存在带标题的 Chrome 顶层窗口」，**不能据此断言 #1348 未复现**——同机反例与 #1348 的表现是兼容的（窗口可能落在私有桌面，与「被遮挡 / 最小化」当前无法区分）。要闭合这个判断，需补桌面截图或 `IsWindowVisible` 级别的窗口可见性证据。
- **headed 下 `open` 可能长挂（2026-11-02 本机实测，单次观测）**：`open https://example.com` 在 headed 会话里约 3 分 49 秒后首次输出 `✓ Example Domain`（该时刻是首条输出，**并非命令返回**），而窗口与页面早已就绪（进程 `MainWindowTitle` = `Example Domain`、`get title` 正常）。未定位根因（疑与窗口未聚焦 / 渲染节流相关），**不构成标准现象**，不要据此预期所有 headed `open` 都慢。判定「是否已加载」用窗口标题 / `get title` / 进程列表探针，不靠 `open` 是否返回；**禁止强杀挂住的 open**（损坏会话状态，后续命令报 EOF），改 `close --session` 重建。
- 提醒：`--input-mode human` 仍无 config 通道（源码证据见上），每个 session 首条命令必须带。

## Windows 专属规则

- **自动启动失败（exit code 3 / 无 DevToolsActivePort）**：为会话追加 `--args "--no-sandbox"` 后重试一次。
- **明确要求可见且允许自启时的接管路径**：显式启动本机 Chrome（独立临时 profile + `--remote-debugging-port=<port>`），再 `agent-browser --cdp <port>` 接管。可证明浏览器来源、不碰用户日常 profile、允许可见窗口；代价是必须登记并清理本次 Chrome 进程与 profile。
- **headless 降级**：手动 `chrome --headless=new --remote-debugging-port=<port>` + `agent-browser connect <port>`。动画密集页面（GSAP / Three.js / ECharts 循环动画）禁止 headless——JS 驱动动画不受 `reducedMotion` 冻结，无头模式以最高帧率运行会打满 CPU。
- **命令名**：设置视口是 `set viewport <w> <h>`（带空格，不是 `set-viewport`）；验收统一桌面视口，响应式隐藏容器（`hidden md:flex` 等）在窄视口本就不渲染。
- **PowerShell eval 纪律**：禁止把 `||`、箭头函数、对象字面量等复杂脚本塞进命令行串（会被错误拆解、生成 0 字节脏文件）。改用：简单表达式、`get count` / `get attr` 等细粒度命令，或 CLI 提供的 stdin / base64 传参入口；执行后运行 `git status` 复查并精确删除本次产生的临时文件。`@e15` 形式的引用在 PowerShell 中用引号包裹。
- **启动参数透传**：给被测 dev server 传参时确认 `--` 是否被包管理器正确转发（曾出现 `pnpm --filter <pkg> dev -- --port 3100` 把字面 `--` 传给 Nuxt 的事故），启动参数错误会直接污染浏览器验收结论。

逐案细节见 `references/cases-windows-startup.md` 与 `references/cases-shell-tooling.md`。

## Linux 专属规则（2026-12-07 实测）

- **无 `sudo` 时跳过 `--with-deps`**：`agent-browser install --with-deps` 会调 `sudo apt-get`，非交互 shell 下直接失败（`sudo: a terminal is required`）。机器上已有可用 Chrome 时，只跑 `agent-browser install` 下载 Chrome for Testing 即可，缺的 `.so` 由系统 Chrome 那套依赖覆盖。装完 `doctor` 的 Launch test 仍可能 fail，见下一条。
- **`--no-sandbox` 必须走 `args`，且是字符串**：容器 / 云主机常见 `No usable sandbox! ... unprivileged user namespaces` 致命退出。写进 user 级 `~/.agent-browser/config.json`：

  ```json
  { "$schema": "https://agent-browser.dev/schema.json", "headed": true, "args": "--no-sandbox" }
  ```

  `args` 写成数组（`["--no-sandbox"]`）会报 `invalid config file ... invalid type: sequence, expected a string`。**项目级 `./agent-browser.json` 不接受 `args`**（白名单外，忽略并告警），必须写 user 级或 `--config <path>`。

- **`doctor` 的 Launch test 不读 config 的 `args`，别被它误导**：`doctor` 可能一直报 `Chrome exited early ... without writing DevToolsActivePort` 并提示「try --args "--no-sandbox"」，但真实 `agent-browser open` 用同一份 config 完全正常。**判定标准是 `open` 能不能出页面，不是 `doctor` 那一项**。其余 10 项 pass 即可继续。
- **`headed: true` 不等于真出窗口**：没有 `DISPLAY` 时 Chrome 仍以 `--headless` 起。判定方法：`ps -eo pid,comm --no-headers | awk '$2=="chrome"'` 取主进程 PID，再 `tr '\0' '\n' < /proc/<pid>/cmdline | grep headless` 与 `tr '\0' '\n' < /proc/<pid>/environ | grep '^DISPLAY='`。注意 `pgrep -f` 会匹配到你自己那条 shell 命令，别用它判断。
- **需要真实剪贴板时自起 Xvfb**：`Xvfb :101 -screen 0 1600x1000x24 -nolisten tcp &`，再 `export DISPLAY=:101` 后开 session。无 `DISPLAY` 的无头 Chrome 没有 X 剪贴板，`navigator.clipboard.writeText` 报 `NotAllowedError`、`document.execCommand('copy')` 返回 `false`——**这会让剪贴板类功能的验收结论完全失真**。收尾记得 `pkill -f "Xvfb :101"`，并用 `ps -eo pid,comm,args` 复查（`pgrep -fc` 会把自己算进去）。
- **`navigator.clipboard.readText()` 在无授权时会挂起**，不要直接 await 它，否则整条 `eval` 超时。读剪贴板用真实按键：`eval` 造一个 textarea 并 `focus()` → `press Control+v` → 读 `textarea.value`。这条路不经过剪贴板读权限。
- **`install -g` 在只读 `/usr/local` 上会 EACCES**：改用 `npm install -g <pkg> --prefix ~/.local`。`~/.local/bin` 通常已在 `~/.profile` 的 PATH 里，但当前 shell 的 `PATH` 未必包含，每条命令前 `export PATH="$HOME/.local/bin:$PATH"`。
- **`--headed` 与 `config headed:true` 的叠加**：已写 config 时不必再传 `--headed`；两者都传也不冲突。真正决定出不出窗口的是 `DISPLAY` 是否存在。

逐案细节见 `references/cases-linux-clipboard.md`。

## 启动失败分流（分离诊断）

1. **先区分两类状态**：`doctor` Launch test 失败、daemon EOF、typed MCP `open` 无响应，只证明新建/接管链路异常，不证明现存会话不可用。
2. **最小探针验证现存会话**：`get url`、元素计数、`scrollintoview`、`screenshot`——探针通过就继续用现存会话完成任务。
3. **可见模式降级链**（静默任务不得改用前台操作，每步失败记录证据）：追加 `--no-sandbox` → CDP 接管（`--cdp <port>`）→ 手动 headless=new + `connect` → 切换 Chrome DevTools 类 MCP 并保留 agent-browser 失败路径。
4. **daemon EOF 处置**：先 `doctor` / `close` / 重启会话；EOF 后子命令偶然成功不算可靠流程，不得作为标准路径记录。
5. **typed MCP 长时间无响应**（曾实证等待 300 秒超时）：记录失败路径后立即切换证据来源，不重复等待。

## 传输层故障三岔口（MCP 全灭时）（2026-10-31 固化）

MCP 工具族全线 30s 超时属于传输层故障，与启动失败是两类场景：此时 Chrome/CDP 层可能完全健康、守护进程可能已被新实例接管。分流前先建立四层超时模型，禁止把 30s 硬顶当成 agent-browser 的配置问题。

|        层         |          超时值           |                谁控制                 |
| :---------------: | :-----------------------: | :-----------------------------------: |
| 宿主 MCP 工具调用 |         30s 硬顶          | AI 宿主（`timeoutMs` 参数无效，实测） |
| MCP server 每调用 |           120s            |          agent-browser 包内           |
| CLI→daemon 读超时 | `max(操作+10s, 30s)` 下限 |          agent-browser 包内           |
|   浏览器 action   |         默认 25s          |          agent-browser 包内           |

三层进程拓扑的症状判别：MCP server 挂 → 工具族全灭、一律 30s 超时；daemon 挂 → CLI 报 `os error 10061/10060`；Chrome 挂 → CDP 端口拒连。**MCP 超时 ≠ daemon 挂**——实测 daemon 死亡并被新实例接管后 MCP 依旧超时。

分流顺序（MCP 全灭时按序，禁止反复重试 MCP、禁止先杀 daemon）：

1. **只读取证**：读 `~/.agent-browser/{session}.pid/.port`，`Get-NetTCPConnection` 查端口监听与归属 pid——存活判定只看 TCP 连通性，无 `.lock` 文件。
2. **CLI 探活**：`agent-browser --help`（不依赖 daemon）→ `doctor --offline --quick` → `get url`（走 daemon）。
3. **CDP 直连兜底**：自起 headless Chrome（固定 `--remote-debugging-port` + 独立 profile）+ Node 22 内置 WebSocket 直连，或 `--cdp <port>` 接管。

完整决策树、sidecar 状态文件取证配方、版本与 Chrome 复用、上游已知问题见 `references/transport-failure-triage.md`。

## 技能资产边界（2026-10-31 确立）

- 全局 `agent-browser` 技能（`~/.agents/skills/agent-browser/SKILL.md`）源自上游 `vercel-labs/agent-browser`，由 `~/.agents/.skill-lock.json` 锁定追踪；`~/.zcode/skills/**` 由 ZCode 自己管理。这些是上游/宿主资产，**禁止直接修改**——升级时会被覆盖，且会污染上游分发。
- 一切故障经验、操作纪律、补丁内容只能沉淀在**本技能（use-agent-browser）**内，随本仓发布链分发与升级。
- 同理，当本技能已覆盖某主题时，禁止再新建本地级（项目 `.agents/skills/`）重复技能层——避免双源漂移。

## 等待与稳定性策略

| 场景            | 策略                                                                                                                                                              |
| :-------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 普通页面导航    | `wait --load networkidle` + 读标题                                                                                                                                |
| 明确元素出现    | `wait_for_selector`；固定间隔用 `wait 1000`                                                                                                                       |
| 动画 / 大屏页面 | 先 `set viewport 1920 1080`，再等 loading 消失与入场动画自然完成（首屏 8s 量级）；用 `eval` 轮询 DOM 数值序列判断稳定，不靠截图时机猜                             |
| JS 驱动动画     | 禁止 `progress(1)`、手动覆盖 style 强行复位（会被下一 tick 重新覆盖）；等待自然完成后 `pause()` / 停帧                                                            |
| SSR 页面 eval   | 客户端变量在水合完成后才可取；「无错且不水合」时用 `!!document.querySelector('#__nuxt').__vue_app__` 判定挂载，动态 `import(entrySrc + '?v=diag')` 抓真实模块错误 |

- 快照与截图互补判定：`opacity: 0` 等视觉隐藏的 DOM 仍会进入可访问性快照；结构判定用快照、视觉判定用截图，两者不一致时分开记录。
- WebGL canvas：headless 下可能黑屏或读到透明像素，属环境限制；截图像素采样强于 `readPixels`。

动画与 SSR 的完整诊断案例见 `references/cases-waiting-animation.md`。

## 截图与验收证据规范

- **最小视觉证据** = 目标元素滚动到视口 + 截图 + 执行者实际查看截图。全页缩略图、加载统计只能作辅助证据。
- **生产验收记录八要素**：浏览器可执行程序、CDP 端口/会话类型、精确 URL、截图路径、部署 ID、提交 SHA、加载统计、视觉结论。缺一项就补齐后再下结论。
- **流式/长任务四状态**：请求已发出 / 中间产物已渲染 / 取消成功 / 完整结束——按证据逐项报告，不把前一项包装成后一项。
- **证据时效**：新验收完成后，在工件中标注旧证据已被取代（superseded），避免过期证据误导后续执行。
- **console 是第一信号**：视觉症状先查 console；ECharts 等「静默降级」只有 console 提示（如 series 未注册），截图像素看不出来。

模板见 `references/verification-templates.md`；误判案例见 `references/cases-evidence-misjudgment.md`。

## 网络与调试

- 请求列表、console、页面错误：优先用 CLI 的 network / console / errors 子命令；`errors --clear` 清空后再复验。
- console 捕获不可靠或需要导入链定位时：playwright-core `connectOverCDP` 直连 CDP，监听 `Network.requestWillBeSent` 取 `initiator.url` 定位真实导入方，避免修错依赖。
- 接口验证记录 method、URL、status、关键响应字段；只捕获本轮触发的请求。破坏性接口、写数据接口、登录态操作先确认目标环境与影响范围。

## 进程与残留治理

- 任务结束用本次包装器执行 `close`，高级原生 CLI 显式指定本次自建会话；结束前复查：调试端口、浏览器 PID、临时 profile 目录、临时截图。
- 每个实例拉起一个独立 Chromium：**禁止循环批量启动**，避免在用户开发时段高频拉起 GUI 类进程。
- 本机接管的 Chrome 实例必须登记 `--remote-debugging-port`、`user-data-dir`、PID 与关闭策略；只能关闭自己启动或获得授权的实例。
- 疑似残留进程的审计与清理遵循 `cleanup-agent-resources` 技能（如已安装）；常驻 MCP 服务不是清理目标。

归属判断依据与典型案例见 `references/cases-process-governance.md`。

## 常见错误对照表

| 错误做法                                    | 修正方式                                                                                                                                                                                                   |
| :------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 改写用户给定 URL 后访问                     | 原样打开；失败后按证据提出替代路径                                                                                                                                                                         |
| 只用 `naturalWidth` 判定视觉通过            | scrollintoview + 视口截图 + 实际查看                                                                                                                                                                       |
| doctor 失败就断定页面有问题                 | 分离诊断：最小探针验证现存会话                                                                                                                                                                             |
| 同一启动命令反复重试 5 次以上               | 失败 ≥2 次切换降级链                                                                                                                                                                                       |
| PowerShell 里拼复杂 inline eval             | 简单命令或 stdin / base64；事后 git status 复查                                                                                                                                                            |
| 未固定视口、未等动画就截图下结论            | 先 set viewport，按等待策略表执行                                                                                                                                                                          |
| 动画大屏用 headless 跑像素对比              | 强制可见浏览器；先 smoke 再矩阵                                                                                                                                                                            |
| 把 Vercel READY / 预览域名保护页当应用证据  | 生产域名 + 浏览器实操作为证据                                                                                                                                                                              |
| 任务结束不 close、不复查端口                | close + 复查端口/PID/profile/临时截图                                                                                                                                                                      |
| 截图直接写进仓库                            | 默认 Git 忽略的任务目录，版本化需用户确认                                                                                                                                                                  |
| 把一个环境压进一次复合长跑                  | 按四层 checkpoint 分段，层间只保存结构化状态                                                                                                                                                               |
| 控制面故障时另开 session 拼接               | 同 session 一次恢复，否则标记 `blocked`                                                                                                                                                                    |
| 只用 axe 扫描就宣称无障碍通过               | 补语义树快照 + 真实键盘与焦点读数                                                                                                                                                                          |
| MCP 工具超时后反复重试                      | 停止重试，按三岔口分流：只读取证 → CLI 探活 → CDP 兜底                                                                                                                                                     |
| MCP 超时就先杀 daemon                       | daemon 可能被并发会话使用且会被新实例接管；粘死点在 MCP 传输层                                                                                                                                             |
| 多会话共用默认 default 会话                 | `--session` / `AGENT_BROWSER_NAMESPACE` 隔离                                                                                                                                                               |
| 对冷启动 dev server 直接 open               | 先 `curl -s -m 5` 探活；open 后 `wait --load networkidle`                                                                                                                                                  |
| dev server 页面干等 open 返回               | 发射后用 get title / snapshot 探针；强杀 open 损坏会话（EOF），close 重建即愈                                                                                                                              |
| 排障时随手加 `--debug` 判断卡顿             | `--debug` 在管道场景下有分钟级延迟（本机实测 `eval "1+1"` 加 `--debug` 后 4 分 32 秒才返回 `2`，不加则秒回）；会把「命令慢」误判成页面卡死/会话挂了。排障先用不加 `--debug` 的命令做基线，再决定是否开调试 |
| 点击报 covered 后反复盲试同一引用           | 读错误里的遮挡元素名，Escape / 点外部 / 等动画收起遮挡物，重新 snapshot 再点                                                                                                                               |
| 凭记忆使用 0.41.0 新旗标                    | 先 `agent-browser --help` / `skills get core` 核对再写                                                                                                                                                     |
| 未探测就直接打开可见窗口                    | 先探测专用 Chrome，优先后台复用，缺失时自动隔离无头                                                                                                                                                        |
| 把 `"inputMode": "human"` 写进 config.json  | 无效键被忽略；`--input-mode` 只能走 CLI 旗标（每 session 首条命令必带，粘性未验证，重要交互可重复带）                                                                                                      |
| 指望 agent-browser 开 Chrome 原生彩色分组   | 不可达；用档位 A（`--cdp` + `--pin-tab` 单窗口多 tab）或档位 B（session=窗口）                                                                                                                             |
| 共享 Chrome 时第二 session 才补 `--pin-tab` | 首条命令就必须带（上游 #1530），否则各会话互踩共享活动 tab                                                                                                                                                 |
| Linux 上跑 `install --with-deps`            | 非交互 shell 无 sudo，必失败；有系统 Chrome 时只跑 `agent-browser install`                                                                                                                                 |
| `args` 写成数组 `["--no-sandbox"]`          | 必须是字符串；写进项目级 `./agent-browser.json` 会被忽略                                                                                                                                                   |
| 因 `doctor` Launch test 失败就判定不可用    | `doctor` 不读 config 的 `args`；以 `open` 能否出页面为准                                                                                                                                                   |
| 只看 config `headed: true` 就当有头         | 无 `DISPLAY` 时仍是 `--headless`；查 `/proc/<pid>/cmdline` 与 `environ`                                                                                                                                    |
| 无 `DISPLAY` 就验收剪贴板功能               | 无头 Chrome 无 X 剪贴板，按钮状态会给出假通过；自起 Xvfb 再验                                                                                                                                              |
| 直接 await `navigator.clipboard.readText()` | 无授权时挂起致 `eval` 超时；用 textarea + `press Control+v`                                                                                                                                                |
| `npm install -g` 撞 EACCES 就放弃           | 用 `--prefix ~/.local`，并 `export PATH="$HOME/.local/bin:$PATH"`                                                                                                                                          |
| 用 `pgrep -f` / `pgrep -fc` 判进程存活      | 会匹配到自身命令；按 `comm` 精确匹配取 PID                                                                                                                                                                 |

## 完成自检清单

- 已按 `agent-browser skills get core` 的版本匹配内容执行。
- 每次导航有等待 + 标题确认，无盲操作。
- 视觉结论有目标元素视口截图，并已实际查看。
- 启动失败走了分流链，且每步有记录。
- 本会话使用隔离会话（`--session` / `AGENT_BROWSER_NAMESPACE`），未占用全机共享的 default 会话。
- 本地 dev server 先探活再 open，冷启动页面用 networkidle 接管。
- MCP 全灭时按三岔口分流执行且有逐步记录，未反复重试 MCP、未先杀 daemon。
- 生产验收记录八要素齐全。
- 会话已 close，端口/PID/profile/临时截图已复查。
- 整轮验收按四层 checkpoint 推进，先能力探针后核心矩阵，未把一次长跑当成整体验收。
- 记录中区分了事实、推断与未验证项。
- 可视化默认已固化：config `{"headed": true}` 已落（或命令显式 `--headed`），每 session 首条命令带 `--input-mode human`。
- 已声明 tab 聚合档位（A 单窗口多 tab / B session=窗口 / C 用户 Chrome 混开），并记录对应隔离代价（A 档 cookies 共享、C 档需授权）。
- 普通任务全程使用同一任务 ID，收工已复查本会话 IPC 和浏览器资源释放，再更新生命周期标记。高级原生 CLI 须显式绑定和复查本次会话。
- 档位 A 已登记 Chrome 的 PID / 调试端口 / `user-data-dir`，并明确了 profile 目录与进程的清理责任。
- Linux 上 `open` 成功即视为可用，未因 `doctor` 的 Launch test 失败而误判。
- Linux 上验收剪贴板类功能时已确认有 `DISPLAY`（必要时自起 Xvfb），自起的 Xvfb 已按 PID 清理。

## 相关文件

探针、任务包装器与生命周期脚本见 `scripts/`。参考层含 Linux 容器内的剪贴板与沙箱案例（`references/cases-linux-clipboard.md`）。参考层为 `references/` 目录（命令手册、传输层故障三岔口、验收模板、验收纪律、五组实战案例集、与 VLM 方案的边界 `midscene-boundary.md`），加载时机见「渐进式加载地图」。命令语法以 `agent-browser skills get core` 的输出为最终权威；残留进程治理见 `cleanup-agent-resources` 技能（如已安装）。
