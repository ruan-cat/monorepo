---
name: release-ai-plugins
description: >-
  Use when releasing or upgrading the common-tools, dev-skills, or low-frequency-skill plugins, synchronizing
  Claude/Cursor/Codex manifests and marketplaces, updating CHANGELOG files, validating
  README and installation-document consistency, or generating/checking the
  skill-registry.json discovery manifest for Skill Router MCP.
  当用户要求插件发布、版本升级、更新日志、manifest、marketplace、README 一致性、
  skill-registry.json、MCP skill registry 或 registry stale 校验时使用。
  完整技能迭代发布涵盖校验、提交、推送、CI、双机更新、同步 main，成功后主动核查仍使用旧规则的活动线程并定向提醒重读。
metadata:
  author: github.com/ruan-cat/monorepo
  version: "5.1.2"
  dependencies: "git-commit git-worktree rebase2main init-ai-md"
---

# AI Plugins 发布流程

完整发布默认包含 Windows 本机已配置的 Magpie 公共指令检查和按需分发，无需再点名其他技能。发布脚本复用全局安装的 `init-ai-md/scripts/sync-instructions.mjs`，不重复调用安装命令。只更新已分配的目标，不执行 `--link`，不创建新关联。首次接入或调整范围另用 [install-skills](../install-skills/SKILL.md)。只做本地版本准备或预检时不安装、不分发。

