---
name: install-mcp
description: >-
  Use when 用户需要盘点、规划或批量安装 MCP 配置，确认各 agent 的配置目标、JSON 或 TOML 形态、合并策略、dry-run、备份或第三方 server entry 时。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "1.5.0"
---

# install-mcp

## 什么时候用，怎么说

- 「盘点 Codex 和 Cursor 各用哪份 MCP 配置，只列路径和格式。」按已知配置目标和对应平台规则给出清单，标明已确认与待核对的目标。
- 「把这个第三方 MCP 加到 WorkBuddy 国内版的方案预览一下。」确认国内版目录及目标文件，给出脱敏的单条变更、备份位置和信任影响，预览到此为止。
- 「按刚才的预览写入 Cursor，只改这一个 MCP。」确认授权覆盖客户端、配置范围和目标条目后，按“执行与验收”完成备份、精确合并和复查。

安装 Agent 技能走 `install-skills`，已有的专用 MCP 安装流程走对应技能。日常使用 Memorix 走 CLI；明确要求安装 Memorix MCP 时按下文的专门规则转交。

## 按请求执行

1. 先确定是盘点、预览还是实写，再按下文清单和平台规则确认客户端、用户级或项目级范围、配置文件、服务名称与配置来源。只问影响目标选择且还缺失的信息。目标归属、格式或来源不明时停在说明与核对。
2. 盘点交付目标、格式与依据。预览交付单条变更、备份位置和信任影响；两者都不写配置、不创建备份、不启动服务。只展示必要字段，`env`、`headers`、参数及 URL 中的凭据用 `***REMOVED***` 遮盖。
3. 实写仍须先做 dry-run。授权覆盖该目标和变更后，才备份已有配置并精确合并；配置无差异时无需写入。安装依赖、启动服务及代写信任审批分别按本次明确授权处理。
4. 实写后重新解析并核对差异，确认仅目标条目变化。按平台要求刷新或重启后才核验连接；当前只能验证文件时，回执写明「配置已验证，连接待验证」。未通过平台信任审批、未重启或未观察到连接结果时，说明具体待验项。

## 职责边界

本技能是 MCP 配置的清单与调度入口，不新增安装脚本。执行模型应根据本清单完成预览、备份和精确写入；本技能不替代任何专用安装器。

- 本机不再新增 memorix MCP。日常读写用 memorix CLI，命令带 `--cwd`。只有用户明确要求安装 Memorix MCP 时，才按 `use-memorix` 的 platform 域（`references/platform-and-mcp.md`）做，并且先说明这不是默认路径。
- 通用第三方 MCP 仅在确认 server entry schema、`command`、`args`、`env` 和信任审批影响后处理。
- 所有写入必须以保留既有配置为前提，不能覆盖其他 `mcpServers`。

## 已知配置目标

| 平台         | 配置路径                                                   | 格式 |
| :----------- | :--------------------------------------------------------- | :--- |
| Codex        | `~/.codex/config.toml`                                     | TOML |
| Codex        | `~/.codex/config-2026-6-13-bg.toml`                        | TOML |
| Claude Code  | `~/.claude.json`                                           | JSON |
| Cursor       | `~/.cursor/mcp.json`                                       | JSON |
| WorkBuddy    | `~/.workbuddy/mcp.json`                                    | JSON |
| WorkBuddy    | `~/.workbuddy/.mcp.json`                                   | JSON |
| WorkBuddy    | `~/.workbuddy-ai/mcp.json`                                 | JSON |
| WorkBuddy    | `~/.workbuddy-ai/.mcp.json`                                | JSON |
| ZCode        | `~/.zcode/cli/config.json`                                 | JSON |
| Qoder        | `~/AppData/Roaming/Qoder/SharedClientCache/mcp.json`       | JSON |
| Qoder        | `~/.qoder/mcp.json`                                        | JSON |
| MiniMax Code | `~/.minimax/mcp.json`                                      | JSON |
| Kiro         | `~/.kiro/settings/mcp.json`                                | JSON |
| TRAE Work CN | `~/AppData/Roaming/TRAE SOLO CN/User/mcp.json`             | JSON |
| TRAE Work CN | `~/Library/Application Support/TRAE SOLO CN/User/mcp.json` | JSON |
| TRAE Work CN | `<project_root>/.trae/mcp.json`（项目级，仅当前项目生效）  | JSON |

## 配置合并规则

