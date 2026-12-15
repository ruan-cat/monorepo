# 日常技能安装偏好与常用命令

适用于 ruan-cat/monorepo 的日常全局更新。用户本次指定的来源、技能、范围、客户端和参数优先。只问用法不执行。已给出完整命令时，按 [install-skills 的原命令流程](../SKILL.md) 处理，包括重复请求。不要把这里的默认参数套到其他仓库。

## 「日常全量更新」

从 GitHub 的 `dev` 分支依次更新两组技能。默认全局安装到 Claude Code 和 Codex，保留通配符的引号。每条前台执行，检查退出码和安装摘要，再执行下一条。只点名其中一组时仅运行对应命令。

```powershell
skills add https://github.com/ruan-cat/monorepo/tree/dev/ai-plugins/dev-skills/skills --skill '*' -g -y -a claude-code -a codex
skills add https://github.com/ruan-cat/monorepo/tree/dev/ai-plugins/common-tools/skills --skill '*' -g -y -a claude-code -a codex
```

## 「只更新指令维护的两款技能」

```powershell
skills add https://github.com/ruan-cat/monorepo/tree/dev/ai-plugins/common-tools/skills --skill init-ai-md install-skills -g -y -a claude-code -a codex
```

只点名一款时，核对所属插件目录，`--skill` 后只保留该名称。定向更新不扩成全量更新。不要主动将 `skills add` 改成 `skills update`，也不要自行增加客户端。

## 「更新并同步公共指令」

安装目标和 Magpie 接收目标分别管理。仅要求安装时，核对安装结果后结束。明确要求同步公共指令时，覆盖安装前让 Magpie 桌面端保持退出。安装成功后按 [init-ai-md 的主动分发流程](../../init-ai-md/references/magpie.md) 检查来源并按需同步，再回读各目标。仅要求重新分发时跳过安装。新增客户端走 [接入流程](connect-client.md)。

安装耗时较长时等待原进程，不重复启动。遇到覆盖保护、部分成功或非零退出码时，保留原始提示并说明实际完成范围，暂停后续分发，不自行强制覆盖、切换安装方式或发布。
