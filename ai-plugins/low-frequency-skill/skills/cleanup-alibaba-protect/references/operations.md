# AliGuard 操作与维护

## 兼容性反馈

2026-12-17 首次部署时，用户明确选择暂不参与淘宝桌面版购物、阿里旺旺聊天及客户端升级测试。业务兼容性未验证。用户会在出现故障时主动反馈。不要主动催测、创建桌面入口或并发打开 Qoder、千问办公等应用。

收到反馈先记客户端版本、发生时间、报错原文、最近升级和只读检查结果。对照系统日志中 Service Control Manager 7045 的时间与安装路径。只看必要片段，不读取聊天内容、订单或凭据。规则命中、同秒写入、携带文件都不能单独证明因果。若明确授权还原，撤销后只对比同一故障。没有复测则标记未知，不声称已恢复业务。

## 排查表

| 现象                              | 判断和停止点                                                                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 有 AliUpdater 或 AliSafeProxy.dll | 旧任务曾指向不存在的文件。核实实际路径，不删除客户端更新任务、支付控件、共享 DLL。                                             |
| 服务已消失但有 TRACES             | 记录精确路径或进程。不要按名字强杀，不自动递归删除目录。                                                                       |
| REVIEW                            | 运行下方 Status。核实任务是否在执行、上次结果、三条规则及最后检查是否超过 48 小时。任务不可见时仅提升只读检查，不当成不存在。  |
| 返回 1 或检查时间未刷新           | 查看控制台最近异常。区分任务返回的发现项和管理脚本报错。2 表示任务退出或检查未知，3 表示任务检查异常。拒绝访问不等于没有目标。 |
| 任务或规则与本地不符              | 先辨别旧版本、外部策略和权限问题。核对任务归属后才能撤销，禁止为此关闭系统防护。                                               |
| 新版本签名、驱动哈希或路径变化    | 保留，交给维护者采证。不得仅凭同名新增规则。                                                                                   |

```powershell
powershell.exe -NoProfile -File .\scripts\Manage.ps1 Status
```

任务名 Local-AliGuard-20261217，描述 AliGuard local v1 / 20261217。HKLM 软件项 AliGuardLocal 的 OwnerTag 必须一致。检查只覆盖当前已知项。SYSTEM 任务内嵌安装时的 Check.ps1，不会加载工作区的新代码。目标服务安装事件延迟约 15 秒、登录延迟两分钟、每日 13:25 触发，低优先级、禁止重叠、超时两分钟。保留最近 30 条异常和最多 30 份配置摘要，没有每次拦截的逐条记录。

## 单次清理

仅清理现有服务且不接受持续防护时，先查签名和服务路径、备份配置，遵循 [原作者卸载指南](https://github.com/deserthouse/alibabaprotect-uninstall-guide) 核实原厂卸载选项。当前自动脚本不提供脱离任务的单次写入。低成本执行者到此交回证据，不自行拼接删除命令。原厂卸载程序返回 0 仍需重新检查。运行中的驱动可能等待重启。

## 安装

安装包含系统范围的 IFEO 限制、SYSTEM 计划任务、首次自动清理，须有明确授权。仅限可信的正式源码。先核对同名程序、受管策略、系统目录、任务及注册表原态。未能排除同名冲突就停止。拦截覆盖 AlibabaProtect.exe、AlibabaProtectCon.exe、AliProtectUpdate.exe，可能导致调用方报错。通用 pc-sdk-setup.exe 未全局限制，独立安装可能漏过。上游范围及实验见 [固定版本研究](https://github.com/deserthouse/alibabaprotect-forensics/blob/20dab7a24a3ac9faf1fce898c966acdfcb66e356/docs/06-prevent-recurrence.md)。

安装及还原都在管理员 Windows PowerShell 中，从技能根执行。将 `$data` 设为技能包外已存在、受信任且独立的本机备份目录的绝对路径。只把备份放进去，不把安装目录当数据目录。不向 Git 提交机器状态。安装前的 Backup JSON 记录空基线、任务名和脚本哈希，已有配置时禁止覆盖。安装后运行 Inspect 核实。

```powershell
powershell.exe -NoProfile -File .\scripts\Manage.ps1 Install -DataDirectory $data
```

## 还原

核实所有者标记、任务描述、动作和规则。若任务缺失，先用管理员只读核实是否确实缺失。发现外部变更就停止，避免误撤销。即使旧临时目录已丢失，归属和空基线仍可核实时可用新的独立备份目录接收归档。

```powershell
powershell.exe -NoProfile -File .\scripts\Manage.ps1 Restore -DataDirectory $data
```

正常还原等待运行实例退出，移除本任务和本工具的规则，有异常历史则导出 Archive。不会恢复曾删除的服务。核对 NOT_INSTALLED、三条规则消失并单独报告 finding。中断后先查实际剩余项，保留标记和归档，禁止盲目重装。

## 维护与回归

正式入口在上一级 SKILL.md。Check.ps1 保留初版任务内容，改动即产生版本差异。变更时同步检查 Inspect 和 Manage 的任务比较、匹配条件、备份和还原、模拟用例、触发题及执行题。低成本模型只执行已验证分支。扩展到其他产品另行设计，不扩大本技能的匹配范围。已部署任务需要单独授权的还原和重新安装才能更新。

```powershell
powershell.exe -NoProfile -File .\scripts\Manage.ps1 Test
powershell.exe -NoProfile -File .\scripts\Test-Guard.ps1
powershell.exe -NoProfile -File .\scripts\Inspect.ps1
```

前两条检查路径与身份拒绝、模拟备份和服务删除，不在真实系统重装服务做测试。分发前复制到独立目录并重跑三条。首次部署用无害程序副本验证了三个名称拦截和撤销，模拟清理通过。真实升级复发、自然触发与客户端兼容性不能由这些测试推出。