- JSON 配置通常以 `mcpServers` 对象保存 server entries；只新增或更新目标 entry，保留未知顶层字段和其他 entries。
- TOML 配置使用其既有的 MCP server table 形态；只修改目标 table，保留注释、未知字段和其他 server tables。
- 先解析当前文件并生成 dry-run 预览，再经授权写入；真实写入前为原文件创建可识别的备份。
- 配置不存在时，先确认该平台接受的最小文件结构后才创建；配置解析失败或结构不明时停止写入并报告。
- 不用模板整体覆盖现有配置，也不假设不同平台的 JSON entry 可以直接互换。

## WorkBuddy 特别处理

WorkBuddy 存在两套相互独立的用户级配置目录，写入前必须确认本次针对哪一套，不得因名称相似而跨写：

| 版本   | 配置目录          | 连接器市场源域名        |
| :----- | :---------------- | :---------------------- |
| 国内版 | `~/.workbuddy`    | `static.workbuddy.cn`   |
| 国际版 | `~/.workbuddy-ai` | `download.codebuddy.ai` |

两套目录下的 `mcp.json` 与 `.mcp.json` 各自独立，同一台机器上可同时存在；修改其中一套不会影响另一套，也不代表另一套需要同步修改。无法从目录名判断版本时，可读取该目录下 `.connectors-marketplace.meta.json` 的 `sourceKey` 域名来确认。

WorkBuddy 可能向子进程注入 Node 参数。对需要隔离 Node 参数的 MCP entry，可建议设置 `env.NODE_OPTIONS = ""`。这是兼容性建议，不代表所有脚本或所有配置都会自动补齐该字段。

### MCP 信任审批门：写入 `mcp.json` 不等于可用

WorkBuddy 对每个用户级 MCP 服务器设有独立的本地信任审批门。只写入 `mcp.json` **不会**让服务器连接：未获审批的服务器不会被加载，其名称也不会出现在任何应用日志中——这一现象极易被误判为「配置格式错误」或「命令不可用」。

审批记录保存在**同一配置目录**下的 `mcp-approvals.json`，key 格式为：

```text
<sha256>::<服务器名>
```

哈希口径是**该服务器条目自身的紧凑 JSON**：保持原文件键序、无任何空白字符，且不重新序列化整个 `mcp.json`。

```js
const key = `${sha256(JSON.stringify(entry))}::${name}`;
```

其中 `entry` 即 `mcpServers[name]` 的原始对象；不得 `sort_keys`，不得使用缩进格式。value 为审批时刻的毫秒时间戳。

推论与诊断：

- **配置一改即失效**：哈希覆盖 entry 的全部字段，任何字段增删改都会产生新哈希，旧审批不再匹配。同一服务器在 `mcp-approvals.json` 中出现多个哈希属正常现象。
- **诊断未连接**：先确认 `mcp-approvals.json` 是否含该服务器当前哈希；再比较 `mcp-tool-list.json` 的修改时间是否晚于本次配置变更；最后在应用日志（`logs/main.log`、`logs/daemon.log`）中检索服务器名——出现 0 次即说明应用根本没有尝试加载。
- **`disabled: true` 的 entry 不应写入审批**。

该文件是本地命令执行的安全门，等价于用户对「运行该 MCP 服务器」的显式同意。**未经用户明确授权，不得代为生成或改写审批记录**；默认路径是让用户在应用内自行确认信任。

变更 WorkBuddy 的 MCP entry 可能触发新的信任审批；写入后应提示重启应用并重新确认 server 连接状态。

## MiniMax Code 特别处理

`~/.minimax/mcp.json` 是 MiniMax Code 本地 agent 工具的用户级 MCP 配置**生效路径**，顶层结构为 `mcpServers`，但 entry 字段比通用 JSON 配置更丰富：

- stdio 形态 entry 使用 `command`、`args`、`env`；远程形态 entry 使用 `url` + `type: "streamable-http"`，可带 `headers` 鉴权字段。
- entry 常携带 `enabled`、`configured`、`builtin`、`description`、`timeout`、`env` 等平台元数据字段，合并时必须原样保留，不得删除或改写；既有 entry 的 `env` 键值对在合并时最易被遗漏，需重点核对。
- `builtin: true` 的 entry 是 MiniMax Code 自管的内置服务；批量安装只新增或更新非内置 entry，不修改、不删除内置 entry。
- 新增 entry 时优先对照该文件内既有非内置 entry 的字段形态，不臆测平台必需字段集合。
- `~/.minimax/mcp/mcp.json` 是 legacy 文件：运行时只读取 `~/.minimax/mcp.json`，legacy 文件不参与 MCP 注册与连接；把配置写入 legacy 路径会静默不生效，不得将其作为配置目标。

该文件及同目录的 `tokens.json` 可能包含 Bearer token 或 API key：dry-run 预览、备份与报告不得原样输出这些敏感字段，也不得将其写入提交或日志。

