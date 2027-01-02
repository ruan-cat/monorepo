---
name: git-worktree
description: >-
  新增或修改文件前判断是否需要隔离、能否复用已有工作树，包括临时插单、SQL、文档、提示词、多会话并发。
  创建或复用 Git Worktree，选择仓库副本位置，排查临时目录中的工作树堆积，查看任务进度、远端任务分支、旧对话归档后续接、跨线程交接、跨机接力、合入 dev、线性整合与回收。
  Use for isolated edits, parallel worktrees, task handoff, delivery and cleanup.
  只读咨询、给现有改动拟提交信息、原地操作不新建工作树。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "3.9.0"
  dependencies: "cleanup-agent-resources use-pnpm"
---

# Git Worktree

任务短名、目录、分组顺序由 Agent 处理。已经明确的授权不重复询问。只在业务取舍、权限缺口或无法确定改动归属时询问。短任务合并汇报结果，例外只说卡在哪里和保留了什么。

## 工作树的使用原则

由 Agent 结合用户目标和现场自主判断。新建前先想清楚，沿用现有环境会影响什么，额外隔离的收益是否值得承担后续协调、整合和回收的成本。

- **克制创建。** 没有必要就不增加资源。新增需求或分开提交本身不要求另建工作树。
- **主动复用。** 先核对已有检出的归属和改动。能在授权范围内安全完成交付，就沿用合适的工作环境。
- **合理隔离。** 用户或项目要求隔离，或共用会危及成果、干扰交付时，已有隔离不足就果断新建。
- **及时回收。** 阶段变化时主动复查。资源失去用途后，按下方收尾流程核实交付、独有数据和占用，在授权范围内回收并回读。

## 先选位置

在 `clone`、`init` 或复制工程**之前**决定位置。`start` 默认在主仓同级建树。已有仓库沿用现有布局，用户指定位置时尊重选择。自行选址优先复用合适的项目，确需新仓就选项目区或指定工作区内空间充足、可写且不嵌套其他仓库的独占目录。不因任务短、项目空或只做测试就选系统临时目录。不要写死盘符，失败不静默退回临时目录。

