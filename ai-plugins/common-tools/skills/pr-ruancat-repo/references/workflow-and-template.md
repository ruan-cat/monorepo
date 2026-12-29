# 执行规范与输出模板

本文件只在 `SKILL.md` 的路由结果已经是 `pull-request` 时使用。默认路由是当前分支上的 `local-commit`，那种任务不要读本文件。

## A. 执行规范

### A1. 仓库复杂度评估与执行模式选择

在统一生成 PR 内容之前，先判断每个目标仓库的复杂度。复杂度评估会决定后续使用远程 API、本地 git，还是混合策略。

#### 主动获取本地仓库路径

开始执行前，先读 `references/target-repos.md`。那份清单允许写会过期的 Windows 绝对路径，是仓库名到本机目录的唯一登记。

1. 「本地目录」在磁盘上存在：直接用，不再向用户要这一条。
2. 格子是 `未检出`，或目录已经不在：只向用户要这一条路径，并问清当前分支、远程地址，以及是否复用现有工作区。
3. 用户这一条也给不出：这一条降级为远程 GitHub API/MCP。汇总里写明哪几条未使用本地路径。

不要每次把整张表再问一遍。

#### 复杂度分级

| 复杂度 | 典型特征                                                          | 默认执行模式                                    |
| :----- | :---------------------------------------------------------------- | :---------------------------------------------- |
| low    | 单文件或少量文档/配置变更；无需安装依赖；无需跑构建               | `script-auto`（优先）或 `remote-api` / `hybrid` |
| medium | 多文件改动；需要本地搜索、格式化、简单测试或跨目录调整            | `script-auto`（条件满足时）或 `hybrid`          |
| high   | monorepo、多包、多语言、生成产物、复杂 CI、需要拆分提交或人工判断 | `local-git` 预检后再 `hybrid`                   |

#### 复杂度识别信号

优先从本地仓库读取：

- 仓库体量：文件数、包管理器、workspace 配置、构建配置。
- 变更范围：是否跨多个包、多个应用、多个文档站。
- 验证成本：是否需要 `install`、`test`、`typecheck`、`build`、文档构建。
- 分支状态：目标分支是否存在、来源分支是否已存在、是否有未合并 PR。
- 权限风险：是否能 push 分支、是否有保护分支或 required checks。

本地路径缺失时，从 GitHub API/MCP 获取仓库元数据、默认分支、分支列表、开放 PR、最近提交与文件树摘要，给出保守复杂度结论。

### A2. PR 执行策略

#### 默认推荐：本地 Bash 循环 + GitHub API/MCP 混合模式

批量跨仓库 PR 的最高效默认模式是混合执行：

1. 本地 Bash 循环负责：
   - 遍历本地仓库路径。
   - 检查远程地址与目标仓库是否匹配。
   - 拉取目标分支并创建统一来源分支。
   - 执行文件修改、格式化、最小验证。
   - 使用统一 `commitMessage` 提交并 push 来源分支。
2. GitHub API/MCP 负责：
   - 查询是否已有同源分支到同目标分支的开放 PR。
   - 创建 PR 或复用现有 PR。
   - 读取 PR URL、状态、目标分支、检查结果。
   - 汇总成功、失败、跳过与清理状态。

这个模式避免每个仓库都由远程 API 逐文件读写，也避免只靠本地命令遗漏远程 PR 状态。

#### 执行模式选择

| 模式          | 何时使用                                                     | 关键约束                                                         |
| :------------ | :----------------------------------------------------------- | :--------------------------------------------------------------- |
| `script-auto` | **v0.5.0 新增**。所有仓库有本地路径、变更统一、`gh` CLI 可用 | 不适合 high 复杂度或仓库间差异大的场景；生成脚本后用户需自行执行 |
| `remote-api`  | 只需读取远程信息、创建 PR、改极少量简单文件，且无需本地验证  | 不适合复杂文件修改或需要运行项目脚本的场景                       |
| `local-git`   | 高复杂度仓库需要先在本地完成检查、修改、验证、提交           | 仍需通过 GitHub API/MCP 汇总 PR 状态                             |
| `hybrid`      | 默认模式；本地负责改动和 push，远程 API/MCP 负责 PR 编排     | 批量跨仓库 PR 首选                                               |

