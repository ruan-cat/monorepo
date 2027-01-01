---
name: git-commit
description: >-
  创建高质量的 git 提交：审查/暂存预期的变更，拆分为逻辑提交，并编写清晰的提交信息
  （遵循 Conventional Commits 规范，支持 Emoji）。当用户要求提交代码、编写提交信息、
  暂存变更或将工作拆分为多个提交时使用此技能。每组主动判断旧用法能否继续工作，
  不依赖用户提示。确有不兼容变化时同时写 ! 和 BREAKING CHANGE: 迁移说明。
  优先针对 git 暂存区（staged）中的文件进行提交，只有当暂存区为空时才考虑整个工作树。
  当用户提及【分门别类】关键词时，必须按照本技能的多提交拆分规范，
  从文件类型、业务模块、修改类型、修改范围四个维度认真拆分多个提交。
  本技能只追加 Assisted-by，不再生成、审核或拦截 Co-authored-by。
  emoji/type 只读取本技能 references/commit-types.ts，不要联网查询。
  多个 agent 共用同一工作副本时，按 references/shared-worktree-race.md
  用 git stash 保存、排序、弹出并清掉自己的提交；提交失败先看状态和 HEAD，
  禁止盲目重试或强推。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "5.1.0"
  dependencies: "git-worktree"
---

# Git Commit

## 目标

仅包含预期的变更 → 逻辑拆分 → 信息描述变更内容和原因

## 先确定停止点

独立任务的新建、接力、整合和回收交给 [git-worktree](../git-worktree/SKILL.md)。只在该任务的检出中处理提交。受管检出优先通过标准输入传递说明。采用文件时，用返回的 `messageFile` 绝对路径替换下文文件名。已有任务继续原编号。用户要求提交现有改动时留在改动所在的检出，核对归属，不另开空目录。多个独立 Worktree 各自拥有暂存区，只有实际共用同一工作副本时才走共享竞态流程。

- **只拟文案或分类建议**：用已有差异或只读检查，按下方分类和文案规则返回文本即止。不得写消息文件、暂存、stash、提交或推送。
- **仅暂存**：只处理授权内容，审查实际 staged diff 后停止。工作区已有无关暂存时不要擅自清空或重新暂存。
- **实际提交**：个人本地独立任务已按用户偏好授权阶段提交时，Agent 主动按可独立审阅的阶段分类、撰写提交信息并逐组验证提交。文档和代码都不等最后，不逐次询问。明确不提交时保留改动，其他任务按实际授权处理。多个代理共用工作副本、暂存被改写或 HEAD 意外变化时，先读 [共享竞态处理](references/shared-worktree-race.md)，禁用快速路径。仅操作自己确认拥有的改动，不能隔离就停止。

### 用户怎么用

- 「只根据已暂存内容拟一条提交信息」只返回文案。若需破坏性变更说明，提供旧用法和替代方式。
- 「只核对登录修复有没有混入别的文件，别提交」只读取状态和实际暂存差异。检查程序相对路径从技能根解析，目标项目另传绝对路径；委托时主代理提供两个绝对路径，不假定当前目录就是技能根。
- 「把当前项目按业务模块分门别类提交，保留其他人的改动」进入十步流程。跨多个仓库统一改动或开 PR 用 `pr-ruancat-repo`。

## 预解析任务包（快速路径）

主代理已完成分组时，执行者可以跳过重复扫描。以下为合成项目示例。主代理须核对实际仓库、用户授权、验证命令和本次运行身份，禁止照抄示例路径、授权或身份。

```json
{
	"allowedPaths": ["tests/git-commit/inspect.test.mjs"],
	"exclude": ["notes.md"],
	"groups": [
		{
			"type": "test",
			"commitScopes": ["git-commit"],
			"emoji": "🧪",
			"files": ["tests/git-commit/inspect.test.mjs"],
			"summary": "核对临时索引"
		}
	],
	"verification": [
		"git diff --cached",
		"node --test tests/git-commit/inspect.test.mjs",
		"git log -1 --format=%B --stat",
		"git status --short --branch"
	],
	"identityCheck": {
		"client": "ExampleClient",
		"model": "ExampleModel",
		"trailer": "Assisted-by: ExampleClient / ExampleModel"
	}
}
```

- `allowedPaths` 是文件授权清单。逐项核对仓库相对路径或已确认位于本仓的绝对路径。每组 `files` 必须在授权内，移动列出双边，`exclude` 始终优先。禁止从标题、推荐结果或目录名反推授权。
- `groups[].commitScopes` 只决定标题括号内的值。多项用英文逗号连接，允许省略范围的项目可传空数组。完整旧包的顶层 `scope` 路径列表映射到 `allowedPaths`，组内 `groups[].scope` 按英文逗号拆成 `commitScopes`，两层独立处理。
- 新旧字段同层并存时，规范化后必须一致。冲突、缺文件授权、组内越界、只有标题范围、缺排除清单或缺少验证与身份结论，一律停止并退回主代理。不得取并集、猜值或放宽权限。
- 已有 JSON 计划或 `git_commit_plan` 封包可在步骤 4 用 `--plan "<封包>" --group 1` 替代 `--expect`，组号从 1 起。脚本只核字段、授权和暂存集合，返回本组 `commitScopes`，不执行验证命令。完整旧包仍可手工核对，不为只读任务生成文件。

