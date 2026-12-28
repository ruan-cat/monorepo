---
name: init-prettier-git-hooks
description: >-
  Use when 初始化或纠偏 Node.js 项目的 Prettier、lint-staged、simple-git-hooks、LF
  行尾配置，或需要在 GitHub PR 云端任务中安装 Node/pnpm 环境并安全格式化 PR 改动；适用于
  prettier-plugin-lint-md 版本漂移、插件加载失败、git hooks、EOL、CRLF/LF 和幽灵修改问题，
  也适用于修复任意目标仓库里已有的危险 post-commit。
  支持迁移至 Oxfmt，配合 rumdl MD089 保留 Markdown 中英文与数字间距。
  也用于排查 Nuxt MDC 文档格式化后表格与组件闭合位置错乱、组件层级变化，保留 content 目录的格式检查。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "6.0.0"
---

# 初始化 Prettier 或 Oxfmt 与 Git Hooks

本技能由 AI 审计目标项目后逐文件定点修改；分发操作说明、按格式化器选择的基础模板、按条件注入的链接门禁模板和历史引用。链接门禁使用第 7 节规定的 Node/Git 脚本。不得创建或调用其他迁移 CLI、运行时代码或批量覆盖工具。先确认配置所有权和用户改动，再执行最小修改。

## 先按请求选范围

- **只调整 VS Code 折叠或扩展推荐**：交给 init-vscode。即使点名 `.oxfmtrc.json` 和 `.rumdl.toml`，也不创建这些文件、不安装依赖、不切换格式化器。
- **只检查或解释**：按第 1 节查根目录、配置来源和 Git 状态。只读对应分支，列出证据、冲突和未验项后停止。不要安装、运行项目配置、写探针、执行 Hook 或新增工作流。
- **只修一个问题**：先做第 1 节，lint-md 走第 3 至 5 节的版本与加载检查，行尾走 LF 三层，危险 post-commit 走第 4 节专项修复。只改目标项，不顺带初始化其他集成。
- **完整初始化**：依次执行第 1 至 6 节，第 6 节 PR 工作流为必装项。第 7 节按文档规模判断。缺授权时仅列明受阻动作，不能将部分完成报成初始化成功。
- **仅处理 PR 格式化**：核对第 6 节的触发条件、仓库归属与变更范围。生成工作流不包括实际触发、推送或部署。

报告所选方案及依据、配置差异、依赖三处版本、适用的 CLI 和 VSCode 各自的证据、Hook 是否实际安装，以及工作流和链接检查是否适用。没有编辑器实测时明确待验。

## 选择格式化器

Prettier 和 Oxfmt 均受支持。先做第 1 节，按目标仓库独立判断。其他项目试点 Oxfmt 不改变本项目的选择。Oxfmt 默认通过现有 `format` 入口整理 package.json 字段，保留 scripts 顺序。

1. 用户明确指定方案时按指定方案处理。已有项目未要求切换时沿用现状，更新配置、补钩子或修复故障都不授权迁移。
2. 核对 `scripts.format`、lint-staged、VS Code 分语言格式化器和 PR 工作流，再看各自加载的配置。按文件类型区分有意分工。同类文件的入口冲突且目标不明时，列出证据并询问，选择前不写入。仅有依赖或配置文件名不能证明启用。测试或生成器单独引用的工具要保留，不为它恢复格式化入口。
3. 新项目未指定且没有现行方案时，先询问选择 Prettier、Oxfmt 或 Oxfmt + rumdl。答复前不装包、不写配置、不装钩子。只检查、只修与选型无关的问题时跳过询问。

