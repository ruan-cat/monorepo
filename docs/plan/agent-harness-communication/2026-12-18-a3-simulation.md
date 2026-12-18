# A3 本地模拟并发对照

Agent：Codex Cloud `gpt-6.1-terra`；2026-12-18。**实测范围**：Linux 6.18.64、Node 24.22.3，`@deepseek-ai/dsh` 0.3.0-rc.4、`@mariozechner/pi-coding-agent` 0.73.1；无外部模型认证。固定上游源码与 npm 包版本的对应关系未确认，源码背景见 [DSH](./2026-12-18-dsh.md) 和 [Pi](./2026-12-18-pi.md)。模型服务绑定 `127.0.0.1`，用固定 200 毫秒延迟、唯一 nonce 和确定性回复，凭据为本地占位值。真实进程与 API，模拟模型；与真实推理、网络、Windows 和 HUD 无法等同。

三组各 34 轮，每轮同时发给三个持久会话，合计每组 102 项。DSH 单 web 服务创建三个独立 session，以 HTTP RPC 投递，每个 session 通过 HTTP `session/events` 确认自己的 `assistant/message` 包含对应 nonce。Pi SDK 同一个 Node 进程创建三个独立 `AgentSession`；Pi RPC 启动三个持久进程，通过 stdout 的 `message_end` 和 `agent_end` 取结果。错误和超时计入失败；nonce 只在对应会话回信中查验。本次各组 102/102 正确、零检测到错投，不能证明所有故障情形都不会丢重。模拟器观察到 SDK 与 RPC 同时有 3 个请求；DSH 峰值 6 个，包含首轮三个标题生成请求，不能把 6 全算成业务任务。实际三会话独立接收并完成，时间批次及服务端峰值支持并发，但没有分别记录 DSH 三个业务请求的重叠区间，仍应补测排除标题请求的峰值。

| 组别                        | 首轮 p50/p95 ms（n=3） | 热轮 p50/p95 ms（n=99） | 总计 p50/p95 ms（n=102） |     模拟服务请求数 |  服务端峰值 |
| --------------------------- | ---------------------- | ----------------------- | ------------------------ | -----------------: | ----------: |
| DSH 一个服务，三 session    | 427 / 429              | 291 / 302               | 291 / 310                | 105（含 3 个标题） | 6（含标题） |
| Pi SDK 一个进程，三 session | 284 / 285              | 204 / 210               | 204 / 214                |                102 |           3 |
| Pi RPC 三进程               | 1252 / 1258            | 204 / 218               | 204 / 222                |                102 |           3 |

时延从客户端发 prompt 到在自己的会话读取答案，DSH 用 50 ms 轮询事件，Pi SDK 等待 `prompt` 完成，RPC 等待 `agent_end`，边界和客户端开销不同，不能直接归因于底座或当作同条件 HUD 边际收益。首轮包括 RPC 进程初始化，SDK 会话已创建但不含 Node 启动；不是相同冷启动边界。DSH 共 10.10 秒，SDK 共 7.08 秒，RPC 共 8.07 秒，均含 34 轮串行批次。

采样约每 100 ms 读取 `/proc/*/smaps_rollup`，KiB 转 MiB；PSS 按共享页分摊，USS 近似私有驻留。数值是单次短测，不是稳定容量或 Windows 内存。DSH 只采服务根 PID，未验证其全部短命子进程；Pi RPC 递归进程树，SDK 测量进程同时托管本地模拟服务器，模拟服务器内存包含在 SDK 数据中。各组采样范围不完全一致，不能简单相减为收益。RPC 的所谓空闲采样发生在进程就绪前，不能用作稳态基线。停工残留是在进程仍存活时末次采样，非退出回收量；程序结束后等待自有进程退出，未测系统级回收差额。本轮没有采集 CPU 秒/分钟、内存时间积分、磁盘 I/O 或 8 小时序列。

| 组别                      | 空闲 PSS / USS / RSS MiB | 并发期最大 PSS 对应 PSS / USS / RSS MiB | 停工后 PSS / USS / RSS MiB |
| ------------------------- | ------------------------ | --------------------------------------- | -------------------------- |
| DSH 根 PID                | 310.54 / 310.36 / 311.48 | 384.13 / 383.95 / 385.08                | 384.15 / 383.97 / 385.11   |
| Pi SDK + 模拟服务器同进程 | 127.47 / 127.34 / 128.31 | 156.12 / 155.99 / 156.96                | 156.12 / 155.99 / 156.96   |
| Pi RPC 三进程             | 未就绪，不采用           | 377.80 / 355.18 / 447.42                | 366.45 / 343.80 / 436.19   |

单独的 DSH WebSocket 探针向 `/api/remote.mux` 打开 `session/follow`，收到 `item` / `snapshot`；随后该探针的 HTTP 请求返回 `HTTP Error 401: Unauthorized`，因此不能声称 102 项实验经 WebSocket 收到回复。102 项以 HTTP 事件查询完成，WebSocket 跨会话推送和主线可见仍需单独实验。首个 DSH 登录探测跟随重定向时得到 `HTTP Error 404: Not Found`；保留 cookie 后调用成功。