快速路径只省略重复发现，仍须执行正文十步中适用的核验与停止条件。只拟文案或仅暂存不进入委托提交路径。

**只读核验的回执**：`staged`、`untracked` 描述检查时已经存在的状态。只有本次执行实际写入的路径才算 `changedFiles`。只读核验无论 SUCCESS 还是 BLOCKED，恒为 `changedFiles: []`；已有暂存、观察到的差异和计划中的文件都不能填入。成功仅表示本次核验通过，不能宣称已提交。要求 JSON 时只返回裸 JSON，不加代码围栏。

快速路径的硬门槛：

1. 先用 `git status --short --branch`、`git diff --cached` 和目标组文件清单确认封包仍与工作树一致。发生漂移先停止，委托执行者报告差异并退回主代理。
2. 只允许暂存 `allowedPaths` 内当前组的 `files`。已有暂存与当前组不符时停止，保留现场，不回退或重新暂存他人内容。
3. 仍必须执行 staged diff 审查、敏感信息扫描、commitlint、最小验证、提交后 `git log -1` 与 `git status` 复核；快速路径只能省略重复发现，不能省略证据门。
4. 同一任务只解析一次本技能 `references/commit-types.ts`，后续分组复用 `type/emoji` 结果；`identityCheck` 只执行一次 `Assisted-by` 结论，不判断 `Co-authored-by`。
5. 每个提交返回 commit hash、提交正文、实际文件集合和原始验证输出；最终确认没有 `commit-message.txt` 或其他临时文件残留，且不执行 `git push`。
6. 多个 agent 共用当前工作副本时，禁止走快速路径。快速路径假设暂存区在封包和 `git commit` 之间不被别人改写；这种时候改走 `references/shared-worktree-race.md`。

如果封包缺少任一字段、白名单含糊或验证命令不可复现，不得使用快速路径。若受委托且无权回到完整流程，报告给主代理。

### 委托执行（配合 use-other-model）

快速路径封包本身就是弱执行模型的程序合同。主代理按 `use-other-model` 技能委托低级模型执行时，按以下约束走：

1. 主代理解析 `commit-types.ts`、核对项目规则并填写全部字段。把目标根、分支、HEAD、索引、已验证的查询命令与预期依据写入执行步骤。每组附上兼容结论、旧用法证据、受影响对象和必要的迁移方式。旧封包缺项时由主代理补判断，不能默认兼容。子代理只执行冻结的动作，不能重分组、换标题范围或自行探测配置。
2. 子代理的 READ 白名单仅限：封包文件、本技能 `SKILL.md`（含十步流程与分类规则）与只读检查脚本 `scripts/inspect.mjs`、`scripts/compatibility.mjs`；禁止自行加载 references。委托模式用封包中主代理已核实的 type、emoji 和身份结论；其余核验不省略，资料不足则退回主代理。
3. 委托期间主代理冻结工作树写操作，只做只读工作；避免触发硬门槛 1 的「封包与工作树不一致」退回。子代理可后台运行，但主代理收到完成通知后必须立即验收。需逐组推送时一次只委托一组，由主代理验收并按步骤 9 推送后再委托下一组。
4. 主代理验收不可省略：返回的 commit hash 数量应等于 `groups` 数量，`git log` 与 `git status` 结果应与封包一致；验收未过不得宣称完成。
5. 实际提交后子代理按固定 schema 汇报：每组 commit hash + 一行 summary + 验证命令原始输出；不向主会话倾倒长输出。
6. 本节「快速路径任务包」是封包 schema 的单一事实源；`use-other-model` `references/delegation-contract.md` 中的 `git_commit_plan` 与之对齐。

## 规则来源优先级 [CRITICAL]

生成提交信息时，按以下优先级决策，低优先级不得覆盖高优先级：

1. 用户在当前对话中的明确要求
2. 当前仓库本地 commit / commitlint 规则（如 `commitlint.config.*`、`.commitlintrc*`、`package.json` 中的 `commitlint` 字段、`commit-msg` hook）
3. 本技能 `references/commit-types.ts`（emoji/type 的唯一来源，禁止为查表联网，详见步骤 6）
4. 技能默认模板、示例与 `references/commit-message-template.md`

- 若多个来源冲突，必须以更高优先级来源为准。
- 若更高优先级来源缺失或读取失败，必须停下说明，不得猜测。若来源内容完整但含义明确（如 commitlint 规则已定义 scope 列表等），直接按规则执行即可。

## 工作流程（清单）

