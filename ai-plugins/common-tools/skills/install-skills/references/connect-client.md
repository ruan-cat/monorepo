# Windows 新客户端接入

例如「帮我接入 MiniMax Code」。由 install-skills 执行以下流程，不要求用户自行运行命令。仅问是否能接入时停在预检。只更新规则时调用 [init-ai-md 的主动维护流程](../../init-ai-md/references/magpie.md)。

## 范围与前提

需要本机已安装的 init-ai-md 26.2.0 或兼容版本，现有五个基础目标、七份直连来源及纯指令资料库。脚本按 Magpie 0.1.6374 的结构维护关联，只对用户点名的目标追加授权。Magpie 桌面端应保持退出。独立程序未找到时，区分「目录分发」与「已安装」；用户仅授权接入已有目录时，不安装软件。

| 名称          | 脚本参数       | 规则文件                 | 全局技能                                                                        |
| ------------- | -------------- | ------------------------ | ------------------------------------------------------------------------------- |
| MiniMax Code  | `minimax-code` | `~/.minimax/AGENTS.md`   | 保留已有链接，从 `~/.agents/skills` 补齐到 `~/.minimax/skills` 的逐技能目录联接 |
| Kimi Code 2.x | `kimi`         | `~/.kimi-code/AGENTS.md` | 直接读取 `~/.agents/skills`，不改旧版 `~/.kimi`、Kimi Desktop 或 Daimon         |

两个目标默认接收语言、CodeGraph、Git、工程、Windows。准确规则 ID 见 [optional-clients.mjs](../../init-ai-md/scripts/optional-clients.mjs)。新增正文时同时判断可选客户端的适用性。已有本地同名自定义技能、独立指令、目录重定向或不同版本先核实，不覆盖。未知客户端先核对原生支持、入口和适用范围，不能照搬目录。

## 执行与复核

从已安装的 install-skills 根目录执行。只接入一个客户端时，两步都只传其对应参数。

```powershell
node scripts/connect-client.mjs --plan minimax-code kimi
node scripts/connect-client.mjs --connect minimax-code kimi
```

预检确认现有分发一致、路径和链接无冲突后再接入。脚本备份资料库及原目标，调用一次 Magpie CLI，核对已有目标字节和新增正文，再补技能链接。重跑预检应显示零新增、零待补。报告备份位置和未验证的运行时行为。只按文件验收，不把目录存在当成客户端实际加载的证据。

若中途失败，检查输出的本地备份及 `new-targets.json`，逐项比对当前内容。确认没有后续修改才恢复本次新增的分配和文件。已有链接保留，不递归删除联接目标，不重写客户端配置。
