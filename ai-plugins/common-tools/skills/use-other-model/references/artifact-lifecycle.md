# 委托证据生命周期

主代理在已获准实际启动且需要写入项目级证据时，从技能安装目录调用 Node 和 Git。仅拟方案、仅查模型、查旧结果、纯内存调用时无需建目录。将示例中的路径、slug 和 ID 换成当次实际值。

```text
node scripts/artifact-marker.mjs create --project "<git-root>" --slug summarize-notes
node scripts/artifact-marker.mjs finish --project "<证据所在的 project>" --task "<taskId>" --state completed
```

任务写在同仓主检出的 `.use-other-model/task-YYYYMMDD-<slug>-<随机小写十六进制>/`，日期用 UTC，后缀固定 16 位。即使从链接工作树创建，证据也保存在可持续访问的主检出。脚本用 Git 工作树登记和公共目录核实主检出，拒绝裸库、缺失、重定向和不匹配的仓库。`.use-other-model/.gitignore` 为单独一行 `*`。脚本验证 Git 忽略、跟踪状态和路径是否发生重定向。

目录内 `.lifecycle.json` 含七个字段。`schemaVersion` 固定为 `1`，`producer` 为 `use-other-model`，`taskId` 为完整目录名，`state` 为 `active`、`completed`、`failed` 或 `keep`。`createdAt`、`finishedAt`、`expiresAt` 的时间值使用带毫秒和 `Z` 的 UTC ISO 格式。`active` 的后两项为 `null`，`failed` 和 `keep` 的 `expiresAt` 为 `null`，`completed` 的 `expiresAt` 由 `finishedAt` 加保留天数计算。

1. 读取 `create` 的 JSON，使用 `dir` 作为已忽略的任务目录，将 `taskId` 和宿主任务 ID 分别记下来。从链接工作树创建时同时记录返回的 `project`，后续用这个绝对路径结束证据。主检出调用沿用原返回格式，使用传入的 Git 根。每次启动或合规重试使用新目录，避免覆盖上轮证据。脚本报错时停止写入项目目录并回报，禁止手工改忽略规则、猜目录或补写标记。
2. 将绝对 `dir` 交给启动模板和已授权的本次执行者。保存无凭据的原始输出，派生摘要另存。密钥只由进程环境注入，必须立即处理的秘密残留、临时凭据与进程仍按原流程处置。
3. 主代理确认原进程终态、结束全部写入并独立验收后调用 `finish`。通过用 `completed`，从实际结束起默认 30 天。需要明确延长时加 `--days 90`。已确认终止且失败用 `failed`，已确认结束且明确保护证据用 `keep`，两者无到期时间。仍运行、状态未知或证据待核验时保留 `active`。
4. 收尾后报告状态及证据路径。项目级原始证据按原保留期保存。旧证据仅在下述条件满足时转存，删除由单独授权的清理流程处理；到期时间只描述保留期。旧任务或缺标记的目录原样保留。

从链接工作树执行 `finish` 时，脚本会检查该工作树和主检出的同名任务。只有一个位置且标记有效时才原地结束，两个位置都有该 ID 时停止并保留。旧的已完成记录可使用 `scripts/relocate-artifact.mjs` 逐项预演、核实后迁移到主检出。先确认原进程终止、证据不再写入和迁移授权，禁止按目录名清除或直接移动未知记录。

## 旧证据迁移

从检出外调用本技能脚本。每次只处理一份已终止、已验收且归属明确的 completed 记录。先确认工作树的交付、迁移授权、没有使用者和依赖旧路径的任务。旧检出的任务 ID 与 Git 任务编号不同。先审阅整个证据目录，确认所有内容都属于这次委派，含未知数据、链接、秘密或仍需原地保留的材料时停下。迁移需要同套安装的 `cleanup-agent-resources` 做占用核查，缺少能力时保留原件。

```sh
node scripts/relocate-artifact.mjs --project "<旧链接工作树绝对路径>" --task "<taskId>"
node scripts/relocate-artifact.mjs --project "<旧链接工作树绝对路径>" --task "<taskId>" --apply "<预演返回的 planId>"
```

核对 PREVIEW 中的 source、destination、条目数、内容摘要和 expiresAt，授权已覆盖就按原计划执行。脚本只在同一文件系统内迁移，原样保留任务目录及标记，重新校验内容和保留期。目标已存在、源变化、标记异常或占用不明时保留并复查，不覆盖、不改日期。最后一个任务迁出时只移除仅含合规忽略文件的空容器。核对 MOVED 和新目录后更新交接路径。中断后先核对两处，只有目标与原计划完全对应且源任务不存在才可按原参数复查 ALREADY_MOVED。不要盲目重试。其余资源交回所属技能，保留授权之外的内容。