Prettier 沿用下文原流程。Oxfmt 按 [Oxfmt 与可选中文间距](references/oxfmt.md) 替换下文 Prettier 专属依赖、配置、命令和验证。Rust 分支根 `package.json` 的 `format` 字面量统一为 `rumdl fmt --no-cache . && oxfmt --write .`；仅排版时用 `oxfmt --write .`。专项命令保留原范围，不改写成全仓 format。先声明根开发依赖，pnpm 12 项目使用 rumdl 时按该页显式提升 `@rumdl/cli-*` 并核对扩展实际来源。LF、已有钩子保护、PR 安全边界和链接门禁仍适用。仅迁移不要额外安装工作流或门禁。 两条分支在首次批量写入前，先在隔离副本跑真实格式化入口并重放消费方断言；失败则暂停受影响的写入。已获准且必要检查通过后才放行。细则见 [references/verification-playbook.md](references/verification-playbook.md) 的下游消费验收。Nuxt MDC 文档不得整目录忽略；表格与 `::` 闭合之间要留空行，并用组件层级属性对照回归。

- 「把本仓改成 Oxfmt，中文和数字之间还要空格。」先核对旧插件实际输出，再接入 rumdl 的 MD089，验证保存和提交。
- 「把本仓从 Oxfmt 回退到 Prettier。」优先从原配置和版本记录恢复风格、排除项与 lint-md 契约，按第 3 至 5 节复验。同步切回批量命令、暂存任务、工作区保存和已有 PR 入口，保留自定义钩子。经授权只清理确认不再被引用的旧配置和依赖。
- 「只看看换成 Oxfmt 会丢哪些能力。」只读对照，列出行为差异后停止。

## Prettier 分支最高优先级契约

1. `prettier-plugin-lint-md` 必须精确使用 `1.0.1`：`package.json` 声明、lockfile 解析版本与运行时解析版本必须一致。禁止 `^1.0.1`、`~1.0.1` 或 `1.0.3`。
2. 在唯一生效的 Prettier 配置顶层使用字符串：

   ```js
   plugins: ["prettier-plugin-lint-md"],
   ```

   禁止 lint-md 顶层对象导入，禁止仅在 Markdown override 中注册。不得用一条入口局部通过来推翻这两条契约。

原因和被废弃的方案见 [references/version-matrix.md](references/version-matrix.md)、[references/runtime-loading-model.md](references/runtime-loading-model.md) 与 [references/decision-evolution.md](references/decision-evolution.md)。

## 1. 确认操作根、配置所有权与用户边界

1. 从当前目录向上定位根 `package.json`。pnpm monorepo 以 `pnpm-workspace.yaml` 所在目录为根；npm/yarn workspace 以声明 `workspaces` 的 `package.json` 所在目录为根。
2. 读取根 `package.json`、lockfile、目标配置（含已有 `.oxfmtrc*`、`oxfmt.config.*` 和 `.rumdl.toml`），并用 `git status --short`、`git diff`、`git diff --cached` 检查 Git 状态。已有改动默认属于用户，禁止覆盖、回滚、暂存或纳入无关修改。
3. 扫描并逐个读取根 `package.json` 的 `prettier` 字段、`prettier.config.*` 与 `.prettierrc*`。发现多个活跃来源、继承关系不明或无法确定唯一有效配置时，停止并请用户决定，禁止新建双配置。
4. 在修改前列出将创建或定点修改的文件。依赖安装、Hook 安装、`git add --renormalize .` 等会修改 package、lockfile、`.git/hooks` 或暂存区的动作，必须获得用户明确授权。

## 2. 六份模板

- `templates/.editorconfig`
- `templates/.gitattributes`
- `templates/prettier.config.mjs`
- `templates/lint-staged.config.mjs`
- `templates/simple-git-hooks.mjs`
- `templates/cloud-pr-prettier.yml`（必须安装的 GitHub PR 云端格式化工作流）

Oxfmt 分支改用 `templates/oxfmtrc.json`、`templates/rumdl.toml.example`、`templates/lint-staged.oxfmt.mjs` 和独立的 `templates/cloud-pr-oxfmt.yml`，不把 Prettier 循环体留在 Oxfmt 工作流里。旧 Prettier 分支继续使用上面的 Prettier 模板。

按条件注入的链接门禁模板（见第 7 节，仅在 markdown 密集型项目安装）：

- `templates/lychee.toml`（离线断链检查配置）
- `templates/link-check.yml`（双 job：本地断链硬门禁 / 外链周检软告警）
- `templates/check-links.mjs`（分发为目标项目的 `scripts/check-links.mjs`）

