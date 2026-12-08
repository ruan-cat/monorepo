# 2026-12-08 use-other-model 与 dsh、pi、喜鹊

本报告由 Cursor 云端代理完成。

模型：Grok 4.7。

读取时间：2026-12-08 22:54 起，Asia/Shanghai。上游文档对应的 Git 提交是 `deepseek-ai/deepseek-harness` 的 `da0d984`，也就是 GitHub Release `v0.2.3-alpha.4`（npm `alpha` 标签，发布时间 2026-12-05 22:21，Asia/Shanghai）。npm `latest` 仍是 `0.2.2-rc.5`（2026-11-18 21:17，Asia/Shanghai）。下面凡是写「master 文档」的，都指 `da0d984` 上的 README，不自动等于用户 Windows 桌面正在跑的那一版。

2026-12-08 23:21（Asia/Shanghai）用户同意路由政策并授权落地。落地的是硬门，不是已验证的启动命令。技能版本改为 `0.14.0`。下文第 1 节第 5 条和第 11 节保留授权前的研究包边界。

## 1. 结论

1. 喜鹊已经有一条跑通记录：`use-other-model` 方案 B 用 Claude Code 的 `claude -p`，把 `ANTHROPIC_BASE_URL` 设为 `https://magpie.ruan-cat.com`，模型设为 `group/super`。记录在技能自己的 `references/design-memory.md`，实测日期是 2026-11-28 到 2026-11-29。这次云任务没有重跑这条命令。
2. DeepSeek Harness 有官方一次任务模式：`dsh --profile headless "<任务>"`。它跑一个新会话，把最终答案打到 stdout，然后退出。这是和 `claude -p` 同一类的调度形状。npm `0.2.2-rc.5` 的 README 已经有这一行；更细的 `--json`、权限和凭据合同来自 master 的 `packages/bundle/headless/README.md`。
3. 桌面版可以打开 `dsh` 命令，菜单是 **Manage dsh Command……**。打开之后，普通 profile 的命令实现和 npm 上的 `dsh` 相同，入口都是 `runCli()`。载体不相同：桌面命令用 Electron 的 Node 模式，npm 全局命令用系统 Node。`desktop` 这个 profile 名字只属于桌面安装；npm 全局 `dsh` 不能启动它，也不能改它的插件。
4. dsh 没有去调用 `pi` 这个命令。多供应商模型适配器是 `@deepseek-ai/dsh-llm-pi-ai`，底层库是 pi-ai。`pi` 自己的命令仍然存在，而且带 `-p` / `--print` 和 `--model`。论「一条命令换一个模型」，`pi -p` 比 `dsh --profile headless` 更接近 `claude -p`。
5. 这次不能把 dsh 或 pi 写成 `use-other-model` 的新默认路径。本云环境没有 `dsh`、`pi`、`claude`，也没有喜鹊密钥。`group/super` 打到 pi-ai 的 Anthropic Messages 上是否被喜鹊接受，没有新的请求证据。技能源码保持 `0.13.0`，本包只交调研和后续合同。

## 2. 这次问的六件事

| 问题                                      | 结论                                                                                                                                                                     | 证据等级                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| 别的 agent 能不能快速打喜鹊               | Claude Code 有旧实测。OpenCode 方案 C 的模板允许写 Anthropic 兼容地址，但模板里的地址是占位符。pi 和 dsh 从协议形状上看可以指向自建网关，对 `magpie.ruan-cat.com` 未实测 | 旧实测只覆盖方案 B                             |
| dsh 能不能像 `claude -p` 一样当调研子代理 | 命令形状可以。模型不在命令行上选，而在 profile 的默认模型里。headless 默认不读桌面保存的密钥                                                                             | 官方文档，未在本机执行                         |
| Windows 桌面升到最新后能不能开 CLI        | 能开，而且是安装后的可选项，不是升级自动出现                                                                                                                             | 桌面 README。用户机器上的 About 版本这次读不到 |
| 桌面 `dsh` 和 npm `dsh` 是不是同一个 CLI  | 同一套命令实现，不是同一个可执行文件，profile 权限也不相同                                                                                                               | 桌面 README 与 CLI README                      |
| dsh 是不是包了一层 pi CLI                 | 包的是 pi-ai 库，不是 `pi` 进程                                                                                                                                          | 包说明与发布说明                               |
| 现在要不要改 `use-other-model`            | 不要。先审这份合同，再在 Windows 上做一次不落密钥的冒烟                                                                                                                  | 本报告第 8 节                                  |

