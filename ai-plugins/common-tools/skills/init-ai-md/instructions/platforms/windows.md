## 终端操作注意事项（防卡住）

仅当操作系统是 Windows，且当前 shell 是 PowerShell 时使用。其他平台不加载本文件。不要把某一台机器的绝对路径写进公共指令。

1. 命令参数很长时拆开。一次传 2 到 3 个路径。能用通配符就不要把文件名排成一串。
2. 用 `pnpm run build` 和 `pnpm run test`。不要用 `npx`。`npx` 被中断时会问 `Terminate batch job (Y/N)?`，然后卡住。
3. 命令没有输出：第一次等 10 到 15 秒。还在转就停掉，换一条命令重试。不要第三次干等。
4. 等待上限：`git add`、`git status`、`git log` 10 秒；`git commit` 10 秒；`pnpm run build` 和 `pnpm run test` 30 秒；`pnpm install` 60 秒。
