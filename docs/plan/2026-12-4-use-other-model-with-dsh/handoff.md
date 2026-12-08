# 2026-12-08 dsh 与喜鹊委托交接

本文件是状态和证据。任务顺序只以 `plan.md` 为准。合同只以 `spec.md` 为准。

## 耐久栏

### 授权门

- 本包允许写入 `docs/plan/2026-12-4-use-other-model-with-dsh/` 下的报告、`spec.md`、`plan.md`、`handoff.md`。
- 允许开分支 `cursor/use-other-model-dsh-research-0665`，提交并推送这个分支，用 Cursor 的 PR 工具对 `dev` 开 PR。
- 不允许修改 `use-other-model` 技能源码、registry、CHANGELOG、changeset。
- 不允许调用喜鹊，不允许把密钥写入仓库或本文件。
- 不允许执行 `memorix session start`。CLI 不存在。
- 不允许用 `gh pr create` 代替本环境指定的 PR 工具。`use-cloud-task` 要求的 `set_session_title` 不在工具列表中，已在报告第 3 节写明，没有改用其他改名命令。

### 依赖门

- 仓库是 `/workspace`，基线提交是 `35aa68ef`，当时分支 `dev` 与 `main` 指向同一提交。`dev` 没有 upstream。
- 文档里的 DeepSeek Harness 细节对应 `da0d984`（`v0.2.3-alpha.4`）。npm `latest` 是 `0.2.2-rc.5`。用户桌面版本未知。

### 禁止动作

- 不把本目录链接写进对外技能。
- 不安装 `dsh` 或 `pi` 来制造冒烟证据。
- 不把 yetone/usemagpie.ai 的本机端口写成喜鹊。

### 回滚

未合并前，回滚只针对本目录：

```sh
git checkout dev -- docs/plan/2026-12-4-use-other-model-with-dsh
```

已推送后不要强推。关闭 PR 即可。

### 后续不在本包

Windows 冒烟和技能补丁见 `plan.md` 第 4 节。条件见 `spec.md` 第 6 节。用户还没认可路由政策之前，下一代理不要改技能。

## 易腐栏

### 执行状态

- 包状态：用户已于 2026-12-08 23:21（Asia/Shanghai）同意 spec 第 7 节，并授权落地。
- 落地范围：`use-other-model` `0.14.3`。点名 dsh 或 pi 时使用已验收的源站拼法。方案 B、C、D 与 dsh/pi 按当前 shell 分叉赋值、找命令、临时目录、传参、停进程和读 JSON。默认仍是方案 B。Windows 桌面实机请求未复测。
- 2026-12-08 23:30（Asia/Shanghai）在本云环境安装 Claude Code `2.1.337`、pi `1.8.0`、dsh `0.2.2-rc.5`。模型 id `auto/minimax-m3.1-flash`。三条命令退出码都是 0，回复都是 `ok`。pi 在源站后加 `/v1` 的那一次退出码 1。密钥没有写入仓库。
- 已确认失败：0。没有一条冒烟方案被执行后拒绝。
- 云环境缺少 `skills`、`memorix`、`dsh`、`pi`、`claude`。`skills list -g -a codex` 无法运行。

### 验证

提交前应看到：

```log
git diff --name-only dev -- ai-plugins/common-tools/skills/use-other-model
（空）
```

报告没有重跑 2026-11-29 的 `claude -p`。那条仍只是技能 `design-memory.md` 里的旧记录。

### 请用户审的决定

是否同意：在 Windows 冒烟证明 `group/super` 之前，不给 `use-other-model` 增加 dsh 或 pi 路径；冒烟通过后也只在用户点名时进入，默认仍是方案 B。

不同意的话，在本文件下面补一句期望，不要直接改技能源码。
