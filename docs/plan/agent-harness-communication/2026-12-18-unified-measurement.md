# A3 统一进程树采样与 HUD 本地中继

Agent：Codex Cloud `gpt-6.1-terra`；2026-12-18。实测在 Linux x86_64、Node 24.22.3，DSH 0.3.0-rc.4、Pi 0.73.1、HUD 0.7.11。仅使用独立进程的 loopback 模拟模型，200 ms 响应，唯一 nonce；没有真实外部认证。每组 34 轮、三个 session、共 102 项，均返回正确 nonce。模拟器总计收到 309 请求，其中 3 个为 DSH 标题；不含标题的业务请求峰值并发为 3。样本仅一轮，不能代替真实模型、Windows 或 8 小时试验。

## 同口径资源

同一外部 Python 采样器约每 0.8 秒递归发现指定工作者根 PID 及子进程，累加 `/proc/*/smaps_rollup` 的 PSS、Private Clean + Dirty + Hugetlb（近似 USS）和 RSS；排除独立模拟服务及外部采样器。就绪后等待约 3 秒采空闲，运行 102 项，停工后采 1、30、60 秒，之后退出并等待进程。表内 MiB 为 KiB/1024；负载峰值为采样峰值，不是连续真实最大值。SDK 单进程、RPC 三进程、DSH 单服务根及子进程；本轮采样时分别见 1、3、1 个 PID。进程退出时未捕获系统总物理内存回收量。

| 配置             | 就绪空闲 PSS / USS | 负载峰值 PSS / USS | 停工 1 / 30 / 60 秒 PSS  | 负载 CPU 秒/分钟 | PSS 积分 MiB 秒 |
| ---------------- | ------------------ | ------------------ | ------------------------ | ---------------: | --------------: |
| Pi SDK 三会话    | 126.24 / 126.12    | 141.66 / 141.55    | 143.15 / 142.76 / 143.15 |             6.13 |         10166.6 |
| Pi RPC 三进程    | 314.72 / 293.55    | 355.53 / 332.41    | 358.60 / 358.36 / 358.77 |             8.81 |         25644.4 |
| DSH 单服务三会话 | 304.30 / 304.16    | 377.44 / 377.29    | 377.51 / 201.83 / 201.86 |            22.29 |         17204.9 |

CPU 由负载前后进程树 CPU ticks 之差除以 `CLK_TCK`，再按墙钟负载时间折算；分别为 0.73 / 7.14 秒、1.05 / 7.15 秒、3.77 / 10.15 秒。短命子进程可能漏采；SDK 在负载阶段还运行旧脚本的内部采样器，可能提高其 CPU 和内存，停工前已关闭。积分用相邻 PSS 的梯形法覆盖就绪采样至停工约 62 秒，各配置运行时长不同，不能直接比较为相同周期的成本。DSH 停工后下降是本次观察，原因未证实。工作者就绪的首次测量距进程启动 SDK 0.777 秒、DSH 2.360 秒；RPC 为 3.614 秒且脚本主动等待 3 秒，不可比较为精确冷启。SDK 首轮 p50/p95 287/288 ms、热轮 207/211 ms；RPC 首轮 269/284 ms、热轮 205/213 ms；DSH 首轮 410/414 ms、热轮 290/307 ms。三者客户端完成边界不同，DSH 轮询 50 ms，不可把延迟差归因于通信底座。

## HUD 官方中继

从 Debian 官方快照在独立 apt lists 目录取索引并下载 WebKit、Xvfb、图形及托盘依赖，均只解包到工作区。官方 HUD 包保持不变；为临时测试，修改解包的 WebKit 库内硬编码子进程路径，使用隔离 HOME、Xvfb，禁用 WebKit 自身沙箱。WebKit 报注入组件路径缺失，远程安全 LAN 身份适配器不可用，因此这不是生产部署结果。

