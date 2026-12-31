# release-ai-plugins 详细契约

## Skill transition 契约

`scripts/skill-transitions.ps1` 提供 `Get-HeadSkillIndex`、`Get-WorkingSkillIndex` 与
`Resolve-SkillTransitions`，只解析不写盘；主发布脚本只消费标准化对象。

```ts
type SkillEndpoint = {
	id: string;
	plugin: "common-tools" | "dev-skills" | "low-frequency-skill";
	entry: string;
	version: string;
};
type SkillTransition =
	| { kind: "rename" | "rename-move"; from: SkillEndpoint; to: SkillEndpoint }
	| { kind: "move"; from: SkillEndpoint; to: SkillEndpoint }
	| { kind: "remove"; from: SkillEndpoint; to: null };
```

固定规则：

1. `from` 只来自 HEAD skill tree；`to` 只来自 working tree。
2. rename 要求旧 id 在 working tree 消失、新 id 存在；plugin 同时变化规范化为 `rename-move`。
3. move 保持 id；Apply 执行目录迁移，目标 plugin 必须是三个已知值之一。
4. remove 要求旧 id 在 HEAD 存在；Apply 删除工作树残留目录。
5. 同一 id 不得出现在冲突 transition；重复 id、非法 plugin/semver、旧目录残留都在写入前非零退出。
6. `-SkillVersion` 精确设版本，不参与 `-ChangeType` 计算。
7. DryRun 零写入；Apply 先用 `[System.IO.File]::Replace` 原子替换（目标不存在才 `Move-Item`），
   先运行源码检查，再由目录 CLI 生成并回读目录。目录生成失败记录待补，不撤销其他成功阶段。

transition 集成测试固定覆盖：rename、rename-move、move、remove、冲突、目标缺失、旧目录残留、
DryRun 字节不变、Apply 后无 `.tmp` 残留。

## 源码和目录契约

`scripts/read-skill-sources.mjs --check` 是发布前的源码入口，只读核验分发入口与 metadata。脚本缺失或检查返回非零时必须停止后续发布动作，修正源码后重新检查。导航引用由对应检查单独验证，失败也阻断发布。

`generate-skill-catalog.mjs` 从以下三个根目录生成面向人的 `ai-plugins/docs/skills-catalog.md`。

```text
ai-plugins/common-tools/skills
ai-plugins/dev-skills/skills
ai-plugins/low-frequency-skill/skills
```

目录 CLI 只消费当前分发入口和 `metadata.dependencies`，不要求提交第二份程序发现 manifest。`--check` 只读，`--apply` 写入目录并回读。常规发布自动生成目录。目录缺页、陈旧或单独渲染失败时单独报告为待补，不要求重复升版或发布。

旧 `generate-skill-registry.mjs`、`generate-skill-registry.ps1` 和 `ai-plugins/skill-registry.json` 已退役。程序消费者迁往 Skill Router MCP 或直接读取插件目录中的 `SKILL.md`。人读导航继续使用技能目录。

### 目录与预检

完整发布脚本在读取远端分支前运行 `read-skill-sources.mjs --check`，再检查该提交的目录。导航由提交钩子和 CI 单独检查。源码检查失败、脚本缺失或导航引用检查失败时必须停止。目录缺页、陈旧或单独渲染失败时单独报告为待补，可运行目录 CLI `--apply` 后再 `--check`，不重复升版。

远端核验按 `refs/heads/dev` 和 `refs/heads/main` 精确匹配，避免读到 `changeset-release/main`。同步维护发布与跨包安装测试。模拟 `git ls-remote` 时返回完整 SHA、制表符和完整引用名，只有 SHA 不足以验证分支。

### CI 契约

变更发布脚本读取的工作流字段时，同步更新发布回归与 skill-check 的隔离安装回执。在删除旧文件后的实际工作树中运行以下两项，验证跨技能依赖和 Magpie 调用顺序。不要让模拟回执访问外部服务。

```bash
pnpm --filter @ruan-cat/skill-check exec vitest run tests/dependency-pilot.test.ts tests/installation-contract.test.ts
```

发布等待链绑定本次推送完整 SHA、实际 workflow run 与本次 attempt。以下必需 job 必须全部成功，跳过、取消、旧 attempt 或另一 SHA 的绿灯均不能放行：

- `tester`
- Creator regression and review
- transition (Windows PowerShell 5.1)
- transition (PowerShell 7)

