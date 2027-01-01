# 项目内 Agent 任务产物

从 cleanup-agent-resources 技能目录运行。项目根必须是实际 Git 工作树根的绝对路径。只有 `.use-agent-browser/` 和 `.use-other-model/` 两个根参与审计。

```bash
node scripts/project-artifacts.mjs audit --project "<Git 根绝对路径>"
node scripts/project-artifacts.mjs plan --project "<Git 根绝对路径>" --producer use-agent-browser
node scripts/project-artifacts.mjs apply --project "<Git 根绝对路径>" --producer use-agent-browser --plan "<复核过的 planId>"
```

`audit` 是默认操作。`audit` 和 `plan` 只把 JSON 输出到标准输出。审计用户指定的生产者时传 `--producer use-agent-browser` 或 `--producer use-other-model`。复核候选目录、到期时间和保留原因后，只在用户授权删除该计划时原样传入生产者筛选条件和 `planId`。空计划没有 ID。执行前会重新计算计划并逐项复核，指纹不一致时保留相关目录。删除后核对 `removed` 和 `errors`，并确认实际目录状态。局部删除遇到变动或系统拒绝时停止处理该目录，保留未处理内容并报告错误。

从 linked worktree 执行 `audit` 时，`project` 和 `roots` 仍指向当前检出。脚本通过 Git 的公共目录及工作树登记核实同仓主检出，仅为委派证据用 `mainCheckout` 返回实际根和只读审计，浏览器仍只查本检出。每项 `path` 是实际位置，`next` 说明保留或复核方式。主检出项始终标为 `keep`，`assessment` 只表示审计结果。不会扫描其他 linked worktree，也不会把主检出纳入当前 `plan/apply`。路径经过链接、挂载或 Git 身份核验失败时保留现场并报告阻碍。普通主检出仍使用原来的本地结果。

`not-expired` 的 completed 证据保留到 `expiresAt`，到期前不能删除。缺失标记时保留原位，不迁移、不补造标记。旧 `.use-other-model` 中已完成且归属明确的证据获准迁移时在 `use-other-model` 技能目录按其 `scripts/relocate-artifact.mjs` 入口逐项处理。普通缓存先核实确实可重建。迁移不由本清理脚本执行，也不因主检出存在同名任务就推断内容相同。需清理主检出时，在其实际根重新 `audit`、`plan`，单独核对授权。

合规根含内容为单行 `*` 的 `.gitignore`。任务直接位于根下，命名为 `task-YYYYMMDD-<slug>-<16 位小写十六进制>`。生产者在任务产物写完后落盘 `.lifecycle.json`。标记包括 `schemaVersion: 1`、`producer`、`taskId`、`state`、`createdAt`、`finishedAt` 和 `expiresAt`。日期使用 ISO UTC 毫秒格式，浏览器已完成任务仅接受 7 天或 90 天的保留期，外部模型已完成任务仅接受 30 天或 90 天。历史任务、缺失或无效的标记、未到期任务、活动任务、失败任务和明确保留的任务都保留。命名、年龄和大小只用于定位与审计。

浏览器生产者在 Windows 使用同根下的 `.tmp-<任务末尾 16 位十六进制>`。只要该路径仍存在，保留对应任务及其生命周期记录。此入口始终保留短临时路径本身。

Linux 浏览器任务的 `runtime/linux-runtime.json` 仍在时，输出 `linux-runtime-present`。旧版或异常任务的 `runtime/tmp/` 非空时，输出 `browser-temp-residue`。这两项可能意味着仍在运行或未正常收尾。即使标记为已完成且到期也要保留，不根据记录访问或删除系统临时目录中的链接目标。先由原账户核对会话和浏览器释放状态，保证工作成果有去处。此脚本不会定时执行。

Git 索引有跟踪文件、发现保护数据、链接或挂载边界、文件在标记后有变动、目录过大、发现占用或无法确认适用的检查结果时保留目录。Windows 检查进程命令行、重解析属性和文件的独占打开，Linux 从 `/proc` 检查当前用户的进程路径、打开文件和映射，并核对挂载点。普通用户的占用检查范围限于自己的进程。检查只能反映采样时可见的占用。确认任务及其生产者已经退出，再授权执行。正在写入或共享使用的目录继续保留。