HUD GUI 及 WebKit 四个进程在一次采样中为 PSS 569.46 MiB、近似 USS 432.14 MiB、RSS 830.29 MiB（不含 Xvfb）。官方 `--mcp` 中继及 engine 两进程 PSS 59.87 MiB、USS 59.75 MiB、RSS 61.55 MiB。MCP `initialize`、`tools/list` 和只读 `hud_capabilities` 调用均有成功响应；关闭后自有进程退出。这是临时图形环境的单点空闲采样，非同条件任务增量或 8 小时稳定性；PSS 在共享页映射变化时会变，不应把所有进程 RSS 相加解释为物理成本。后续 [DSH 到 DSH 本机 HUD 往返](./2026-12-18-hud-roundtrip.md) 已实测；Codex 到 DSH、远程中继和生产安装仍未验证。

旧 [短测和 A3 比较](./2026-12-18-a3-simulation.md) 保留，统一方法结果优先。原 [Windows A/B](./2026-12-18-hud-cost.md) 的 8 小时私有内存无持续上升等阈值尚未通过。候选设计仍为直接 DSH 单服务多会话或 Pi SDK 多会话；需要在真实负载和权限隔离验证后再讨论默认。自动审批此前拒绝一次真实认证尝试，未发生认证请求；本轮未尝试任何真实外部认证。

## 复现脚本

在隔离临时目录安装指定版本，替换脚本中的 `R`、`root` 和 Node PATH。运行 `unified-measure.py` 将顺序运行三组并创建独立 loopback 模拟服务；每组等待约 75 秒。只能使用本机占位凭据和无敏感输入；脚本不输出临时会话 token。HUD 探针需官方包和以上临时解包依赖，必须理解已关闭 WebKit 沙箱和临时二进制路径修补的局限。

### isolated-model.py

```python
import json,time,re,threading,http.server,socketserver,sys
lock=threading.Lock(); active=0;peak=0; mainactive=0;mainpeak=0; count=0;titlecount=0
class Handler(http.server.BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=='/stats':
   with lock:data=json.dumps({'requests':count,'peak_all':peak,'peak_main':mainpeak,'title_requests':titlecount}).encode()
   self.send_response(200);self.end_headers();self.wfile.write(data);return
  self.send_error(404)
 def do_POST(self):
  global active,peak,mainactive,mainpeak,count,titlecount
  body=self.rfile.read(int(self.headers.get('content-length','0'))).decode();matches=re.findall(r'nonce-(?:sdk|rpc|dsh)-\d+-\d+',body);nonce=matches[-1] if matches else 'MISSING'; title='Generate the session title' in body
  with lock:
   active+=1;peak=max(active,peak);count+=1;titlecount+=int(title)
   if not title:mainactive+=1;mainpeak=max(mainactive,mainpeak)
  time.sleep(.2)
  with lock:
   active-=1
   if not title:mainactive-=1
  self.send_response(200);self.send_header('Content-Type','text/event-stream');self.end_headers()
  if self.path.endswith('/chat/completions'):
   events=[{'id':'mock','object':'chat.completion.chunk','created':1,'model':'mock','choices':[{'index':0,'delta':{'role':'assistant','content':nonce},'finish_reason':None}]},{'id':'mock','object':'chat.completion.chunk','created':1,'model':'mock','choices':[{'index':0,'delta':{},'finish_reason':'stop'}]}]
   for e in events:self.wfile.write(('data: '+json.dumps(e)+'\n\n').encode())
   self.wfile.write(b'data: [DONE]\n\n')
  else:
   events=[('message_start',{'type':'message_start','message':{'id':'mock','type':'message','role':'assistant','model':'deepseek-flash','content':[],'stop_reason':None,'stop_sequence':None,'usage':{'input_tokens':1,'output_tokens':1}}}),('content_block_start',{'type':'content_block_start','index':0,'content_block':{'type':'text','text':''}}),('content_block_delta',{'type':'content_block_delta','index':0,'delta':{'type':'text_delta','text':nonce}}),('content_block_stop',{'type':'content_block_stop','index':0}),('message_delta',{'type':'message_delta','delta':{'stop_reason':'end_turn','stop_sequence':None},'usage':{'output_tokens':1}}),('message_stop',{'type':'message_stop'})]
   for name,e in events:self.wfile.write(('event: '+name+'\ndata: '+json.dumps(e)+'\n\n').encode())
class Server(socketserver.ThreadingMixIn,http.server.HTTPServer):daemon_threads=True
srv=Server(('127.0.0.1',0),Handler);print(srv.server_port,flush=True);srv.serve_forever()

```