## 3. 本环境实际跑过的检查

```log
uname -s
Linux

git rev-parse --abbrev-ref HEAD
dev
（随后切到 cursor/use-other-model-dsh-research-0665）

command -v skills
command -v memorix
command -v dsh
command -v pi
command -v claude
以上五条都不存在

git rev-parse --abbrev-ref --symbolic-full-name @{upstream}
fatal: no upstream configured for branch 'dev'
```

因此：

- `skills list -g -a codex` 没有执行成功。`~/.agents/skills` 在这台机器上不存在。superpowers 的 writing-plans 正文没有读到。文档结构对齐的是本仓库已有的 `docs/plan/2026-11-23-use-memorix-using-cli-to-store/`。
- Memorix CLI 不存在，按当次要求跳过 `memorix session context`。没有调用 `memorix_session_start`。
- `set_session_title` 不在本会话工具列表里。本会话是 Cursor 云任务，不是 deepseek-harness 面板。没有改用别的改名命令冒充它。
- 没有创建仓库外的 git worktree。分支按 Cursor 云任务要求从当前 `dev` 拉出。

## 4. 两个叫 magpie 的东西

本仓库说的喜鹊是 `https://magpie.ruan-cat.com`。方案 B 写死这个源站，客户端自己补 `/v1`，四个模型变量一起写成 `group/super`。

公开网上另有 yetone 的 usemagpie.ai，以及 Apache Magpie。它们会写「把 dsh 指到本机 `127.0.0.1:3425`」。那是另一套网关。本报告的后续动作都不使用那套地址，也不把 usemagpie.ai 的配置抄进技能。

## 5. 现有技能已经覆盖的调用面

`ai-plugins/common-tools/skills/use-other-model/SKILL.md` 版本 `0.13.0`。用户没点名时走方案 B。

| 路径                      | 和喜鹊的关系                                                              |
| ------------------------- | ------------------------------------------------------------------------- |
| A，MCP                    | 取决于连接器，技能没有喜鹊专用 MCP                                        |
| B，`claude -p`            | 已记录打到喜鹊 `group/super`，退出码 0，`modelUsage` 含这个 id            |
| C，OpenCode 指定 provider | 模板可以写 Anthropic 兼容 base URL。对喜鹊源站没有和方案 B 同级的实测记录 |
| D，OpenCode 默认模型      | 不经过喜鹊                                                                |
| E，Cursor Task            | 用宿主模型清单，不经过喜鹊                                                |

2026-11-15 的事故已经说明：再加一条委托路径时，等待、验收和工作树冻结必须同时写清。见 `.agents/skills/record-bug-fix-memory/2026-11-15-use-other-model-git-commit-conflict.md`。这次不把未实测的 dsh 插进 A-E。

方案 B 里还有一条和 dsh 名字容易混的事实：云上 `dshsvc` 用 QQ 私聊问密钥，问完才启动 `claude -p`。那个 `dsh-admin-dm` 是本仓库云主机上的管理命令，不是 DeepSeek Harness 的 `dsh --profile headless`。

## 6. dsh headless 和 `claude -p` 对齐到哪

官方入口（`apps/cli/README.md`，`0.2.2-rc.5` 的 npm 说明里同样有这一行）：

```sh
dsh --profile headless "run the tests"
```

`dsh headless` 是按 profile 名启动，和 `--profile headless` 是同一类入口。master 上的 headless 包把合同写成：