运行真实导航回归前，Linux 与两套 Windows CI 都要准备 Lychee。用 `lychee --version` 核对工具可用性。Windows 短目录名中的 `~` 可能在文件 URL 中显示为 `%7E`。排查缺页误报时核对解码后的绝对路径，其他断链仍须修复。若 CI 在安装技能前因工具缺失失败，先确认远端 dev、main 和双机回执，再补齐工具并验证修复提交。保留原发布版本，复查技能范围时包含上次中断前已推送的变更。

Skill Router 的类型、单测、Worker 和集成验证独立运行并单独报告，不加入发布等待链。CI 不自动修复、提交或推送文件。迁移期间应先让新检查名在代表性分支和事件上跑通，再确认分支保护实际要求后撤销旧 workflow。

## CHANGELOG 示例

```markdown
## [5.0.0] - 2026-04-15

### Changed

- **init-release-base-relizy-and-bumpp**：`metadata.version` `1.1.1` -> `2.0.0`。
- 根包 changelog 默认链路从 `conventional-changelog` 收口到 `changelogen`。
- `templates/bump.config.ts` 改为 `execute(newVersion)`。
- 根级 marketplace 与九个 `plugin.json` 的版本统一至 `5.0.0`。
```

禁止把上述多个变化压缩成一条包含多个分号的长 bullet。

## Codex 字段矩阵

`marketplace.json`：

- 三个插件的 `name` 必须是 `common-tools`、`dev-skills` 和 `low-frequency-skill`。
- `source.source` 必须为 `local`。
- `source.path` 必须分别为 `./ai-plugins/common-tools`、`./ai-plugins/dev-skills` 和 `./ai-plugins/low-frequency-skill`。
- `policy.installation` 必须为 `AVAILABLE`。
- `policy.authentication` 必须为 `ON_INSTALL`。
- 必须存在非空 `category`，且不得存在 marketplace 级 `version` 字段。

`.codex-plugin/plugin.json`：

- 必须包含 `version` 和 `skills: "./skills"`。
- 禁止添加 Claude Code 专属声明及 `commands`、`agents`。`common-tools` 必须显式指定 `"hooks": "./.codex-plugin/hooks.json"`，避免默认发现 Claude 的 `hooks/hooks.json`。只允许一个 `UserPromptSubmit` 调用插件内 `skills/use-other-model/scripts/codex-dispatch.mjs`，不接受额外命令或平台覆盖。其他两个插件不得声明 `hooks`。
- 安装后在隔离环境核实消息钩子的来源和命令。单独核对信任状态，未信任时不计为执行。运行 `node --test tests/use-other-model/codex-dispatch.test.mjs` 验证多项请求、受限请求和静默返回。
- 完整发布的 `CODEX_PLUGIN_CHECK` 必须对应同一个发布 SHA。核对实际启用范围和插件全部文件。安装了 `common-tools` 时还要验证 `trusted` 和两次真实宿主事件，依次追加一次和零次上下文。仅有 CLI 安装回执、脚本输出或 `enabled` 不够。
- 续审仅适用于此前已信任、来源和命令一致的单个钩子。声明与脚本要逐份匹配已审阅版本。处理器有改动时重新检查源码、依赖和授权范围，不用更新摘要代替本次审阅。恢复方法见 [完整发布流程](full-skill-release-workflow.md#单独恢复插件验收)。
- 首次切换恢复流程时，在已发布且已信任的版本执行一次插件阶段 `--apply`，确认 `trust: unchanged`、正反例通过和本机记录生成。不要把记录复制到其他机器。回归时用隔离环境提前更新插件，结束原进程后再验收。只读检查须保留待审状态，首次恢复须得到 `renewed`，再次执行须为 `unchanged`，两次均不得重装插件。
- `interface` 中面向用户的展示字段使用中文；技术标识可保留插件名和 `Codex`。

## 发布后 smoke test

在隔离或临时环境执行，完成后清理临时安装：

```powershell
codex plugin marketplace add <repo-root> --json
codex plugin list --available --json --marketplace ruan-cat-tools
codex plugin add common-tools@ruan-cat-tools --json
codex plugin add dev-skills@ruan-cat-tools --json
codex plugin add low-frequency-skill@ruan-cat-tools --json
codex plugin remove common-tools@ruan-cat-tools --json
codex plugin remove dev-skills@ruan-cat-tools --json
codex plugin remove low-frequency-skill@ruan-cat-tools --json
codex plugin marketplace remove ruan-cat-tools --json
```
