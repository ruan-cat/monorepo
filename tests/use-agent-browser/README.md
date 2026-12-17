# use-agent-browser 回归

从仓库根执行以下命令。默认仅运行替身 CLI 测试，不启动真实浏览器。

```text
node --test tests/use-agent-browser/*.test.mjs
```

真实回归需要 Node.js、不低于 0.41.0 的 agent-browser 和已准备好的 Chrome。使用一个已有的、获准写入的短绝对路径。例如在 Windows 上设置 D 盘专用测试目录，或使用项目内已受 Git 忽略的目录。

```powershell
$env:USE_AGENT_BROWSER_REAL_TEST_DIR = 'D:\<已有短测试目录>'
node --test tests/use-agent-browser/real-browser.test.mjs
Remove-Item Env:USE_AGENT_BROWSER_REAL_TEST_DIR
```

测试在所选目录下自行创建独立 Git 测试仓，由标记器创建任务，只访问回环地址的动态端口。它验证 CacheStorage 写入并读回 6 MiB、页面标题、PNG、下载、原生 profile 位置和关闭后的资源释放。Windows 上系统临时目录在 C 盘时，测试还会被动报告 agent-browser 前缀的目录项事件数。该计数无法归因于任一进程。成功后只回收本测试新建的测试仓，失败时报告并保留该测试仓用于排查。

Windows 回归的输出会标明使用原生临时 profile，还是在预计原生路径超过 128 字符时使用受控短 profile。复验两条路径时，分别选择一个短的 D 盘已授权目录和一个更深的已忽略目录，核对两次输出里的分支。
