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
   再调用一次 Registry `-Apply`，随后由目录 CLI 校验一次 Registry、生成并回读目录。

transition 集成测试固定覆盖：rename、rename-move、move、remove、冲突、目标缺失、旧目录残留、
DryRun 字节不变、Apply 后无 `.tmp` 残留。

## Skill Registry 契约

`scripts/generate-skill-registry.mjs` 是 `ai-plugins/skill-registry.json` 的唯一 canonical generator。
`scripts/generate-skill-registry.ps1` 仅保留为兼容旧 `-Check/-Apply` CLI 的薄适配器；它只能调用 Node，
不得自行解析 SKILL.md、序列化 JSON、重算缩进、处理转义或规范化行尾。

Node generator 从以下三个 root 的直接子目录全量扫描当前 working tree：

```text
ai-plugins/common-tools/skills
ai-plugins/dev-skills/skills
ai-plugins/low-frequency-skill/skills
```

Registry v1 的 canonical 结构只有：

```json
{
	"schemaVersion": "1",
	"roots": ["ai-plugins/common-tools/skills", "ai-plugins/dev-skills/skills", "ai-plugins/low-frequency-skill/skills"],
	"skills": [
		{
			"id": "skill-directory-name",
			"plugin": "common-tools",
			"name": "frontmatter name",
			"description": "frontmatter description",
			"version": "1.2.3",
			"entry": "ai-plugins/common-tools/skills/skill-directory-name/SKILL.md"
		}
	]
}
```

`id` 必须是全局唯一的目录名；`name`、`description`、`metadata.version` 直接来自 `SKILL.md`
frontmatter；`plugin` 由 root 派生；`entry` 必须是 POSIX 风格的仓库相对路径。缺少
frontmatter、版本非法、重复 id、路径逃逸或缺少目标文件时，生成必须失败，不能生成部分 registry。

### Node canonical 设计

本 generator 刻意保持窄职责，不引入第三方 YAML/JSON 库：

1. 使用 `node:fs`、`node:path`、`node:url` 读取文件和定位仓库。
2. 读取文本后先把 CRLF/CR 收敛为 LF，并移除可选 UTF-8 BOM。
3. 只解析当前 Skill 契约需要的 YAML frontmatter 子集：`name`、`description` 与 `metadata.version`；
   `description` 支持现有 scalar、`>`/`>-`、`|`/`|-` block 形式。为保持 Registry v1 已发布的 discovery
   文本，所有 block 都沿用既有折叠语义：普通行以空格连接，空段落保留一个换行标记；这不是通用 YAML parser。
   未知结构直接失败，不在 generator 中继续扩展 YAML 兼容层。
4. Skill id 仅允许 `[a-z0-9][a-z0-9-]*`，排序使用直接字符串比较，不引入 locale-sensitive collation。
5. 对固定属性顺序构造普通 JS object，canonical 文本唯一公式为：

```js
`${JSON.stringify(registry, null, 2)}\n`;
```

6. 以 UTF-8 写入；`--check` 直接比较完整字符串，`--apply` 写入后再读回做同样比较；stale 时输出首个差异行。

因此 canonical 不再依赖 Windows PowerShell 5.1 / PowerShell 7 的 `ConvertTo-Json` 实现，也不再维护
HTML-sensitive escape、冒号空格、数组缩进或 CRLF 的 runtime-specific 修补逻辑。Node 默认输出中的
普通 `&`、`<`、`>` 等字符就是新的 canonical；不要为了兼容旧 PowerShell 产物重新转成 `\uXXXX`。

输出固定为 UTF-8 无 BOM、LF、两空格缩进、固定属性顺序、按 id 排序并带一个末尾换行。不得加入
`generatedAt`、current commit SHA、绝对路径、Cloudflare 字段、正文副本，或
`references/templates/examples` 文件列表。Registry 是 generated discovery manifest，不是第二真源。

Node `--check` 只生成 canonical 文本并与已提交文件逐字节比较，不写文件；缺失或 stale 时以非零退出并
提示 `--apply` 修复命令。Node `--apply` 只写 registry，随后执行等价检查。release 主脚本在所有 Skill
version、manifest 和 CHANGELOG 更新完成后集中调用一次 PowerShell `-Apply` 兼容入口，将其转发为 Node `--apply`。
随后运行 `generate-skill-catalog.mjs --apply`，由它调用一次 `generate-skill-registry.mjs --check`。
主脚本不再额外调用 wrapper 的 `-Check`。禁止在 changed-Skill 循环中重复 full scan。
新增、删除、重命名由当前树自然反映为 entry 增加、消失和旧 id 消失/新 id 出现。

Registry 与 Skill 必须同一 Git commit。Skill Router MCP 在单次 tool call 内使用同一 exact commit
读取 registry 与选中的 `SKILL.md`；`list/search` 可返回 `sourceCommitSha`，后续 `load_skill`
可选带回该 SHA 以保持 search -> load 的快照一致性。release 技能不解析 SHA、不上传 KV/R2、不部署
Worker，也不维护增量 registry 数据库。

### 目录与预检

目录 CLI 根据通过校验的 Registry 和每个入口的 `metadata.dependencies` 生成 `ai-plugins/docs/skills-catalog.md`。
默认和 `--check` 均只读。只有显式 `--apply` 才写入变化的目录并回读核对。
完整发布脚本在读取远端分支前调用目录 CLI `--check`，一次覆盖清单和目录。缺失、陈旧或无效输入均须非零退出。

远端核验按 `refs/heads/dev` 和 `refs/heads/main` 精确匹配，避免读到 `changeset-release/main`。同步维护发布与跨包安装测试。模拟 `git ls-remote` 时返回完整 SHA、制表符和完整引用名，只有 SHA 不足以验证分支。
若版本已写入，按 [中断恢复](../SKILL.md#技能目录与中断恢复) 单独处理生成物，不重复升版。

### CI 契约

CI 保留兼容入口 `-Check` 的独立校验，再运行目录 CLI `--check`。两项均只读，与完整发布分离。

固定 workflow：`.github/workflows/ai-plugins-skill-registry-check.yml`。它必须保持：

- `pull_request` 与 `push: dev` 均监听 Skill roots、Registry、目录、导航文档、`.ps1` wrapper、`.mjs` generator 和 workflow 自身。
- `permissions: contents: read`。
- Ubuntu 与 Windows 都执行同一 Node generator，验证 OS 不影响 canonical output。
- Node 版本固定为根 `package.json` 的最低 `engines.node` 版本；当前为 `24.24.0`。
- 两项生成物检查只使用 Node 内置模块，无需安装项目依赖。导航测试随两个 Windows transition 作业运行。
- 兼容入口继续以 PowerShell `-Check` 调用，确保 release 主脚本现有接缝也被覆盖。
- 不包含 `-Apply` / `--apply`、`git commit` 或 `git push`。

普通 Skill body/version/reference/template/example 变化不要求修改 workflow；只有 generator 路径、CLI、
扫描 roots、schema、Node 最低版本、权限或触发范围变化时才同步修改。release 主脚本继续校验既有的
wrapper / `-Check` / `contents: read` 核心契约；`.mjs` 路径由 workflow 本身显式监听，wrapper 在 Node
generator 缺失时也会失败。本次迁移不扩大 release 主脚本去解析 Node generator 的实现细节。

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
