# Agent 临时资源

在安装后的技能根运行，Windows 和 Linux 共用 Node.js >=24.24.0，不装全局包。先区分进程、Git 检出和普通临时目录。检查旧目录不需要执行新命令。

## 盘点已有路径

```powershell
node scripts/temp-resources.mjs audit "D:\scratch\example"
```

```bash
node scripts/temp-resources.mjs audit /var/tmp/example
```

只读单个已确认的绝对路径，拒绝根目录和链接入口。不会依据名称、目录里的 JSON 或年龄授予删除权。输出 entries（不含根）、logicalBytes（硬链接可能重复计数）、links 和 blockers。不进入普通目录符号链接或 Junction。Linux 另查挂载表。1 万项或 500 MiB 即标 large。优先缩小试验、复用可信缓存、分批回收，不为每次对话扫描全盘。历史残留先告知归属、路径、风险和建议，归属不明保留。共享 pnpm store、模型缓存、正式项目和交接资料不归此入口管理。

## 新建并主动回收

```bash
node scripts/temp-resources.mjs run --disposable -- node -e "require('node:fs').writeFileSync('probe.txt','ok')"
```

只对已经明确可全部丢弃的、可信且同步结束的前台任务使用。命令从新建目录运行，脚本用绝对路径传入。子进程的 TEMP、TMP、TMPDIR 指向该目录。命令的输出转到 stderr，最终决策单独写 stdout。必要结果事先导出到已授权位置。调用者须等待所有使用者退出，不得运行守护进程、后台任务、任意第三方代码或共享目录写入者。工作目录不是沙箱，命令继承调用者权限。

脚本只持有本次创建的目录对象。正常退出后审计内容、进程快照和目录身份，确认后调用 Node 原生释放接口。可见占用、Git、链接、挂载、保留标记 `.agent-keep`、疑似密钥或数据库会阻断。pnpm 树常有链接，遇阻保留，不能改用强删。进程快照无法证明所有打开的句柄均已关闭；路径检查不能抵御恶意并发替换。不可保证独占时只审计。

成功返回 0，检查 decision 是 removed 或 audit-only。失败尽量保留子命令返回码，拒绝或异常返回 2 或非零。按 dir 和 blockers 核对残留，提取最少脱敏证据并交接。强制退出可能绕过收尾，恢复后只审计，禁止自动重跑或清理别的路径。通用入口不安装定时器。

## 设计依据

参考 [tempy 的作用域回收](https://github.com/sindresorhus/tempy)、[agent-cleanup 的复查](https://github.com/luchasarie/agent-cleanup)、[agentic-cleanup 的只读预览](https://github.com/zhiganov/agentic-cleanup)、[Agent GC 的活跃对象保护](https://github.com/Dimitreee/agent_gc) 和 [worktree 检查钩子](https://github.com/konraddzbik/claude-worktree-cleanup)。以上均非运行依赖。
