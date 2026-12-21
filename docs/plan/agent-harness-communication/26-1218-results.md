# 云端短时资源采样

Agent：Codex Cloud `gpt-6.1-terra`；2026-12-18。**实测**为 Linux 空闲 CLI 进程，不是 Windows、真实模型或 HUD 通信基准。云端 Linux 6.18.64 x86_64，cgroup 上限 16 GiB，Node 24.22.3；npm 安装 `@deepseek-ai/dsh@0.3.0-rc.4`、`@mariozechner/pi-coding-agent@0.73.1`、`@openai/codex@0.179.0`，`--ignore-scripts`，隔离 HOME，空凭据环境。HUD v0.7.11 官方 Linux deb 经发行包 SHA256SUMS 校验后仅解压；启动因缺少 `libwebkit2gtk-4.1.so.0` 退出 127，没有测 HUD。`MAGPIE_KEY` 是否存在：false；未查询 `/models` 或调用真实服务。 另一次云端真实认证测试被自动审批拒绝，认证请求未发生；拒绝原因未提供，未读取或展示密钥。

采样启动后第 5 和第 10 秒，表为第二次总值，内存单位 MiB（KiB/1024，四舍五入），CPU 为两次累计时间差/5 秒 × 60。每配置 n=1，仅十秒短测，进程树有退出时 CPU 统计可漏算；没有峰值、置信区间和代表性。环境没有三条活跃 Codex 主会话，该 Codex 数字是空闲 app-server，不能作为真实既有基线。

| 拓扑               | 存活根进程 | 实际进程数 | PSS MiB | 近似 USS MiB | RSS MiB | CPU 秒/分钟 |
| ------------------ | ---------: | ---------: | ------: | -----------: | ------: | ----------: |
| Pi RPC 1           |          1 |          1 |  125.57 |       125.43 |  126.45 |        0.00 |
| Pi RPC 3           |          3 |          3 |  325.39 |       297.41 |  383.61 |       0.238 |
| Codex app-server 1 |          1 |          1 |   87.06 |        87.06 |   87.07 |        0.24 |
| Codex app-server 3 |          3 |          3 |  124.13 |        57.32 |  243.44 |        0.36 |
| DSH web 1          |          1 |          1 |  296.43 |       296.29 |  297.31 |        0.00 |

Pi 三进程 PSS 比一进程增加约 199.82 MiB（159.1%），不是简单 RSS 相加的物理总量。不同 CLI 的启动内容、初始化状态和用途不同，这些数字不能直接作为相互替代的净成本。Pi 无模型的 `get_state` RPC 成功返回，`model.provider=unknown`、消息数 0；这仅证明状态 RPC，不证明并发或对话。Codex 首轮因不存在隔离 `CODEX_HOME` 而退出，创建目录后重测；没有把首次失败当作零资源。DSH 服务监听 loopback 且端口由系统分配，不连接用户现场。所有测试根进程在采样后收到 SIGTERM 并等待退出。

**模拟**：本机 loopback 的确定性 SSE 模拟服务对每个请求等待 1 秒并返回 `OK`，并发启动三个真实 Pi CLI（禁用工具和扩展）；三个退出码均为 0、输出均为 `OK`，服务端记录 3 个请求，三个请求区间交集 0.974 秒，启动到完成 2.555 秒。n=3 次请求、单轮；这证明模拟下三进程请求重叠，不是单进程多会话，也不是实际模型计算或 HUD。

**未知/未测**：DSH 三 session 的真实任务重叠、三 DSH 服务、Pi SDK 三 session、真实模型、DSH/Codex 模拟模型、HUD 通信及增量、到达至消费/回信可见、p50/p95、吞吐、丢重错投、峰值、完整退出残留、长时间及 Windows。每种配置真实 n=1，未达到 100 往返；凭据缺失和 HUD 运行库缺失阻断对应实验，本次不据此宣称任一收益或验收达标。

## 可复现的短时进程树采样

先在隔离目录按上述版本安装并建立 `home/codex`，以当前任务自己的路径替换脚本 `root` 和 Node PATH；关闭用户凭据继承。脚本只采样自己启动的 PID 树，每个案例约 10 秒，输出 JSON，最后终止自有进程。测试产生的 home 和 npm 缓存不应提交。

