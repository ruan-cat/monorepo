# 案例集：Linux 容器内的剪贴板、沙箱与 headed 判定

> 来源：2026-12-07 在云主机（Debian，无 root 的 `dshsvc` 账号）上用 agent-browser 0.45.0 验收一个文档站的 Copy Markdown 按钮。
> 本文只记与 Linux 环境强相关的坑，命令细节以 `agent-browser skills get core` 为最终权威。

## 背景

被测功能是一个「复制正文 Markdown」按钮。验收要回答两件事：点击后按钮有没有反馈、剪贴板里到底有没有内容。
在 Windows 上这两件事都好办；在无桌面的 Linux 云主机上，两个环节都会给出**假结论**。

## 案例 1：`install --with-deps` 在非交互 shell 下必失败

```log
$ agent-browser install --with-deps
Installing system dependencies...
Running: sudo apt-get update
sudo: a terminal is required to read the password; either use the -S option to read from standard input or configure an askpass helper
sudo: a password is required
⚠ apt-get update failed. Continuing with existing package lists.
✗ Aborting: apt could not install the required browser dependencies.
```

**成因**：`--with-deps` 内部调 `sudo apt-get`，agent 的 bash 没有 TTY，sudo 拿不到密码。

**处置**：机器上已有系统 Chrome（`google-chrome --version` 有输出）时，直接 `agent-browser install` 只下载 Chrome for Testing。Chrome 需要的 `.so` 已经被系统 Chrome 那套依赖满足。若确实缺库，只能由有 root 的人跑一次 `apt-get install`，不要让 agent 反复重试 `--with-deps`。

## 案例 2：`args` 必须是字符串，且项目级配置不接受它

```log
$ cat ~/.agent-browser/config.json
{ "$schema": "https://agent-browser.dev/schema.json", "headed": true, "args": ["--no-sandbox"] }

$ agent-browser open https://example.com
⚠ invalid config file /home/dshsvc/.agent-browser/config.json: invalid type: sequence, expected a string at line 4 column 10
```

改成 `"args": "--no-sandbox"` 后告警消失。

另有一条边界：项目级 `./agent-browser.json` 的白名单键不含 `args`，写进去会被**忽略并告警**。要固化启动参数，只能写 user 级 `~/.agent-browser/config.json`，或用 `--config <path>` 显式加载。

## 案例 3：`doctor` 的 Launch test 说失败，但 `open` 是好的

```log
$ agent-browser doctor
Launch test
  fail  Browser launch failed: Chrome exited early (exit code: unknown) without writing DevToolsActivePort
  Chrome stderr:
    FATAL:...zygote_host_impl_linux.cc:144] No usable sandbox! ...
  Hint: try --args "--no-sandbox" (required in containers, VMs, and some Linux setups)
Summary: 10 pass, 0 warn, 1 fail

$ agent-browser open https://example.com
[agent-browser] launched browser
✓ Example Domain
  https://example.com/
```

**成因**：`doctor` 的 launch test 不读取 config 里的 `args`，它用自己的一套启动参数做探针。

**纪律**：**判定能不能用，看 `open` 能不能出页面，不看 `doctor` 那一项。** 不要为了让它变绿去改 config 里已经生效的写法。其余 10 项 pass 就继续做验收。

## 案例 4：`headed: true` 在无 `DISPLAY` 时仍是 headless

config 写了 `{"headed": true}`，Chrome 命令行里依然带 `--headless`，因为进程环境里没有 `DISPLAY`。

判定方法（注意别用 `pgrep -f`，它会匹配到你自己那条命令）：

```log
$ ps -eo pid,comm --no-headers | awk '$2=="chrome" {print $1}' | head -1
817735
$ tr '\0' '\n' < /proc/817735/cmdline | grep -E 'headless|remote-debugging'
--remote-debugging-port=0
$ tr '\0' '\n' < /proc/817735/environ | grep '^DISPLAY='
（空）
```

`--headless` 不出现 + `DISPLAY` 有值 = 真的有头。

## 案例 5：无头 Chrome 没有 X 剪贴板，剪贴板验收全是假结论

