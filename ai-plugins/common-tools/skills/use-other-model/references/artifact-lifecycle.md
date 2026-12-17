# 委托证据生命周期

主代理在已获准实际启动且需要写入项目级证据时，从技能安装目录调用 Node 和 Git。仅拟方案、仅查模型、查旧结果、纯内存调用时无需建目录。将示例中的路径、slug 和 ID 换成当次实际值。

```text
node scripts/artifact-marker.mjs create --project "<git-root>" --slug summarize-notes
node scripts/artifact-marker.mjs finish --project "<git-root>" --task "<taskId>" --state completed
```

任务写在 `<git-root>/.use-other-model/task-YYYYMMDD-<slug>-<随机小写十六进制>/`，日期用 UTC，后缀固定 16 位。`.use-other-model/.gitignore` 为单独一行 `*`。脚本验证 Git 忽略、跟踪状态和路径是否发生重定向。

目录内 `.lifecycle.json` 含七个字段。`schemaVersion` 固定为 `1`，`producer` 为 `use-other-model`，`taskId` 为完整目录名，`state` 为 `active`、`completed`、`failed` 或 `keep`。`createdAt`、`finishedAt`、`expiresAt` 的时间值使用带毫秒和 `Z` 的 UTC ISO 格式。`active` 的后两项为 `null`，`failed` 和 `keep` 的 `expiresAt` 为 `null`，`completed` 的 `expiresAt` 由 `finishedAt` 加保留天数计算。

1. 读取 `create` 的 JSON，使用 `dir` 作为已忽略的任务目录，将 `taskId` 和宿主任务 ID 分别记下来。每次启动或合规重试使用新目录，避免覆盖上轮证据。脚本报错时停止写入项目目录并回报，禁止手工改忽略规则、猜目录或补写标记。
2. 将绝对 `dir` 交给启动模板和已授权的本次执行者。保存无凭据的原始输出，派生摘要另存。密钥只由进程环境注入，必须立即处理的秘密残留、临时凭据与进程仍按原流程处置。
3. 主代理确认原进程终态、结束全部写入并独立验收后调用 `finish`。通过用 `completed`，从实际结束起默认 30 天。需要明确延长时加 `--days 90`。已确认终止且失败用 `failed`，已确认结束且明确保护证据用 `keep`，两者无到期时间。仍运行、状态未知或证据待核验时保留 `active`。
4. 收尾后报告状态及证据路径。项目级原始证据保留在原处，由单独授权的清理流程处理；到期时间只描述保留期。旧任务或缺标记的目录原样保留。
