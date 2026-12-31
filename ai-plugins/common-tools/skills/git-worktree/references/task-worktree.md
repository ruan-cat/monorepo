# 独立任务的 Git Worktree

## 进度与查漏

在主检出或已登记的检出运行 `node "<技能根>/scripts/task-worktree.mjs" status`。只读取本仓的任务记录和 Git 登记，不连接远端。ACTIVE 表示保留中的本地任务，PUBLISHED 只表示有推送记录，对照 tip 和 publishedTip 判断是否还有本地进度。CLEANUP_PENDING 表示本地已整合尚未收尾，仍需复验授权范围内的交付状态，CHECK 表示记录、检出或变基状态需要核实。start 的 pending 也会提示后两类。只收尾自己本轮负责的任务，其他任务只读保留。

同仓开发并行，整合与回收复用发布锁，最长等待五分钟，取得锁后复读目标。不抢锁，不因其他任务干净就删除。客户端已提供隔离或当前目录已有自己的任务时优先复用，不重复建树。

## 并行核验与复用证据

1. 先列出已有证据和缺口。允许委托且有多个独立缺口时，用可用的 fast 子代理同时核验。按需拆分本地检出与占用、远端引用与提交关系、归属授权与业务验收。每项只有一人查，给出对应任务号和只读范围。禁止递归派单、写入、建树或建分支。用户禁止派生时由主代理直接做，名额不足也不排队空等。
2. 在当前会话按仓库、任务号、源与目标完整 SHA、相关引用、检查时间记录结论和依据。同一快照只查一次。目标前进时更新目标关系、受影响的文件和审阅凭据，沿用未变化的原提交及业务证据。工具要求按新目标重新验收时照做。缺证据只补缺项，发布准备无需等待独立的回收核查。
3. 同一目标由负责人持锁依次整合、推送和清理。删除前仍须即时复核授权、归属、目标及两端引用、锁、草稿、忽略数据、占用和 PR。缓存不能代替脚本门禁。结束时逐任务回读原检出、同一 `parentTask` 的临时检出、登记、本地分支和真实 origin 引用。已处理的只核对结果，余项说明阻碍、下一步和负责人。

例如两个旧任务共用 dev 快照，一个补丁等价，一个旧规划已被取代。共用一次目标回读，各自审阅内容。若新提交撤销了前者，保留该任务，按新目标核实后者，不能让两项互相等待或重新引入旧规划。

## 按依赖选择动作

常规任务直接走 deliver 或 finish。阶段变化时，先核对原请求、已生效的授权、保留要求和实际完成标准。把上轮保留项与新增任务一起复查。本轮范围由用户交付目标界定，不能只取最近一条登记，也不能按日期或同一负责人批删。

- **找使用者**。对涉及的每个 Git 根查全仓 status，再按线程筛责任。dependents 反映本仓其他登记对本分支的使用，含暂停和其他负责人。独立克隆不共享登记，按实际远端仓库身份和完整引用跨仓关联 target、remote、待发布分支、跟踪、PR 和其他检出。同名分支不一定是同一资源。查不全就保留有疑问的引用，继续其他任务。
- **选证明**。把创建基线、进度推送位置和最终接收位置分别核对。可选目标包含、已核实重放、逐笔等价、明确取代、PR 交付。先核对用户指定的额外验收，如正式版本。缺证只补缺项。受管任务不能改类型、修改登记、临时重建旧分支或改用强删绕过保护。
- **排顺序**。先处理消费者，再释放它们仍要使用的引用。未发布任务需要真实目标证明基线，已发布任务可在原目标退役后用同源回执续推。共用分支或仍需本地整合目标时保留对应引用。没有外部依赖才按权限选检出、检出与本地分支、或三处回收。先解除使用关系再即时复核，不能把删除后的修复当作计划。
- **局部推进**。对每项列出已完成、下一步所缺证据和仍保留的对象。正常路径不适用就组合上面的查证与下方受管入口，BLOCKED 不授权换工具执行同一危险动作。保留依赖项，继续无关项。已明确授权且验证通过的动作直接办，不再询问。阶段结束逐项回读，下次只复查变化和未完项。

## 整段会话清点

「前几轮留了远端让我换电脑查看，最近的任务都已经结束。现在还有什么没清？」以本会话涉及的每个 Git 根为单位，按完整 task、原提交和分支核实全程。不要只看最近一次发版、当前活动登记或还在磁盘上的目录。

1. `status --thread <线程ID>` 同时列出本线程创建、负责、交接或接手复查的活动 tasks 与历史 closed。worktrees 仍是全仓实际检出，异常记录和归属未知的远端线索不因过滤而消失。不传线程号看全仓。默认 remoteSource 为 tracking，本地跟踪引用 TRACKED、UNTRACKED 不能证明远端还在或已删除。
2. 获准核实 origin 时再运行 `status --thread <线程ID> --remote`。它只执行远端读回，不 fetch、prune、推送或删除。remoteSource 为 origin。活动任务的 PRESENT 表示远端与记录相符。收尾回执里的 RETAINED 表示原分支仍在原 SHA，ABSENT 表示当前未见该引用。CHANGED、REAPPEARED 或 ORIGIN_CHANGED 均须重新核实，不能沿用原删除判断。失败就报告远端未核实。
3. 核对未推送的 LOCAL_ONLY、LOCAL_AHEAD 和 publishPending，查看暂停原因 reason 及恢复条件 resumeWhen。BASE_NOT_PUBLISHED 提示远端目标尚未包含基线。RECHECK_PUBLISH 只说明当前看到基线已可达，确认实时分支、实际阻碍、授权和负责人后再决定是否按既有流程 publish。CHECK_REMOTE 或 UNKNOWN 先核实来源及缺少的提交。PAUSED 不自动复工。status 不补推、不接管。交付状态单看 sourceContained 不够，重放另查交付回执。
4. 核对 closed 的原始 tip、交付 deliveredTip、目录移除、本地分支、远端分支、实际 observedRemoteTip 与保留原因。实际保留普通远端时，给 finish、wrap 或直接收尾的 deliver 加 `--keep-reason "保留给另一台电脑查看"`。默认仅记录本地回收政策，不猜个人用途。没有远端或已经删除时不会把它记为待删除。COMPLETED 只保证本任务本地收尾，单独报告 retainedRemote。回执在 Git 公共目录的 `worktree-closed-<编号>.json` 或 `worktree-archive-<编号>.json`，不写进项目或上传。
5. 回执只覆盖此仓本机可查的记录。旧版丢失登记、异机创建或引用变化的 `task-*` 分支可能出现在 unattributedRemotes。用当时的 start、publish、finish 回执和原线程核实编号、两端 SHA、保留决定与后续责任，不能按名字、已合入或没有本地目录授予任何人删除权。找不到旧记录时明确标出缺口。只报告本线程相关例外及未能确认的范围。