#### 混合模式最小流程

1. 为每个仓库确认 `repo`、`localPath`、`targetBranch`、`sourceBranch`。
2. 本地确认工作树状态，避免覆盖用户未提交改动。
3. 从目标分支更新本地基线。
4. 创建本次来源分支，执行统一修改。已有同名分支先核对归属和 PR 状态。
5. 运行与变更风险匹配的最小验证。
6. 使用统一 `commitMessage` 提交。
7. push 来源分支。
8. 用 GitHub API/MCP 查询已有 PR，命中则复用链接。新建前按 [PR 正文核对](pr-body.md) 逐仓定稿，创建后回读原始正文。
9. 记录 PR URL、执行模式、验证结果与失败原因。

#### 脚本自动化模式流程（`script-auto`）

当 `SKILL.md`「脚本自动化模式」的适用条件全部满足时采用此模式，AI 生成产物后由用户本地执行，AI 不再参与中间执行过程。

**AI 端（阶段 3a）**：

1. 生成 `pr-config.json`——包含 repo 列表、本地路径、来源分支、PR 标题。
2. 按 [PR 正文核对](pr-body.md) 生成通用稿和必要的逐仓差异稿，预览每仓实际选中的正文。
3. 生成 `commit-message.txt`——纯文本 commit 信息，**不带 Emoji**，与阶段 2 冻结的 `commitMessage` 语义一致。
4. 生成 `pr-transform.json`——从 `scopeAnalysis.transformations[]` 写入转换规则。
5. 生成 `batch-pr.ts`——自包含的 TypeScript 脚本，参考 `references/batch-pr-script.ts`。
6. 生成 `spec.md`——完整设计规格，便于用户审阅。
7. 生成 `README.md`——使用说明与执行指引，降低用户执行门槛。
8. （可选）生成 `changes/` 目录下的待修改文件。
9. 对 `batch-pr.ts` 做语法快速检查（`npx tsc --noEmit --module ES2022 batch-pr.ts`）。

**用户端（阶段 3b）**：

1. `cd <产物目录>`
2. `npx tsx batch-pr.ts --dry-run`（预览）
3. `npx tsx batch-pr.ts`（实际执行）
4. 脚本自动输出 `execution-summary.md`

**AI 端（阶段 3c）**：

1. 读取 `execution-summary.md`。
2. 进入阶段 4 结果汇总。

**脚本应内建的行为**：

- 若 `gh auth status` 失败：立即终止并提示用户认证。
- 若仓库本地路径不存在：跳过该仓库并记录原因。
- 若工作树不干净：保留现场，跳过并记录阻塞文件。
- 若目标分支不存在：跳过并记录失败。
- 若已存在同源分支开放 PR：跳过并复用现有 URL。
- 需要逐仓正文时，缺失或空白的覆盖文件不得回退到通用稿。对照本次实际验证结果后再发，无法可靠核对时保留草稿，改用混合模式。创建后回读原文并报告差异。
- 若 push 被拒绝：记录错误原因，继续处理后续仓库。
- 最终汇总所有仓库状态到 `execution-summary.md`。

#### 脚本执行边界

`batch-pr-script.ts` 是历史参考模板，只供取数据形状、预览和报告样式。生成脚本时先落实以下边界，并用临时仓库验证成功、失败和重跑。任何一项无法满足时走混合模式。