这是本组最严重的坑，直接导致上一轮验收结论错误。

```log
# 无 DISPLAY 的会话里
$ agent-browser eval "navigator.clipboard.writeText('x').then(()=>'ok').catch(e=>'ERR '+e.name)"
"ERR NotAllowedError"

$ agent-browser eval "(function(){var t=document.createElement('textarea');t.value='x';document.body.appendChild(t);t.select();var ok=document.execCommand('copy');document.body.removeChild(t);return 'execCommand='+ok;})()"
"execCommand=false"
```

两条写入路径都断。此时点「复制」按钮，页面上按钮状态可能照常变成「已复制」，但剪贴板里**什么都没有**——如果只用按钮状态判定，就会得出「功能正常」的错误结论。

**处置**：需要验收剪贴板类功能时，自起一个 Xvfb：

```log
$ Xvfb :101 -screen 0 1600x1000x24 -nolisten tcp &
$ export DISPLAY=:101
$ agent-browser --session <task> open <URL>
```

有了 X 剪贴板，`writeText` / `execCommand('copy')` 才走真实路径。收尾必须 `pkill -f "Xvfb :101"`，并用 `ps -eo pid,comm,args --no-headers | grep 'Xvfb :101'` 复查（`pgrep -fc` 会把自己算进去，数字虚高）。

## 案例 6：`readText()` 会挂起，读剪贴板用真实按键

无授权时 `navigator.clipboard.readText()` 不 reject，而是**一直等权限**，导致整条 `eval` 超时：

```log
$ agent-browser eval "navigator.clipboard.readText().then(t=>t.length).catch(e=>'ERR '+e.name)"
✗ CDP command timed out: Runtime.evaluate
```

也不要指望 `document.execCommand('paste')`（浏览器禁止，返回 `false`）。

**可用做法**：造一个 textarea → 聚焦 → 发真实 `Ctrl+V` → 读 `value`：

```log
$ agent-browser eval "(function(){var t=document.createElement('textarea');t.id='__cb';t.value='';document.body.appendChild(t);return 'ok';})()"
"ok"
$ agent-browser eval "document.getElementById('__cb').focus();'ok'"
"ok"
$ agent-browser press Control+v
✓ Done
$ agent-browser eval "document.getElementById('__cb').value.length"
19697
```

这条路不经过剪贴板读权限，是 Linux 上唯一稳定的读法。

## 案例 7：只读 `/usr/local` 导致 `install -g` 失败

```log
$ npm install -g agent-browser@0.45.0
npm error code: 'EACCES', syscall: 'mkdir', path: '/usr/local/lib/node_modules/agent-browser'
```

改用 `npm install -g agent-browser@0.45.0 --prefix ~/.local`。装完 `~/.local/bin/agent-browser` 是软链；`~/.profile` 里有 `~/.local/bin` 的 PATH 注入，但当前 shell 不一定生效，每条命令前 `export PATH="$HOME/.local/bin:$PATH"`。

## 案例 8：`pgrep -f` 自匹配，进程判定全部失真

排查 Chrome 是否带 `--headless`、Xvfb 是否残留时，`pgrep -fa "chrome-linux64/chrome"` / `pgrep -fc "Xvfb :101"` 会把**当前这条 bash 命令自身**算进去，得到「还在跑」或计数虚高的假象。

**改法**：按 `comm` 精确匹配再取 PID：

```log
ps -eo pid,comm --no-headers | awk '$2=="chrome" {print $1}'
ps -eo pid,comm,args --no-headers | grep 'Xvfb :101' | grep -v grep
```

## 收尾清单（Linux）

- `agent-browser --session <task> close`，确认 `agent-browser session list` 输出 `No active sessions`。
- `ps -eo pid,comm --no-headers | awk '$2=="chrome"' | wc -l` 归零。
- 自起的 Xvfb 按 PID 杀掉，`ls /tmp/.X11-unix/` 里对应 socket 消失。
- 自起的 dev server 端口用 `curl -s -o /dev/null -m 3 -w '%{http_code}'` 复查已断。