### 已收尾任务的复查责任

createdBy 是创建者，closedBy 是执行收尾者，followUpOwner 是保留远端的复查负责人，可能是三个不同线程。结合用户最新指派和交接历史确认当前责任，不自动唤醒历史创建者。已处理的远端只读核实，不重复请求授权。接手技能维护也不等于获准操作其他线程的分支。

- 在原负责人可用且双方明确交接时，复查负责人用 `update --follow-up --task <编号> --tip <原完整SHA> --transfer <新线程ID>`。
- 用户已指定接手，旧负责人已归档或意外中断时，先按 [跨对话接力](#跨对话接力) 核对宿主证据。用 `recover --follow-up`，其余参数沿用 recover，其中 previous 取 followUpOwner，revision 取 followUpRevision。收到 FOLLOW_UP_UPDATED 后，回读双方线程视图及 followUpHistory。
- 只更新保留远端的本地复查责任。不能改写原交付结论、复活活动登记、取得分支写入或删除权。没有回执、身份未知或版本漂移时保留。

## 累计复核

从 `status.tasks` 按 task 取 `creationBase`（创建时基线）、`base`（本任务提交链当前起点）、`tip`（当前提交）。旧版没有单独记录原始起点时，creationBase 只能回退到已有 base，不能据此推断更早的历史。检查项为 CHECK、归属不明、缺基线或 SHA 漂移时，先核对原始记录。不要把其他人的改动归给本任务。

1. 每组按 git-commit 对 HEAD 和暂存差异作判断。结束或交接时核对真实 tip，在整合、deliver 或发版前对已审阅的最终 SHA 重做累计检查。看未提交草稿须另查 status 和 diff。
2. 从本次加载的 git-commit 技能根运行 `node scripts/compatibility.mjs --target "<任务目录>" --base <base> --tip <tip>`。按清单逐笔看改动及双标记，结合 `git diff <base> <tip>` 验证旧调用的最终结果。无辅助脚本时用 Git 原生 diff、log 和逐笔 show 手工复核。不能只看最后一笔版本提交。
3. 变基后使用新 base 隔离本任务，结合 creationBase 到最终成果复测旧用法，单独检查 creationBase 到 base 的上游变化。先增加可选新入口、再删除旧入口时，只标记真正使旧调用失效的那笔。若已推送历史有遗漏，报告具体 SHA、影响和迁移，不改写、不强推、不造空提交补标。版本和合并权限不变。

## 跨对话接力

同机同一任务保留 task、创建者、历史负责人和审核关联。工作树删除后不再提供选择器入口。跨设备走下文 publish 和 start --from，不把本机线程记录当成远端成果。

1. 用户明确要求续接时主动处理。只读请求、对话分叉、打开旧链接、项目归档和长时间无修改均不能推定接管。运行 status，核实 worktrees 的 path、gitDir、branch、tip、owner、revision 和原任务记录。核对草稿、活动进程及是否还有其他写入者。多棵树分别核对，不能按同一线程批量认领。
2. 同一 owner 继续原任务。原线程可用且已同意交接，由原线程从主检出执行 `update --task <编号> --tip <完整SHA> --transfer <新线程ID>`。仅关联评审则用 `--reviewer <审核线程ID>` 代替 transfer。当前线程由 CODEX_THREAD_ID 提供，禁止覆盖环境伪装原负责人。非 Codex 宿主无可靠归档证明时仅用明确交接。
3. 旧线程归档后，先用 Codex 工具 list_threads 的 history 模式、archived=true，按原 hostId 分页精确匹配旧 ID。read_thread 核实旧对话、最近一轮和运行状态，确认无活动写入。仅本机归档、runtime 为 idle 或 notLoaded 才能走 archived。脚本还检查本机 archived_sessions 的唯一对应文件名，不读取聊天正文。notLoaded、项目归档、空闲或列表中未找到均不能独自作证。
4. 意外中断只在 read_thread 显示当前 idle 且最后一轮明确 interrupted 时适用，必须提供该轮真实 UUID。不要把普通完成、报错、未知或孤立检出当中断。宿主工具不可用、原线程活跃或归属不清时保留现场，不能伪造输入或改旧记录。工具核验由 Agent 完成，脚本不直接访问 Codex 服务。
5. 复核完立即运行下列命令。observed 用实际核验时的 UTC ISO 时间，限两分钟。confirmed 仅表示已经核实用户明确续接和没有其他写入者。禁止套用示例值或沿用过时观察。脚本在整合锁内复查旧负责人、版本、任务身份、锁定情况和 SHA。旧登记缺少 revision 时取 0。

```text
node "<技能根>/scripts/task-worktree.mjs" recover --task <编号> --tip <完整SHA> --previous <旧负责人> --revision <版本> --ended archived --runtime <实际状态> --observed <核实时间> --confirmed
```

中断情形使用 `--ended interrupted --runtime idle --interruptedTurn <末轮ID>` 替换对应参数。RECOVERED 后回读 status，核实 owner 是本线程、revision 已递增、原路径和草稿未变，再按原权限继续。PAUSED 保留暂停状态，符合恢复条件才 update --phase active。任何 BLOCKED 停止，不刷新版本强行重试。

仅有本机历史显示关联、无 owner 的旧检出，核实相同证据后，用 `relink --path "<实际路径>"` 替换 `recover --task <编号>`，previous 使用 relatedThread。RELINKED 只更新该检出的跳转历史，EXTERNAL 或 CHECK 仍受保护。审核、历史查看与自动刷新均不产生管理权。

## 任务身份、交接与回收

`status.worktrees` 包含 Git 所有检出，PRIMARY 为主检出，EXTERNAL 为未匹配任务登记的检出，不能据此判断创建时间或负责人。按 Git 管理目录关联，不凭文件夹尾缀认领。改过路径或分支的记录按 CHECK 保护，先对比 tasks 中原路径、原分支和 actualPath、actualBranch，再联系负责线程。孤立记录仅留在 tasks。可选的本机 `~/.agents/worktree-labels.json` 使用 gitDir、branch、title、thread 作为历史显示提示，relatedThread 不授予写权限。状态描述脚本进度，不表示对话在线。

从主检出执行。以下操作都带 `--task <编号> --tip <完整SHA>`，只在已核实本线程归属和授权后执行。其他客户端无 CODEX_THREAD_ID 时用相同的可信 `--owner`，它只用于防止误操作。

1. 需要保留时执行 `update --phase paused --reason "等待评审" --resumeWhen "评审通过"`。PAUSED 禁止交付和回收。复工用 `update --phase active`。只有双方已明确交接才由原负责人执行 `update --transfer <接手线程ID>`，接手方核对状态和 SHA。跨设备仍需 publish，元数据不随 Git 推送。
2. 标准交付沿用 deliver 或 finish。其余可收尾任务执行 wrap。COMPLETED 表示目录及本轮临时本地分支已回收。RETAINED 或 BLOCKED 时保留并报告原因。未交付、已共享或仍被其他人使用时不得借空任务路径回收。
3. 仅本地 experiment 的归档允许保留独有提交。记录必须在 tip 内，先核对该文件确实包含结果、版本和复跑方法。执行 `wrap --evidence docs/result.md`，ARCHIVED 仅移除检出，保留本地分支及 Git 公共目录下的 worktree-archive- 编号.json 回执。它不删除远端、不等于已合并。实验转产品先 update 标题和类型，禁止继续按淘汰方案处理。
4. 异常退出不触发删除。下次进入仓库先查 status，只有负责线程复核后再收尾，不按时间批删。不自动接管其他任务、登记漂移或归属不明的检出。变基后原提交不可达时单独复核，不能按已包含处理。

### PR 交付证据

任务推到 origin，成果可能由另一个仓库或不同分支接收。只读检查时先看 PR 来源、接收方、实际合入点和当前状态。核实所需 Git 对象在本地可读。普通 `inspect-retained` 离线列出本地快照，不足以证明上游已接收。需要 GitHub 联网校验时，原负责人用临时审阅文件替换普通等价模板，字段如下。

- 顶层沿用 `task, tip, target, targetTip`（原任务、来源 SHA、本地主检出目标及其 SHA）。填 `mode: "pr"`、实际验收说明 `validation` 和对象 `delivery`。
- `delivery` 填接收方 Git 远端名 `remote`、小写 `receiver`（owner/repo）、接收分支 `branch`、真实远端头 `targetTip`、数字 `pr`、合入提交 `merge`。要求已发布时，另查正式发行记录并填 `release` 标签名、解引用后的 `releaseTip`。所有 SHA 用完整值，不能把本地目标替换成接收分支。
- 用 `inspect-retained --task <编号> --tip <原SHA> --review-file <文件>` 核对来源、已合入状态、实际目标与可选标签、独有提交和合入差异。脚本剔除已共享前缀，核对重放、压缩或合并后的结果。后续文件变动时，逐项审阅从合入到当前与发版的差异，核实功能仍在，给 `delivery.evolution` 每个不同的最终对象写一项 `{path, blob, reason}`（相对路径、完整对象 ID、保留原成果的具体证据）。禁止自动填通过理由。撤销、部分遗漏、未知冲突或不能证明时保留。
- 原负责人独占、未交接、无协作或未决 PR、活动状态的 work、pr 或 long 可使用这份证明。仍要求同名非临时发布回执、没有其他使用者、数据或占用。旧记录缺少 SHA 时，从原 PR 头、创建记录与实际 Git 对象交叉补证。独立核验可用 `task-delivery.mjs` 的 `verifyDeliveryHistory({root, base}, tip, delivery)` 检查本地 Git 历史，不能据此认领或删除。登记漂移先查实际创建记录，无法对应就只报告该项，不能冒用本入口。验收和授权齐全后按下一节选择 wrap 范围，不向接收仓写入。核对回执里的 delivery 与本地 target，分开报告。
- `wrap --task <编号> --tip <原SHA> --review-file <文件>` 只归档检出。加 `--remove-reviewed-local` 回收本地分支并明确保留远端，可用 `--keep-reason` 记录原因，返回 ARCHIVED。加 `--remove-reviewed-branches` 才连同 origin 远端一起回收。二者互斥。已有回执按原任务和获准范围续办，不重建已移除的检出或分支。

### 未包含原提交的任务

「旧分支的改动已用另一笔提交交付」与「旧计划按用户决定被新方案取代」需要不同证据。普通 `wrap` 返回 RETAINED 时保留全部资源，禁止把旧计划重新合入。先看原始需求、后续决定、验收结果、当前目标和两端分支。存在遗漏先交回负责人，禁止为清目录虚构验收。

1. 从主检出执行 `node "<技能根>/scripts/task-worktree.mjs" inspect-retained --task <编号> --tip <原完整SHA>`。只读，不联网、不转移归属。REVIEW 列出基线、目标快照、每笔原提交及其路径。PATCH_CANDIDATE 表示 Git 发现等价补丁且相关路径当前一致。TARGET_CHANGED 提醒目标可能已撤销或继续修改。NEEDS_REVIEW 表示有无法按补丁解释的提交。三者都不授予回收许可。
2. 逐笔核实后，把输出中的 `reviewTemplate` 保存为本任务临时目录的 UTF-8 JSON。保留 task、tip、target、targetTip 及原数组顺序。每个 commits 项填 `replacements`（目标分支上接续本笔的完整 SHA 数组）与 `reason`（具体去向或取代原因）。每个 files 项填 `result`（目标中的实际去向，仓库相对路径）。`validation` 写明决定依据和实际验收，说明各限 500 字单行，不写凭据。不得批量照抄通过结论。
3. 选 `mode: "equivalent"` 时，每笔按原顺序对应一笔目标提交，逐项比对全部增删路径、前后对象和模式，目标最终状态须与源一致。历史 `git cherry -` 或某个文件碰巧相同都不够。选 `mode: "superseded"` 时须已有明确取代决定，每笔引用须覆盖该笔所有旧路径并证明对应结果文件现在仍存在且对象和模式一致。移入归档时同时列出接续与归档提交。脚本不能判断业务取舍，负责人须人工核实范围、实现、验收和未完成项。缺证、仅部分包含或有实质遗漏就保留。
4. 给第 1 步加 `--review-file "<审阅文件>"` 预验。evidenceVerified 只表示文件与提交吻合。脚本不能代替业务判断或授予删除权。任务须为原负责人未交接、无评审关联的独占普通 work，非临时的同名上游与原 SHA 一致，无开放 PR、额外引用、草稿、忽略项、锁和占用。缺证、存在独有成果或目标已撤销时保留。
5. 仅获准回收检出时运行 `wrap --task <编号> --tip <原完整SHA> --review-file "<审阅文件>"`。ARCHIVED 只移除目录，核对两端分支仍在原 SHA。实验归档、`--cleanup-remote` 和 `--released` 均不能用于这类审阅收尾。
6. 已明确要求清理工作树、本地任务分支和远端任务分支时，原负责人给第 5 步加 `--remove-reviewed-branches`。一次处理一个任务。脚本锁内复核目标和证据，移除检出，以上游仍在原 SHA 为前提用 `git branch -d` 回收本地分支，再按精确 SHA 租约删除同名 origin 分支。保留目标历史和其他分支。不会将旧方案重放进目标。
7. 按任务核对 Git 公共目录内的 `worktree-archive-<编号>.json`。它记录负责人、原 SHA、目标快照、审阅清单和实际进度。三处全清需 COMPLETED、三项移除标记均为 true，并回读目录与登记、本地引用和真实 origin 均已消失。保留 `sourceContained: false` 和实际 `disposition`，不声称原 SHA 已合入。回执确认后清理本次临时审阅文件。

### 远端去留与验收

原远端目标已退役时，续推只认原 origin、同名任务引用和上次成功发布的完整 SHA，且从基线到上次再到本次均为线性。核对本地目标、逐笔审阅新增范围后仍用 publish，无需恢复旧远端。首次发布、未确认的推送、远端任务已变化、仅接力或缺身份信息不能据此放行。此证据只适用于进度推送。

1. 明确保留优先。即使首次已声明 temporary，实际收尾也能用 `--keep-reason "保留供交接"` 取消自动删除，与 `--cleanup-remote` 互斥。延后验收先用 `--defer-cleanup`，验收后在 finish 指定保留原因。中断后复核同一任务和授权，续办时带原保留原因。
2. 已授权自动回收新建短期分支时，首次 `publish --temporary`，核对返回的 temporary 和 upstream，后续 publish 不重复加。普通 publish 不追补 temporary。已明确授权删除现有普通独占 work 分支，才在实际 deliver 或 finish 加 `--cleanup-remote`。long 原有临时检查点按原授权处理，不改任务类型来套用普通 work 的删除权限。
3. 交付或验收未完、远端变化、存在开放 PR 或托管查询失败时保留并报告。中断先查 `status --remote`，只续办未完成步骤。已消失的分支不重删，回执缺失按 [回执续办](#回执续办) 核对适用范围。分别报告检出和登记、本地分支、远端分支与目标 SHA。COMPLETED 也可能保留远端，核对 retainedRemote 和实时远端状态，失联不能记为已删。

### 回执续办

普通任务用 `finish --task <编号> --tip <原任务完整SHA> --cleanup-remote` 清理后仍显示 CHECK 时，先核对原授权与 `status --thread <线程ID> --remote`。原负责人可重试同一命令。已登记为临时远端的任务沿用原参数。只补完成回执，已有匹配回执时保留原件并移除重复的活动登记。

此入口仅处理已推送的快进或自动重放交付。脚本复查原提交、逐笔重放结果、当前本地和 origin 目标以及原检出、管理目录和两端任务引用。资源仍在或重现、远端不可读、交付证据不足或回执不符时保留现场。收到 COMPLETED 后只用 status 回读，不再执行删除。

例如，2.5 已按审阅结果归档了检出，升级到 2.6 后仍可沿用原 `ARCHIVED` 回执。无需重建目录，先用 `status --remote` 核对 `localState`、`remoteState` 和 `next`。默认归档仍保留两端分支。

从主检出查 `status --thread <线程ID> --remote`。同时看 tasks 和 closed。只有原负责人、任务、原 SHA、目标和授权范围相符才续办。已处理的任务只回读。报障、转交复查或收到通知不转移删除权，也不要求用户重复授权。

- ARCHIVED 后才要求清理两端，或 CLEANUP_PENDING 且 `next: review-cleanup`，可直接用 `wrap --task <编号> --tip <原完整SHA> --remove-reviewed-branches`。复用回执中的审阅并重新核实实时条件。远端明确拒删时，核实阻碍消失后用同一入口续办，无需重建目录、补推任务或重做已成功的步骤。
- 目标前进时重新执行 `inspect-retained`，对照 priorReview 更新受影响的证据，按新目标复验后附上新的 `--review-file`。目标已撤销成果、归属或分支变化、删除结果不明且同名引用仍在时，阻止删除，不盲重试。不能通过强删、重设上游或改任务类型绕过。
- BLOCKED 只停止受影响的任务。中断后若发现操作锁未释放，先核实持锁进程和登记，禁止抢锁。负责人报告已清部分、剩余资源、阻碍和恢复办法。其他任务继续执行。没有实时远端读回不能报告全部清理。

### 未登记旧工作树

适用于同一任务跨版本执行。例如 PR #179 的对话已明确要求合并后回收该任务工作树。升级、上下文压缩或重新加载技能不撤销可核实的原授权。仅要求合并、只读盘点、PR 关闭、目录干净或已有对话链接都不足以授权删除。

1. 对照原始请求和后续限制，核实清理范围。用本任务创建记录或持续使用与明确交接证据，交叉核对仓库、路径、分支、PR 和最终提交。确认没有其他持有人、活跃线程或受管记录冲突。仅凭目录名、EXTERNAL 或关联提示不能认领，不能伪造登记或用 relink 取得权限。
2. 从主检出执行 `node scripts/task-worktree.mjs inspect-legacy --path "<绝对路径>" --branch <临时分支> --target <已检出目标> --tip <完整SHA>`（脚本路径相对 git-worktree 技能根）。REVIEW 只确认 Git 事实，不写入、不授权。核对目标和远端交付结果。BLOCKED 保留，尤其是锁定、独有提交、草稿、登记异常、原 SHA 不可达。
3. 用 cleanup-agent-resources 的 `node scripts/worktree-cleanup.mjs --repo "<主检出>" --worktree "<绝对路径>"` 单目录预览。确认选中同一目录、进程观测已知、无占用或待停进程。逐项核实 ignored，只在已有授权内清理本任务可重建产物，保留本地配置、未知数据和链接目标。重新检查直至 ignored 为空、预览无阻碍。不要用通用 apply 顺带操作分支。
4. 已有授权覆盖且证据齐全时，不再询问。紧邻操作再核对归属、占用、路径、锁和两端提交未变，用 `git worktree remove -- "<绝对路径>"` 正常移除单个目录。仅限本任务自建、有证据、获准回收且未共享的本地临时分支，在检出消失、分支仍指向原 SHA、目标完整包含、无其他占用后用 `git branch -d -- <临时分支>`。回读 worktree list 和本地引用。保留原 PR 来源、共享分支、远端和标签。失败不强删，报告实际去留。发现风险仅暂停受影响对象，只询问无法自行核实的授权缺口。

## 脚本管理的任务

从主检出按 [技能入口](../SKILL.md) 调用 `scripts/task-worktree.mjs`，Node 和 Git 即可开始。任务号只用本次 start 返回的值。记录位于 Git 公共目录，包含原目标、基线、检出与临时分支。整合与回收复用 rebase2main.lock。命令不自动创建提交。未共享任务的创建、整合与回收保持离线。只有自有未共享提交可自动变基。已发布任务先核对远端，只有明确登记的临时分支走下方回收流程。不凭等价补丁删分支。

integrate 在目标前进时仅对未共享提交变基，逐提交核对文件、模式和对象变化并做差异检查。冲突或实际变化要人工复验，保留现场。完成后按项目复验业务结果。finish 依赖同级 cleanup-agent-resources 的只读占用预览，要求无忽略数据。依赖和构建产物由原任务核实归属并安全处置后再申请回收。仅外部带锁发布已成功且原任务提交仍可达时，可直接给 finish 传已审阅发布 SHA。未由脚本创建的历史检出按下文核验，不伪造记录。

### 完整技能发布的分叉收尾

首笔任务提交前若要跟随已经同步的目标，用完整 SHA 在空任务分支上执行 `git merge --ff-only --no-autostash --no-overwrite-ignore <目标完整SHA>`，先核实没有重叠改动。之后目标再前进时，只有任务分支从创建到首笔提交前的每次快进都有记录、各落点可从目标 reflog 核实时，`prepare-release` 才按快进后的分叉点重放，保留原 `creationBase`。首笔成果已进入目标或证据不足仍停止。

任务分支已推送且与 dev 分叉时，先核对任务归属、原提交和最新 dev。获准完整发布后，从主检出运行 `prepare-release --task <编号> --target dev --tip <原完整SHA>`。收到 RELEASE_READY 后，在返回的 `replayPath` 中逐笔核对 dev 基线到 `replay.tip` 的重放链，再审阅后续的发布提交。不要给这个检出另建分支，也不要先执行普通 deliver。

按 [完整技能发布流程](../../release-ai-plugins/references/full-skill-release-workflow.md) 用 `--include` 列出最终发布提交之前的待推提交，预检通过后再执行。验收通过后从主检出运行 `finish --task <编号> --tip <原完整SHA> --released <发布完整SHA>`。两处 SHA 分别对应原进度分支和已发布的最终提交。只有获准删除本任务远端分支时才加 `--cleanup-remote`。核实两处检出、本地分支和远端分支的实际去留。

**人工解决冲突后再发布。** 原进度提交记作 S，人工审阅的候选记作 C，随后实际发布的提交记作 R。三者均用完整 SHA。不要把发布提交当成新的人工候选。

1. 自动重放提示冲突时，复用原任务，按 [人工整合与复验](#人工整合与复验) 准备并解决冲突。追加发布提交前运行 `review-replay`，核对 C 的每项调整，保留报告里的 `requiredPaths` 和验收依据。发布前目标移动则先刷新并重审。完整发布仍走带锁发布入口，不提前 deliver。
2. 审阅 C 到 R 的全部变化，确认没有丢失或撤销已验收成果。发布方验收通过后查 `status --remote`，核实原负责人、交付目标和独占关系。已发布的旧任务可沿用原登记，`integration.review.tip` 是 C，`integration.currentTip` 须与 R 一致。若目标后来继续快进，仍用原 R。提示 `review-released` 只表示可以复核，不能代替验收。
3. 从主检出运行 `finish --task <编号> --tip <S> --candidate <C> --released <R> --accept "<已核实路径>" --validation "<调整理由、发布和验收结果>"`。核对原 requiredPaths，以及发布阶段再次修改的候选路径和冲突路径。取并集，每条路径只认可一次，清单为空时省略 --accept。先看 C 到 R 及 R 到当前目标的实际差异，确认原成果仍有效，不能照抄提示自动批准。远端按原授权处理，普通分支仅在明确获准时加 `--cleanup-remote`，已登记 temporary 的按既有规则。明确保留优先。
4. 脚本重算 C 的审阅摘要、冲突和文件树，验证从原整合基线经 C、R 到当前目标的线性关系与实际远端。路径操作核对不能代替对内容的判断。中断先看回执，保留审阅记录，按原参数仅补未完成步骤。核对 `reviewed-release` 回执中的 replayTip、tip 与两处检出、登记和两端引用。缺证或漂移时保留，不能改登记、刷新已发布候选或重复发布。

## 短任务交付

个人本地独立任务按入口的阶段授权执行，轻量文档、提示词和 SQL 也逐组验收、提交并立即 `publish`，每组核对远端 SHA 后继续。只推任务分支时保留现场。另获直接合入并推送原目标的授权后用 `deliver`，目标必须与 start 一致，两端应一致或满足下方合并推送条件。deliver 不代替 PR、正式发布或审批。它仅在正常快进推送并回读后回收；失败检查 localIntegrated、targetPushed 和实际远端，已推送的只继续缺失的收尾步骤。

确需中途保存并已获准交付后回收远端时，首次 `publish --temporary` 用精确空引用租约新建同名分支，记录 origin 身份与提交。中断、尚未推送目标或检查失败时保留。最终交付时 deliver 或 finish 只删除本次记录的临时分支，核对原地址、非默认分支、远端目标已包含完整提交、GitHub 无开放来源及目标 PR，删除绑定精确 SHA 并回读。其他托管平台无法核实 PR 时保留。回收仅适用于本任务；旧分支、接力取得的分支、普通 publish 不追溯转换为 temporary。只删除已获授权的临时引用，不改写共享历史。

### 合并推送已有提交

用户允许合并推送，且已明确要合入并推送目标时，默认带上该目标已有的本地线性提交。不要仅因任务、线程或作者不同重复请示。明确只推某一范围、禁止外发、项目另有限制或发现敏感信息时，遵守限制。未提交文件和其他分支不在范围内。

1. 用 `git ls-remote --heads origin refs/heads/<目标>` 取远端 R，用主检出的 `git rev-parse HEAD` 取本地目标 L。相同就沿用原命令。若 R 是 L 的祖先，核对 `git log --reverse --oneline R..L`、差异和 `git rev-list --merges R..L`，确认无合并节点。
2. 由 Agent 给 `deliver` 自动加 `--include-local <R>..<L>`，以实际完整 SHA 替换两端。需要人工整合时，准备、刷新、审阅和交付各步都复核并带上当时的区间。脚本在锁内固定两端，以 L 为整合基线，一次快进推送至 origin。只用 `publish` 时禁止附加。省略参数仍只接受两端一致。
3. 复核 origin 已收到最终 SHA、L 仍是它的祖先、从 R 开始没有合并提交。分叉、非线性或端点变化须先重新核实，不跳过已有提交、不改写目标历史。回收只处理本任务，其他任务的分支和目录不动。

## 跨机接力

- 创建时从需求提炼简短的英文业务名（如 `docus-search`），用 1 至 32 位小写英文、数字和单连字符，不含私密信息。分支形如 `task-docus-search-7e60e4ff`，同级目录附同名后缀。记录使用完整 16 位编号。旧调用不传短名仍可用，无标签任务首次 publish 时主动用 `--label <短名>` 补名，不问用户。省略时兼容为 handoff 短名。
- 「这项工作我要换电脑跟进」优先在获准提交和推送的阶段节点使用 publish。只推指定提交到 origin 的任务分支，同名任务在推送回读成功后自动绑定 origin 同名上游，重复 publish 会补齐缺失的绑定。旧任务补名和异名跨机接力沿用原远端名，不给不同名分支设置上游。不推 dev、标签或其他分支。初次不能占用同名分支，之后只允许从已核对的上一次远端提交继续快进。publish 只推已审阅的完整 HEAD，允许其他分组仍在工作区。未提交、未跟踪和忽略文件不会随 Git 传输。推送不等于已整合，未授权上传的进度只报告本地路径。
- 「在另一台电脑接着做」先核对同一仓库和目标分支，原机器停止写入。只看历史可以 `git fetch origin` 后在 Git Graph 选择远端分支。要继续写入，在主检出运行 `node "<技能根>/scripts/task-worktree.mjs" start --target dev --label docus-search --from task-docus-search-7e60e4ff`，替换为真实名称。脚本拉取并核对分支，返回新的本地任务号和目录，后续 publish 继续更新原远端任务分支。不要在 dev 上 pull 任务分支，不复制第一台电脑的任务记录。
- 进度推送不等于多人共享。本线程独占的普通任务按下节直接交付。实际协作分支只快进，分叉时保留并核实获准的整合路径。发现远端已前进、缺失或来源不明时停止，不强推、不覆盖。已授权的本地 finish 仅回收本轮有记录、目标完整包含、远端已核对的本地资源；其他机器的检出由原会话收尾。普通远端分支默认保留，用户后来明确要求删除同一任务远端时按下节核实。
- 收尾报告业务短名、分支、提交范围、实际整合目标及本地和远端分别保留了什么。已明确使用云任务或平台托管分支的，复用其原有流程，不另建平行分支。

## 写入前

1. 按实际文件确定 Git 根，嵌套仓库分别处理。用 `git status -sb`、`git rev-parse --show-toplevel HEAD` 和 `git worktree list --porcelain` 核对当前检出、目标分支及基线。第一条登记通常是主检出。不能从目录名推定会话归属。已有本任务检出时复用。只读、指定原地操作或需要当前未提交内容时不搬文件，不额外创建。
2. 新的独立写入优先选宿主托管的工作区。不可用时，按项目选择目标分支，核实完整起点 SHA。不要把其他人的本地待推提交当作已发布基线。目标含糊且会改变交付范围时先问。若发现其他检出，按 `cleanup-agent-resources` 在主检出只读预览 `node <该技能根>/scripts/worktree-cleanup.mjs --repo "<主检出>"`，只报告疑似遗漏和阻断项。技能不可用时列出 Git 登记，不执行批量清理。
3. 手动创建用无斜杠的唯一分支名，例如 `task-catalog-<随机短码>`，目录为主检出的直接同级 `<仓库目录名>-<分支名>`。先确认目录和分支都不存在，再运行 `git -C "<主检出>" worktree add --no-track -b "<分支名>" "<任务目录>" <起点SHA>`。冲突时换新名字，禁止强占。记录会话、绝对路径、分支、起点和目标。核对任务目录的根、分支和 HEAD 后再写。每条命令和补丁都显式指向该目录，不假定先前的 cd 仍有效。
4. SQL、Markdown、提示词和纯文本默认零安装。检查客户端 setup、Git 钩子和任务脚本，不因存在 package.json 执行安装。先跑目标差异检查和已有的方言校验、格式化或提示词提取验证。不要为了验证 SQL 连接生产库。需要项目依赖的真实构建和测试按项目要求执行，不把静态检查替代集成测试。

## 临时产物

能把测试输出放到独占临时目录时优先放在外面。必须写入受管工作树时，**在创建链接或启动工具前**，从主检出使用本次加载的 `scripts/task-worktree.mjs`。仅限原负责人独占的普通 work。Agent 决定哪些结果可重建、哪些是交付物。脚本只核对具体路径和身份，不猜用途。

1. 查 `status`、HEAD、已有文件与忽略规则。为本次计划一次列出原先不存在的根，父目录必须已经存在。使用检出相对路径和正斜杠。已有目录、用户数据和共享存储不能登记为本轮新建。下例中 `tests` 已存在。
2. 测试结束，确认工具已退出，再逐个列出本任务产生的文件、链接本身和最深层空目录。父目录仅在预登记范围内自动计入。以实际路径替换示例，禁止直接登记含文件的目录、通配符或整棵依赖树。文件以最终内容为准，登记后不能覆盖。重要结果、测试报告、凭据和需保留的文件不登记。

```sh
node "<技能根>/scripts/task-worktree.mjs" artifacts --task <编号> --tip <当前完整SHA> --before node_modules --before tests/node_modules
# 在任务目录运行测试，再从主检出登记本次实际产物
node "<技能根>/scripts/task-worktree.mjs" artifacts --task <编号> --tip <当前完整SHA> --record node_modules/vitest --record node_modules/.vite-temp --record tests/node_modules/.vite-temp --record tests/node_modules/.vite/vitest/<实际目录>/results.json
node "<技能根>/scripts/task-worktree.mjs" artifacts --task <编号> --tip <当前完整SHA>
```

最后一条只预览，不授予回收权限。只读盘点还可用 `status --thread <线程ID>`。在受管重放检出测试时，以上命令另加 `--candidate <当前候选完整SHA>`，`--tip` 仍绑定原任务。两处分别登记，不跨检出复用。

3. 按原授权和交付流程收尾。只在确认目标包含成果或空任务获准回收后，脚本复查归属、草稿、占用、忽略范围和文件身份。只解除任务链接，不碰链接目标。空目录自底向上逐个移除。保留最后的严格 ignored 检查和分支保护。没有登记、混入未知内容、出现变化或占用时保留现场，报告具体阻碍，不能事后补造创建前证据。
4. 中断后先查状态与预览。按原任务、当前已核实的提交和原授权只续办缺失步骤。已交付只补收尾，不再次交付。已移除的项跳过，已回收后重现的路径保留。对照回执 `clearedArtifacts` 和磁盘、登记、两端实际引用再报告结果。

## 零安装提交

每组提交前检查实际 hooksPath、pre-commit、commit-msg、暂存任务及配置。没有工具门禁就不安装。优先用任务自己的工具。已有 `init-prettier-git-hooks` 入口在任务缺少 `node_modules/.bin` 时会对照主检出的 package.json、pnpm-lock.yaml 和 pnpm-workspace.yaml，一致才复用主检出 CLI。即使上一组成功，主检出也可能已经前进。不要整体链接 node_modules、替换锁文件或重装共享钩子。

**纯文档和 OpenSpec 自动恢复。** 已获准提交时由 Agent 执行，不等用户选择安装方式。旧钩子保持原样。预检确认不能复用，或实际出现 `Worktree differs: pnpm-lock.yaml`、`Missing hook tool` 时，按以下顺序处理。

1. 核对任务根、分支、HEAD、索引、未暂存内容和本组路径。只接受可信的独立 pnpm 工作树和纯文档工件（含 OpenSpec 的 Markdown 与描述文件）。确认是无关的主检出清单漂移或确实缺少提交工具，任务清单、锁文件、配置和钩子无未审查变化。比如主检出仅更新前端组件补丁哈希，文档任务仍使用自己的锁。先查有无匹配的可用工具，能复用就零安装。
2. 只在原门禁确需本地工具且无法复用时自动准备一次。核实 pnpm 版本、锁、工作区包名、依赖来源、项目配置和生命周期脚本，确认无既有依赖树会被替换。按钩子所用 CLI 和本地配置包的依赖关系选最小包集。在任务根调用已加载的 `use-pnpm` 入口，工作区每个必需包各给一个精确的 `--filter`。仅单包仓库省略过滤条件。不得回退到整个工作区安装。

```sh
node "<use-pnpm技能目录>/scripts/worktree-pnpm.mjs" install --filter "<门禁所在包名>" --frozen-lockfile --ignore-scripts --prefer-offline
```

3. 后续命令沿用同一入口和任务进程的 Global Virtual Store。若本地配置包缺构建产物，仅按依赖顺序运行已审阅且不会改动源码或共享设置的必要构建，核对前后置脚本。记录本次新增的依赖和构建目录。复核清单、锁文件、HEAD、暂存范围及原有草稿未变。确认实际 commit-msg 只读消息后，可用 `git hook run commit-msg -- "<消息文件绝对路径>"` 做严格预检。需要查询技能范围时用已核实的 CLI 绝对路径，保留任务目录的配置和索引。NODE_PATH 只对该子进程的 CommonJS 配置使用，不推断 ESM 或业务测试可用。
4. 重跑原校验，确认上一笔未落地才重新提交。按 `git-commit` 复核钩子改写，继续已授权的推送并回读。回收时只处理本次生成、无独有数据且无人占用的产物，保留共享存储和链接目标。

用户或项目禁装、只读、混入代码、锁不可信、工具来源不明、需未审查脚本、安装失败或复验仍失败时，停止自动准备，保留现场并报告具体原因。格式、消息、链接、密钥等校验失败按原错误处理，不触发安装。禁止跳过门禁。需要严格零安装时可明确说「禁止安装依赖」。

## 整合

下面的 Git 操作用于理解校验和处理未托管的旧任务。脚本托管的普通任务只调用 integrate，不在外面手工变基或快进。

创建 Worktree 不授权提交、推送或发布。仅本轮自建的临时本地分支在满足下方全部回收条件时随任务自动清理，其他删分支操作另需授权。没有提交授权时报告路径、改动和测试结果并保留目录。只授权提交时在任务目录按 `git-commit` 提交，记录 SHA。平台托管的 detached HEAD 在回收前须确认成果已有持久引用或已交付。

### 分叉直接交付

用户已要求把自己的普通任务线性合入原目标并推送，且项目允许直推时，先核对归属、交接、其他设备写入与 PR 状态。只有进度备份、没有其他使用者时直接走下列入口。任务大小、已推送和分叉都不能单独作为要求 PR 或重复请示的理由。

1. 从主检出运行 `node scripts/task-worktree.mjs deliver --direct --target dev --task <编号> --tip <原任务完整SHA>`（脚本路径相对技能根，替换实际目标）。只使用已审阅的输入。未分叉保持快进。已分叉时保留原分支，在独立 detached 检出逐笔重放，逐笔比对合成文件树、作者和提交说明，仅以快进更新目标。不要改写原任务分支。
2. 用户要求交付后清理本地和远端任务分支，才附加 `--cleanup-remote`。仅限本线程创建并持续独占、已核对同名上游和精确 SHA 的普通 work 任务。该参数不替代用户授权。省略时普通远端保留，已另获授权的 temporary 仍按原流程处理。
3. 要先重装、测试或等多组都交付时，使用 `--defer-cleanup` 替代删除参数。逐组按最新目标执行。PUSHED 后保留原检出，核对目标 tip 与 sourceTip。验收通过后逐组 `finish --task <编号> --tip <原任务完整SHA>`，按同一授权决定是否附加 `--cleanup-remote`。脚本复核重放记录、目标包含及远端状态。原 SHA 不在目标祖先链时，自动重放须逐笔等价，人工整合须通过下节的独立复验。不能以最终文件碰巧相同代替。未经授权推送不使用 deliver。
4. 有其他持有人、接力、额外引用、PR、分支保护、提交变化或目标草稿重叠时，停止受影响的操作并报告具体原因。只有用户要求或项目规定时才走 PR。失败核对 replayPath、localIntegrated、targetPushed 和实际引用，保留未验证成果，不盲目重跑或强删。自动预检冲突且 `next` 为 `prepare-replay` 时，按下节处理。

获准整合后重新读目标分支。若已分叉，本地未发布任务由 integrate 或 deliver 在干净任务目录变基，已推送进度按上方直接交付，解决冲突、复审、复验并记录最终 SHA。禁止强推或改写共享历史。无法判断业务取舍时保留任务现场，主检出继续可用。走 PR 时按授权提交评审，不能用本地合入绕过项目规则。完整技能发布走 `release-ai-plugins/references/full-skill-release-workflow.md` 的带锁入口，不提前手工合入。

合前和合后分别执行 `git rev-list --merges <合前目标SHA>..<已审阅SHA>` 和 `git rev-list --merges <合前目标SHA>..<合后目标SHA>`，均须成功且输出为空。快进也可能带入已有合并提交。PR 只选 Rebase and merge。核对目标与完整提交清单，目标变动时重新核验，异常就停并报告。

普通本地快进先核对目标检出的分支、基线及与本次变更重叠的已暂存、未暂存、未跟踪和忽略文件。确认 `git merge-base --is-ancestor <目标基线> <已审阅SHA>` 成功，才在目标检出执行 `git merge --ff-only --no-autostash --no-overwrite-ignore <已审阅SHA>`。拒绝时保留现场，禁止 reset、强推或收走其他人的修改。核对新 HEAD、提交范围和原有修改。

### 人工整合与复验

「已推送的六笔里有撤回的尝试，和目标的任务表、事故索引还有冲突。保留双方成果，按业务重新分组。」先核实上节的直接交付权限和独占条件。仅有进度推送授权、协作分支、开放 PR、目标已部分包含任务或来源不明时停下。本地未发布任务仍走原变基流程。

以下命令从主检出运行，统一加前缀 `node "<技能根>/scripts/task-worktree.mjs"`。S 始终是已审阅且已推到同名分支的原任务完整 SHA，C 是临时目录实际 HEAD 完整 SHA。目标替换为创建时的分支。不要照抄占位值。

自动预检的 conflictCommit 是第一笔阻塞提交，conflicts 是最终差异的冲突清单，两者可能不同。预检不创建目录。准备后查看 `status.tasks[].integration`，对比 before、source、conflicts、currentTip、review.tip 和 targetMoved。review 只表示脚本曾输出核对清单，当前候选或目标已变时须重审。status 不查远端。

1. 查 `status`。任务只有一条，`REPLAY_PENDING` 的 `integration.path` 对应 `worktrees` 中 `role: replay`、`parentTask` 为原编号的 detached 检出。已有目录就核对实际 HEAD、Git 操作和草稿，复用现场。CHECK 或锁定时保留。没有登记且确需解决冲突或重新分组，才运行 `prepare-replay --target dev --task <编号> --tip <S>`。REPLAY_READY 只准备现场。脚本从已核对的本地目标 before 创建临时检出，用 `git merge --squash` 放入原分支的最终差异，列出 conflicts。中途已撤回的尝试不会单独进入交付历史。
2. 只在返回的 replayPath 处理。核对 `git status`、`git ls-files -u` 和双方内容，保留目标并发成果，按业务决定如何解决。不能判断就暂停。合成会暂存无冲突内容，需要拆组时对选定路径用 `git restore --staged -- <路径>` 保留工作区内容，再按组暂存。用 git-commit 及返回的 messageFile 逐笔检查并提交，复查破坏性标记和迁移说明。这里的提交是本地交付候选，禁止另建任务、推送候选分支或改写 S。没有未解决项、未提交改动和进行中的 Git 操作才能继续。
3. `review-replay --task <编号> --tip <S> --candidate <C>` 返回 REPLAY_REVIEW。核对 sourcePaths、candidatePaths、每笔提交和文件树。对照 `git diff <base> <S>`、`git diff <before> <C>` 与目标并发修改。requiredPaths 包含全部冲突及相对 Git 自动合成结果的每处偏离，包括额外改动、删除和模式变化。逐项查看实际差异，确认没有遗漏或无关文件。遗漏非冲突合成路径、只在中间提交出现的路径和合并提交会阻断。逐项认可不等于语义正确，须在候选目录跑相关测试和构建。记录调整理由、实际命令和结果，勿含凭据。
4. 若目标前进，先核实本地与 origin 一致或满足合并推送条件。按提示用 `refresh-replay --task <编号> --tip <S> --candidate <C>`。仅在原目录变基未共享的候选，旧审阅失效。再次冲突时检查 Git 状态，解决并暂存指定文件后只在该目录 `git rebase --continue`。已撤销该次变基时核对原 C 再刷新。取新 C 重做第 3 步，禁止沿用旧验收。
5. `deliver --direct --target dev --task <编号> --tip <S> --candidate <C> --accept "<路径>" --validation "<调整理由和验收结果>"`。每个 requiredPaths 路径精确传一次 `--accept`，为空时省略。只认可已实际审阅的路径，不自动拼接批准。提交变化须重新审阅。验收摘要为 1 至 500 字的单行文本。仅在明确获准删除该远端时加 `--cleanup-remote`。要延后清理则按上节改用 `--defer-cleanup`，PUSHED 后保留两处现场，验收通过再 `finish --task <编号> --tip <S>`。
6. 交付只快进原目标。收尾按 S 和 C 复核、确认远端包含 C，核对两个目录的归属、占用与未交付数据。先移除临时检出，再回收正式检出和本地任务分支。COMPLETED 后核对远端去留和 Git 公共目录内的 receipt，保留原提交、目标基线、候选提交、文件树、调整路径及验收摘要的本地记录。回执只记录已核验的交付，清理是否完成看返回状态和实际检出。

中断后先查 `status` 和实际引用。临时目录如仍在 cherry-pick 或 rebase，先核实当前步骤再处理，不能重复合成或直接清理。只有无独有历史、HEAD 仍在准备基线、无修改、无忽略文件且无占用的空现场，才可用 `cancel-replay --task <编号> --tip <S>` 撤销临时登记，REPLAY_CANCELLED 保留正式任务和两端分支。不要为通过检查丢弃草稿。已本地整合或推送时只核实缺失步骤，未确认目标远端前不收尾。

## 回收

仅在本任务交付完成后回收本任务自己创建的手动检出。待评审、需返工、归属不明、锁定或仍有占用时保留。先停止自己启动且归属明确的任务进程。重新核对登记路径、分支和最终 SHA，确认目标含有该提交或有已验证的等价交付。不能仅凭已推送或工作区干净判断。检查 `git -C "<任务目录>" status --porcelain --ignored=matching -uall`，有草稿、独有提交、忽略配置或不明数据时保留。只有确认本任务生成且可重建的依赖和产物才可随检出回收。

从目录外运行 `git -C "<主检出>" worktree remove -- "<任务目录>"`，拒绝时不要强删。核对登记和磁盘路径都已消失。失败或中断时报告路径、分支、SHA 与阻断原因，供后续只读查漏。客户端托管目录交给客户端归档，禁止直接删除或全局 prune。

### 自动回收本地临时任务分支

按本轮成功新建记录核对会话、仓库、路径、临时分支、基线、目标和已审阅最终 SHA。用户、其他会话、既有、长期、远端及归属不明分支一律保留。遵守用户保留要求和项目互斥规则。

1. 确认整合复验通过、检出已安全移除。从目标检出复查 `git worktree list --porcelain`，任何检出仍占用该分支或有并发写入风险就停。
2. 核实当前分支是记录的目标，任务分支与目标不同，手动检出要求未发布、未共享。脚本托管的已发布任务按上方跨机接力规则处理。用 `git for-each-ref --format="%(upstream)" refs/heads/<任务分支>` 核对，手动检出有 upstream 就保留。脚本只接受记录与 origin 地址、同名跟踪引用及分支配置一致的上游，其他上游仍阻止交付。用 `git merge-base --is-ancestor <最终SHA> refs/heads/<目标分支>` 确认目标完整包含任务提交。PR 改写 SHA 后仅有等价交付证据时保留分支。
3. 临删复读 `git rev-parse --verify refs/heads/<任务分支>`，须与记录的最终 SHA 完全一致。仅执行 `git branch -d -- <任务分支>`，用 `git show-ref --verify --quiet refs/heads/<任务分支>` 核验，退出码 1 表示已消失，0 表示仍存在，其他错误报告核验失败。任何条件不满足或 Git 拒绝时保留并报告，禁止强删、绕过检查或删除远端。