- 检查仓库身份、原分支和工作树后才能改文件。共享工作副本先取得切换分支授权，所有退出路径回原分支，切换失败保留现场并报告。
- 未提交改动一律保留。即使文件都匹配转换规则，也不能采用模板里的 `git reset --hard`。如已有同名分支或开放 PR，先核对并复用可确认的 PR。遇到同名未合并分支或推送拒绝时报告，默认禁用强制删除、强推和跳过 Git 钩子。
- 只暂存本次文件，核对 Git 与 GitHub 命令的实际退出状态。创建 PR 默认为草稿。已有开放 PR 返回原 URL。预览过程中不能写仓库、建 PR、合并或删除分支。
- 用参数数组传递 Git 和 `gh` 命令的参数，标题、路径和分支名不拼进 shell 字符串。采用模板的 `fs.globSync` 时，先确认 Node.js 22+。
- 合并前另核对授权。只有确认已合并，或用户确认放弃时，才能清理相应任务分支。检查失败不能算作合并成功或分支已删除。

#### 独立运行器与仓内隔离验证

独立生成脚本的原有 `npx tsx` 执行方式保留；调用方需自行准备 tsx、Git 和 gh，并检查实际脚本使用的 Node.js API 版本（使用本模板 `fs.globSync` 时需 Node.js 22+）。无需为本仓开发时使用的 vpx 更改消费项目运行器。

本仓开发环境使用 Node.js 24.24.0，pnpm 版本以仓库根 `package.json` 的 `packageManager` 为准。完成冻结安装后，可用根开发依赖 `vite-plus` 提供的本地 vpx，在已隔离的**纯合成配置与模拟 Git/gh** 中验证历史参考模板。从仓库根目录执行：

```bash
# 仅离线合成验证；PATH 中的 git 与 gh 必须为隔离夹具的模拟命令
pnpm exec vpx ./ai-plugins/common-tools/skills/pr-ruancat-repo/references/batch-pr-script.ts --workdir "/path/to/synthetic-fixture" --dry-run --parallel=2
```

该命令不会改目标仓库的文件，但历史模板的 `--dry-run` 仍会调用只读 Git/gh 探测，并写出工作目录中的 `execution-summary.md`（合并预览写入 `merge-summary.md`）。不要将模拟报告当成真实 PR、合并结果或发布验收。

历史模板提供独立的 `--help`（亦可用 `-h`），帮助优先于其他参数校验，仅打印帮助并退出 0，不读配置、不写报告、不调用 Git/gh。显式 `--workdir` 缺值或紧接选项时会报错并返回非零，未指定时仍默认脚本所在目录。`--parallel=N` 仅允许出现一次，N 必须由十进制数字组成且为大于 0 的安全整数（允许前导 0）；空格分隔形式、重复及非法值均拒绝运行。以连字符开头的工作目录路径请使用 `./` 前缀或绝对路径。生成任务专用脚本时仍应验证完整参数与安全执行边界。本节保留旧运行器契约，不为历史模板的其他未解决问题背书。

### A3. 协调者阶段（统一内容）

每次任务先统一生成以下 4 项，再分发到各仓库 Agent：

1. `prTitle`：PR 标题
2. `prBody`：PR 正文（Markdown）
3. `commitMessage`：commit 信息（遵循 git-commit 规范）
4. `sourceBranch`：来源分支名（所有仓库一致）

执行清单（协调者）：

- [ ] 先读取 `git-commit` 技能文档
- [ ] 先读取 `commit-types.ts`（确认 emoji/type）
- [ ] 先生成 `commitMessage`，再派生 `prTitle`
- [ ] 生成 `prBody` 草稿，写明已知事实和待验证项
- [ ] 冻结统一意图、标题、提交说明和分支，逐仓补全实际证据

### A4. 子 Agent 阶段（单仓库）

对每个仓库执行：

1. 校验仓库可访问（本地路径存在、远程仓库存在且有权限）
2. 标记复杂度（`low` / `medium` / `high`）
3. 选择执行模式（`remote-api` / `local-git` / `hybrid`）
4. 决策目标分支（`dev > main > master`）
5. 按执行模式完成修改、验证、提交与 push，核对本仓正文后创建 PR 并回读
6. 返回结果（成功/失败 + URL/错误原因）

### A5. 分支合并与清理策略