### isopi.mjs

```javascript
import http from "node:http";
import fs from "node:fs";
import { spawn } from "node:child_process";
import readline from "node:readline";
import { performance } from "node:perf_hooks";
import {
	AuthStorage,
	ModelRegistry,
	SessionManager,
	createAgentSession,
} from "@mariozechner/pi-coding-agent";
const root = "/workspace/agent-hud-study/experiment",
	agentDir = root + "/home/pi";
let active = 0,
	peak = 0,
	requests = 0;
const url = process.env.MOCK_URL + "/v1";
fs.mkdirSync(agentDir, { recursive: true });
fs.writeFileSync(
	agentDir + "/models.json",
	JSON.stringify({
		providers: {
			"local-simulation": {
				baseUrl: url,
				api: "openai-completions",
				apiKey: "local-placeholder",
				models: [{ id: "mock" }],
			},
		},
	}),
);
const auth = AuthStorage.create(agentDir + "/isolated-auth.json");
const registry = ModelRegistry.create(auth, agentDir + "/models.json");
const model = registry.find("local-simulation", "mock");
if (!model) throw Error("model missing");
function memory(pids) {
	let all = new Set(pids),
		changed = true;
	while (changed) {
		changed = false;
		for (const f of fs.readdirSync("/proc"))
			if (/^\d+$/.test(f)) {
				try {
					let v = fs
						.readFileSync(`/proc/${f}/stat`, "utf8")
						.split(") ")[1]
						.split(" ");
					if (all.has(+v[1]) && !all.has(+f)) {
						all.add(+f);
						changed = true;
					}
				} catch {}
			}
	}
	let o = { pss: 0, uss: 0, rss: 0, count: 0 };
	for (const pid of all)
		try {
			let s = fs.readFileSync(`/proc/${pid}/smaps_rollup`, "utf8");
			let get = (k) =>
				+(s.match(new RegExp("^" + k + ":\\s+(\\d+)", "m"))?.[1] || 0);
			o.pss += get("Pss");
			o.rss += get("Rss");
			o.uss +=
				get("Private_Clean") + get("Private_Dirty") + get("Private_Hugetlb");
			o.count++;
		} catch {}
	return o;
}
function stats(a) {
	let b = [...a].sort((x, y) => x - y);
	return {
		n: b.length,
		p50_ms: Math.round(b[Math.ceil(b.length * 0.5) - 1]),
		p95_ms: Math.round(b[Math.ceil(b.length * 0.95) - 1]),
	};
}
async function run(name, make) {
	let workers = await make();
	let pids = name === "sdk" ? [process.pid] : workers.map((w) => w.pid);
	if (name === "rpc") await new Promise((r) => setTimeout(r, 3000));
	console.log(JSON.stringify({ phase: "ready", name, pids }));
	await new Promise((r) => setTimeout(r, 3000));
	let idle = memory(pids),
		max = idle;
	let timer = setInterval(() => {
		let x = memory(pids);
		if (x.pss > max.pss) max = x;
	}, 100);
	let lat = [],
		bad = [],
		first = [];
	let t0 = performance.now();
	for (let round = 0; round < 34; round++) {
		await Promise.all(
			workers.map(async (w, i) => {
				let nonce = `nonce-${name}-${round}-${i}`,
					start = performance.now();
				try {
					let answer = await w.prompt(nonce);
					let ms = performance.now() - start;
					lat.push(ms);
					if (round === 0) first.push(ms);
					if (answer !== nonce) bad.push({ nonce, answer });
				} catch (e) {
					bad.push({ nonce, error: String(e) });
				}
			}),
		);
	}
	let duration = (performance.now() - t0) / 1000;
	clearInterval(timer);
	console.log(JSON.stringify({ phase: "done", name }));
	await new Promise((r) => setTimeout(r, 62000));
	let residual = memory(pids);
	console.log(
		JSON.stringify({
			name,
			idle,
			max,
			residual,
			first: stats(first),
			all: stats(lat),
			warm: stats(lat.slice(3)),
			bad: bad.slice(0, 3),
			bad_count: bad.length,
			peak_server: peak,
			requests,
			duration_s: duration,
		}),
	);
	for (let w of workers) await w.close();
}
if (process.env.MODE === "sdk")
	await run("sdk", async () =>
		Promise.all(
			Array.from({ length: 3 }, async () => {
				let { session } = await createAgentSession({
					model,
					authStorage: auth,
					modelRegistry: registry,
					sessionManager: SessionManager.inMemory(),
					tools: [],
					cwd: root,
					agentDir,
				});
				return {
					prompt: async (n) => {
						await session.prompt(n);
						let m = session.messages
							.filter((x) => x.role === "assistant")
							.at(-1);
						return m?.content
							?.filter((x) => x.type === "text")
							.map((x) => x.text)
							.join("");
					},
					close: async () => session.dispose(),
				};
			}),
		),
	);
peak = 0;
requests = 0;
if (process.env.MODE === "rpc")
	await run("rpc", async () =>
		Promise.all(
			Array.from({ length: 3 }, async () => {
				let proc = spawn(
					root + "/node_modules/.bin/pi",
					[
						"--mode",
						"rpc",
						"--no-session",
						"--provider",
						"local-simulation",
						"--model",
						"mock",
						"--no-tools",
						"--no-extensions",
						"--no-skills",
						"--no-prompt-templates",
						"--no-context-files",
					],
					{
						cwd: root,
						env: {
							PATH: "/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin:/usr/bin:/bin",
							HOME: root + "/home",
							PI_CODING_AGENT_DIR: agentDir,
							PI_OFFLINE: "1",
						},
						stdio: ["pipe", "pipe", "pipe"],
					},
				);
				let wait = null,
					output = "";
				readline.createInterface({ input: proc.stdout }).on("line", (line) => {
					let e;
					try {
						e = JSON.parse(line);
					} catch {
						return;
					}
					if (e.type === "message_end" && e.message?.role === "assistant")
						output = e.message.content
							.filter((x) => x.type === "text")
							.map((x) => x.text)
							.join("");
					if (e.type === "agent_end" && wait) {
						let done = wait;
						wait = null;
						done(output);
					}
				});
				proc.stderr.resume();
				return {
					pid: proc.pid,
					prompt: (n) =>
						new Promise((resolve, reject) => {
							output = "";
							wait = resolve;
							proc.stdin.write(
								JSON.stringify({ type: "prompt", message: n }) + "\n",
							);
							setTimeout(() => {
								if (wait === resolve) {
									wait = null;
									reject(Error("timeout"));
								}
							}, 10000).unref();
						}),
					close: async () => {
						proc.stdin.end();
						await new Promise((r) => proc.once("exit", r));
					},
				};
			}),
		),
	);
```

