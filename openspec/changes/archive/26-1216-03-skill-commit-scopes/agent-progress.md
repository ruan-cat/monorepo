# 03 技能提交范围与钩子 · 交接快照

- 检查点 C16 · 交接结束 · 38/38。03 已验收。独立复核整目录改名、登记滞后、名称错配、特殊标题和共同作者均通过。
- 验收证据：配置包 107/107，日志 20/20 与旧脚本 16/16，inspect 9/9，联合钩子与封包 37 通过 1 外部客户端跳过。CJS/ESM 真实复验 1.15 MB 隔离历史。
- 风险与边界：工作区未提交。未重装真实钩子。仅空消息 commitlint CLI 早退、Git 默认拦空；演示临时样本清理被拒详见发现。
- 下一步：转 04。核实实际变动的原技能名，用已安装包的 `scopes --json --config ./commitlint.config.cjs --files-from` 查询，工作树不等于索引。
- 恢复先核实 Git 根、HEAD、暂存和并行差异，读取 [任务源](tasks.md) 和 [持续发现](agent-findings.md)。执行 `openspec instructions apply --change 03-skill-commit-scopes --json`。
- 主线按 01 文档 → 02 依赖 → 03 提交 → 04 事故推进。主代理更新工件并逐项验收，执行与审核分离。