批量模板的 merge 模式要求在 `pr-config.json` 的每个仓库条目附上 `reviewedPR`，包含 `number`（PR 编号）、`head` 和 `base`（审阅时来源及目标的完整 SHA）。禁止运行时自动填入最新提交。预览只读本地提交图，缺对象时先核实。仅处理同仓 PR。默认直接请求指定 SHA 的 rebase 合并，拒绝时不入队或降级。只有用户明确授权绕过保护时才可选 `--admin`。

1. 固定最新目标 SHA 和审阅的来源 SHA。仅自有未共享任务分支分叉时可先 rebase 并复验。已共享历史不自动改写或强推。
2. 合前检查 `git rev-list --count --merges <旧目标>..<来源>` 成功且为 0。本地先确认祖先关系再 `git merge --ff-only`，PR 只用 Rebase and merge。保护规则或队列不能保证时停下。
3. 合后重新读取目标和 PR 状态，确认旧目标是新目标祖先，实际交付提交已进入目标。核对 `git log --graph --oneline <旧目标>..<新目标>` 并确认新增合并节点数为 0。异常时保留现场，不重复合并。
4. 回到动手前的分支。用 git-worktree status 对照负责人、当前检出和目标实际包含关系。已明确要求合后清理时沿用原授权，不因技能升级再次询问。受管任务仅在获准回收且完整 SHA 已交付时走 finish。EXTERNAL 走 git-worktree 的「未登记旧工作树」核验路径，先 inspect-legacy，再核实归属、独有数据和占用。合并授权本身不涵盖删目录。关闭未合并的 PR、有其他使用者或交付状态存疑时，登记暂停原因和恢复条件。仅按 `git-worktree/references/task-worktree.md` 自动回收本轮自建且已完整合入的未共享临时本地分支。已发布的 PR 来源、平台 rebase 后原 SHA 不可达或归属不明时保留。远端删除另需明确授权，分别报告去留。

### A6. 故障处理

- 某仓库失败：记录失败原因，继续下一个仓库
- 所有仓库结束后统一汇总，不因单点失败中断整体流程
- 本地路径不可用：降级为远程识别，或标记为需要用户补充路径
- 工作树不干净：不得覆盖用户改动，标记失败并说明阻塞文件
- 已存在开放 PR：复用现有 PR 链接，不重复创建
- 分支无法清理：记录失败原因，不隐瞒残留分支

### A7. 范围探索工作流

在阶段 2β 执行，用于替代"靠经验猜测"的粗放评估，产出精确的文件级别数据。

#### 探索范围的决定因素

| 任务类型     | 目标目录                           | 匹配模式                              |
| :----------- | :--------------------------------- | :------------------------------------ |
| 配置文件变更 | `.github/workflows/`、`*.config.*` | `node-version`、`name:`               |
| 依赖版本升级 | `package.json`                     | `"dependencies"`、`"devDependencies"` |
| 文档模板统一 | `*.md`、`docs/`                    | 关键字匹配                            |
| 环境变量调整 | `.env*`、`*.yaml`                  | `VITE_*`、`API_*`                     |

#### 探索步骤（每仓库）

1. **验证本地路径** → 不存在则排除
2. **扫描目标目录** → 使用 glob 匹配 `targetGlob`
3. **grep 搜索** → 查找 `search` 模式，记录匹配行号
4. **归类** → 将匹配结果按文件分组，统计总数
5. **识别特殊模式** → 比较不同仓库的匹配结果差异，标记需要特殊处理的仓库
6. **输出** → 更新 `scopeAnalysis` 数据结构

#### 探索产出物格式

见 SKILL.md「阶段 2β」节的 `scopeAnalysis` JSON 契约。

### A8. 设计规格生成规范

在阶段 2γ 执行，将探索结果转化为可审阅、可追溯的设计文档。

#### spec.md 生成原则

1. **事实驱动**：所有数据从 `scopeAnalysis` 派生，不得凭空编造文件数量和路径。
2. **用户可审阅**：spec.md 是用户确认的内容——用户看了觉得没问题，AI 才往下做。
3. **可追溯**：spec.md 中的每条替换策略必须关联到对应的 `transformations[]` 规则。
4. **验收绑定**：验收标准与 `transformations[]` 规则一一对应，一条规则对应一个验收项。