## Qoder 特别处理

`~/.qoder/mcp.json` 是单纯的 Qoder agent 工具的用户级 MCP 配置，顶层结构为 `mcpServers`，entry 为极简形态（通常只有 `command`、`args`，可选 `type`）。合并时保持极简形态，不要注入其他平台的元数据字段。注意目标文件是 `mcp.json`，不是同目录的 `mcp-router.json`。

Qoder 系目录归属极易混淆，写入前必须逐个审计目录归属：

- `~/.qoder-cli`、`~/.qoder-cn`、`~/.qoderwork`、`~/.qoderworkcn` 等是不同产品的目录，都不是单纯的 Qoder。
- 其中 `~/.qoder-cn/mcp.json`、`~/.qoderworkcn/mcp.json` 同样真实存在，但它们不是本技能的可写目标；不得因名称相似而跨写。
- 清单中的 `~/AppData/Roaming/Qoder/SharedClientCache/mcp.json` 与 `~/.qoder/mcp.json` 是两个相互独立的配置位置，写入前必须明确本次针对哪一个。
- `~/.qoder` 目录下还有 `extensions/`、`plugins/`、`skills/`、`memories/` 等 Qoder 运行态目录；批量 MCP 安装只写 `mcp.json`，不触碰其他目录。

## TRAE Work 特别处理

TRAE Work CN 的 MCP 配置与其他 agent 不同，存在两个独立的配置层级和一个缓存目录，写入前必须区分清楚：

| 层级           | 路径                                                                                                                             | 作用                                                                        |
| :------------- | :------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| 全局配置       | `~/AppData/Roaming/TRAE SOLO CN/User/mcp.json`（Windows）<br>`~/Library/Application Support/TRAE SOLO CN/User/mcp.json`（macOS） | 所有项目通用的 MCP server 配置                                              |
| 项目级配置     | `<project_root>/.trae/mcp.json`                                                                                                  | 仅当前项目生效的 MCP server 配置                                            |
| 工具描述符缓存 | `~/.trae-cn/mcps/<scope>/<server>/tools/*.json`                                                                                  | TRAE 启动时从 server 拉取的工具 schema 缓存，**不是配置来源**，不要手动编辑 |

配置格式为标准 JSON，顶层结构为 `mcpServers` 对象，支持 stdio 与 http 两种类型：

- stdio 类型：`command`、`args`、`env`
- http 类型：`url`、`headers`（可带 `Authorization` 鉴权）

写入规则：

- 全局配置写入 `User/mcp.json`，保留既有 entries，只新增或更新目标 server。
- 项目级配置需用户在 TRAE 设置中开启"启用项目级 MCP" 开关后才生效。
- `~/.trae-cn/mcps/` 是缓存目录，TRAE 每次启动会根据 `User/mcp.json` 重新生成工具描述符；修改此目录不会改变 MCP 配置，重启后会被覆盖。
- 写入或修改 `User/mcp.json` 后，**必须重启 TRAE** 才能生效。
- HTTP 类型的 server 首次连接时，TRAE 可能弹出信任审批，需用户在应用内手动确认。

## Memorix 与第三方 MCP 调度

| 场景              | 调度规则                                                                                                                                 |
| :---------------- | :--------------------------------------------------------------------------------------------------------------------------------------- |
| Memorix full mode | 本机不默认新增 memorix MCP；日常用 memorix CLI（`--cwd`）。仅用户明确要求安装 MCP 时走 `use-memorix` platform 域，且须先声明非默认路径。 |
| 已知第三方 server | 先核对该 server 的官方 entry schema、命令、参数、环境变量和信任影响，再精确合并。                                                        |
| 未知第三方 server | 不写入；先取得可靠配置来源与用户授权。                                                                                                   |

## Future candidates

Antigravity、Gemini CLI 等仅为候选平台。Trae 已验证并收入「已知配置目标」。只有在找到可靠、可验证的 MCP 配置路径及其格式后，才可加入“可写目标”；不得因常见命名或历史印象写死路径。Qoder 系相似目录（如 `~/.qoder-cn`、`~/.qoderworkcn`）中已存在的 `mcp.json` 属于不同产品，未经归属确认与用户明确授权，不得纳入可写目标。

## 执行与验收

1. 从已知配置清单中选择实际存在且获得授权的目标，确认 JSON 或 TOML 结构。
2. 构造仅影响目标 server entry 的 dry-run 变更，明确说明会保留的字段、备份位置和可能的信任审批影响。
3. 写入后重新解析配置，确认其他 `mcpServers` 未变化，并按平台要求重启或刷新后检查 server 状态。