目标文件缺失时可以复制对应模板；存在时必须逐文件定点合并，保留项目特化规则与事故说明注释，不得整文件覆盖。尤其 `prettier.config.mjs` 顶层 lint-md `plugins` 上方的完整 JSDoc 是受保护知识块：它记录版本漂移、对象方案、override 方案和三条入口的纠偏。不得删除、压缩、挪到无关位置或改成普通行注释；需要调整时先更新对应 `references/`，再保持 JSDoc 与现行契约一致。

## 3. 精确依赖和活动命令

在根 `devDependencies` 检查 `prettier`、`@prettier/plugin-oxc`、`prettier-plugin-lint-md`、`lint-staged`、`simple-git-hooks`。提交消息校验按 [两种格式化器共用的钩子规则](#lint-staged-与-hooks) 单独判断。

仅在用户授权后，使用精确依赖安装命令：

```powershell
pnpm add -Dw prettier @prettier/plugin-oxc prettier-plugin-lint-md@1.0.1 lint-staged simple-git-hooks
```

安装后不可只看依赖字段：读取 lockfile，并从项目执行根解析 `prettier-plugin-lint-md/package.json`，三处都必须是 `1.0.1`。pnpm 严格隔离的“找不到包”与版本入口错误是不同问题，按 [references/pnpm-resolution.md](references/pnpm-resolution.md) 分流。

普通 CLI、experimental CLI 与 VSCode 是三条不同加载入口：

- 普通 CLI：用于基础格式化与字符串插件发现。
- experimental CLI：活动命令保留且只保留一个 `--no-parallel`。
- VSCode：使用工作区 Prettier 和顶层 `resolveConfig().plugins`；修改依赖或解析规则后需要重启扩展窗口。

`package.json` 的 experimental 活动命令形态如下；已有 `prepare` 时保留无关命令。按第 4 节确定可用的安装入口，确认路径可在目标环境解析后才串联，禁止直接写入开发机路径：

```json
{
	"scripts": {
		"format": "prettier --experimental-cli --write --no-parallel ."
	}
}
```

默认活动命令不重复传入 `--plugin`：A/B 实验证明 experimental CLI 从根 cwd 向上发现配置后，顶层字符串已能自动加载 lint-md。显式 `--plugin` 只作为插件解析故障的诊断/隔离验证手段，不是更健壮的生产配置。命令边界详见 [references/runtime-loading-model.md](references/runtime-loading-model.md)。

## 4. 逐文件处理

### Prettier

保留已有项目风格和 overrides，确保 `endOfLine: "lf"`。lint-md 必须是唯一生效配置顶层的字符串元素：

```js
export default {
	plugins: ["prettier-plugin-lint-md"],
	endOfLine: "lf",
};
```

仅当唯一有效配置的顶层 `plugins` 是可定位的静态数组，才允许 AI 将其中精确的对象导入或字符串迁移为上述字符串元素。迁移时只处理 lint-md，保留其他字面量插件、原有顺序和注释。动态 plugins、spread、computed key、变量间接引用、多配置或无法唯一定位顶层配置时，停止并请用户决定；不得用正则猜测迁移。

`package.json#prettier`、JSON/JSONC/YAML `.prettierrc*` 或 CJS 配置同样可以表达字符串插件；若唯一有效配置不具备明确且安全的定点修改位置，停止并请用户决定是否迁移为 `prettier.config.mjs`。不要为了对象 import 把配置迁移成 ESM。

带注释 JSON 只为精确文件列表添加 `parser: "jsonc"` override；禁止把全部 `**/*.json` 改为 JSONC，也不得删除事故说明注释绕过格式化问题。

### LF 三层

1. `.gitattributes` 的全局文本规则收敛为 `* text=auto eol=lf`，保留二进制与路径特化规则。
2. `.editorconfig` 的 `[*]` 区块收敛为 `end_of_line = lf`，保留其他区块。
3. `prettier.config.mjs` 收敛为 `endOfLine: "lf"`。

只改 `.gitattributes` 不会刷新 Git index。`git add --renormalize .` 会修改暂存区；必须展示影响并获得授权，多分支分别处理。不要将 CRLF 问题与 lint-md 未加载混为同一根因。

### lint-staged 与 Hooks

Git Worktree 本身无需安装本技能。没有 Node 提交门禁的仓库不为此新增钩子。检查已安装的 hooksPath 和真实命令，有隐式安装时才按授权一次性适配。保留 Husky 等现有管理器、普通或严格的消息校验、密钥扫描及链接检查。审查嵌套的 pnpm run/exec 和 prepare，不把外层包装当作整条链已零安装。需要业务依赖时，按 `use-pnpm` 在任务进程启用共享存储，禁止在 linked Worktree 重写共享钩子。

轻量 Worktree 使用 [模板](templates/simple-git-hooks.mjs) 的 `worktreeHook` 包装已核实的 lint-staged 和 Commitlint 命令。合并模板时一起保留函数定义，按实际暂存任务声明必需的工具（如 oxfmt、rumdl 或 prettier）。只在主检出获授权安装一次。既有自定义命令保留，检查其中是否另有安装入口。缺少工具或清单不匹配时阻断并说明，不退回自动安装。

linked Worktree 直接运行已有 CLI，优先当前检出，缺少本地工具目录时核对主检出的清单和锁文件后复用主检出工具。保持当前目录、配置、文件名和 Git 索引。仅给命令设置 PATH、NODE_PATH 与 pnpm 依赖检查开关。不要链接整棵 node_modules。验收时从无依赖检出正常提交 SQL、Markdown 和提示词，检查错误消息被拒绝、格式化生效、主检出不变、没有新依赖及锁文件，并从目录外正常回收。

两个方案都要核对暂存文件实际命中的配置。仓库内分发的 `templates/lint-staged.config.mjs` 也可能被自动发现。若确认仅由根配置管理，在已有钩子的 lint-staged 调用处写成 `GIT_NOGLOB_PATHSPECS=1 pnpm exec lint-staged --config ./lint-staged.config.<实际后缀> --concurrent false`，按真实后缀调整，保留其他命令。该变量只作用于这次 lint-staged，不改全局 Git 配置。它关闭 Git 对 pathspec 的 glob，避免 `literal[1].md` 把相似兄弟文件带进暂存区；这不是任意 pathspec 的绝对防护。PR 工作流仍须使用 `--literal-pathspecs`。存在有意分工的子包配置时不要强制全仓使用根配置。隔离验证普通文件和模板各自触发的命令，确认无重复格式化、无误用模板。Oxfmt 的 Markdown 暂存组覆盖 `.md` / `.markdown` 大小写，先 rumdl 再 Oxfmt。

Prettier 的 `lint-staged.config.mjs` 使用 `prettier --experimental-cli --write --no-parallel`。Prettier 与 Oxfmt 共用 [simple-git-hooks 模板](templates/simple-git-hooks.mjs)，默认只启用 `pre-commit`。遇到 Husky、lefthook、自定义 `core.hooksPath` 或其他 Hook 管理器时停止并请用户决定，不得覆盖。

已有 `commit-msg` 原样保留，发现失效时说明原因，未经授权不替换。只切换格式化器不新增门禁。获准新增提交校验时依次核对以下三项。

1. **有效的 commitlint 配置**。从提交时的工作目录定位项目已有配置。无有效配置或来源不明时不新增 `commit-msg`，不生成配置。
2. **已安装的本地 CLI**。核对项目内 `@commitlint/cli` 或 `commitlint` 的 `bin` 和实际入口。缺失时停止接入，不自动安装。仅在获准执行且信任项目配置时，用 Node 直接运行该入口的 `--print-config text` 核实生效规则，加载失败就停下。
3. **项目策略**。普通项目沿用现行规则，不擅加 `--strict` 或技能范围。已启用增强范围校验且预检要求严格模式时，选用严格示例，继承 `GIT_INDEX_FILE`。两个示例只选一条，消息文件参数保留双引号 `"${1}"`，失败状态传回 Git。不要把具体技能名写入模板。

在获准的隔离仓库中用含空格的消息路径验证应通过和应拒绝的标题，对照预检与钩子结果。增强项目还要切换到同仓临时索引复验，核对原暂存内容和未暂存修改。区分配置已写入、隔离测试通过与实际安装生效。

合并目标仓库的 `simple-git-hooks.mjs` 时，禁止用模板整文件覆盖。紧邻某个钩子键的注释里如果含有精确标记 `init-prettier:keep`，该键、命令字符串和这段注释必须原样保留。已有的 `pre-commit` 项目特化链（例如密钥扫描、lychee）按定点合并保留，不得重置成模板的单独 lint-staged 命令。

`post-commit` 默认关闭。唯一可以写进模板或取消注释的恢复命令，是先执行 `git diff --ignore-cr-at-eol --quiet`，只有退出码 0 才把 index blob 写回工作区并 `git update-index --refresh`。不要用 `git restore --worktree` 做这件事：Git 认为文件干净时，restore 不会改掉盘上的 CRLF。无条件 `git restore --worktree` 会在提交后盖掉同一文件的未暂存内容。`init-prettier:keep` 不能保留这种无条件命令；发现时改成模板里注释掉的安全命令，并告诉用户旧命令已去掉。其他内容的 `init-prettier:keep` 钩子仍原样保留。

linked worktree 的 `.git` 是 `gitdir:` 指针文件。`simple-git-hooks` 2.13 及以后会顺着 `commondir` 把钩子写进所有 worktree 共享的 hooks，不会因为 `.git` 不是目录而失败。安装只走本技能的 `scripts/install-simple-git-hooks.mjs`，不要在 linked worktree 里执行 `pnpm exec simple-git-hooks`，也不要让每个 worktree 的 `pnpm install` 跑这条安装。依赖自身的 postinstall 同样会写共享钩子；需要安装时只在主工作区执行一次。没有主工作区的 bare 仓库，只允许一个明确的安装任务设置 `INSTALL_SIMPLE_GIT_HOOKS=1`。

### 修复其他仓库的 simple-git-hooks.mjs

本技能修的是当前目标仓库的 `simple-git-hooks.mjs`。凡是目标仓库已有 simple-git-hooks 配置，必须先读并执行 [references/post-commit-repair.md](references/post-commit-repair.md)。未启用 post-commit 时保持关闭，不执行针对活动命令的判别脚本。已有自定义命令按专项说明分流。修复为已启用的安全命令时，先在目标根用第一行做隔离验证（会在临时仓库执行提交），通过后仅在获准安装的主工作区执行第二行，再用第三行核对已安装版本。缺少授权或依赖时停在该步，不要复制脚本到目标仓库。

```text
node <本技能目录>/scripts/verify-post-commit-hook.mjs
node <本技能目录>/scripts/install-simple-git-hooks.mjs
node <本技能目录>/scripts/verify-post-commit-hook.mjs --check-live
```

技能源码就在当前仓库时，`package.json` 的 `prepare` 指向仓库内这份技能脚本。技能安装到 agent 技能目录后，用安装目录里的同一相对路径。两种情况都不要在目标项目根下新建 `scripts/install-simple-git-hooks.mjs` 或 `scripts/verify-post-commit-hook.mjs`。

## 5. 验证

不要只运行 `prettier --check`，插件未加载时它仍可能通过。以临时目录或临时样例验证后清理：

```powershell
# 版本三层一致性：依赖声明、lockfile、运行时解析均为 1.0.1
pnpm exec prettier --write <Markdown 样例>
pnpm exec prettier --experimental-cli --no-parallel --write <Markdown 样例>
node --check lint-staged.config.mjs
git diff --check
git status --short
```

两条 CLI 都必须证明同一中英文、数字混排 Markdown 样例确实发生 lint-md 规则变换。VSCode 验收必须确认扩展使用工作区 Prettier、`resolveConfig(真实文件路径).plugins` 含顶层字符串，且编辑器格式化同一样例产生相同结果。完整剧本见 [references/verification-playbook.md](references/verification-playbook.md)。 Prettier 与 Oxfmt 都在首次批量写入前按该剧本做下游消费验收：隔离副本跑真实入口并重放断言，失败暂停受影响写入；只读或未获准时只列出消费方和未验项。

`pnpm exec lint-staged --debug` 不是只读检查：它会执行 lint-staged 任务，可能改写文件、暂存区并触发 stash 流程。只有用户授权后，才运行该命令、本技能安装脚本、真实提交验证或 `git add --renormalize .`；执行前后必须展示 `git status --short`、`git diff` 和 `git diff --cached`。

## 6. GitHub PR 云端格式化（完整初始化必装）

完整初始化必须包含 PR 格式化流程。Prettier 项目在目标 `.github/workflows/` 缺少对应流程时才复制 `templates/cloud-pr-prettier.yml`。Oxfmt 项目改复制独立的 `templates/cloud-pr-oxfmt.yml`：普通文件作候选，Markdown `.md` / `.markdown` 大小写一致且先 rumdl，其余交给 `oxfmt --write --no-error-on-unmatched-pattern`；跳过链接与非普通文件；`git diff -z` 直接落盘；坏基线早失败。已有流程定点合并，保留按实际暂存文件查询提交范围、查询失败即停止和机器人新旧标题防重等定制逻辑。不得用通用模板覆盖。旧 Prettier 分支原样保留。

决定格式化之后，必须在已检出的 PR head 上执行 `pnpm install --frozen-lockfile`，不得依赖 `setup-js` 的 `auto-install`。fork PR，以及 head 已经是本工作流自己的格式化提交时，在安装前退出。该工作流必须满足以下边界：

1. 只在 `pull_request` 的 `ready_for_review`，以及带 PR 编号输入的 `workflow_dispatch` 上运行，并用该编号做 concurrency。禁止监听 `opened`、`synchronize`、`reopened`：云任务会连续推送，每次同步都安装依赖并写回。禁止为了取得写权限改用 `pull_request_target`，也不要在不检查仓库归属时执行来自 fork 的代码。
2. 仅当 PR head 仓库等于当前仓库时允许提交和推送。`ready_for_review` 用 `github.event.pull_request.head.repo.full_name == github.repository` 跳过 job；`workflow_dispatch` 用 `gh pr view` 的 `isCrossRepository` 在安装前退出。fork PR 不能把不受信任的代码与写权限放进写回路径。
3. 不得引用目标仓库的本地 composite action 或 monorepo 专用初始化动作。环境初始化按 sxzz `setup-js` 的可迁移顺序执行：checkout PR head → `pnpm/action-setup` → `actions/setup-node`（Node 版本、pnpm cache）→ `pnpm install`。默认使用 `--frozen-lockfile`；没有 lockfile 或项目明确要求例外时，才由项目维护者显式关闭。
4. 工作流应从 `package.json#packageManager` 或仓库现有配置识别 Node/pnpm 版本；不要把某个 monorepo 的私有包名、filter、脚本或 action 路径写进通用模板。Action 版本应固定到已审查的版本（生产仓库优先使用不可变 SHA，并保留版本注释）。
5. 只取得 `base.sha...head` 之间的可格式化文件。Prettier 分支逐个调用项目本地 `pnpm exec prettier --experimental-cli --no-parallel --write`。Oxfmt 分支按独立模板处理普通文件：Markdown 先 rumdl，其余调用 `pnpm exec oxfmt --write --no-error-on-unmatched-pattern`。不得格式化整个仓库，也不得把 lockfile、生成物或用户未修改文件加入提交。
6. 格式化后先对精确文件列表执行 `git diff --cached --check`。没有变化时不提交；有变化时使用 `github-actions[bot]` 身份提交，并只推送 PR head 分支。`permissions` 至少显式声明 `contents: write`、`pull-requests: read`，并保持 job 级同仓库条件。

通用模板和安全/可迁移性说明见 [references/pr-workflow.md](references/pr-workflow.md)。

## 7. 链接完整性门禁（可选，按条件注入）

lychee 是 Markdown 仓库的断链门禁工具：离线模式只校验本地文件与 `#锚点`，不发起任何网络请求，实测全仓数百个文件、上千条链接约 260 ms，挂 pre-commit 无感；联网模式要 108 秒且大量 403/429 反爬误报，只能放进定时 CI。它本质上是文档依赖关系的可解析性检查，等价于 Markdown 仓库的 `tsc --noEmit`。

### 触发条件

只有 markdown 密集型项目才注入这组模板：项目存在 `docs/` 目录且全仓 md 文件数 > 50。纯代码仓库什么都不加，模板目录与 workflow 一律不落盘。

### 前置检查

1. 确认目标环境可用 Node.js、Git 和支持 `--files-from` 的 lychee（实测 0.24.2），运行 `lychee --version` 和 `lychee --help` 核对（可用 `cargo install lychee`、`scoop install lychee`、`brew install lychee` 等渠道）。缺少工具或所需参数时先征询用户安装或调整意愿；用户不安装则跳过整个门禁，不得写出半套配置。
2. 确认项目 pre-commit 由 simple-git-hooks 管理（本技能第 4 节）；其他 Hook 管理器按其规则停止询问。

### 落盘文件

- 复制 `templates/lychee.toml` 到仓库根，按项目实际情况增删 `exclude_path`。仅排除有依据的外部快照或第三方副本；自维护的隐藏文档和技能不得整目录排除。
- 复制 `templates/link-check.yml` 到 `.github/workflows/`。触发频度已刻意收敛：`local` 随工作流运行（包括 main push），`external` 只挂每周一定时 + `workflow_dispatch`，**不做 pull_request 触发**——private 仓库按分钟计费，agent 密集提交下 per-push 会吃光额度，且让外站可用性决定能否合并是错误的因果。
- 将 `templates/check-links.mjs` 分发为 `scripts/check-links.mjs`。已有文件逐项核对合并，保留目标项目定制。

脚本用 `git ls-files -z --cached --others --exclude-standard --deduplicate -- '*.md'` 枚举已跟踪文件及未忽略的普通草稿。即使与忽略规则冲突，已跟踪的文件仍参与检查。Git 失败立即拦截，拒绝无效 UTF-8、换行等无法安全表示的路径。检查读取当前工作树内容，不保证检查暂存区中的版本。不要整类排除自维护的隐藏文档或 `.agents/skills/`；仅对有证据表明由外部维护的快照、第三方副本等按路径排除，并记录依据。

从仓库根运行 `node scripts/check-links.mjs` 检查工作树，用 `node scripts/check-links.mjs --dump-inputs` 核对实际枚举结果。工作流的两个 job 分别用 `--list` 输出以 `./` 开头的逐行清单，传给 lychee 的 `--files-from`；保留本地离线硬门禁及外链联网软告警的参数。对照原扫描范围与清单，核实隐藏的自维护文件、普通草稿、已跟踪但被忽略的文件和有依据的排除均符合预期。旧的 `lychee ... "**/*.md"` 调用迁移到新入口，同步核对已有钩子、工作流和文档引用，避免重复检查或漏扫。

### pre-commit 定点合并

在目标项目现有 `simple-git-hooks.mjs` 的 `pre-commit` 串中接入 `node scripts/check-links.mjs`，保留已有密钥扫描在前、链接检查居中、格式化在后的顺序，用 `&&` 传递失败，例如：

```js
"pre-commit":
	'node scripts/check-links.mjs && GIT_NOGLOB_PATHSPECS=1 pnpm exec lint-staged',
```

链接检查排在格式化之前：prettier 会重排文档，放在它前面拿到的才是作者实际写进去的内容；且改标题导致的跨文件 `#锚点` 失效只有全仓扫描才能发现。修改后必须经用户授权，在主工作区执行本技能的 `scripts/install-simple-git-hooks.mjs` 使钩子生效。linked worktree 的跳过提示即使返回 0 也不代表已安装。

### 硬前置原则（禁止降级）

- 脚本调用已安装的 lychee，缺失工具、Git 枚举失败或链接检查失败时必须阻断提交。
- 禁止给钩子追加 `|| true`、`|| exit 0` 之类降级，那等于把门禁拆了。
- 禁止用 `SKIP_SIMPLE_GIT_HOOKS=1` 以外的任何方式写进配置绕过；确认误报时先修 `lychee.toml` 排除规则。