HUD Linux 官方包依赖的 `libwebkit2gtk-4.1.so.0` 和 `libjavascriptcoregtk-4.1.so.0` 缺失，Xvfb 不存在。尝试 `apt-get download libwebkit2gtk-4.1-0 libjavascriptcoregtk-4.1-0 xvfb` 退出 100，报 `Unable to read /etc/apt/apt.conf.d/80-applied-apt-retries - open (13: Permission denied)` 和三个 `Unable to locate package`；没有修改系统。不能据此断言 Windows 不支持。此前另一次真实认证测试被自动审批拒绝且认证请求未发生，本轮未做任何外部认证。

候选设计仍是独立权限和关联 ID 的直接 DSH 单服务多会话，Pi SDK 多会话可作另一候选；必须再验证进程崩溃隔离、上下文隔离、真实模型、长时间排队和主线唤醒，再与实际 HUD 同条件对照。原 [Windows 验证方案](./2026-12-18-hud-cost.md) 要求 8 小时私有内存无持续上升，并测峰值、残留、CPU、I/O、p50/p95；本次短测未达该门槛。当前仍不建议默认切换。

## 复现：Pi SDK 与 RPC

以下脚本需隔离目录安装对应 npm 包，替换 `root` 与 Node PATH；它创建的模拟服务仅监听 loopback。SDK 主进程内包含服务端，RPC 子进程单独计数。脚本仅使用占位值；不要将真实凭据放入环境。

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
const server = http.createServer(async (req, res) => {
	let chunks = [];
	for await (const c of req) chunks.push(c);
	let body = JSON.parse(Buffer.concat(chunks));
	let user = body.messages.filter((x) => x.role === "user").at(-1);
	let text =
		typeof user.content === "string"
			? user.content
			: JSON.stringify(user.content);
	let match = text.match(/nonce-[a-z]+-\d+-\d+/);
	let answer = match?.[0] || "MISSING";
	active++;
	peak = Math.max(peak, active);
	requests++;
	await new Promise((r) => setTimeout(r, 200));
	active--;
	res.writeHead(200, { "Content-Type": "text/event-stream" });
	for (const data of [
		{
			id: "fake",
			object: "chat.completion.chunk",
			created: 1,
			model: "mock",
			choices: [
				{
					index: 0,
					delta: { role: "assistant", content: answer },
					finish_reason: null,
				},
			],
		},
		{
			id: "fake",
			object: "chat.completion.chunk",
			created: 1,
			model: "mock",
			choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
		},
	])
		res.write(`data: ${JSON.stringify(data)}\n\n`);
	res.end("data: [DONE]\n\n");
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/v1`;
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
					let m = session.messages.filter((x) => x.role === "assistant").at(-1);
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
server.close();
```

## 复现：DSH 单服务三会话

以下脚本创建 loopback 模拟器和隔离 DSH 服务，输出聚合结果并终止自有进程。DSH 启动地址中的一次性本地 token 仅在进程内使用，不输出或保存。

```python
import os,subprocess,re,time,json,threading,urllib.request,urllib.error,uuid,http.server,socketserver
root='/workspace/agent-hud-study/experiment'
import concurrent.futures
active=0; peak=0; requests=0; lock=threading.Lock()
class H(http.server.BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):
  global active,peak,requests
  raw=self.rfile.read(int(self.headers.get('content-length','0'))); text=raw.decode(); m=re.findall(r'nonce-dsh-\d+-\d+',text); ans=m[-1] if m else 'MISSING'
  with lock: active+=1; peak=max(peak,active); requests+=1
  time.sleep(.2)
  with lock: active-=1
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
 def mem():
  try:
   lines=open(f"/proc/{p.pid}/smaps_rollup").read(); get=lambda k:int(re.search(r"^"+k+r":\s+(\d+)",lines,re.M).group(1));return {"pss":get("Pss"),"uss":get("Private_Clean")+get("Private_Dirty")+get("Private_Hugetlb"),"rss":get("Rss")}
  except Exception:return {}
 sessions=[call('session/create',{'request':{'cwd':root}})['result']['value']['sessionId'] for _ in range(3)]
 idle=mem(); samples=[];stop=threading.Event()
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
 stop.set();residual=mem(); samples=[x for x in samples if x];mx=max(samples,key=lambda x:x['pss']) if samples else idle
 def stats(vals):
  vals=sorted(vals); return {'n':len(vals),'p50_ms':round(vals[__import__('math').ceil(len(vals)*.5)-1]),'p95_ms':round(vals[__import__('math').ceil(len(vals)*.95)-1])} if vals else None
 print('RESULT',json.dumps({'session_count':len(sessions),'idle':idle,'max':mx,'residual':residual,'first':stats(lat[:3]),'warm':stats(lat[3:]),'all':stats(lat),'bad_count':len(bad),'bad':bad[:3],'peak_server':peak,'requests_including_title':requests,'duration_s':round(time.monotonic()-t0,2)}))

finally:
 import signal
 os.killpg(p.pid,signal.SIGTERM)
 try:p.wait(timeout=5)
 except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
 mock.shutdown();mock.server_close()

```