- 一次调用一个任务。任务来自位置参数，或在省略参数时来自 stdin。空白任务直接失败，退出码 1。
- 默认 stdout 只有最终答案。推理增量走 stderr，前缀是 `dsh: reasoning:`。
- `--json` 把 stdout 换成按行 JSON。流以 `session` 开始，以 `final` 结束。完成要同时满足进程退出码 0 和 `final.reason.kind === completed`。工具结果 `completed` 只表示工具返回了，里面的 shell 仍可能非零。
- `--session-id` 可以接着上次会话，但工作目录、是否子代理会话、agent preset 对不上就拒绝。
- `--permission-mode` 和 `--approval-policy` 只作用于这一次，不改保存的 profile。无人值守时文档给出的监督例子是 `--permission-mode workspace-write`。`--approval-policy never` 会拒绝还要人批准的调用。
- 文档明确建议：一个实现任务配一个 Git worktree，任务从 stdin 进去，stdout 收 JSON。发布动作留在监督方。

和 `claude -p` 的差距：

| 能力               | `claude -p` 方案 B                        | `dsh --profile headless`                                                                                                             |
| ------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 一次进程、打完退出 | 有                                        | 有                                                                                                                                   |
| 命令行指定模型     | `--model group/super`，四个环境变量一起锁 | master 文档的 headless 字段表没有 `--model`。新会话读 `@deepseek-ai/dsh-agent-default-model` 的 `provider` 和 `model`                |
| 密钥从哪来         | 当次环境变量，问完即用                    | headless 模板默认关掉凭据库。API key 路线依次看启动环境、当前目录 `.env`、`$DSH_HOME/.env`。桌面里保存的密钥默认被忽略，文件本身不改 |
| 结构化输出         | `--output-format json`                    | `--json`                                                                                                                             |
| 对喜鹊的请求证据   | 2026-11-29 有                             | 没有                                                                                                                                 |

headless 包自己写的限制里，和 Windows 调研任务直接相关的一条是：带额外可写目录时，ACL 后端会在工具要起子进程时拒绝这次调用；模型请求本身仍会发出。文件系统工具另有授权检查。大规模改仓库前要先读本机 `dsh --profile headless --help`，不要拿 master 文档代替本机帮助。

## 7. 桌面命令和 npm 命令

master `apps/desktop/README.md` 写明：

- **Manage dsh Command……** 在 **Check for Updates……** 下面，提供 Install、Repair、Remove。
- Windows 把命令登记到当前用户 PATH。已经有一条 `dsh` 时，切换前要确认。优先级更高的那条会报出它所在的位置。
- 装完要新开一个终端，再跑 `dsh --version`。
- 这条命令使用桌面已安装的运行时，桌面关着也能跑，并且不会打开桌面窗口。
- 实现上，`resources/runtime/cli/bin/dsh.cmd` 用桌面的 Electron 可执行文件加 `ELECTRON_RUN_AS_NODE=1` 去跑普通 CLI 分发。普通 profile、配置和插件命令与 npm `dsh` 使用同一套实现。
- 版本跟着这次安装的桌面版本走。桌面的版本决策写着 Electron 和 `@deepseek-ai/dsh` 使用同一个精确版本。
- `desktop` profile 由 Electron 持有。npm 安装的 `dsh` 不能启动它，也不能改它的插件。桌面自带的那条命令，要在程序完全退出之后，才能 `dsh plugin --profile desktop ...`。

所以「升到最新就能在终端打 `dsh`」要拆开看：

1. 升级桌面不会自动保证 PATH 里已经有命令。要自己在菜单里 Install。
2. 若用户另外执行过 `npm install -g @deepseek-ai/dsh`，`where dsh` 可能先命中 npm 那条。那条的版本是 npm 标签，不是桌面 About 里的版本。
3. 桌面里配好的模型不会自动成为 headless 的默认模型。headless 是另一个 profile：`$DSH_HOME/profiles/headless`。
4. 2026-11-29，yetone/magpie 的 issue 8197 记录过一种 Windows 垫片：`dsh --version` 把桌面窗口拉起来并且不退出。当时环境写的是桌面 `0.25.2`、内置 CLI `0.2.1-rc.4`。当前官方 README 写的是命令不打开桌面。本机没有复现。用户打开命令后的第一下验收就是：`dsh --version` 打印版本并退出，窗口不出现。