1. **检查暂存区与工作树状态（优先暂存区）**
   - 从技能根运行 `node scripts/inspect.mjs --target "<项目>"`，核对 root、branch、head、staged、unstaged、untracked 和 conflicts。没有 Node 时用下方 Git 命令逐项核对。冲突或命令异常时停止，禁止当作空工作树。
   - 默认忽略继承的 Git 环境。只在明确受信的同仓临时索引下，给每次检查加 `--index-file "<绝对路径>" --expect-head <完整哈希或 unborn>`，各命令及钩子使用同值 `GIT_INDEX_FILE`。文件必须是当前工作树 Git 目录直属的独立普通文件。来源、工作树或环境不一致时停止，不换用默认索引。
   - `git status`
   - **首先检查暂存区是否有内容**：`git diff --cached --stat`
     - ✅ **暂存区有文件**：本次提交只针对暂存区，不要自行 `git add` 额外文件。确认与授权范围完全一致并完成分类与移动检查，再到步骤 4。混入其他工作时停止，不清空暂存区。
     - 📭 **暂存区为空**：才需要从工作树中选取文件进行暂存，继续步骤 2-3。
   - 如果需要查看工作树的变更：`git diff` 或 `git diff --stat`
2. **决定提交边界（必要时拆分）** [见「分门别类拆分规范」]
   - **先锁定文件范围** [CRITICAL]：
     - 认真阅读用户指令，确认本次提交的**文件范围**（如"只处理涉及到的文件""只处理你改过的文件""提交 xx 目录"）。
     - 将工作树中**不在范围内**的文件列出但不暂存，即使它们有未提交修改。
     - **绝对禁止**对范围外的文件执行 `git checkout --`、`git restore`、`git reset` 等回退操作——你无法判断这些修改的来源和意图，回退会导致数据丢失。
     - 如果范围外文件有未提交修改，在最终汇报中向用户提一句"以下文件有未提交修改但未纳入本次提交范围"，让用户自行决定如何处理。
   - **先分析上下文**：认真阅读对话中用户描述的改动内容，理解本次修改的业务意图。
   - **四维拆分依据**：
     1. **文件类型**：配置文件 vs 源码 vs 文档 vs 测试文件
     2. **业务功能模块**：不同业务模块的改动独立提交（如 `auth` vs `payment`）
     3. **修改类型**：新增功能 vs 修复 Bug vs 重构 vs 格式化（不同 type 的改动分开）
     4. **修改范围**：前端 vs 后端，依赖升级 vs 行为变更，生产代码 vs 测试代码
   - 如果变更混合在一个文件中，计划使用补丁暂存 (`patch staging`)。
   - 实际提交纯文档或 OpenSpec 时，分组后先按 [git-worktree 的零安装提交](../git-worktree/references/task-worktree.md#零安装提交) 检查原钩子的工具。清单漂移或缺工具导致无法复用时，在可信且已授权提交的 pnpm 隔离检出按该流程自动准备最小依赖，无需再问。禁装、混合代码、非工具故障或需执行未审查脚本时不自动安装。只拟文案或查询范围不触发安装。
   - **先分组后查询**。只有目标项目的受信配置明确启用 `skillScopes` 时，主代理才按 [本地查询说明](references/command-reference.md#只读查询标题范围) 核对本地包、版本、bin 和根 `--help` 命令表。有明确文件组可用 `--files-from` 预查。仅拟文案不创建临时文件，使用已有输入或实际暂存。普通项目或确认不支持查询的旧版沿用本地规则，不联网、不安装。
3. **仅暂存属于下一个提交的内容**（暂存区为空时才执行此步）
   - 对于混合变更首选补丁暂存：`git add -p`
   - 仅对本次自行暂存且不涉及他人的块或文件取消暂存：`git restore --staged -p` 或 `git restore --staged <path>`
4. **审查实际将要提交的内容**
   - 从技能根运行 `node scripts/inspect.mjs --target "<项目>" --expect-head <审阅时哈希或 unborn> --expect "旧路径" --expect "新路径"`。传入本组全部仓库相对路径，使用 `/` 分隔，移动列两侧。退出 1 表示冲突、HEAD 或范围不符，2 表示调用或封包异常，均停止。无 Node 用 `git diff --cached --name-status -z -M` 人工逐项核对，不能绕过项目必需的查询。
   - `git diff --cached`
   - **暂存后复核**。已确认支持的项目，在目标根通过 Node 直接调用已核实的 bin，参数为 `scopes --json --config ./commitlint.config.cjs --staged`。把实际路径、重命名双边和逐文件依据与预查及计划比对。非零退出、JSON 损坏、缺依据、归属冲突或结果漂移均停下复核，委托执行者退回主代理，不降级为旧流程。
   - `allowed` 仅表示合法值。按 `matchedFiles` 的 `skill` / `test` 证据取技能原名，单款连同登记及派生目录仍用原名，删除看旧名，改名取新名。能拆的跨技能变更先拆，不可拆才用逗号列多名。只有项目允许且确属多技能批量维护或有插件整体发版文件时，才分别用 `skills` 或 `publish(ai-plugins)`。保留项目已有的自动发包规则，禁止借标题放行。
   - **合规性检查**：
     - 无密钥或令牌
     - 无意外的调试日志
     - 无不相关的格式化变动
   - **检查通过后直接继续**：如果以上三项检查全部通过，**不要停下来询问用户"是否涉及敏感信息"**。直接继续到步骤 5。只有在检查发现可疑内容时才需要向用户确认。
5. **用 1-2 句话描述暂存的变更（在编写信息之前）**
   - "变更了什么？" + "为什么？"
   - 如果你无法清晰地描述它，那么提交可能太大或混合了；返回第 2 步。
   - **每组独立判断兼容性**，包括委托、自动提交和只拟稿。用旧调用方原样操作一次，结合变更前后契约、调用点或测试，说明旧用法、新结果、影响对象、是否要迁移。阅读下方「破坏性变更规范」。提交只覆盖本组，不能借用另一组的结论。
   - 普通索引运行 `node scripts/compatibility.mjs --target "<项目>" --staged --expect-head <完整SHA或unborn>`。风险提示只用于定位。临时索引用步骤 4 已核实的同一索引人工审阅，不能改查默认索引。仅拟稿按提供的差异判断，不写入或暂存。

6. **编写提交信息**
   - **语言选择（默认中文，按上下文切换）**：
     - **默认**使用中文编写提交信息。
     - **例外**：如果正在向一个使用英文的开源/上游仓库提交 PR（`git log` 中最近提交均为英文），则改用英文编写。判断依据：
       - 检查当前分支的上游目标仓库的提交语言风格（`git log --oneline` 最近的 5-10 条记录）
       - 如果上游/目标仓库全部使用英文 → 改用英文
       - 否则 → 保持中文（默认）
     - 无论中英文，summary 和 body 的语言必须保持一致。
   - 使用 **Conventional Commits**（必需）：
     - 普通提交：`<emoji> type(scope): summary`
     - 破坏性变更：`<emoji> type(scope)!: summary`（感叹号紧跟在 `)` 之后，冒号之前）
     - （空行）
     - body （内容/原因，而非实现流水账）
     - footer：破坏性变更时必须包含 `BREAKING CHANGE: <说明>` 行
   - **Emoji 和 Type 规范**：主代理或独立执行者必须读取本技能 `references/commit-types.ts` 全文，解析 `commitTypes`，定位本次 `type`。委托执行者只用已核实的封包值，不加载 references。
     - 这个文件就是唯一来源。不要请求 GitHub raw，不要用搜索摘要或记忆里的 emoji。
     - 在继续之前，显式复述：`selected type`、`resolved emoji`、命中的原始片段。
     - 同一任务包含多个逻辑提交时，只需在第一个分组解析一次；后续分组复用已确认的映射，并在执行记录中标明复用。
     - 文件读不到或定位不到 type → **停止**，报告「无法读取 references/commit-types.ts，无法确定合法 type 与 emoji」，不得猜测，也不得改去联网。
   - **固定同一份 UTF-8 提交说明**。受管检出能可靠传递标准输入时保存在内存，每次用同一变量原样送入下列命令，逐条检查退出码。传输无法保证、项目要求文件或仍用旧版脚本时沿用文件方式：
     - 文件方式适用于中文等需要避免 shell 转义的说明，使用 `git commit -F commit-message.txt`
     - 仅为实际获准提交创建未被占用的临时提交信息文件（如 `commit-message.txt`），写入提交信息内容
     - 此处只准备说明，步骤 9 才执行提交。
   - **仅在已授权提交时：不要在步骤 6 就停下来向用户展示提交信息文本后结束流程**——继续执行步骤 7→8→9 完成整个提交流程。
   - 参考 `references/commit-message-template.md` 获取模板格式与 BREAKING CHANGE 示例，不要把其中内容当作 emoji/type 真值。

7. **提交信息预校验 [CRITICAL]**
   - 实际提交前从技能根运行 `node scripts/compatibility.mjs --message "<消息文件绝对路径>" --verdict compatible --reason "<旧用法仍有效的依据>"`。标准输入方式把 `--message "<消息文件绝对路径>"` 换成 `--stdin`，两者互斥。不兼容时改用 `--verdict breaking --reason "<旧调用为何失效>" --migration "<脚注中实际迁移动作原文>"`。非零先修正判断或文案。无 Node 时逐项人工核对，不省略仓库校验。
   - 优先检查当前仓库是否存在本地 commit 规则：`commitlint.config.*`、`.commitlintrc*`、`package.json` 的 `commitlint` 字段、`commit-msg` hook。
   - 如果仓库存在本地 commitlint 配置或可执行 `commitlint`，必须先对同一份说明做预校验，再允许进入 `git commit`。
   - 标准输入送入已核实的本地 `commitlint --strict`，文件方式执行 `commitlint --edit "commit-message.txt" --strict`，与项目 hook 使用相同配置和索引。轻量 Worktree 优先复用匹配工具。若提交期间主检出前进导致工具不可用，回到 [零安装提交](references/task-worktree.md#零安装提交)，恢复后重新核对 HEAD 和暂存内容，重跑严格检查和原钩子。禁止借用不匹配工具、修改共享钩子或绕过门禁。
   - 任何 warning、error 或 rule violation 都视为阻塞，必须先修正文案，再继续。
   - 若仓库要求 scope，必须使用合法 scope；若无法确定合法 scope，停止并说明原因。
   - 普通项目未要求 scope 时优先省略。启用技能范围的项目须逐项核对合法值与实际归属，不能用合法但无关的值替代。

8. **运行最小的相关验证**
   - 按下方「最小有效校验矩阵」选择本次提交前的默认最小校验。
   - 验证通过后再执行步骤 9 进行提交。
   - 如果验证失败，修复问题后重新执行验证。
   - 如果仓库确实不存在任何有意义的自动校验，必须在最终说明中明确“未运行校验，原因是仓库无可用脚本/规则”。

9. **获取 Assisted-by 并执行提交**
   - 委托执行者只复用主代理对实际运行身份核实后的 `identityCheck`，包括身份不全时跳过的结论。其余执行者按下列步骤核实身份。
   - **获取 AI 客户端型号**：从当前对话的 system prompt 或初始化信息中查找：
     - "You are Claude Code" → 客户端 = "Claude Code"
     - "You are Cursor" → 客户端 = "Cursor"
     - "You are Gemini CLI" → 客户端 = "Gemini CLI"
     - 其他 AI IDE / CLI 同理
   - **获取 AI 模型型号**：从当前对话的 model 信息中查找：
     - "MiniMax-M2.5-highspeed" → 模型 = "MiniMax-M2.5"
     - "claude-opus-4-6" → 模型 = "Claude Opus 4.6"
     - "claude-sonnet-4-6" → 模型 = "Claude Sonnet 4.6"
     - 其他模型同理
   - **生成 Assisted-by** [CRITICAL]：
     - 直接复用上面已经获取到的客户端名称和模型名称，不新增第二套识别流程，不改变现有客户端/模型获取规则。
     - 当客户端和模型都可以可靠获取时，必须追加且仅追加一条 `Assisted-by: AGENT_NAME / MODEL_VERSION` trailer；固定为**客户端/Agent 在前、模型在后**，斜杠 `/` 两侧各一个空格。
     - 示例：`Assisted-by: Codex / gpt-5.6-terra`、`Assisted-by: Claude Code / deepseek-v4-flash`、`Assisted-by: WorkBuddy / MiniMax-M2.5`。
     - 本步骤不额外判断“AI 是否实质参与”“是否属于 meaningful assistance”或贡献比例；只要本技能实际执行本次 commit 且两个身份字段均已取得，就生成该 trailer。
     - `Assisted-by` 只记录本次实际运行的 Agent 与 Model，不查询 GitHub 账号或邮箱。
     - 只要客户端或模型任一项无法可靠取得，就跳过 `Assisted-by`；不得降级成单字段形式，不得写 `Unknown`，不得猜测或联网补全缺失字段。
     - **必须输出检测日志**：`→ Assisted-by 检测: 客户端="{客户端名}"; 模型="{模型名}"; 结论="{Assisted-by trailer 或跳过原因}"`。
   - **不再处理 Co-authored-by** [CRITICAL]：
     - 本技能不生成、不审核、不拦截、不改写 `Co-authored-by`。
     - 不读取 allowlist、邮箱对照表或 `references/co-authored-by-blacklist.md` 来决定 trailer。
     - 不输出 Co-authored-by 检测日志，也不因为提交信息里有或没有该字段而失败。
     - 带邮箱的 `Co-authored-by` 交给执行 agent 自己的系统提示词。本技能不主动补写。
     - 若提交结果里已经出现 `Co-authored-by`，保持原样，不要删掉或替换。
   - **提交前记下 `HEAD` 和分支名**：`git rev-parse HEAD`，再加 `git branch --show-current`。执行 `git commit` 之前再读一次分支名、HEAD 和实际暂存差异，和审阅时不一致就停，不要提交。`main` 被快进到同一提交时，`HEAD` 哈希不会变，只看哈希发现不了 `rebase2main` 已经把工作副本切走。失败、退出码非 0，或提交后的暂存区 / `HEAD` / 分支名与预期不符时，先跑 `git status --short --branch`、`git rev-parse HEAD`、`git log -1 --oneline --stat`。`HEAD` 变了、分支名变了，或暂存区空了，就停止重试。禁止 `git push --force`、`git reset --hard`，禁止对范围外路径 `git restore` 或 `git checkout --`。
   - **共享工作副本**：命中 `references/shared-worktree-race.md` 的条件时，禁止把待提交内容留在共享暂存区里直接 `git commit`。按该文件做存储、排序、弹出、清洁。普通单代理提交沿用步骤 6 的输入方式。
   - **使用 `--trailer` 参数追加**：把同一说明送入 `git commit -F -`，或执行 `git commit -F commit-message.txt` 时：
     - 仅当 `Assisted-by` 条件满足时，追加一条 `--trailer "Assisted-by: AGENT_NAME / MODEL_VERSION"`。
     - 不要为 `Co-authored-by` 追加 `--trailer`。
   - **文件方式提交成功后**，核对路径、归属及已提交内容，只删除本次自建且未被改写的说明并回读。标准输入方式不碰已有文件。
     - PowerShell：`Remove-Item -LiteralPath commit-message.txt`
     - POSIX Shell：`rm -- commit-message.txt`
   - **复核提交结果**：
     - `git log -1 --format=%B --stat`，逐组核对实际哈希、正文和文件集合
     - `git status --short --branch`
     - 推送前将预检的 `--stdin` 或 `--message <文件>` 换成 `--target "<项目>" --commit <本笔完整SHA>`，沿用同一结论和依据。复核钩子改写后的实际差异。标记、迁移说明或影响判断不一致时停止推送，不自动重提或改历史。
     - 若 commit 过程中出现 warning、hook 改写了文件、或最终提交信息与预期不一致，不能直接宣称完成，必须先修正。失败后的重试禁令见上面「提交前记下 `HEAD` 和分支名」。
   - **按授权交付**：仅本地、明确不推、无推送授权或没有安全远端时不推送，报告本地分支和 SHA。已授权推送进度的独立任务，每组复核通过后由主代理立即按 `git-worktree` 用 `publish` 推到 origin 对应任务分支。首次核对同名跟踪关系，后续只快进，每组回读远端 SHA 后再继续。失败或漂移时停止并保留现场。未合入保留工作树和分支，PR、合并、主干推送和发布另需授权。其他已授权推送按原目标交付。

10. **重复下一个提交，直到封包/计划内的 groups 全部提交完成**
    - 循环终止条件是「计划内 groups 全部提交」，不是「工作树干净」。
    - 范围外文件保持未暂存（见步骤 2），不计入未完成，在最终汇报中提示用户。
    - 仅当用户明确要求提交全部工作树变更时，才以「无未纳入范围的修改」为终止条件。

## 最小有效校验矩阵 [CRITICAL]

| 变更类型           | 默认最小校验                                             |
| :----------------- | :------------------------------------------------------- |
| 仅 Markdown / 文档 | Markdown 格式化或与文档渲染链路相关的最小构建            |
| 仅配置             | 对应 lint / config check / 最小 build                    |
| 源码               | 对应模块的 test / typecheck / build 中最快且有意义的一项 |
| 混合改动           | 选择覆盖主要风险面的最小组合校验                         |

## 分门别类拆分提交规范 [CRITICAL]

当工作树中存在较多文件变更时，**必须**将变更拆分为独立小提交，而非全量提交。按以下决策流程执行：

```plain
分析变更文件列表
    ↓
有没有不同 type 的混合变更？ → 是 → 按 type 拆分
    ↓ 否
有没有跨越多个业务模块的变更？ → 是 → 按模块拆分
    ↓ 否
有没有配置/文档/测试等文件混在一起？ → 是 → 按文件类型拆分
    ↓ 否
变更范围是否横跨前后端或基础设施？ → 是 → 按范围拆分
    ↓ 否
所有变更都聚焦于同一职责 → 合并为一个提交
```

### 文件移动（rename）检测 [CRITICAL]

**在按 type/模块/文件类型拆分之前，必须先过文件移动检测**。文件移动是最优先级的拆分约束，高于其他任何维度。

```plain
检查 git status --short 中是否存在同名文件对
    ↓
同时出现 D <旧路径/文件名> 和 ?? <新路径/文件名> 且 basename 相同，经核对是同一次移动？
    ↓ 是
这些文件必须合并为一个 rename 提交，禁止拆成删除 + 新增两个提交
    ↓ 否
继续正常的 type/模块/文件类型拆分流程
```

**检测步骤**（每次执行 git-commit 时强制执行）：

1. 运行 `git status --short`，分别收集 `D` 行（已删除）和 `??` 行（未追踪）中的文件名 basename。
2. 对 `D` 行和 `??` 行的 basename 做交叉比对。
3. 若命中（同名文件，不同父目录）：先核对内容、语义和授权范围。确认是移动后将删除和新增合并为**一个** rename 提交。提交时用 `git add` 同时暂存旧路径删除和新路径新增，让 git 自动识别 rename。
4. 若已拆成独立删除提交，报告现状与修复方案。重写历史须单独授权并核对 HEAD 和共享状态。

**识别 signal**：

- `git diff --cached --stat` 中出现大量 `deletions(-)` 且 0 `insertions(+)` → 立即检查 `git status --short` 中是否有匹配的 `??` 行
- `git status --short` 输出的 `D` 和 `??` 行中，basename 相同但父目录不同 → 提示可能移动，需核实内容

**type 与文件类型映射参考**：配置文件→`config`，文档→`docs`，测试→`test`，依赖→`deps`，核心源码→`feat`/`fix`/`refactor`

> 详细拆分示例（含 8 文件拆分方案）参见 `references/commit-splitting-example.md`。

## 破坏性变更规范 [CRITICAL]

### 主动评估准则（每次提交前执行）

**即使用户没有提示，也要判断昨天的使用者照旧操作会发生什么。** 关键词、后缀、修改规模、提交类型都不能代替证据。用户强调某处时优先核实，同样不能虚构影响。兼容性判断不授权擅自改变产品行为。

| 对照对象           | 需要标记的例子                                                         | 通常兼容的对照                       |
| ------------------ | ---------------------------------------------------------------------- | ------------------------------------ |
| API、CLI、路径     | 公开导出删除、位置参数改对象、旧命令或约定入口失效                     | 新增可选参数，旧命令仍能完整工作     |
| 配置、行为、权限   | 旧键不再生效、错误码改变、从只读或需确认变成默认写入远端               | 保留旧默认值，新行为须主动开启       |
| 数据、协议、环境   | 必须迁移已有数据、旧客户端无法解析、收窄已承诺的 Node 或 peer 支持范围 | 可忽略的扩展字段，仅内部开发工具升级 |
| 技能、指令、提示词 | 相同请求触发不同副作用、旧路由失效、旧封包被拒绝                       | 仅润色说明，原调用和执行结果不变     |

- **兼容**：有旧用法仍成立的依据，普通标题。内部重命名、依赖升级和大规模重构都要看可观察结果。
- **不兼容**：有受支持的旧用法失效或发生意外副作用。在引入变化的那一笔同时写 `!` 和 `BREAKING CHANGE:`，包括旧行为、新行为、受影响对象和可执行的迁移方法。无替代时说明限制和可行的停止升级或回退路径。不要把标记挪到后续补文档的提交。
- **证据不足**：先查 HEAD 的接口、历史说明、下游调用和兼容测试。仍涉及业务取舍时只暂停该组，指出缺失证据。不能把“仓库内搜不到使用者”当成无人依赖，也不按猜测加感叹号。
- **累计复核**：交付前从技能根运行 `node scripts/compatibility.mjs --target "<项目>" --base <任务起点完整SHA> --tip <最终完整SHA>`。按实际任务范围核对净变化、逐笔差异与标记，排除基线推进夹带的其他任务。输出 REVIEW 表示仍需判断，无提示也要审阅。脚本不执行用户代码、不写入或替代语义判断。遇到大补丁或不支持的格式应分范围人工复核。
- 已推送的漏标或误标如实列出 SHA、影响与迁移，在获准的发布说明中补正。不得擅自改写历史、强推或制造虚假破坏性提交。参见 [无提示对照案例](references/breaking-change-examples.md)。

### 感叹号位置（唯一正确格式）

```text
<emoji> type(scope)!: summary
```

- `!` 紧跟在 `)` 之后，冒号 `:` 之前
- `!` 与 `)` 之间**不留空格**
- `!` 与 `:` 之间**不留空格**

### 错误示例 vs 正确示例

| 写法                                | 状态 | 问题说明                                   |
| :---------------------------------- | :--: | :----------------------------------------- |
| `🦄 refactor!(scope): summary`      |  ❌  | 感叹号在 type 之后、scope 之前，不符合规范 |
| `🦄 refactor(scope) !: summary`     |  ❌  | 感叹号与 `)` 之间有空格                    |
| `🦄 refactor(scope)! : summary`     |  ❌  | 感叹号与 `:` 之间有空格                    |
| `🦄 refactor(scope)!: summary`      |  ✅  | 正确——`!` 紧跟在 `)` 之后，无空格          |
| `🦄 refactor!: summary`（无 scope） |  ✅  | 无 scope 时 `!` 紧跟在 type 之后           |

### 完整破坏性变更提交模板

```text
<emoji> type(scope)!: 简短描述破坏性变更

说明修改原因及验证方式。

BREAKING CHANGE: <受影响对象> 原来可用 <旧用法>，现在 <新结果>，请 <迁移动作>。
```

### 示例

```text
🦄 refactor(api)!: 重构用户查询接口

BREAKING CHANGE: 函数签名从 `getUser(id)` 改为 `getUser({ id, includeDeleted? })`，需更新所有调用方。
```

## 提交类型（commit type）选择指南

> 18 个提交类型以本技能 `references/commit-types.ts` 为准。先读那个文件再选 type，不要联网，也不要只看下面的表。

### 核心类型（高频使用）

| type       | emoji | 适用场景                                           | 注意                                     |
| :--------- | :---- | :------------------------------------------------- | :--------------------------------------- |
| `feat`     | ✨    | 新增功能、新特性、新组件                           | 有 `semver: minor`，CLI 用户可见的新能力 |
| `fix`      | 🐞    | 修复 Bug、修正异常行为                             | 恢复预期行为，非新增功能                 |
| `refactor` | 🦄    | 代码重构——重写/重命名/拆分代码但**不改变外部行为** | 如果改变了行为 → 用 `feat` 或 `fix`      |
| `docs`     | 📃    | 仅文档变更（README、JSDoc、注释、CHANGELOG）       | 不包括源码注释——源码注释用 `chore`       |
| `test`     | 🧪    | 新增/修改测试用例、测试配置                        | 不包括测试工具链的升级                   |
| `style`    | 🌈    | 代码格式化（缩进、分号、引号）、Lint 修复          | 不包括 CSS/UI 样式变更——那是 `feat`      |

### 辅助类型（中频使用）

| type     | emoji | 适用场景                                                                     | 注意                                                             |
| :------- | :---- | :--------------------------------------------------------------------------- | :--------------------------------------------------------------- |
| `config` | 🔧    | 配置文件新增/修改                                                            | 仅限配置本身，不包括配置变更引起的代码改动                       |
| `build`  | 🔨    | 构建系统变更（构建工具、打包配置、tsconfig）                                 | 与 `config` 的边界：`build` 只用于"影响构建产物"的配置变更       |
| `deps`   | 📦    | 依赖包的新增/升级/移除                                                       | 当依赖变更伴随代码调整时，代码部分另开提交                       |
| `chore`  | 🐳    | **不属于以上任何类别的杂项**——如 `.gitignore`、`.editorconfig`、源码注释清理 | **兜底 type**——只有其他 type 都不匹配时才用                      |
| `ci`     | 🐎    | CI/CD 配置文件变更（GitHub Actions、CI 脚本）                                | 不影响生产代码                                                   |
| `perf`   | 🎈    | 性能优化                                                                     | 如果优化时重构了代码 → 用 `refactor`；优化且改变行为 → 用 `feat` |
| `i18n`   | 🌐    | 国际化翻译文本的新增/修改                                                    | 不包括国际化基础设施——那算 `feat` 或 `config`                    |

### 特殊类型（低频使用）

| type        | emoji | 适用场景                                                                                                                       | 注意                                                                                |
| :---------- | :---- | :----------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------- |
| `revert`    | 🔙    | 仅用于 `git revert` 生成的提交                                                                                                 | 不要手动编写此 type，让 `git revert` 自动生成                                       |
| `delete`    | 🔪    | 删除已废弃的代码/文件/注释                                                                                                     | 删除可能被引用的东西 → 用破坏性变更 `!`                                             |
| `init`      | 🎉    | 项目/模块/子包的初始化或重新初始化。如：新建 monorepo 子包、首次接入构建工具链、初始化文档站脚手架、为新目录建立基础结构和约定 | 适用于**从无到有**搭建基础设施的场景。不要用于已有项目的增量功能开发（那用 `feat`） |
| `publish`   | 📢    | 发布 npm 包新版本（CHANGELOG + version bump）                                                                                  | 仅限发布流程专用                                                                    |
| `save-file` | 🤔    | **仅用于"临时保存进度，不构成有意义变更"**                                                                                     | 尽量避免，用有意义的 type 代替                                                      |

### 边界类型判断流程

当不确定选哪个 type 时，按以下流程决策：

```plain
1. 这个变更是"新增"还是"修复"？
   → 新增功能 → feat
   → 修 Bug → fix
   → 都不是 → 第 2 步

2. 变更是否影响用户可见行为？
   → 是 → 回到第 1 步（用 feat 或 fix）
   → 否 → 第 3 步

3. 变更属于以下哪一类？
   → 重构代码结构 → refactor
   → 改配置文件 → config
   → 改构建/打包 → build
   → 改文档/注释 → docs
   → 改测试 → test
   → 改 CI/CD → ci
   → 改依赖 → deps
   → 改翻译文本 → i18n
   → 性能优化 → perf
   → 格式化/Lint → style
   → 删除废弃文件 → delete
   → 版本发布（版本号同步 + CHANGELOG） → publish
   → 从零初始化项目/模块 → init
   → 都不匹配 → chore（兜底）
```

### 类型选择禁忌

- ❌ **不要混淆 `style` 和 UI 样式**：`style` 只用于代码格式化（缩进、分号），不用于 CSS/UI 视觉效果
- ❌ **不要滥用 `chore`**：只有明确不属于其他任何 type 时才能用——`chore` 不是"我不知道用什么所以选这个"
- ❌ **不要把不同类型混入一个提交**：如果改了代码又改了文档，拆成 `feat` + `docs` 两个提交
- ❌ **不要臆造不在 commit-types.ts 中的 type**：如果觉得现有 type 都不匹配，用最接近的那个，而不是发明新 type
- ❌ **不要将版本发布用 `config` 代替 `publish`**：版本号同步 + CHANGELOG 更新 → 必须用 `📢 publish`，不能用 `🔧 config`。`config` 仅用于配置文件本身的修改（如新增配置项、调整配置结构），不用于"因为要发布所以改版本号"的操作

## Co-authored-by

本技能不再维护可执行的邮箱对照表，也不在提交流程里判断该字段。

带邮箱的 `Co-authored-by` 由执行 agent 的系统提示词自行决定。本技能不主动写、不审核、不拦截。

`references/co-authored-by-blacklist.md` 只保留历史假冒账号记录，供人工查阅。提交时不要打开它做门禁。

## 交付物

提供：

- 最终的提交信息（包含 Emoji，按上下文选择中文或英文编写）
- 每个提交的简短摘要（内容/原因），用一句话给出兼容判断依据。不兼容时突出影响和迁移方法
- 用于暂存/审查的命令（至少：`git diff --cached`，加上运行的任何测试）

## 参考文件

以下文件存放在本技能目录的 `references/` 下，按需查阅：

| 文件                          | 何时查阅                                       |
| :---------------------------- | :--------------------------------------------- |
| `commit-types.ts`             | emoji/type 的唯一来源；提交前必须读取全文      |
| `shared-worktree-race.md`     | 多个 agent 共用工作副本时的 stash 队列         |
| `commit-message-template.md`  | 提交信息写作模板与结构参考                     |
| `commit-splitting-example.md` | 拆分逻辑复杂、文件众多时需要详细拆分示例       |
| `staging-priority.md`         | 对暂存区处理逻辑有疑问时                       |
| `input-requirements.md`       | 用户信息不足需要确认输入时                     |
| `co-authored-by-blacklist.md` | 人工追溯历史假冒账号时；提交过程不要用它做门禁 |
| `breaking-change-examples.md` | 编写复杂破坏性变更提交信息时                   |
| `command-reference.md`        | PowerShell/POSIX 具体命令记不清时              |
