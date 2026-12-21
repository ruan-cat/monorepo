# 03 技能提交范围与钩子 · 持续发现

- resolved · **解析失败会放行**。基线 `9d396b15` 的最近 100 条 `ai-plugins/` 提交中，默认解析器读到 0 个 scope，临时规则读到 100 个。用 `pnpm exec commitlint --strict --verbose` 对照带与不带 emoji 的非法范围，覆盖 `!` 和 `save-file` 后才启用。保留公开包旧用户的兼容路径。

- resolved · **模板与真实钩子分开验收**。`init-prettier-git-hooks/templates/simple-git-hooks.mjs` 的 `commit-msg` 默认注释，Prettier 与 Oxfmt 共用。按任务 4.1–4.6 在隔离仓检查，不覆盖现有管理器或擅自安装。`utils.ts` 已把 emoji 放入类型值，先测真实输出，不盲改对齐选项。

- resolved · **云端 PR 标题**。`.github/workflows/cloud-pr-prettier.yml` 的无 scope 标题与单技能门禁冲突。5.5 及 6.1 同时处理机器人防重与标题，不修改原来触发时机或调用真实推送。

- resolved · **查询与旧版分流**。旧版 `commitlint-config scopes --help` 也退出 0。直接用已核对的 Node 入口 `--help` 的命令表核实 `scopes`，启用项目显式指定 `--config ./commitlint.config.cjs`。`matchedFiles[].source` 为 skill/test 时按原名取值，文件授权不得从范围逆推。

- resolved · **变更日志测试启动路径**。从 release-toolkit 目录执行 Vitest 时继承根配置，报 `Projects definition references a non-existing file`，0 项执行。按 3.12 给该包指定单独的标题解析用例，原脚本测试仍单独运行。

- resolved · **日志插件加载**。ESM/CJS/DTS 构建成功但 Node ESM 实际导入指向原 TS 子路径，报 `does not provide an export named CommitType`。3.13 已改用正式入口，实测 CJS、ESM 两种产物。

- resolved · **只读查询不经隐式安装**。在无锁隔离仓用 pnpm 12.4.1 的 exec 看帮助也会触发依赖校验并创建文件。先核对本地包 `bin`，用 Node 直接执行查询，不自动补装。

- active · **并发测试与临时样本**。并发整包首跑两条 Git 用例超默认 5 秒，局部隔离配置和调整多次调用测试时限后，重建整包 103/103 通过。CLI 文档演示的系统临时目录（前缀 commitlint scopes docs，后缀 d4ced46910034737a93e7afb4bacdbc1）清理被自动审批以 blocked by policy 拒绝，已确认本轮 16 个文件并停止该临时仓 fsmonitor。不得重试已拒绝的清理。

- resolved · **显式组与暂存推荐漂移**。审核实测 alpha → gamma 连同两个附件时，显式组得到两个名但索引只有新名。另有已在 HEAD 而未登记的技能仅改脚本时被报未知。重开 2.1、2.2、2.4，用完整目录前后一致对照验收。独立 CLI 对纯空标题会早退，普通 Git 仍拒绝空消息，另核对钩子防护。

- resolved · **日志字段截断**。独立审核在真实隔离仓发现合法标题含竖线时被 changelogen 错拆为哈希、制表符分隔标题漏掉，破坏性正文误判。按 3.1–3.2 补原始 Git 标题、尾注、短哈希及范围对照。

- resolved · **共同作者保留**。修正 Git 原始字段时不能清空历史标题正文或仅传主作者，`includeAuthors` 需保留真实 Co-authored-by。前两组错配和七种摘要对照已通过，原共同作者样本 CJS 和 ESM 复验均通过。
