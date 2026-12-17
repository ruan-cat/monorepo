---
name: cleanup-alibaba-protect
description: >-
  Windows 上识别、清理 Alibaba PC Safe Service（AlibabaProtect）、AliPaladin，检查淘宝桌面版或阿里旺旺更新后服务复发，维护或撤销 AliGuard 防护。仅在明确关联这些组件时使用。普通淘宝登录、通用杀毒、临时文件清理和 IDE 重置不触发。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "1.0.0"
---

# 检查和清理 AlibabaProtect

保留购物、聊天与客户端升级。只处理 Windows 上的 AlibabaProtect 和配套 AliPaladin。其他可疑软件另行调查。

## 什么时候用，怎么说

- 「AliGuard 还正常吗？只看看有没有复发。」只读报告，结束。
- 「清理又出现的 Alibaba PC Safe Service，保留旺旺。」先识别，仅在已有防护、目标符合且已授权时执行一次处理。
- 「淘宝升级后无法登录，怀疑 AliGuard。」按 [兼容性反馈](references/operations.md#兼容性反馈) 查证。反馈故障本身不授权撤销。
- 「撤销 AliGuard。」按 [还原](references/operations.md#还原) 移除本工具的任务和规则，不重装旧服务。

## 每次先只读

在技能根运行。使用 64 位 Windows PowerShell 5.1，标准系统目录为 C 盘 Windows。其他环境停止。不要直接运行 Check.ps1，它是有写入能力的任务正文。

```powershell
powershell.exe -NoProfile -File .\scripts\Inspect.ps1
```

按顺序判断 JSON 的两列。只读或意图不清时，报告后结束。即使退出码为 0 也要读两列。

1. 非零退出、无 JSON、未知值、`UNKNOWN`、`CONFLICT`、`UNKNOWN_PATH` 均停止写入，报告缺口。不得覆盖外部策略。
2. `PENDING_REBOOT` 只说明待重启，不强杀、不自行重启。重启后重查。
3. `REVIEW` 表示配置、最近运行或时间异常，先按 [排查表](references/operations.md#排查表) 复核。不要重复安装。用户要求还原时先验证归属。
4. `NOT_INSTALLED` 仅说明没有本工具。用户明确要求防复发才走 [安装](references/operations.md#安装)。只要求清理且未部署时，不借机安装常驻策略，按 [单次清理](references/operations.md#单次清理) 处理。
5. `READY` 且 `CLEAR` 时无需清理。明确要求撤销时走还原。`TRACES` 仅说明发现进程或文件，保留现场。`SERVICE_FOUND` 表示路径相符，签名或哈希仍由脚本验证。
6. 仅在 `READY` 且获准主动处理或触发自动检查时，用管理员 Windows PowerShell 运行以下命令一次。它可能禁用并删除服务登记。随后重新只读检查，不循环重试。

```powershell
powershell.exe -NoProfile -File .\scripts\Manage.ps1 Check
```

默认不启动客户端、不建桌面快捷方式、不索要购物和聊天测试。无需其他 AI 模型或联网才能例行检查。不要按 Ali 前缀批量处理，不修改支付组件、客户端或其更新任务。

## 交付

用中文报告当前目标、拦截状态、上次检查时间、本次实际动作及待复核项。区分规则已配置、服务已不存在、业务已验证。已部署机器无需依赖旧临时目录。维护和回归见 [维护说明](references/operations.md#维护与回归)。