#### 转换规则设计指南

`transformations[]` 是连接「设计」和「执行」的核心数据。设计时应遵循：

1. **一条规则一个原子操作**：不要将多个语义不同的替换写进一条规则。
2. **search 正则要精确**：避免过于宽泛的匹配导致误改。使用明确的边界如 `node-version:\s*\S+` 而非 `node.*24`。
3. **replace 保持上下文**：只替换目标值，不改变周围结构。
4. **glob 范围越小越好**：优先匹配具体文件模式而非 `**/*`。

### A10. 临时工作目录规范与 per-repo 差异化

脚本自动化模式使用 `batch-pr-<YY-MMDD>/` 作为强制工作目录，所有产物全部写入此目录。

#### 目录结构

```plain
batch-pr-<YY-MMDD>/
├── batch-pr.ts                # 定制化可执行脚本
├── pr-config.json             # 仓库清单
├── pr-body.md                 # PR 正文（默认）
├── commit-message.txt         # commit 信息（默认）
├── pr-transform.json          # 转换规则（可选）
├── spec.md                    # 设计规格（仅审阅）
├── README.md                  # 使用说明与执行指引
├── execution-summary.md       # 脚本执行后生成
├── merge-summary.md           # merge 模式执行后生成
├── changes/
│   ├── ruan-cat__notes/       # per-repo 差异化文件
│   └── ruan-cat__monorepo/    # per-repo 差异化文件
├── commit-message--ruan-cat__notes.txt  # per-repo commit 覆盖
└── pr-body--ruan-cat__notes.md          # per-repo PR 正文覆盖
```

#### per-repo 差异化文件命名规则

| 文件模式                          | 用途                   | 优先级         |
| :-------------------------------- | :--------------------- | :------------- |
| `commit-message.txt`              | 全部仓库统一的 commit  | 低（fallback） |
| `commit-message--<repo_safe>.txt` | 特定仓库的 commit      | 高             |
| `pr-body.md`                      | 全部仓库统一的 PR 正文 | 低（fallback） |
| `pr-body--<repo_safe>.md`         | 特定仓库的 PR 正文     | 高             |
| `changes/<repo_safe>/`            | 特定仓库的文件变更     | 高             |
| `changes/`（旧格式）              | 全部仓库共享的文件变更 | 低（fallback） |

其中 `<repo_safe>` 为 repo 标识中的 `/` 替换为 `__`，例如 `ruan-cat/notes` → `ruan-cat__notes`。

#### 脚本执行顺序

1. 解析 `--workdir` 参数（默认脚本自身所在目录 `import.meta.url`）
2. 读取 `pr-config.json` 获得仓库清单
3. 对每个仓库：记录原分支 → 检查工作树及已有 PR → 确认分支权限与基线 → resolve commit message（per-repo 优先）→ 执行 inline 转换 → resolve changes 目录应用 → 验证 → git commit/push → 核对实际选中的正文（per-repo 优先）→ gh pr create → 回读正文 → 核对并恢复原分支
4. 写入 `execution-summary.md` 到工作目录

#### 工作目录生命周期

| 阶段    | 操作                                      | 说明                                         |
| :------ | :---------------------------------------- | :------------------------------------------- |
| 阶段 3a | AI 创建 `batch-pr-<date>/` 并写入所有文件 | 目录名不可省略                               |
| 阶段 3b | 用户在该目录下执行脚本                    | `cd batch-pr-<date>/ && npx tsx batch-pr.ts` |
| 阶段 3c | AI 读取 `execution-summary.md`            | 用户确认后可删除整个目录                     |
| 归档    | `execution-summary.md` 建议留存           | 便于追溯历史                                 |

### A9. `pr-transform.json` 执行规范

当脚本自动化模式运行时，`pr-transform.json` 的转换规则按以下顺序执行：