### isodsh.py

```python
import os,subprocess,re,time,json,threading,urllib.request,urllib.error,uuid,http.server,socketserver
root='/workspace/agent-hud-study/experiment'
import concurrent.futures
active=0; peak=0; requests=0; lock=threading.Lock()
env={'PATH':'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin:/usr/bin:/bin','HOME':root+'/home','DSH_HOME':root+'/home/dsh','DEEPSEEK_BASE_URL':os.environ['MOCK_URL'],'DEEPSEEK_API_KEY':'local-placeholder','NO_COLOR':'1'}
p=subprocess.Popen([root+'/node_modules/.bin/dsh','web','--host','127.0.0.1','--port','0','--no-open'],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,start_new_session=True)
try:
 line=''; deadline=time.time()+20
 while time.time()<deadline:
  line=p.stdout.readline()
  if not line:break
  m=re.search(r'(http://127\.0\.0\.1:\d+).*?token=([A-Za-z0-9._~-]+)',line)
  if m:break
 if not m: print('START_FAIL',line[:200]);raise SystemExit(1)
 base,token=m.groups(); opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor());
 try: opener.open(base+'/connect?token='+token+'&interactions=none')
 except urllib.error.HTTPError as e:
  if e.code!=404: raise
 def call(method,args):
  req=urllib.request.Request(base+'/api/'+method,data=json.dumps({'type':'client-request','rpcId':str(uuid.uuid4()),'method':method,'payload':{'args':args}}).encode(),headers={'Content-Type':'application/json'});return json.load(opener.open(req,timeout=15))
 def mem():
  try:
   lines=open(f"/proc/{p.pid}/smaps_rollup").read(); get=lambda k:int(re.search(r"^"+k+r":\s+(\d+)",lines,re.M).group(1));return {"pss":get("Pss"),"uss":get("Private_Clean")+get("Private_Dirty")+get("Private_Hugetlb"),"rss":get("Rss")}
  except Exception:return {}
 sessions=[call('session/create',{'request':{'cwd':root}})['result']['value']['sessionId'] for _ in range(3)]
 print(json.dumps({'phase':'ready','name':'dsh','pids':[p.pid]}),flush=True);time.sleep(3);idle=mem(); samples=[];stop=threading.Event()
 def sampler():
  while not stop.wait(.1):samples.append(mem())
 threading.Thread(target=sampler,daemon=True).start();lat=[];bad=[];t0=time.monotonic()
 def one(round,i):
  sid=sessions[i];nonce=f'nonce-dsh-{round}-{i}'; start=time.monotonic(); r=call('session/prompt',{'request':{'sessionId':sid,'requestId':str(uuid.uuid4()),'mode':'queue','content':[{'type':'text','text':nonce}]}})
  if not r['result']['ok']:return (None,nonce,'rejected')
  deadline=time.monotonic()+15
  while time.monotonic()<deadline:
   e=call('session/events',{'request':{'address':{'kind':'session','sessionId':sid},'maxMessages':5}})
   records=e['result']['value']['records']; answers=[x['event']['data']['message'] for x in records if x['event']['type']=='assistant/message'];texts=[''.join(c.get('text','') for c in a.get('content',[]) if c.get('type')=='text') for a in answers]
   if nonce in texts:return ((time.monotonic()-start)*1000,nonce,None)
   time.sleep(.05)
  return (None,nonce,'timeout or wrong answer')
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
  for rnd in range(34):
   for ms,nonce,err in pool.map(lambda i:one(rnd,i),range(3)):
    if err:bad.append((nonce,err))
    else:lat.append(ms)
 stop.set();print(json.dumps({'phase':'done','name':'dsh'}),flush=True);time.sleep(62);residual=mem(); samples=[x for x in samples if x];mx=max(samples,key=lambda x:x['pss']) if samples else idle
 def stats(vals):
  vals=sorted(vals); return {'n':len(vals),'p50_ms':round(vals[__import__('math').ceil(len(vals)*.5)-1]),'p95_ms':round(vals[__import__('math').ceil(len(vals)*.95)-1])} if vals else None
 print('RESULT',json.dumps({'session_count':len(sessions),'idle':idle,'max':mx,'residual':residual,'first':stats(lat[:3]),'warm':stats(lat[3:]),'all':stats(lat),'bad_count':len(bad),'bad':bad[:3],'peak_server':peak,'requests_including_title':requests,'duration_s':round(time.monotonic()-t0,2)}))

finally:
 import signal
 os.killpg(p.pid,signal.SIGTERM)
 try:p.wait(timeout=5)
 except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()


```