多批任务按所有检出、依赖和后台进程估算总成本，分批复用、逐项收尾。批量开工、阶段收尾或发现临时目录异常增长时，主动运行 [只读快查](references/task-worktree.md#临时目录快查) 并报告聚集情况。一般单项工作不额外扫描。

## 常用路径

**测试前先看临时产物。** 需要在受管检出里生成可丢弃的缓存、临时链接或空目录时，先按 [临时产物](references/task-worktree.md#临时产物) 从主检出执行 STARTED 回执的 `artifactSetup` 参数（把 `<absentPath>` 换成原先不存在的相对路径，多处重复 `--before`，已有新提交时将 `--tip` 更新为已复核的当前完整 SHA）。未提供该字段时按原 `artifacts --before` 入口核实资格。工具结束后核实用途，逐项 `--record`。获准收尾时原 `finish`、`wrap` 或 `deliver` 自动复核回收，不按目录名清扫。只读检查不登记、不删除。若忽略项含需保留的证据，先按 [证据与临时产物混合时](references/task-worktree.md#证据与临时产物混合时) 核实来源、保留期限和迁移结果，再续办收尾。

「先补说明，再修文档搜索」按以下步骤。个人本地独立任务已按用户偏好授权阶段提交和任务分支推送时，默认逐组执行，不逐次询问。命令从主检出运行，`<技能根>` 用本次宿主加载的目录，每次填实际返回值，不依赖跨终端变量。

1. 先看仓库根、分支、HEAD、差异和 `git worktree list --porcelain`。平台已隔离、复用本任务检出、处理现有改动或指定原地时，不重复创建，不接管其他检出。平台托管交回平台。只读或仅拟文案直接跳过写入。
2. 确需新建时运行 `node "<技能根>/scripts/task-worktree.mjs" start --label docus-search --title "修复文档搜索" --kind work`，自行换成简短英文业务名，目标默认当前分支。目标明确时可加 `--target dev`。只在 STARTED 返回的 `path` 编辑、验证，记录 `task`。轻量任务默认零安装，不修改钩子。纯文档或 OpenSpec 提交遇到 `Worktree differs` 或缺少钩子工具，先按 [零安装提交](references/task-worktree.md#零安装提交) 判断，满足条件时自动准备任务工具并复验，无需再问。
3. 按可独立审阅的阶段分组，文档和代码都随完成随验证。每组交给 `git-commit`，由 Agent 主动撰写提交说明，可用标准输入免落盘。走文件方式则用返回的 `messageFile`，提交后只清掉自己写的说明。保留原有草稿，不暂存他人或无关内容。明确不提交或无提交授权时保留工作区并报告路径。
4. 每组提交并复核后立即执行 `node "<技能根>/scripts/task-worktree.mjs" publish --task <task> --tip <本组已审阅完整SHA>`，回读 origin 对应任务分支和 SHA，首次核对同名上游，后续仅快进。查看 PUBLISHED 的 `cleanupReview`。有提示先按 [临时产物](references/task-worktree.md#临时产物) 核对，不重推、不据此删除。报告分支和进度，再做下一组，长任务不等收尾。仅本地、明确不推、没有推送授权或无法确认 origin 安全时只保留本地成果并说明。未合入保留任务检出和分支，不自行开 PR、合并、推主干、打标签或发布。
5. 「提交并推到 dev」等另获授权直接合入并推送原目标时，执行 `node "<技能根>/scripts/task-worktree.mjs" deliver --target dev --task <task> --tip <已审阅SHA>`。它会排队、对齐、快进、推送、回读并回收。已推送的本线程独占进度分支按 [分叉直接交付](references/task-worktree.md#分叉直接交付) 加 `--direct`。分叉本身不要求 PR。明确授权删除该远端时才加 `--cleanup-remote`。需要安装或验收后再清理时改加 `--defer-cleanup`，收到 PUSHED 后按原任务 SHA 收尾。COMPLETED 即结束。不要另建其他远端分支、提前变基、重复推送或再跑 finish。

首次推送前按授权选定远端去留。新建独占短期检查点已获准交付后自动删除时，首次 `publish --temporary`，后续正常 publish。明确保留优先，临时远端也可在收尾时加 `--keep-reason`。详见 [远端去留与验收](references/task-worktree.md#远端去留与验收)。

## 目标分支已有本地提交

「把这次修改线性合入 dev 并推送。」按用户允许合并推送的习惯，本地目标仅领先时，Agent 自动核对并附加 [已审阅区间](references/task-worktree.md#合并推送已有提交) `--include-local <远端完整SHA>..<本地目标完整SHA>`。保留已有提交的顺序和 SHA，不因来自多个任务再询问。只发布任务分支、用户明确限制范围或项目禁止时不扩大推送。

## 同一任务遇到交付冲突

完整技能发布有独立的带锁入口。进度分支已推送且与 dev 分叉时，按 [完整发布的重放与回收](references/task-worktree.md#完整技能发布的分叉收尾) 用 `prepare-release` 生成候选。自动重放用原任务 SHA 和 `finish --released <发布完整SHA>` 收尾。冲突转人工时先审阅候选，再追加发布提交。验收后按同节给 finish 加 `--candidate`、逐项认可和验收说明。已发布只补回收，不重发、不先推送 dev。

「进度已推，和 dev 的任务表冲突了，整理成有意义的线性提交再交付。」一个业务任务沿用一个编号和一条进度分支。先查 `status`，已有 `REPLAY_PENDING` 就复用其 `integration.path`，不要再次 start 或给临时目录建分支、publish。只问为什么有两个目录时，只读核对 `parentTask` 和实际检出。

已获直接合入及推送授权，确认是本线程持续独占的 work 或 long 任务后，才按 [人工整合与复验](references/task-worktree.md#人工整合与复验) 处理。自动重放因冲突停止且返回 `next: prepare-replay` 时，先核实原任务和目标未变，再用该入口。在登记的 detached 目录解决冲突、按业务分组提交，运行 `review-replay`，逐项审阅并实际复验。目标前进用 `refresh-replay` 后重审。带原 SHA、候选 SHA 和验收依据交付，收尾仍用原 SHA。未获授权、归属不明、共享或无法判断取舍时保留。

## 先判断是否续接

「新对话接着上次做」「旧线程归档了，继续这个任务」先从原项目主检出运行 `status`，按任务号、旧线程和实际检出定位唯一任务。先查 [跨对话接力](references/task-worktree.md#跨对话接力)，再决定复用或接管，不重复建树。只查看、仅发链接、派生对话和审核均不接管。

- 仍由原线程执行时，由原负责人明确交接后执行 update --transfer。仅关联审核用 update --reviewer。
- 旧线程已归档或明确中断且用户要求继续，由新线程核实宿主证据后执行 recover，回读负责人再写。旧版仅关联的工作树用 relink 更新查看入口，不授予写入或清理权。未知、并发、身份漂移或版本冲突均保留。
- 打开对话、查看历史和刷新列表不变更归属。交接不自动提交、发布、恢复暂停或清理，保留独有草稿。

## 任务归属和收尾

`status` 只读查看 `tasks`、`worktrees` 的 `issue` 和 `diagnosis`，区分登记漂移、归属冲突与实际检出。已获准维护或收尾时，符合 [旧空任务登记续办](references/task-worktree.md#旧空任务登记续办) 的主动预演 `reconcile`，通过后按授权自动应用并回读，无需打开编辑器。切换业务分支前先核实旧任务收尾与复用条件。

长线程每次确认交付、PR 合入、发布或恢复下一阶段时，用已有授权 [按依赖选择动作](references/task-worktree.md#按依赖选择动作)。默认路径不匹配时，按实际交付位置、独有成果和在用关系分别取证。已合入其他仓库的任务用 [PR 交付证据](references/task-worktree.md#pr-交付证据)。只停受阻动作，继续独立项，不等用户催办或结束对话。

多项交付或清理已经获准时，先按 [并行核验与复用证据](references/task-worktree.md#并行核验与复用证据) 把独立的只读检查分给可用的 fast 子代理。主代理复用结果，继续互不依赖的发布准备。同一目标的合入、推送和回收由一名负责人串行执行。用户禁止派生时不启动子代理。简单核查或无可用名额时直接处理。

向维护线程报障只移交问题。原负责人继续负责现场，直到明确交接并回读新负责人。按任务号把所有 `parentTask` 相同的检出一起核对。已明确要求收全的，复用原授权，逐项回读目标、目录与登记、本地引用、`git ls-remote --heads origin refs/heads/<任务分支>`。查询失败不能当作不存在。缺项写明原因、下一步和负责人。

中断后先查状态，只补未完成步骤。CLEANUP_PENDING 先复核原任务和已推送目标。仅在确认是本次提交的自有说明、内容已提交且不再占用时移除遗留的 `commit-message.txt`，再继续 finish。任务时长与协作关系分开判断。长期任务有前段已合入时，先核对目标实际包含的原提交和剩余成果。持续独占且剩余提交全部获准交付时按 [分叉直接交付](references/task-worktree.md#分叉直接交付) 继续。仍有在研成果或其他使用者时保留，不改类型过关。

普通交付清理中断后，若 `status --remote` 仍显示 CHECK，但检出和两端任务分支都已消失，按 [回执续办](references/task-worktree.md#回执续办) 用原 SHA 和原清理范围重试 finish。不要重建检出、手改登记或重发删除。

- 「这个线程可以关了吗」按 [整段会话清点](references/task-worktree.md#整段会话清点) 逐仓查 `status --thread <线程ID>`，有远端且获准读取时加 `--remote`。检查所有轮次的 tasks、closed 和 unattributedRemotes。列出未交付、需复查推送、保留的分支、原因和后续负责人。证据不全就标未知，不因本地登记清零宣称全部清理。
- RECHECK_PUBLISH 提示复核阻碍和授权，不自动恢复、推送或删除。COMPLETED 后检查 retainedRemote，明确要保留远端时可在实际收尾命令加 `--keep-reason "跨机查看"`。已关闭任务的 `--follow-up` 只交接复查责任，不接管资源。不要根据旧创建者身份重复派单或重复询问用户。
- 通用清理预览显示 `blocked / managed-task` 时，按任务号回到本入口。负责人只用受管命令收尾。脚本会同时核对占用、锁、未交付数据和目标包含关系，不能手工跳过阻碍。旧版依赖 `would-remove` 的入口须与 cleanup-agent-resources 4 同步更新。
- 已交付但被忽略项阻塞时，先核实归属、交付和原授权，再分别处理可重建的独占产物、需保留的记录及在用或未知数据。用 cleanup-agent-resources 只读盘点，按 [证据与临时产物混合时](references/task-worktree.md#证据与临时产物混合时) 保留证据并续办。未核实的内容保留现场。
- 「已交付但旧任务仍显示 RETAINED」先按 [未包含原提交的任务](references/task-worktree.md#未包含原提交的任务) 运行只读的 `inspect-retained`。原负责人核实每笔提交、每个路径、替代决定与实际验收，自己准备审阅文件。仅回收检出用 `wrap --review-file`，保留两端分支。仅凭目录干净、补丁等价或已有归档都不能重放或删除。
- 「两棵旧树和本地、远端分支都清掉」明确授权覆盖三处且审阅通过时，逐个任务用 `wrap --task <编号> --tip <原完整SHA> --review-file "<审阅文件>" --remove-reviewed-branches` 一次收尾。已有审阅归档或中断时按 [回执续办](references/task-worktree.md#回执续办) 只补余项。沿用原授权，负责人主动核对实际结果，无需用户逐个催办。只删除已审阅任务的检出及本地分支用 `--remove-reviewed-local`。只归档或只读时不加删除参数。

- 每组用 git-commit 主动判断旧用法是否失效，提交后核对实际标记再 publish。结束、交接和整合前按 [累计复核](references/task-worktree.md#累计复核) 检查整条任务链，重点查多组叠加才出现的行为变化。不要因已推送就跳过检查。

- 取业务短名和用户看得懂的标题。类型选 `work`、`experiment`、`pr`、`long`。Codex 自动绑定 CODEX_THREAD_ID，其他宿主有稳定会话编号时每次传 `--owner`，无可靠编号不代填。不要把进程号或分支名当负责人。
- 用途改变用 `update --task <编号> --tip <完整SHA> --title "新名称" --kind long`。不移动目录，不改分支。暂停、接力先按 [操作与恢复](references/task-worktree.md) 登记。
- 正常结束及用户要求清理时，主动运行 `status`，按 `worktrees` 盘点真实检出，按 `tasks` 查漏。受管任务只处理本线程有创建记录、负责线程一致、已获准收尾的检出。跨轮次核对原授权与最新限制。EXTERNAL 表示未匹配任务记录，按 [未登记旧工作树](references/task-worktree.md#未登记旧工作树) 核实原任务和既有清理授权，不因升级重复询问。已由 deliver 或 finish 完成的不重复处理。无成果的空任务或已确认交付的任务用 `wrap --task <编号> --tip <已复核完整SHA>`，逐个确认结果。
- 实验淘汰先核实证据、复跑步骤和无人依赖。获准保留历史分支并回收目录时，给 wrap 加 `--evidence <已提交的实验记录相对路径>`。其他情况保留并说明下一步。会话结束、文件干净或 PR 关闭都不能单独证明已交付。

## 其他请求

以下子命令都接在 `node "<技能根>/scripts/task-worktree.mjs"` 后。完整条件见 [操作与恢复](references/task-worktree.md)。

- 「找出其他线程在改哪些文件」先用 `git worktree list --porcelain` 枚举含外部创建的检出，再对目标目录用 `git --no-optional-locks -C "<路径>" status --short`。只读时不建树。若用户已装本机选择器，提示在 VS Code 执行 `Git Graph: 选择工作树`，按分支或目录搜索。分支标签无法显示未提交的文件。
- 多个隔离技能同时触发时只执行一次。先复用本任务原生隔离，归属不清就保留，确需彼此隔离的工作各用自己的目录和分支。仅在判断归属、接力或并行评审有疑问时查 [社区指南与分工](references/community.md)。
- 「看一下还有哪些任务」用 `status` 只读查看。收尾复查本会话的全部任务，保留其他会话和有独有数据的检出，不按时间批删。
- 「分阶段保存，换电脑接着做」获准后用 `publish --task <task> --tip <已审阅SHA>`。接力用 `start --label <短名> --from <任务分支>`。仅本轮新建且获准交付后删除的短期检查点首次加 `--temporary`。同名 publish 成功后自动跟踪 origin 同名任务分支，后续快进发布和交付保留合法绑定。远端只保存已推送的提交，未提交草稿不跨机。
- 「只合到本地」用 `integrate --task <task> --tip <已审阅SHA>`。PR 和完整技能发版只走各自的整合入口。
- 「交付已验证，清理本轮」用 `finish --task <task> --tip <最终SHA>`。仅 COMPLETED 表示收尾成功。占用预检需要同级 `cleanup-agent-resources`，缺少时保留现场，不自动安装或强删。

失败或 BLOCKED 就停止受影响的动作。先读实际状态，已完成步骤不重放。冲突、目标漂移、远端变化、归属不清或遗留文件均保留。不得覆盖钩子、强推、重置共享目录或删除未核实的资源。
