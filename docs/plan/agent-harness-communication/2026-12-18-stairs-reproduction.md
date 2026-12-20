# 本轮模拟探针复现

Agent：Codex Cloud `gpt-6.1-terra`；2026-12-18。方法、结果和边界见 [实验报告](./2026-12-18-headless-stairs.md)。这些是临时测试代码，替换工作区绝对路径后在隔离 HOME 运行；只能连接 loopback 模拟服务。不要使用真实凭据。`stairs-controller.py` 复用旧控制器，输出中 `stop_30s` 和 `stop_60s` 实际都取 1 秒附近的样本，不能把它们当作长期采样。SDK 的 warm 分位切片固定跳过前三条，在 1/6/12 会话档不等于严格去除首轮；正文只使用全样本分位。

阶梯复现先准备官方 npm 包，再运行 `python3 stairs-controller.py`；`isopi.mjs`、`isodsh.py` 的早期来源和 200 ms 模拟服务在 [统一采样](./2026-12-18-unified-measurement.md)。控制器在本次运行时改名引用为 `stairs-pi.mjs` 和 `stairs-dsh.py`，如下所列。启动过程的 mock 输出聚合不按档重置；`peak_main` 是整个运行的峰值。

## stairs-pi.mjs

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
	for (let round = 0; round < 5; round++) {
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
	await new Promise((r) => setTimeout(r, 1500));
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
			Array.from({ length: Number(process.env.COUNT) }, async () => {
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
			Array.from({ length: Number(process.env.COUNT) }, async () => {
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

## stairs-dsh.py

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
 sessions=[call('session/create',{'request':{'cwd':root}})['result']['value']['sessionId'] for _ in range(int(os.environ['COUNT']))]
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
 with concurrent.futures.ThreadPoolExecutor(max_workers=int(os.environ['COUNT'])) as pool:
  for rnd in range(5):
   for ms,nonce,err in pool.map(lambda i:one(rnd,i),range(int(os.environ['COUNT']))):
    if err:bad.append((nonce,err))
    else:lat.append(ms)
 stop.set();print(json.dumps({'phase':'done','name':'dsh'}),flush=True);time.sleep(1.5);residual=mem(); samples=[x for x in samples if x];mx=max(samples,key=lambda x:x['pss']) if samples else idle
 def stats(vals):
  vals=sorted(vals); return {'n':len(vals),'p50_ms':round(vals[__import__('math').ceil(len(vals)*.5)-1]),'p95_ms':round(vals[__import__('math').ceil(len(vals)*.95)-1])} if vals else None
 print('RESULT',json.dumps({'session_count':len(sessions),'idle':idle,'max':mx,'residual':residual,'first':stats(lat[:int(os.environ['COUNT'])]),'warm':stats(lat[int(os.environ['COUNT']):]),'all':stats(lat),'bad_count':len(bad),'bad':bad[:3],'peak_server':peak,'requests_including_title':requests,'duration_s':round(time.monotonic()-t0,2)}))

finally:
 import signal
 os.killpg(p.pid,signal.SIGTERM)
 try:p.wait(timeout=5)
 except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()


```

## stairs-controller.py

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
def run(name,count):
 env=baseenv|{'MOCK_URL':url,'MODE':name,'COUNT':str(count)};cmd=[sys.executable,str(R/'stairs-dsh.py')] if name=='dsh' else [node+'/node',str(R/'stairs-pi.mjs')];p=subprocess.Popen(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,cwd=R,env=env,start_new_session=True);q=queue.Queue()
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
  print(json.dumps({'name':name,'events':events,'ready_idle':before,'busy_peak':peak,'stop_1s':nearest(done+1),'stop_30s':nearest(done+1),'stop_60s':nearest(done+1),'integral_pss_mib_seconds':round(integral,1),'cpu_busy_seconds':cpu,'busy_wall_s':round(done-(ready+3),2),'sample_count':len(samples)}),flush=True)
 finally:
  if p.poll() is None:os.killpg(p.pid,signal.SIGTERM);p.wait()
try:
 for name in ('sdk','dsh'):
  for count in (1,3,6,12):
   for repetition in range(2):
    print(json.dumps({'case':name,'count':count,'repetition':repetition+1}),flush=True);run(name,count)
 print('mock_stats',urllib.request.urlopen(url+'/stats').read().decode(),flush=True)
finally:os.killpg(mock.pid,signal.SIGTERM);mock.wait()

```

## dsh-control-test.py

```python
import os,subprocess,re,time,json,threading,urllib.request,urllib.error,uuid,http.server,socketserver
root='/workspace/agent-hud-study/experiment'
class H(http.server.BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):
  raw=self.rfile.read(int(self.headers.get('content-length','0'))); text=raw.decode(); m=re.findall(r'nonce-dsh-\d+-\d+',text); ans=m[-1] if m else 'MISSING';time.sleep(2)
  self.send_response(200);self.send_header('content-type','text/event-stream');self.end_headers()
  events=[('message_start',{'type':'message_start','message':{'id':'mock','type':'message','role':'assistant','model':'deepseek-v4-flash','content':[],'stop_reason':None,'stop_sequence':None,'usage':{'input_tokens':1,'output_tokens':1}}}),('content_block_start',{'type':'content_block_start','index':0,'content_block':{'type':'text','text':''}}),('content_block_delta',{'type':'content_block_delta','index':0,'delta':{'type':'text_delta','text':ans}}),('content_block_stop',{'type':'content_block_stop','index':0}),('message_delta',{'type':'message_delta','delta':{'stop_reason':'end_turn','stop_sequence':None},'usage':{'output_tokens':1}}),('message_stop',{'type':'message_stop'})]
  for event,data in events:self.wfile.write(('event: '+event+'\ndata: '+json.dumps(data)+'\n\n').encode())
class Server(socketserver.ThreadingMixIn,http.server.HTTPServer):daemon_threads=True
mock=Server(('127.0.0.1',0),H);threading.Thread(target=mock.serve_forever,daemon=True).start()
env={'PATH':'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin:/usr/bin:/bin','HOME':root+'/home','DSH_HOME':root+'/home/dsh','DEEPSEEK_BASE_URL':f'http://127.0.0.1:{mock.server_port}','DEEPSEEK_API_KEY':'local-placeholder','NO_COLOR':'1'}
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
 def value(m,a):
  v=call(m,a);return v['result']
 def prompt(sid,text,mode='queue'):
  return value('session/prompt',{'request':{'sessionId':sid,'requestId':str(uuid.uuid4()),'mode':mode,'content':[{'type':'text','text':text}]}})
 a=value('session/create',{'request':{'cwd':root}})['value']['sessionId'];b=value('session/create',{'request':{'cwd':root}})['value']['sessionId']
 print('START_A',prompt(a,'nonce-dsh-1-0'),flush=True);print('START_B',prompt(b,'nonce-dsh-1-1'),flush=True);time.sleep(.5)
 print('QUEUE_A',prompt(a,'nonce-dsh-2-0'),flush=True);print('STEER_A',prompt(a,'nonce-dsh-3-0','steer'),flush=True)
 state=value('session/state',{'request':{'sessionId':a}});print('STATE_A',json.dumps(state),flush=True)
 queue=state.get('value',{}).get('queue') or []
 if queue:
  item=next((x for x in queue if x.get('placement')=='queued'),None)
  if item:print('REMOVE_QUEUED',value('session/updateQueue',{'request':{'sessionId':a,'itemId':item['id'],'action':{'kind':'remove'}}}),flush=True)
 print('CANCEL_A',value('session/cancel',{'request':{'sessionId':a}}),flush=True);time.sleep(5)
 for name,sid in [('A',a),('B',b)]:
  st=value('session/state',{'request':{'sessionId':sid}});ev=value('session/events',{'request':{'address':{'kind':'session','sessionId':sid},'maxMessages':20}}); rec=ev.get('value',{}).get('records',[]);print(name+'_STATE',json.dumps(st),'EVENTS',json.dumps([{'type':x['event']['type'],'data':x['event']['data']} for x in rec if x['event']['type'] in ('turn/end','assistant/message')])[-2000:],flush=True)

finally:
 import signal
 os.killpg(p.pid,signal.SIGTERM)
 try:p.wait(timeout=5)
 except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
 mock.shutdown();mock.server_close()

```

## dsh-restart-test.py

```python
import os,subprocess,re,time,json,threading,urllib.request,urllib.error,uuid,http.server,socketserver
root='/workspace/agent-hud-study/experiment'
class H(http.server.BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):
  raw=self.rfile.read(int(self.headers.get('content-length','0'))); text=raw.decode(); m=re.findall(r'nonce-dsh-\d+-\d+',text); ans=m[-1] if m else 'MISSING';time.sleep(.2)
  self.send_response(200);self.send_header('content-type','text/event-stream');self.end_headers()
  events=[('message_start',{'type':'message_start','message':{'id':'mock','type':'message','role':'assistant','model':'deepseek-v4-flash','content':[],'stop_reason':None,'stop_sequence':None,'usage':{'input_tokens':1,'output_tokens':1}}}),('content_block_start',{'type':'content_block_start','index':0,'content_block':{'type':'text','text':''}}),('content_block_delta',{'type':'content_block_delta','index':0,'delta':{'type':'text_delta','text':ans}}),('content_block_stop',{'type':'content_block_stop','index':0}),('message_delta',{'type':'message_delta','delta':{'stop_reason':'end_turn','stop_sequence':None},'usage':{'output_tokens':1}}),('message_stop',{'type':'message_stop'})]
  for event,data in events:self.wfile.write(('event: '+event+'\ndata: '+json.dumps(data)+'\n\n').encode())
class Server(socketserver.ThreadingMixIn,http.server.HTTPServer):daemon_threads=True
mock=Server(('127.0.0.1',0),H);threading.Thread(target=mock.serve_forever,daemon=True).start()
env={'PATH':'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin:/usr/bin:/bin','HOME':root+'/home','DSH_HOME':root+'/home/dsh','DEEPSEEK_BASE_URL':f'http://127.0.0.1:{mock.server_port}','DEEPSEEK_API_KEY':'local-placeholder','NO_COLOR':'1'}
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
 sid=call('session/create',{'request':{'cwd':root}})['result']['value']['sessionId'];r=call('session/prompt',{'request':{'sessionId':sid,'requestId':str(uuid.uuid4()),'mode':'queue','content':[{'type':'text','text':'nonce-dsh-99-1'}]}});print('FIRST_ACCEPT',r['result'],flush=True);time.sleep(4)
 before=call('session/events',{'request':{'address':{'kind':'session','sessionId':sid}}});print('BEFORE_FOUND',any(x['event']['type']=='assistant/message' and 'nonce-dsh-99-1' in json.dumps(x['event']['data']) for x in before['result']['value']['records']),flush=True)
 import signal
 os.killpg(p.pid,signal.SIGTERM);p.wait(timeout=5)
 p=subprocess.Popen([root+'/node_modules/.bin/dsh','web','--host','127.0.0.1','--port','0','--no-open'],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,start_new_session=True);m=None
 for _ in range(150):
  line=p.stdout.readline()
  if not line:break
  m=re.search(r'(http://127\.0\.0\.1:\d+).*?token=([A-Za-z0-9._~-]+)',line)
  if m:break
 if not m:print('RESTART_FAILED');raise SystemExit(1)
 base,token=m.groups();opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor())
 try:opener.open(base+'/connect?token='+token+'&interactions=none')
 except urllib.error.HTTPError as e:
  if e.code!=404:raise
 ev=call('session/events',{'request':{'address':{'kind':'session','sessionId':sid}}});print('AFTER_RESTART_FOUND',any(x['event']['type']=='assistant/message' and 'nonce-dsh-99-1' in json.dumps(x['event']['data']) for x in ev['result']['value']['records']),flush=True)
 result=call('session/prompt',{'request':{'sessionId':sid,'requestId':str(uuid.uuid4()),'mode':'queue','content':[{'type':'text','text':'nonce-dsh-99-2'}]}});print('AFTER_RESTART_PROMPT',result['result'],flush=True);time.sleep(4)
 ev=call('session/events',{'request':{'address':{'kind':'session','sessionId':sid}}});print('AFTER_RESTART_REPLY',any(x['event']['type']=='assistant/message' and 'nonce-dsh-99-2' in json.dumps(x['event']['data']) for x in ev['result']['value']['records']),flush=True)

finally:
 import signal
 os.killpg(p.pid,signal.SIGTERM)
 try:p.wait(timeout=5)
 except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
 mock.shutdown();mock.server_close()

```

## ws-live.mjs

```javascript
import WebSocket from "ws";
const ws = new WebSocket(
	process.env.LOCAL_BASE.replace("http:", "ws:") + "/api/remote.mux",
	{
		headers: {
			Cookie: process.env.LOCAL_COOKIE,
			Origin: process.env.LOCAL_BASE,
		},
	},
);
let timer = setTimeout(() => {
	console.log("TIMEOUT");
	ws.terminate();
}, 12000);
ws.on("open", () =>
	ws.send(
		JSON.stringify({
			type: "open",
			streamId: "probe",
			endpoint: "session/follow",
			payload: {
				args: {
					request: {
						address: { kind: "session", sessionId: process.env.LOCAL_SID },
					},
				},
			},
		}),
	),
);
ws.on("message", (v) => {
	let e = JSON.parse(v),
		x = e.value;
	if (x?.type === "snapshot") console.log("SNAPSHOT");
	if (x?.type === "event") {
		let t = x.event?.type;
		if (["user/message", "assistant/message", "turn/end"].includes(t))
			console.log("EVENT " + t);
		if (t === "turn/end") {
			clearTimeout(timer);
			ws.close();
		}
	}
	if (e.type === "error") {
		console.log("ERROR " + JSON.stringify(e.error));
		clearTimeout(timer);
		ws.close();
	}
});
ws.on("error", (e) => {
	console.log("ERROR " + e.message);
	clearTimeout(timer);
});
```

## dsh-ws-final.py

```python
import os,subprocess,re,time,json,threading,urllib.request,urllib.error,uuid,http.server,socketserver
root='/workspace/agent-hud-study/experiment'
class H(http.server.BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):
  raw=self.rfile.read(int(self.headers.get('content-length','0'))); text=raw.decode(); m=re.findall(r'nonce-dsh-\d+-\d+',text); ans=m[-1] if m else 'MISSING';time.sleep(.2)
  self.send_response(200);self.send_header('content-type','text/event-stream');self.end_headers()
  events=[('message_start',{'type':'message_start','message':{'id':'mock','type':'message','role':'assistant','model':'deepseek-v4-flash','content':[],'stop_reason':None,'stop_sequence':None,'usage':{'input_tokens':1,'output_tokens':1}}}),('content_block_start',{'type':'content_block_start','index':0,'content_block':{'type':'text','text':''}}),('content_block_delta',{'type':'content_block_delta','index':0,'delta':{'type':'text_delta','text':ans}}),('content_block_stop',{'type':'content_block_stop','index':0}),('message_delta',{'type':'message_delta','delta':{'stop_reason':'end_turn','stop_sequence':None},'usage':{'output_tokens':1}}),('message_stop',{'type':'message_stop'})]
  for event,data in events:self.wfile.write(('event: '+event+'\ndata: '+json.dumps(data)+'\n\n').encode())
class Server(socketserver.ThreadingMixIn,http.server.HTTPServer):daemon_threads=True
mock=Server(('127.0.0.1',0),H);threading.Thread(target=mock.serve_forever,daemon=True).start()
env={'PATH':'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin:/usr/bin:/bin','HOME':root+'/home','DSH_HOME':root+'/home/dsh','DEEPSEEK_BASE_URL':f'http://127.0.0.1:{mock.server_port}','DEEPSEEK_API_KEY':'local-placeholder','NO_COLOR':'1'}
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
 s=call('session/create',{'request':{'cwd':root}});print('CREATE',json.dumps(s)[:800]);sid=s['result']['value']['sessionId'];jar=next(h.cookiejar for h in opener.handlers if hasattr(h,'cookiejar'));wenv={'PATH':env['PATH'],'LOCAL_BASE':base,'LOCAL_COOKIE':'; '.join(c.name+'='+c.value for c in jar),'LOCAL_SID':sid};ws=subprocess.Popen(['node',root+'/ws-live.mjs'],env=wenv,stdout=subprocess.PIPE,text=True);print('WS_FIRST',ws.stdout.readline().strip(),flush=True);r=call('session/prompt',{'request':{'sessionId':sid,'requestId':str(uuid.uuid4()),'mode':'queue','content':[{'type':'text','text':'nonce-dsh-0-0'}]}});print('PROMPT',json.dumps(r)[:800]);print('WS_LIVE',ws.communicate(timeout=15)[0].strip(),flush=True)
finally:
 import signal
 os.killpg(p.pid,signal.SIGTERM)
 try:p.wait(timeout=5)
 except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
 mock.shutdown();mock.server_close()

```

## headless-probe.py

```python
import os,json,time,subprocess,select,signal
from pathlib import Path
R=Path('/workspace/agent-hud-study/experiment');H=R/'headless-clean';H.mkdir(exist_ok=True);env={'HOME':str(H),'XDG_DATA_HOME':str(H/'data'),'XDG_CONFIG_HOME':str(H/'config'),'XDG_CACHE_HOME':str(H/'cache'),'PATH':'/usr/bin:/bin','AGENTHUD_ENGINE':str(R/'hud/usr/lib/Agent HUD/agent-hud-engine')}
p=subprocess.Popen([str(R/'hud/usr/lib/Agent HUD/agent-hud-mcp')],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=env,cwd=H,start_new_session=True)
def req(i,method,params):
 p.stdin.write(json.dumps({'jsonrpc':'2.0','id':i,'method':method,'params':params})+'\n');p.stdin.flush();end=time.monotonic()+8
 while time.monotonic()<end:
  r,_,_=select.select([p.stdout],[],[],max(end-time.monotonic(),0))
  if not r:return {'timeout':True}
  line=p.stdout.readline()
  if not line:return {'exit':p.poll()}
  try:o=json.loads(line)
  except:continue
  if o.get('id')==i:return o
 return {'timeout':True}
try:
 print('init',json.dumps(req(1,'initialize',{'protocolVersion':'2025-03-26','capabilities':{},'clientInfo':{'name':'isolated-headless-probe','version':'1'}})),flush=True);p.stdin.write(json.dumps({'jsonrpc':'2.0','method':'notifications/initialized'})+'\n');p.stdin.flush()
 print('tools',json.dumps(req(2,'tools/list',{})),flush=True)
 for i,(name,args) in enumerate([('hud_capabilities',{}),('list_sessions',{}),('send_message',{'to':'deepseek:session-synthetic','text':'synthetic'}),('send_message',{'reply_to':'m-synthetic','text':'synthetic-reply'})],3):print(name,json.dumps(req(i,'tools/call',{'name':name,'arguments':args})),flush=True)
 print('root_pid',p.pid,'sockets',[str(x.relative_to(H)) for x in H.rglob('*') if x.is_socket()],flush=True)
 print('children',subprocess.run(['ps','-o','pid,ppid,comm,args','--ppid',str(p.pid)],capture_output=True,text=True).stdout,flush=True)
finally:
 if p.poll() is None:os.killpg(p.pid,signal.SIGTERM);p.wait(timeout=5)
 print('stderr',p.stderr.read()[-1200:],flush=True)

```

## engine-probe.py

```python
import os,subprocess,json,time,select,signal
from pathlib import Path
R=Path('/workspace/agent-hud-study/experiment');H=R/'engine-only';H.mkdir(exist_ok=True);env={'HOME':str(H),'XDG_DATA_HOME':str(H/'data'),'XDG_CONFIG_HOME':str(H/'config'),'PATH':'/usr/bin:/bin'};p=subprocess.Popen([str(R/'hud/usr/lib/Agent HUD/agent-hud-engine')],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=env,cwd=H,start_new_session=True)
try:
 for i,name in enumerate(['snapshot','host_tools','list_sessions','send_message'],1):
  p.stdin.write(json.dumps({'id':i,'method':name,'params':{}})+'\n');p.stdin.flush();r,_,_=select.select([p.stdout],[],[],8)
  if not r:print(name,'timeout');break
  o=json.loads(p.stdout.readline());print(name,'ok' if 'result' in o else json.dumps(o.get('error')),flush=True)
 time.sleep(3);s=Path('/proc')/str(p.pid)/'smaps_rollup';print('pid',p.pid,'memory',*[line.strip() for line in s.read_text().splitlines() if line.startswith(('Rss:','Pss:','Private_Clean:','Private_Dirty:','Private_Hugetlb:'))],flush=True);print('sockets',[str(x.relative_to(H)) for x in H.rglob('*') if x.is_socket()],flush=True)
finally:
 p.stdin.close()
 try:p.wait(timeout=5)
 except:os.killpg(p.pid,signal.SIGTERM);p.wait()

```