### unified-measure.py

```python
import os,sys,time,json,subprocess,threading,queue,urllib.request,signal
from pathlib import Path
R=Path('/workspace/agent-hud-study/experiment'); node='/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin'; baseenv={'PATH':node+':/usr/bin:/bin','HOME':str(R/'home'),'PI_CODING_AGENT_DIR':str(R/'home/pi'),'PI_OFFLINE':'1'}
mock=subprocess.Popen([sys.executable,str(R/'isolated-model.py')],stdout=subprocess.PIPE,text=True,env=baseenv,start_new_session=True); port=int(mock.stdout.readline());url=f'http://127.0.0.1:{port}'
def sample(roots):
 parents={}; stats={}
 for e in Path('/proc').iterdir():
  if not e.name.isdigit():continue
  try:
   x=(e/'stat').read_text().split(') ')[1].split();parents[int(e.name)]=int(x[1]);stats[int(e.name)]=int(x[11])+int(x[12])
  except (OSError,IndexError,ValueError):pass
 group=set(roots)
 while True:
  new=group|{k for k,v in parents.items() if v in group}
  if new==group:break
  group=new
 r={'pss':0,'uss':0,'rss':0,'ticks':0,'pids':[]}
 for pid in group:
  try:
   s=(Path('/proc')/str(pid)/'smaps_rollup').read_text();v={l.split(':')[0]:int(l.split()[1]) for l in s.splitlines() if ':' in l and len(l.split())>1 and l.split()[1].isdigit()};r['pss']+=v.get('Pss',0);r['rss']+=v.get('Rss',0);r['uss']+=sum(v.get(k,0) for k in ('Private_Clean','Private_Dirty','Private_Hugetlb'));r['ticks']+=stats.get(pid,0);r['pids'].append(pid)
  except (OSError,ValueError,IndexError):pass
 return r
def run(name):
 env=baseenv|{'MOCK_URL':url,'MODE':name};cmd=[sys.executable,str(R/'isodsh.py')] if name=='dsh' else [node+'/node',str(R/'isopi.mjs')];p=subprocess.Popen(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,cwd=R,env=env,start_new_session=True);q=queue.Queue()
 def read():
  for line in p.stdout:q.put((time.monotonic(),line.strip()))
 threading.Thread(target=read,daemon=True).start(); ready=None;done=None;roots=[]; samples=[];events=[];t0=time.monotonic();deadline=t0+110
 try:
  while time.monotonic()<deadline:
   try:
    when,line=q.get(timeout=.2)
    try:obj=json.loads(line.removeprefix('RESULT '))
    except:events.append(line[:300]);continue
    if obj.get('phase')=='ready':ready=when;roots=obj['pids'];events.append({'ready_after_s':round(when-t0,3),'roots':roots})
    elif obj.get('phase')=='done':done=when;events.append({'done_after_s':round(when-t0,3)})
    else:events.append(obj)
   except queue.Empty:pass
   if ready and roots:
    now=time.monotonic()
    if not samples or now-samples[-1][0]>=.8:samples.append((now,sample(roots)))
   if p.poll() is not None and q.empty():break
  if p.poll() is None:raise TimeoutError('worker did not finish')
  stderr=p.stderr.read();events.append({'exit':p.returncode,'stderr':stderr[-500:]})
  if not ready or not done:print(json.dumps({'name':name,'events':events,'missing_phase':True}),flush=True);return
  def nearest(t):return min(samples,key=lambda x:abs(x[0]-t))[1] if samples else None
  busy=[v for t,v in samples if ready+3<=t<=done]; peak=max(busy,key=lambda x:x['pss']) if busy else None
  integral=sum((samples[i+1][0]-samples[i][0])*(samples[i][1]['pss']+samples[i+1][1]['pss'])/2/1024 for i in range(len(samples)-1));before=nearest(ready+2);atdone=nearest(done);hz=os.sysconf('SC_CLK_TCK');cpu=(atdone['ticks']-before['ticks'])/hz if before and atdone else None
  print(json.dumps({'name':name,'events':events,'ready_idle':before,'busy_peak':peak,'stop_1s':nearest(done+1),'stop_30s':nearest(done+30),'stop_60s':nearest(done+60),'integral_pss_mib_seconds':round(integral,1),'cpu_busy_seconds':cpu,'busy_wall_s':round(done-(ready+3),2),'sample_count':len(samples)}),flush=True)
 finally:
  if p.poll() is None:os.killpg(p.pid,signal.SIGTERM);p.wait()
try:
 for name in ('sdk','rpc','dsh'):run(name)
 print('mock_stats',urllib.request.urlopen(url+'/stats').read().decode(),flush=True)
finally:os.killpg(mock.pid,signal.SIGTERM);mock.wait()

```