从 5.0 起，完整发布（`sk,9`）在 main 的 Release 成功后，自动更新 Windows 本机正式 Git 市场已启用的 Codex 插件。只对上版已信任且声明与独立脚本均未变化的消息钩子续审。新脚本、来源不符或未经信任时停在审阅，禁止绕过信任。检查 `CODEX_PLUGIN_CHECK` 中实际安装版本、信任与正反例回执。插件阶段中断时只按 [单独恢复插件验收](references/full-skill-release-workflow.md#单独恢复插件验收) 处理，不重复发版。需要保留旧插件时，发布前先禁用对应插件，或只做本地版本准备。

**完整技能迭代发布**直接打开 [完整流程](references/full-skill-release-workflow.md)。首次推送前核对回收授权，获准删除的新短期检查点首推用 `publish --temporary`。准备、审阅提交后用 `scripts/complete-release.mjs` 发布。只要求版本更新或本地检查时，继续以下本地流程，不推送、不安装、不回收。

**发布通过后仍须 [逐项回收](references/full-skill-release-workflow.md#发布后回收)**。双机、分发、Release、插件验收和远端 dev/main 双包含通过后，主代理从主检出用 `git-worktree` 收尾。获准删除的普通独占 work 远端用 `finish --cleanup-remote`。逐项回读检出、本地和远端分支，再报 `COMPLETED`、`RELEASED_WITH_RETAINED_RESOURCES` 或 `RELEASED_CLEANUP_PENDING`。清理中断只补清理，不重发。

**发布成功后由主代理主动执行 [在用线程复查](references/full-skill-release-workflow.md#发布后复查在用线程)**，无需用户另行提醒。收到 `SKILL_RELOAD_CHECK` 且完整流程退出 0 后，只对仍在用本次旧规则、相关工作尚未结束的线程，在授权内定向提醒重读新版。发送前复核并去重。已完成、已处理、已用新版或证据不足的线程不打扰。脚本不会代发消息。

本地版本准备使用同目录的
`scripts/release-ai-plugins.ps1`；默认 DryRun，只有显式 `-Apply` 才允许写文件。
`ai-plugins/skill-registry.json` 的唯一 canonical authority 是
`scripts/generate-skill-registry.mjs`。兼容入口 `scripts/generate-skill-registry.ps1`
只把既有 `-Check/-Apply` 参数转发给 Node，不得再包含 SKILL.md 解析、JSON 序列化、缩进、
转义或行尾规范化逻辑。任一脚本失败，或最终验收未通过，都不得声称发布完成。

人读目录可用 `node scripts/generate-skill-catalog.mjs --check` 独立核验。它直接读取三处分发入口，不能代替过渡期的清单检查。

## 兼容性和版本

升版前对照上一已发布版本和本次实际差异，核对各技能的调用契约、默认权限、旧入口、参数与兼容层。按完整流程的累计复核处理漏标。对受支持旧用法失效的技能，主动说明版本影响，在 CHANGELOG 写明旧行为、新结果、受影响对象及迁移方法。依据项目约定分别判断技能版本与插件集版本，不因一条感叹号自动升整套主版本，也不因只有 Markdown 就默认 patch。

插件提前升级或安装中断后，版本相同也要按单独恢复流程核验信任。已授权的 `--apply` 可用本机上次验收记录与 Codex 保留的信任交叉核对。`--check` 只读。

## 先核对正在执行的命令

- 默认只推一笔待发提交。要一起交付已授权的本地未推提交时，按 [完整流程](references/full-skill-release-workflow.md#共享目录和模型接管) 逐笔审阅并用 `--include` 锁定完整有序清单，不自动带入本地历史。

- 新的独立迭代在任务 Worktree 完成修改、验证和提交。主检出的 dev 只整合发布，按 [完整流程](references/full-skill-release-workflow.md) 用 `--integrate` 指定已核对的基线。已有本轮修改留在原检出，目标已在 dev 时保留原入口。

- 共享工作区可以并行开发和提交。准备版本时显式指定本轮技能，核对共享清单和生成物的差异归属。完整发布用审阅时记录的 SHA，其他会话的未提交、未跟踪和暂存文件原地保留。不要要求清场、代提交或复制整仓。见 [并发发布](references/full-skill-release-workflow.md#共享目录和模型接管)。

- 新技能保留首发版本和 README 校验：已有 `1.0.0` 时用 `-NewSkill example-skill -SkillVersion example-skill=1.0.0`，两处同名，先预演。省略 `-NewSkill` 会失去该校验。
- Windows Magpie 的 `sync-instructions.mjs --check` 返回 **2 = 已分配正文待同步**。完整发布满足下列前置条件后，由脚本执行一次 `--sync`，再 `--check` 到 0；1 是失败。不要套用云任务谓词的退出码。

## 按请求选入口

| 可以直接这样说                                                   | 执行与停止点                                                                                                  |
| :--------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------ |
| 「只查 registry stale，别写文件。」                              | 执行 [Node `--check`](#ci-workflow-维护契约)，回报退出码及首个差异，到此停止。                                |
| 「检查技能目录有没有过期，先别改文件。」                         | 执行 [目录只读检查](#技能目录与中断恢复)，区分清单错误和目录差异，报告后停止。                                |
| 「这两个技能准备发新版，先让我看计划。」                         | 明确根目录、技能、版本、变更级别和说明，走 [本地预演](#本地版本准备入口)。核对待改技能和文件，停在 Apply 前。 |
| 「按审过的计划写入发布文件，只做本地准备。」                     | 用原参数改为 `-Apply`，按 [验收清单](#验收清单) 核对实际 diff、Registry 和目录，到此停止。                    |
| 「把技能改名并搬到另一个插件，先看发版计划。」                   | 走 [Skill transition](#skill-transition)，核对 HEAD 来源与 working tree 目标。冲突或旧目录残留时停在写入前。  |
| 「完整发布本次技能迭代，等 CI、本机与主力机更新，再同步 main。」 | 逐项核对授权，按 [完整流程](references/full-skill-release-workflow.md) 准备、审阅提交、预检并执行。           |
| 「我只要从这个 URL 安装或更新现有技能。」                        | 走 [install-skills](../install-skills/SKILL.md)。                                                             |

本地 Apply 后回报变更文件、版本、Registry、目录和 `git diff --check` 的实际结果。客户端 smoke test 缺证据时标为“未验证”。部分写入时按 [中断恢复](#技能目录与中断恢复) 处理，禁止重复升版。

完整发布在 dev 推送前中断时，先核对已审阅 SHA、暂存区和远端 dev/main，再按完整流程决定是否重新预检。推送是否成功不明，先查远端。dev 已推送时，按原 SHA 核对 dev/main、工作流、安装与分发输出、残留进程及专用 stash，只处理已确认尚未执行且获授权的步骤。CI 或 Registry Check 红灯停在安装前，main 的 Release 红灯保留失败结论。

完整发布两端返回后，本机两组安装成功且已有 Windows Magpie 配置时，保持桌面端退出，先核对全局脚本、辅助文件和清单与发布 SHA 一致。`--check` 返回 0 继续，返回 2 才跑一次 `--sync` 并复核。复核 `--check` 必须返回 0。仍有差异、文件不符或同步失败时停止并保留最后成功阶段。未配置或本机被 safe-delete 拦截时记录跳过，不使用 `--link`、不扩大既有分配，也不手动重复完整脚本已执行的动作。按完整流程保留本机拦截和主力机失败的例外，满足其他门禁时仍同步 main。

## 固定输入

- `-Version`：插件主版本，必须为 `MAJOR.MINOR.PATCH`。
- `-Skill`：确实修改过的 skill 名称，多个用逗号分隔；省略时由脚本根据 Git 变更自动发现。不要把 `-Skill` 写两次。Windows PowerShell 5.1 会报 `ParameterAlreadyBound`。
- `-ChangeType`：`added`、`major`、`minor` 或 `patch`，用于升级每个被修改 skill 的
  `metadata.version`。
- `-Summary`：写入三个 CHANGELOG 的简短说明。
- `-NewSkill`：新增 skill 名称；对应插件根 README 必须先包含该名称。
- `-Apply`：明确允许写文件；未指定时为 DryRun。
- `-RenameSkill old=new`：技能改名，多组用逗号分隔。旧 id 必须已从 working tree 消失。`-NewSkill`、`-MoveSkill`、`-RemoveSkill`、`-SkillVersion` 同样只接受逗号，不要重复写同一个参数。
- `-MoveSkill id=plugin`：技能跨插件迁移；id 不变，目标 plugin 只允许三个已知值。
- `-RemoveSkill id`：删除技能；Apply 时同时删除目录与 registry entry。
- `-SkillVersion id=x.y.z`：精确设置版本，不参与 bump；用于 transition 与本次显式发布的技能。
- `-RepositoryRoot path`：显式注入仓库根（测试与受控脚本使用）；省略时保持向上发现。

## Skill transition

transition 从 **HEAD skill tree** 读取 `from`、从 **working tree** 读取 `to`：

| 参数            | 解析规则                                                                      |
| :-------------- | :---------------------------------------------------------------------------- |
| `-RenameSkill`  | 旧 id 只在 HEAD；新 id 只在 working tree；plugin 变化时规范化为 `rename-move` |
| `-MoveSkill`    | id 不变；源 plugin 来自 HEAD；目标 plugin 由参数给出                          |
| `-RemoveSkill`  | 旧 id 只在 HEAD；Apply 时删除残留目录                                         |
| `-SkillVersion` | 精确版本优先；未指定时迁移目标保留已有版本，普通升级按 `-ChangeType`          |

冲突、重复 id、非法 plugin/semver、rename 后旧目录残留，都在写盘前非零退出。DryRun 只列
旧 entry 删除、新 entry 添加、plugin 出入、版本、README、CHANGELOG、Registry 与技能目录计划，零写入。

Apply 顺序固定：先落盘 move/remove 的目录结构，再写 SKILL.md 与 JSON/CHANGELOG/README，
最后按下方顺序生成 Registry 与技能目录。`Write-Atomic` 在目标存在时使用
`[System.IO.File]::Replace`，目标不存在时才 `Move-Item`；中断不得留下只剩 `.tmp` 的状态。

## `-NewSkill` 的版本升级行为

对已有版本、未指定精确版本且非迁移目标的 `-NewSkill`，脚本**按 patch 升级 `metadata.version`**（源码语义
`if ($isNew) { $type = "patch" }`），`-ChangeType` 对新技能不生效。这意味着即使新技能以
`1.0.0` 起步首发，Apply 后也会被升级为 `1.0.1`。

- 调用方必须预知该行为：为技能编写的契约测试若断言版本号，应使用语义化版本正则
  （如 `/version: "1\.0\.\d+"/`），不要 pin 死字面量，否则发布后测试转红。
- 保持 `1.0.0` 首发时，先确认新技能的头部已有该版本，再显式传 `-NewSkill example-skill -SkillVersion example-skill=1.0.0`（两处替换为同一真实 id）。这样保留新增技能 README 阻断校验，避免自动发现其他人的修改。缺少版本的新技能会先初始化为 `0.1.0`，不要假定精确参数会覆盖这个分支。
- 旧用法只传 `-Version` 和 `-Summary` 会触发 Git 自动发现，且没有新增技能 README 阻断校验。即使 registry 会全量生成，也不能靠这个简写保证首发版本。预演中逐项核对版本、README 与变更范围。

## 强制执行顺序

1. 核对输入、Skill 所属 root 及每个 `SKILL.md` 的 frontmatter。
2. 只升级本次确实变更的 Skill `metadata.version`，不得顺手升级其他 Skill。
3. 同步九个 `plugin.json`、Claude/Cursor 两个带版本 marketplace；校验 Codex marketplace 和三个 Codex manifest 的专属字段。
4. 更新三个插件 CHANGELOG；新增 Skill 先通过对应插件 README 阻断校验。
5. 全部版本和发布文件写完后，调用一次 `generate-skill-registry.ps1 -Apply`，再调用一次 `generate-skill-catalog.mjs --apply`。
   目录 CLI 内部先运行一次 `generate-skill-registry.mjs --check`，再生成目录并回读。发布主脚本不再额外调用 `-Check`。
6. 完成既有 JSON、版本、README、CHANGELOG、安装文档和 `git diff --check` 验收。

多 Skill 批量发布不得在 changed-Skill 循环中重复生成 registry。Generator 始终从三个
Skill roots 全量扫描当前 working tree；新增、删除、重命名分别表现为 entry 增加、消失和
旧 id 消失/新 id 出现。

## Registry 文件契约

`ai-plugins/skill-registry.json` 是与 Skill tree 同一 Git commit 提交的 generated discovery
manifest，不是人工维护的第二真源。v1 只包含 `schemaVersion`、固定 `roots` 和每个 Skill 的
`id`、`plugin`、`name`、`description`、`version`、`entry`。

- Node generator 只使用内置模块，不依赖 pnpm install 或第三方 serializer。
- 读取 `SKILL.md` 后先把 CRLF/CR 统一为 LF；frontmatter parser 只支持本技能实际使用的窄子集，
  不尝试实现通用 YAML。未知或非法结构直接失败。
- 为避免基础设施迁移同时改变既有 discovery 文本，`description` 的 `>` / `>-` / `|` / `|-` block
  都沿用当前 registry 的折叠语义：普通行以空格连接，空段落保留一个换行标记；这不是通用 YAML literal-block 实现。
- Skill id 仅允许 `[a-z0-9-]`，因此固定排序使用直接字符串比较，不使用 locale-sensitive 排序。
- canonical JSON 唯一定义是 `JSON.stringify(registry, null, 2) + "\n"`；不再为 Windows PowerShell
  5.1、PowerShell 7 或 HTML-sensitive 字符维护 serializer 补丁。
- 输出必须确定性：UTF-8 无 BOM、LF、两空格缩进、固定属性顺序、固定 id 排序和末尾一个换行。
- 不得写入时间戳、当前分支、commit SHA、绝对路径、Cloudflare 字段或正文副本。
- 不枚举 `references`、`templates`、`examples`；这些文件由云 MCP 在选中 Skill 后按同一 exact commit SHA 按需读取。
- Node `--check` 只比较 generator 的 canonical 文本，不写文件；stale、缺失、重复 id、非法 frontmatter、
  版本不合法或 entry 无效都必须非零失败，并输出 `--apply` 修复命令；stale 时打印首个差异行便于定位。
- PowerShell `-Check/-Apply` 仅是兼容别名，必须转发到 Node `--check/--apply`，不得形成第二套生成逻辑。
- Skill registry stale、entry/version 与 `SKILL.md` 不一致，或批量发布重复调用 generator，均属于禁止完成条件。

## 技能目录与中断恢复

[`ai-plugins/docs/skills-catalog.md`](../../../docs/skills-catalog.md) 的名称、版本、描述和入口来自已校验的 Registry，必要依赖来自对应 `SKILL.md` 的 `metadata.dependencies`。两份生成物都禁止手改。仓库根的只读检查命令如下。

```bash
node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --check
```

完整发布的 `complete-release.mjs` 也在访问远端分支前执行这条命令。Registry 校验失败、目录缺失或过期均须停止，报告非零退出码及出错路径或差异。只要求检查时到此为止，不写文件、不推送、不安装。

若本地 Apply 已写入版本后中断，保留现场并核对 `git diff`、实际版本、清单、CHANGELOG 和 README。不要重跑升版。仅在已有本地写入授权并确认来源后，按以下顺序恢复。

1. 先用 [独立检查](#ci-workflow-维护契约) 核对 Registry。仅在它缺失或过期时，修正来源并运行 `node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.mjs --apply`。
2. Registry 确认有效后，运行 `node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --apply`。目录已一致时不会重写。
3. 重新执行上面的目录只读检查和原有发布验收。任一步失败立即停止，列出已写内容和未通过的检查。

## CI Workflow 维护契约

固定维护入口是 `.github/workflows/ai-plugins-skill-registry-check.yml`。它保持只读 `-Check` 契约，
并覆盖三个 Skill roots、Registry、技能目录、导航文档、`.ps1` 兼容入口、`.mjs` generator 和 workflow 自身。禁止写回、提交或推送。

- Ubuntu 与 Windows 均保留 Registry 兼容入口的独立检查，再运行目录 CLI `--check`。两项均只用 Node 内置模块，导航测试随下列已安装依赖的作业运行。
- `transition-powershell` 与 `transition-pwsh` 两个 job 分别在 `windows-latest` 上用
  `powershell.exe` / `pwsh.exe` 运行 `tests/release-ai-plugins`；任一链路失败即阻塞发布，不允许 skip。
- path filter 必须覆盖 release 主脚本、`skill-transitions.ps1`、`tests/release-ai-plugins/**` 与
  `tests/vitest.config.ts`。
- CI 固定使用仓库 `engines.node` 的最低支持版本；generator 只使用 Node 内置模块，不安装项目依赖。
- 只修改 Skill 正文、`metadata.version`、reference/template/example 时，不需要改 workflow；path filter
  会触发检查，registry 由 release Apply 集中生成。
- 修改 generator 路径、CLI 参数、扫描 roots、registry schema、Node 最低版本、CI 权限或触发范围时，必须在同一变更中更新该 workflow。
- release 主脚本的既有静态 gate 继续校验 wrapper 路径、只读 `-Check` 与 `contents: read` 等核心契约；
  `.mjs` 自身路径由 workflow 显式列入触发范围，wrapper 在 generator 缺失时也必须非零失败。

因此未来维护不依赖“记住一个文件”：常规 Skill 更新由 path-scoped CI 自动覆盖；基础设施契约变化必须把
workflow、wrapper、Node generator 与 registry 放在同一变更中。这里不扩张 release 主脚本的职责去解析 Node 实现细节。

独立诊断优先直接执行 Node generator：

```bash
node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.mjs --check
```

兼容旧调用方：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-registry.ps1 -Check
```

## 使用边界

明确要求完整技能迭代发布时，按 [完整技能迭代发布流程](references/full-skill-release-workflow.md) 串联下述本地步骤、提交、推送、CI、安装与同步。普通版本更新及本地检查不触发远端流程。

本技能负责插件版本号、CHANGELOG、三平台清单、README/安装文档同步，以及本地 working tree
到 deterministic registry 的生成与校验。PowerShell 负责本地版本准备；Registry 生成器负责规范化 JSON。
提交后的推送、工作流检查、安装、分支同步与索引回读由 [完整发布脚本](scripts/complete-release.mjs) 执行。

维护完整发布脚本的导入或注入接口时，同步核对仓库内 `packages/skill-check/tests/installation-contract.test.ts` 的隔离安装副本、模块导出和外部操作限制。推送前运行 `pnpm --filter @ruan-cat/skill-check exec vitest run tests/installation-contract.test.ts`，验证真实模块加载和 Magpie 同步顺序。

它不负责 GitHub commit SHA 解析、Cloudflare KV/R2 发布、Worker 部署、MCP session/cache 或增量 registry 数据库。

涉及 marketplace 时，先建立“客户端 → marketplace → plugin manifest → 已发布组件 → 安装/更新/卸载文档
→ 真实验证命令 → 清理动作”的映射。Claude Code、Cursor、Codex 的 schema、hooks、commands、agents、
路径和安装命令必须分别核对，不能互相复制。静态 JSON/schema 校验只是前置门禁；取得真实客户端
CLI 或官方安装验证后才能标记已验证。受账号、客户端或环境限制无法取得证据时，必须明确记录“未验证”。

## 版本与文件契约

- 插件主版本来源是 `.claude-plugin/marketplace.json` 的 `metadata.version`，必须同步到 Cursor marketplace
  与九个 `plugin.json`；Codex marketplace 不得虚构版本字段。
- Skill 的 `metadata.version` 独立演进，只在该 Skill 确实变化时升级。
- Registry 与目录各由对应 Node `.mjs` 写入，均在发布白名单内。PowerShell wrapper 只适配 Registry 的兼容命令。
- 参考字段矩阵、CHANGELOG 格式、Codex smoke test 和 exact-commit 规则见
  [`references/release-contract.md`](references/release-contract.md)。

## 本地版本准备入口

在仓库根目录执行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ai-plugins/common-tools/skills/release-ai-plugins/scripts/release-ai-plugins.ps1 `
  -Version 10.1.0 -ChangeType minor -Skill release-ai-plugins `
  -Summary "强化发布流程并生成 Skill Registry" -DryRun
```

确认 DryRun 输出并获得本地写入授权后，将 `-DryRun` 替换为 `-Apply`。两个参数互斥。对于本 Skill 自身的行为大变更，
`-ChangeType major` 升级本 Skill；插件主版本仍按整个插件系统的发布级别单独决定。

## README 与安装文档

发布时至少检查：

- `ai-plugins/docs/README.md`
- `ai-plugins/docs/use-vercel-skills-install.md`
- `.claude-plugin/README.md`
- `.cursor-plugin/README.md`
- `.agents/plugins/README.md`
- `ai-plugins/low-frequency-skill/README.md`
- 根 `README.md`

安装命令和 source 路径必须使用 `ai-plugins/...`，不得残留 `claude-code-marketplace/`；新增 Skill
还必须出现在对应插件根 README。

## 禁止完成条件

- 漏改任一 manifest、marketplace、CHANGELOG 或新增 Skill README。
- Skill tree 已变更但 registry stale、registry 不是 Node generator canonical 输出，或 entry/version 与真实 `SKILL.md` 不一致。
- 技能目录缺失、过期、入口或依赖无效，或写后回读失败。
- PowerShell wrapper 再次出现 JSON serializer、HTML escape、缩进重算或 CRLF canonicalization 逻辑。
- 仅凭构建成功、JSON 解析、口头说明或 `git status` 声称完成。
- 用 registry 自身字段冒充 source commit，或把 CI 自动修复/Cloudflare 同步当作 release 步骤。

## 验收清单

- [ ] DryRun 输出 Skill、十二个 JSON、三个 CHANGELOG、README、Registry 和目录计划且零写入。
- [ ] Apply 时 Registry 生成和校验各一次，随后目录生成及回读通过，批量发布也遵守相同次数。
- [ ] PowerShell 兼容入口只转发参数，不含任何 registry 文本/JSON 处理逻辑。
- [ ] `.github/workflows/ai-plugins-skill-registry-check.yml` 保持只读核心 contract，且显式监听 `.mjs` generator。
- [ ] Ubuntu 与 Windows 使用同一 Node 版本执行 Registry 和目录只读检查均通过。
- [ ] registry 可解析、确定性重生成无 diff，entry 均为有效 POSIX repo-relative `SKILL.md` 路径。
- [ ] Codex/Claude/Cursor 字段矩阵、安装文档和真实 smoke test 证据已核对；无法取得的证据标为“未验证”。
- [ ] 本次计划路径的 `git diff --check` 通过，发布提交只包含本轮已审阅内容。
- [ ] 仅完整发布成功后，主代理已复查在用线程，区分已送达、已重读和未核实。无人需要提醒时不发消息。

## 相关资源

- [`scripts/release-ai-plugins.ps1`](scripts/release-ai-plugins.ps1)：主发布入口。
- [`scripts/skill-transitions.ps1`](scripts/skill-transitions.ps1)：HEAD/working tree 索引与 transition 解析。
- [`scripts/generate-skill-registry.mjs`](scripts/generate-skill-registry.mjs)：registry 唯一 canonical generator。
- [`scripts/generate-skill-registry.ps1`](scripts/generate-skill-registry.ps1)：兼容旧 `-Check/-Apply` CLI 的薄适配器。
- [`scripts/generate-skill-catalog.mjs`](scripts/generate-skill-catalog.mjs) 负责 Registry 检查、目录生成与回读，使用 [纯渲染器](scripts/render-skill-catalog.mjs)。
- [`references/release-contract.md`](references/release-contract.md)：字段矩阵、CHANGELOG 和 smoke test 契约。
- [Semantic Versioning](https://semver.org/lang/zh-CN/)
- [Keep a Changelog](https://keepachangelog.com/zh-CN/)