1. 对每个仓库，扫描匹配 `glob` 模式的文件。
2. 对每个匹配文件，执行 `search` → `replace` 操作。
3. 所有转换规则按数组顺序串行执行（后一条在前一条产物上操作）。
4. 转换完成后，若存在 `changes/` 目录的整文件，再应用整文件拷贝。
5. 执行完毕后对所有被修改文件做日志记录（显示原始行 vs 新行摘要）。

#### 任务残留清理

若上次执行失败后工作树中残留未提交改动，保留工作树和暂存区，记录失败步骤、残留路径、当前分支与已有 PR。只有重新核对现场和授权后才从失败点恢复。文件匹配 `transformations[]` 只能说明该文件是转换目标。

## B. 输出模板

````markdown
## 批量 PR 汇总报告

### 统一内容

- **PR 标题**: {{prTitle}}
- **来源分支**: {{sourceBranch}}
- **默认执行模式**: {{defaultExecutionMode}}
- **commit**:

```txt
{{commitMessage}}
```

### 策略摘要

- **本地路径覆盖率**: {{localPathCoverage}}
- **复杂度分布**: low {{lowCount}} / medium {{mediumCount}} / high {{highCount}}
- **PR 策略**: {{strategySummary}}
- **合并策略**: 优先 rebase / fast-forward，保持线性历史

### 仓库执行结果

| 仓库                | 本地路径 | 复杂度 | 执行模式   | 目标分支 | PR 链接 | 状态 | 说明                       |
| :------------------ | :------- | :----- | :--------- | :------- | :------ | :--: | :------------------------- |
| `ruan-cat/notes`    | 有       | low    | hybrid     | `dev`    | <url>   |  ✅  | 创建成功                   |
| `ruan-cat/monorepo` | 无       | high   | remote-api | `main`   | -       |  ❌  | 缺少本地路径，需补充后重试 |

### 分支清理结果

| 仓库             | 远程来源分支 | 本地来源分支 | 状态 | 说明              |
| :--------------- | :----------- | :----------- | :--: | :---------------- |
| `ruan-cat/notes` | 未请求删除 | 保留 | ✅ | PR 已 rebase 合并，来源已发布 |
````

### 脚本自动化模式输出模板（`execution-summary.md`）

由 `batch-pr.ts` 自动生成的汇总报告模板：

````markdown
# 批量 PR 执行汇总报告

> **执行模式**: 脚本自动化（batch-pr.ts）
> **执行时间**: {{executionTime}}

## 统一内容

- **PR 标题**: {{prTitle}}
- **来源分支**: {{sourceBranch}}
- **commit**:
  ```txt
  {{commitMessage}}
  ```

## 执行结果

- ✅ 成功： {{successCount}}
- ⏭ 跳过： {{skippedCount}}
- ❌ 失败： {{failedCount}}

| 仓库                |    状态    | 目标分支 | PR 链接 | 说明         |
| :------------------ | :--------: | :------- | :------ | :----------- |
| `ruan-cat/notes`    | ✅ success | `dev`    | <url>   | —            |
| `ruan-cat/monorepo` | ⏭ skipped  | `main`   | <url>   | 已有开放 PR  |
| `ruan-cat/resume`   | ❌ failed  | `master` | —       | 工作树不干净 |
````

## C. commit 生成约束

1. 必须先读取 `git-commit` 技能规范。
2. Emoji 与 type 以 `commit-types.ts` 为准。
3. 破坏性变更必须使用 `type(scope)!:` + `BREAKING CHANGE:`。
4. 提交信息必须使用中文。
5. 标准格式：
   - 普通变更：`<emoji> type(scope): summary`
   - 破坏性变更：`<emoji> type(scope)!: summary`
6. `prTitle`、`prBody` 与 `commitMessage` 必须语义一致，不得相互冲突。
7. 批量任务仅允许一份统一 `commitMessage`，所有仓库复用同一文案。
8. **脚本自动化模式专属约束**：写入 `commit-message.txt` 的文本**必须去除 Emoji 字符**，仅保留纯文本格式（例如 `feat(config): update vitepress base path`），以便 shell 命令 `git commit -m "$(cat commit-message.txt)"` 能正确引用。