社区讨论 `#14609`（2026-11-30）声称：桌面 `0.2.2-rc.5` 里打包的 pi-ai 是打过补丁的 `1.3.0`，同版本 npm CLI 解析到的是未打补丁的 `1.5.2`。这是讨论区陈述，本云环境没有拆 `app.asar` 核对。它只说明一件事：就算 `dsh --version` 数字相同，模型适配器字节也不要假设桌面和 npm 完全一致。冒烟要记录 `where dsh` 的完整路径。

发布通道也不要捏成一个「最新」：

- npm `latest` / `next`：`0.2.2-rc.5`
- npm `alpha` 与 GitHub `v0.2.3-alpha.4`：`0.2.3-alpha.4`，发布说明里有「pi-ai 升到 1.8.0」
- 桌面更新频道在设置里分 Stable、Development，以及要解锁才出现的 Nightly

用户说的「桌面版到了最新版」要以 About 面板和 `dsh --version` 为准。本报告不猜测那台 Windows 机器现在的频道。

## 8. pi CLI，以及它和 dsh 的关系

`@deepseek-ai/dsh-llm-pi-ai` 的包说明第一句是：用 pi-ai 把模型请求转到多个供应商、OpenAI 兼容网关或自建服务。发布说明里的升级对象也是 pi-ai 这个库。仓库代码搜索 `pi-coding-agent` 和 `@mariozechner/pi` 没有命中。dsh 的代理循环是自己的 headless runner 加上 `dsh-base`。

`pi` 命令是另一件产品。`badlogic/pi-mono` 的 `packages/coding-agent/src/cli/args.ts` 在 main 上仍解析：

- `--print` / `-p`：非交互，处理提示后退出
- `--model`：模型 id，可以写成 `provider/id`
- `--provider`
- `--mode json`

README 例子包括 `pi -p "Summarize this codebase"`，以及限制工具的 `pi --tools read,grep,find,ls -p "..."`。模型配置在 `models.json`，自定义网关可以声明 `anthropic-messages`，字段名是 `baseUrl`。这和 dsh 配置里的 `baseURL` 不是同一个文件。

因此：

- 「pi 可以用 CLI 快速调度」成立，依据是它自己的 `-p`。
- 「dsh 也可以一次任务打完就退出」成立，依据是 headless profile。
- 「dsh CLI 就是 pi CLI」不成立。
- 若目标是「每次临时换一个喜鹊模型 id」，`pi -p --model` 的开关更齐。若目标是「和桌面同一套 profile、插件、权限和会话恢复」，headless 更接近，但模型要先写进 headless profile 的默认选择。

## 9. 喜鹊接到 dsh 或 pi 时，文档能确定什么

dsh 的 pi-ai 适配器允许一条目录里没有的路由。这种路由必须自己写 `api`、`baseURL` 和 `models`。路由名如果正好叫 `anthropic`，会继承 pi-ai 自带目录；`models` 列表会整表替换该路由的目录。喜鹊的 `group/super` 不在官方 Claude 目录里，所以应使用单独的路由名，避免换掉内置 `anthropic` 路由。

同一份 README 写明：`anthropic-messages` 拉模型列表时，`baseURL` 带不带 `/v1` 都会被归一；真正发模型请求时，`baseURL` 原样使用，不再做这次归一。方案 B 对 Claude Code 的要求相反：只写源站，让客户端自己补 `/v1`。这两套拼法不能互相抄。在 Windows 冒烟看到真实请求 URL 之前，本报告不给出可以粘贴进 `cordis.patch.yml` 的喜鹊地址。

headless 新会话用的默认模型配置形状（官方例子，不是喜鹊配置）是：