```python
import os, subprocess, time, json, signal
from pathlib import Path
root=Path('/workspace/agent-hud-study/experiment')
env={'PATH':'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin:/usr/bin:/bin','HOME':str(root/'home'),'DSH_HOME':str(root/'home/dsh'),'CODEX_HOME':str(root/'home/codex'),'PI_CODING_AGENT_DIR':str(root/'home/pi'),'NO_COLOR':'1'}
(root/'home/codex').mkdir(parents=True, exist_ok=True)
bin=root/'node_modules/.bin'
cases={'pi-1':[str(bin/'pi'),'--mode','rpc','--no-session'],'pi-3':[str(bin/'pi'),'--mode','rpc','--no-session'],'codex-1':[str(bin/'codex'),'app-server'],'codex-3':[str(bin/'codex'),'app-server'],'dsh-1':[str(bin/'dsh'),'web','--no-open','--host','127.0.0.1','--port','0']}
def descendants(roots):
    parents={}
    for p in Path('/proc').iterdir():
        if p.name.isdigit():
            try:
                s=(p/'stat').read_text(); a=s[s.rfind(')')+2:].split(); parents[int(p.name)]=int(a[1])
            except (OSError,ValueError,IndexError): pass
    result=set(roots)
    while True:
        new=result|{p for p,pp in parents.items() if pp in result}
        if new==result:return result
        result=new
def sample(pids):
    totals={'pss_kib':0,'uss_kib':0,'rss_kib':0,'cpu_seconds':0,'processes':0}
    for pid in descendants(pids):
        try:
            path=Path('/proc')/str(pid); s=(path/'stat').read_text(); a=s[s.rfind(')')+2:].split(); stats={x.split(':')[0]:int(x.split()[1]) for x in (path/'smaps_rollup').read_text().splitlines() if ':' in x and len(x.split())>1 and x.split()[1].isdigit()}; totals['pss_kib']+=stats.get('Pss',0); totals['rss_kib']+=stats.get('Rss',0); totals['uss_kib']+=sum(stats.get(k,0) for k in ('Private_Clean','Private_Dirty','Private_Hugetlb')); totals['cpu_seconds']+=(int(a[11])+int(a[12]))/os.sysconf('SC_CLK_TCK');totals['processes']+=1
        except (OSError,ValueError,IndexError): pass
    return totals
for name,cmd in cases.items():
    ps=[]; start=time.monotonic()
    try:
        for _ in range(3 if name.endswith('-3') else 1):
            ps.append(subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,env=env,cwd=root,start_new_session=True))
        time.sleep(5); a=sample([p.pid for p in ps]); t=time.monotonic();time.sleep(5);b=sample([p.pid for p in ps]); elapsed=time.monotonic()-t
        print(json.dumps({'case':name,'alive':[p.poll() is None for p in ps],'first':a,'second':b,'interval_s':round(elapsed,2),'cpu_s_per_min':round((b['cpu_seconds']-a['cpu_seconds'])*60/elapsed,3),'warmup_s':round(t-start,2)}),flush=True)
    finally:
        for p in ps:
            try:os.killpg(p.pid,signal.SIGTERM)
            except ProcessLookupError:pass
        for p in ps:
            try:p.wait(timeout=5)
            except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()

```

## Pi 本地模拟服务和三进程实验

下列程序仅使用本地占位密钥及 loopback，运行前替换实验目录和 Node PATH；不会发真实模型请求。运行后模拟进程和监听器正常退出。

```python
import json,os,subprocess,threading,time
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
root=Path('/workspace/agent-hud-study/experiment'); intervals=[]; lock=threading.Lock()
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args): pass
 def do_POST(self):
  self.rfile.read(int(self.headers.get('Content-Length','0'))); start=time.monotonic(); time.sleep(1); end=time.monotonic()
  with lock: intervals.append((start,end))
  self.send_response(200); self.send_header('Content-Type','text/event-stream'); self.end_headers()
  for item in [{'id':'mock','object':'chat.completion.chunk','created':1,'model':'mock','choices':[{'index':0,'delta':{'role':'assistant','content':'OK'},'finish_reason':None}]},{'id':'mock','object':'chat.completion.chunk','created':1,'model':'mock','choices':[{'index':0,'delta':{},'finish_reason':'stop'}]}]: self.wfile.write(('data: '+json.dumps(item)+'\n\n').encode())
  self.wfile.write(b'data: [DONE]\n\n')
server=ThreadingHTTPServer(('127.0.0.1',0),Handler); threading.Thread(target=server.serve_forever,daemon=True).start()
config=root/'home/pi/models.json'; config.write_text(json.dumps({'providers':{'local-simulation':{'baseUrl':f'http://127.0.0.1:{server.server_port}/v1','api':'openai-completions','apiKey':'local-placeholder','models':[{'id':'mock'}]}}}))
env={'PATH':'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin:/usr/bin:/bin','HOME':str(root/'home'),'PI_CODING_AGENT_DIR':str(root/'home/pi'),'PI_OFFLINE':'1'}
cmd=[str(root/'node_modules/.bin/pi'),'--provider','local-simulation','--model','mock','--no-session','--no-tools','--no-extensions','--no-skills','--no-prompt-templates','--no-context-files','-p','Say OK']
start=time.monotonic(); ps=[subprocess.Popen(cmd,cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,start_new_session=True) for _ in range(3)]
results=[]
for p in ps:
 try:
  out,err=p.communicate(timeout=30); results.append({'code':p.returncode,'output':out.decode().strip()[:80], 'error':err.decode().strip()[:200]})
 except subprocess.TimeoutExpired:p.kill();p.communicate();results.append({'timeout':True})
server.shutdown(); server.server_close()
overlap=(min(x[1] for x in intervals)-max(x[0] for x in intervals)) if len(intervals)==3 else None
print(json.dumps({'clients':results,'requests':len(intervals),'all_three_overlap_seconds':round(overlap,3) if overlap is not None else None,'elapsed_seconds':round(time.monotonic()-start,3)}))

```