### hud-relay.py

```python
import os,subprocess,time,signal,json,select
from pathlib import Path
root='/workspace/agent-hud-study/experiment';env={'PATH':'/usr/bin:/bin','HOME':root+'/home/hud-test','XDG_CONFIG_HOME':root+'/home/hud-test/config','XDG_DATA_HOME':root+'/home/hud-test/data','XDG_CACHE_HOME':root+'/home/hud-test/cache','LD_LIBRARY_PATH':root+'/hud-libs/usr/lib/x86_64-linux-gnu','DISPLAY':':97','WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS':'1'}
def tree(pid):
 parents={}
 for p in Path('/proc').iterdir():
  if p.name.isdigit():
   try:parents[int(p.name)]=int((p/'stat').read_text().split(') ')[1].split()[1])
   except:pass
 a={pid}
 while True:
  b=a|{k for k,v in parents.items() if v in a}
  if b==a:return a
  a=b
def sample(pid):
 out={'pss':0,'uss':0,'rss':0,'processes':[]}
 for n in tree(pid):
  try:
   p=Path('/proc')/str(n); lines=(p/'smaps_rollup').read_text();v={l.split(':')[0]:int(l.split()[1]) for l in lines.splitlines() if ':' in l and len(l.split())>1 and l.split()[1].isdigit()};out['pss']+=v.get('Pss',0);out['uss']+=sum(v.get(k,0) for k in ('Private_Clean','Private_Dirty','Private_Hugetlb'));out['rss']+=v.get('Rss',0);out['processes'].append({'pid':n,'comm':(p/'comm').read_text().strip()})
  except:pass
 return out
x=subprocess.Popen([root+'/hud-libs/usr/bin/Xvfb',':97','-screen','0','1024x768x24','-nolisten','tcp'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True);time.sleep(2);p=None;m=None
try:
 p=subprocess.Popen([root+'/hud/usr/bin/Agent HUD'],env=env,cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True);time.sleep(8);print('HUD_ALIVE',p.poll() is None,'SAMPLE',json.dumps(sample(p.pid)),flush=True)
 m=subprocess.Popen([root+'/hud/usr/bin/Agent HUD','--mcp'],env=env,cwd=root,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,start_new_session=True)
 m.stdin.write(json.dumps({'jsonrpc':'2.0','id':1,'method':'initialize','params':{'protocolVersion':'2025-03-26','capabilities':{},'clientInfo':{'name':'local-probe','version':'1'}}})+'\n');m.stdin.flush()
 readable,_,_=select.select([m.stdout],[],[],8)
 if readable:
  line=m.stdout.readline();obj=json.loads(line);print('MCP_INITIALIZE',json.dumps({'response_id':obj.get('id'),'result':obj.get('result',{}).get('serverInfo'),'error':obj.get('error')}),flush=True)
  m.stdin.write(json.dumps({'jsonrpc':'2.0','method':'notifications/initialized'})+'\n'+json.dumps({'jsonrpc':'2.0','id':2,'method':'tools/list','params':{}})+'\n');m.stdin.flush();ready,_,_=select.select([m.stdout],[],[],8)
  if ready:
   obj=json.loads(m.stdout.readline());print('MCP_TOOLS',json.dumps({'id':obj.get('id'),'tools':[v['name'] for v in obj.get('result',{}).get('tools',[])],'error':obj.get('error')}),flush=True)
 else:print('MCP_NO_RESPONSE',m.poll(),flush=True)
 m.stdin.write(json.dumps({'jsonrpc':'2.0','id':3,'method':'tools/call','params':{'name':'hud_capabilities','arguments':{}}})+'\n');m.stdin.flush();ready,_,_=select.select([m.stdout],[],[],8)
 if ready:
  o=json.loads(m.stdout.readline());print('MCP_CALL',json.dumps({'id':o.get('id'),'isError':o.get('result',{}).get('isError'),'error':o.get('error'),'contentTypes':[x.get('type') for x in o.get('result',{}).get('content',[])]}),flush=True)
 print('HUD_WITH_RELAY',json.dumps(sample(p.pid)),'RELAY',json.dumps(sample(m.pid)),flush=True)
finally:
 for a in [m,p,x]:
  if a and a.poll() is None:
   try:os.killpg(a.pid,signal.SIGTERM);a.wait(timeout=5)
   except:os.killpg(a.pid,signal.SIGKILL);a.wait()

```