```yaml
- name: "@deepseek-ai/dsh-agent-default-model"
  config:
    provider: deepseek
    model: deepseek-chat
```

密钥引用用 `apiKeyEnv`，值不要写进 yaml。headless 默认不读桌面凭据库，所以只在桌面 Models 页面里填过的 key，不够让 headless 发出去。

pi 侧对应的是 `models.json` 里的自定义 provider，`api` 取 `anthropic-messages`，`baseUrl` 同样要等冒烟确认。不要把 dsh 的 yaml 嵌进 pi 的 json。

## 10. 能不能承担大规模调研子代理

可以当成候选，不能当成已经验收的子代理。

适合交给它的形状，和 headless 文档里的监督例子一致：

1. 监督方冻结目录、问题清单和报告路径。
2. 一个任务一个工作目录。任务从 stdin 送入。
3. 用 `--json` 留下事件流。
4. 监督方同时看退出码和 `final.reason.kind`。子代理写的「已完成」只是候选。
5. 发布、合并和技能改动留在监督方。

现在还不适合写进技能默认路由的原因：

- 没有喜鹊请求的新证据。`group/super` 是网关聚合 id。pi-ai 可能带上 thinking、工具或 beta 头，网关背后的模型不一定接受。方案 B 能过，不证明这条适配器能过。
- 模型选择在 profile，不在单次命令。连续两个调研若要换模型，会改到同一份默认配置，和「一次命令一个模型」不是一回事。
- headless 默认 stdout 没有中间工具输出。调研过程要留证据，必须显式 `--json`，并接受字符串截断（终稿 `final` 除外，其余字符串 8 KiB）。
- Windows 额外目录授权还有未在本机验证的子进程限制。
- 技能设计记忆第 2 节禁止为了「更稳」先写一套启动器。没有原始命令失败，就不新增脚本。

## 11. 对技能怎么迭代

本包不改 `ai-plugins/common-tools/skills/use-other-model/`。

建议的下一包，要等用户认可 `spec.md`，并且 Windows 冒烟记录进 handoff 之后再做：

- 保持方案 B 为默认。用户没有点名 dsh 或 pi 时，不要改走它们。
- 通过冒烟之后，只加一条用户点名才进入的参考，不新增默认字母路由。参考文件放在技能目录内，用相对路径。不写本机绝对路径，不链接 `docs/plan/`。
- 参考里只保留已经在那次冒烟里出现过的命令、base URL 拼法和模型 id。冒烟失败的拼法写成禁止项。
- 不新增 PowerShell 或 Node 启动器，除非那次原始 `dsh` 或 `pi` 命令本身失败，并且失败和脚本能一一对应。
- 验收仍由主代理做。退出码 0 不够。dsh 还要看 `final.reason`。pi 还要看 stdout 里的模型身份。
- 改技能正文时同步 `metadata.version`，并用 `release-ai-plugins` 已有的 registry 脚本更新 `ai-plugins/skill-registry.json`。

在冒烟之前改技能，会把未证实的网关拼法发给以后的代理。这比少一条路由更贵。

## 12. 来源

- https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/apps/cli/README.md
- https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/bundle/headless/README.md
- https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/apps/desktop/README.md
- https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/llm/llm-pi-ai/README.md
- https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/packages/core/agent-default-model/README.md
- https://github.com/deepseek-ai/deepseek-harness/releases/tag/v0.2.3-alpha.4
- https://www.npmjs.com/package/@deepseek-ai/dsh
- https://github.com/badlogic/pi-mono/blob/main/packages/coding-agent/src/cli/args.ts
- 本仓库 `ai-plugins/common-tools/skills/use-other-model/SKILL.md`
- 本仓库 `ai-plugins/common-tools/skills/use-other-model/references/design-memory.md`
- 本仓库 `ai-plugins/common-tools/skills/use-other-model/references/claude-code-launch-templates.md`

讨论区只作线索，不当成已复核事实：

- https://github.com/deepseek-ai/deepseek-harness/discussions/14609
- https://github.com/yetone/magpie/issues/8197
