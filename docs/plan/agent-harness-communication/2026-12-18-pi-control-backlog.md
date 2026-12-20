# Pi 控制行为与模拟器监听队列对照

Agent：Codex Cloud `gpt-6.1-terra`；2026-12-18。Pi coding agent 0.73.1、Linux、Node 24.22.3；所有任务和密钥都是隔离目录的本机合成数据。模型服务分别以 200 ms 或 2 秒固定延迟回复，不是模型推理，不可外推 Windows、真实模型或长期并发能力。

## 12 会话：仅改变模拟器监听队列

每次在新 Python HTTPServer 进程中设置 `request_queue_size` 为原值 5 或 64，重置计数；一个 Node 进程创建 12 个 Pi SDK 内存会话，10 批每批同时请求，共 120 项，每组重复两次。客户端逐项比对自己会话的唯一 nonce；服务端每轮计数 120、无标题调用，响应错误和错投检查均为零。峰值是模拟服务实际同时处理的业务请求数。采样 `/proc/self/smaps_rollup`，100 ms 取样峰值，不含独立模拟器；没有在本次验证所有潜在子进程，PSS/USS 不等于 Windows 私有提交量。

| 监听队列 | 轮次 | p50 / p95 ms | 吞吐 项/秒 | 服务端并发峰值 | 空闲 PSS / USS MiB | 采样峰值 PSS / USS MiB | CPU 秒 |
| -------: | ---: | ------------ | ---------: | -------------: | ------------------ | ---------------------- | -----: |
|        5 |    1 | 220 / 1251   |       9.63 |              8 | 125.17 / 125.04    | 156.03 / 155.91        |   1.26 |
|        5 |    2 | 236 / 1265   |       9.69 |              8 | 125.65 / 125.53    | 157.46 / 157.34        |   0.95 |
|       64 |    1 | 218 / 288    |      52.86 |             12 | 125.91 / 125.79    | 158.62 / 158.49        |   0.50 |
|       64 |    2 | 219 / 296    |      52.44 |             12 | 129.48 / 129.36    | 161.30 / 161.17        |   0.57 |

停工后立即采样 PSS 分别为 156.03、157.46、158.62、161.30 MiB；未测长期残留。每轮 n=120、总 n=480，p95 分别在各轮计算，非合并统计。SDK 创建后、任务前采空闲，计时不含会话冷启；吞吐为 120 项除以十批总墙钟时间。该结果表明本实验中的监听队列大小会显著影响尾延迟和观测并发；与 [先前阶梯](./2026-12-18-headless-stairs.md) 同为短任务，不能把原 12 会话高 p95 解释为 Pi 扩展上限。系统调度、TCP 队列和采样开销仍影响数字，未做显著性推断。

## Pi 队列、取消、恢复和失败

- 两个独立 `SessionManager.inMemory()` 会话同时运行，2 秒本地模拟请求；A 忙时调用 `steer` 与 `followUp`，读取队列分别看到对应 nonce。独立的无取消实验中三条 user 消息依次出现，分别收到对应 assistant 回复，结束时 `pendingMessageCount=0`。这证明此测试中的消费顺序，不保证所有工具调用中的 steer 介入时点。
- 另一实验在 A 有上述两条待处理项时 `abort()`；A 返回 `stopReason: aborted`，B 完成并输出自己的 nonce。A 停止后两条仍可见；调用 `clearQueue()` 返回并清除它们。取消一个活动回合不自动证明队列已清空。各实验 n=1，不能覆盖全部竞态。
- 内存会话 `sessionFile=null`，不持久化；文件 `SessionManager.create` 会话在一个 Node 进程完成并退出后，由另一个 Node 进程用 `SessionManager.open` 恢复两条历史，再完成新 nonce 请求。验证的是正常退出后的历史恢复，不是崩溃中在途任务恢复。
- 模拟端返回 HTTP 400 时 `prompt()` Promise **resolved**，但 assistant 消息为 `stopReason: error`、`errorMessage: 400 synthetic failure`；宿主必须检查事件或结果，不能仅凭 Promise resolved 宣称成功。测试结束后调用 `dispose()`，自有进程退出；没有以此证明网络、凭据或磁盘失败处理完整。

对照 [DSH 控制实验](./2026-12-18-headless-stairs.md)：两者均提供会话级队列与取消，但这两次的 API 和观测边界不同，不能直接判定其中一种更安全。Pi 原生提供 `steer`、`followUp`、`clearQueue`、`abort` 和文件 SessionManager；宿主仍需关联任务与 Codex、决定何时清队、授权隔离、记录持久状态、处理错误与崩溃恢复。不要把最简示例当作生产 harness。

另一独立云会话报告：未携带凭据的喜鹊 `/v1/models` GET 返回 401，Cloud 未绑定 `MAGPIE_KEY`，此前转述授权被自动审批拦截；本轮未尝试外部认证或真实模型调用。以上为转述，不是本轮亲测。

## 复现脚本

在全新隔离目录安装 Pi 0.73.1 和 Node；以下脚本中的 `R` 和 Node PATH 按本机环境替换。`model.py` 只监听 loopback，`BACKLOG` 控制服务端队列，`DELAY` 控制响应时间；占位凭据不是有效密钥。执行 `backlog-driver.py` 测队列、`control-driver.py` 测取消/失败及跨进程恢复；`delivery.mjs` 需由本地模拟器以 `DELAY=2` 和 `MOCK_URL` 环境变量启动。脚本会覆盖隔离 `PI_CODING_AGENT_DIR/models.json`，不得指向用户目录。

### model.py

```python
import json,time,re,threading,http.server,socketserver,sys,os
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
  if 'nonce-sdk-77-0' in body:
   self.send_response(400);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(b'{"error":{"message":"synthetic failure"}}');return
  time.sleep(float(os.environ.get('DELAY','0.2')))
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
class Server(socketserver.ThreadingMixIn,http.server.HTTPServer):
 daemon_threads=True
 request_queue_size=int(os.environ["BACKLOG"])
srv=Server(('127.0.0.1',0),Handler);print(srv.server_port,flush=True);srv.serve_forever()

```

### backlog.mjs

```javascript
import fs from "node:fs";
import { performance } from "node:perf_hooks";
import {
	AuthStorage,
	ModelRegistry,
	SessionManager,
	createAgentSession,
} from "@mariozechner/pi-coding-agent";
const dir = process.env.PI_CODING_AGENT_DIR,
	url = process.env.MOCK_URL;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(
	dir + "/models.json",
	JSON.stringify({
		providers: {
			local: {
				baseUrl: url + "/v1",
				api: "openai-completions",
				apiKey: "placeholder",
				models: [{ id: "mock" }],
			},
		},
	}),
);
const auth = AuthStorage.create(dir + "/auth.json"),
	registry = ModelRegistry.create(auth, dir + "/models.json"),
	model = registry.find("local", "mock");
function memory() {
	let s = fs.readFileSync("/proc/self/smaps_rollup", "utf8");
	const n = (k) =>
		+(s.match(new RegExp("^" + k + ":\\s+(\\d+)", "m"))?.[1] || 0);
	return {
		pss: n("Pss"),
		uss: n("Private_Clean") + n("Private_Dirty") + n("Private_Hugetlb"),
		rss: n("Rss"),
	};
}
const sessions = await Promise.all(
	Array.from(
		{ length: 12 },
		async () =>
			(
				await createAgentSession({
					model,
					authStorage: auth,
					modelRegistry: registry,
					sessionManager: SessionManager.inMemory(),
					tools: [],
				})
			).session,
	),
);
const idle = memory(),
	cpu0 = process.cpuUsage(),
	lat = [],
	errors = [];
let peak = idle;
const timer = setInterval(() => {
	let x = memory();
	if (x.pss > peak.pss) peak = x;
}, 100);
const start = performance.now();
for (let round = 0; round < 10; round++) {
	await Promise.all(
		sessions.map(async (s, i) => {
			const nonce = `nonce-sdk-${round}-${i}`,
				t = performance.now();
			try {
				await s.prompt(nonce);
				let m = s.messages.filter((x) => x.role === "assistant").at(-1),
					answer = m?.content
						?.filter((x) => x.type === "text")
						.map((x) => x.text)
						.join("");
				lat.push(performance.now() - t);
				if (answer !== nonce) errors.push({ round, i, answer });
			} catch (e) {
				errors.push({ round, i, error: String(e) });
			}
		}),
	);
}
const duration = (performance.now() - start) / 1000;
clearInterval(timer);
const cpu = process.cpuUsage(cpu0),
	after = memory();
let sorted = lat.slice().sort((a, b) => a - b),
	q = (p) => Math.round(sorted[Math.ceil(p * sorted.length) - 1]);
const stats = await (await fetch(url + "/stats")).json();
console.log(
	JSON.stringify({
		count: lat.length,
		errors: errors.length,
		first_errors: errors.slice(0, 2),
		p50: q(0.5),
		p95: q(0.95),
		duration,
		throughput: lat.length / duration,
		cpu_s: (cpu.user + cpu.system) / 1e6,
		idle,
		peak,
		after,
		server: stats,
	}),
);
for (const s of sessions) s.dispose();
```

### backlog-driver.py

```python
import os,subprocess,signal,json
from pathlib import Path
R=Path('/workspace/agent-hud-study/experiment');T=R/'pi-final';node='/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin';base={'PATH':node+':/usr/bin:/bin','HOME':str(T/'home'),'PI_CODING_AGENT_DIR':str(T/'home/pi'),'PI_OFFLINE':'1'}
for size in (5,64):
 for rep in range(2):
  p=subprocess.Popen(['python3',str(T/'model.py')],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=base|{'BACKLOG':str(size)},start_new_session=True)
  try:
   port=int(p.stdout.readline());e=base|{'MOCK_URL':f'http://127.0.0.1:{port}'};run=subprocess.run(['node',str(T/'backlog.mjs')],cwd=R,env=e,capture_output=True,text=True,timeout=90);print(json.dumps({'backlog':size,'rep':rep+1,'exit':run.returncode,'result':json.loads(run.stdout) if run.returncode==0 else None,'stderr':run.stderr[-500:]}),flush=True)
  finally:os.killpg(p.pid,signal.SIGTERM);p.wait()

```

### control.mjs

```javascript
import fs from "node:fs";
import {
	AuthStorage,
	ModelRegistry,
	SessionManager,
	createAgentSession,
} from "@mariozechner/pi-coding-agent";
const dir = process.env.PI_CODING_AGENT_DIR,
	url = process.env.MOCK_URL,
	cwd = process.cwd();
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(
	dir + "/models.json",
	JSON.stringify({
		providers: {
			local: {
				baseUrl: url + "/v1",
				api: "openai-completions",
				apiKey: "placeholder",
				models: [{ id: "mock" }],
			},
		},
	}),
);
const auth = AuthStorage.create(dir + "/auth.json"),
	registry = ModelRegistry.create(auth, dir + "/models.json"),
	model = registry.find("local", "mock");
async function make(sm) {
	return (
		await createAgentSession({
			model,
			authStorage: auth,
			modelRegistry: registry,
			sessionManager: sm,
			tools: [],
			cwd,
		})
	).session;
}
const texts = (s) =>
	s.messages.map((m) => ({
		role: m.role,
		text: (m.content || []).map?.((c) => c.text || "").join("") || "",
		stopReason: m.stopReason,
		errorMessage: m.errorMessage,
	}));
const a = await make(SessionManager.inMemory()),
	b = await make(SessionManager.inMemory());
const pa = a.prompt("nonce-sdk-1-0").catch((e) => "reject:" + e),
	pb = b.prompt("nonce-sdk-1-1").catch((e) => "reject:" + e);
await new Promise((r) => setTimeout(r, 400));
await a.steer("nonce-sdk-2-0");
await a.followUp("nonce-sdk-3-0");
console.log(
	"before",
	JSON.stringify({
		aStreaming: a.isStreaming,
		bStreaming: b.isStreaming,
		steer: a.getSteeringMessages(),
		followUp: a.getFollowUpMessages(),
	}),
);
await a.abort();
await Promise.all([pa, pb]);
console.log(
	"after",
	JSON.stringify({
		aStreaming: a.isStreaming,
		bStreaming: b.isStreaming,
		steer: a.getSteeringMessages(),
		followUp: a.getFollowUpMessages(),
		a: texts(a),
		b: texts(b),
	}),
);
console.log("cleared", JSON.stringify(a.clearQueue()));
a.dispose();
b.dispose();
const m = await make(SessionManager.inMemory());
console.log(
	"memory_file",
	JSON.stringify({ sessionFile: m.sessionFile ?? null }),
);
m.dispose();
const f = await make(SessionManager.create(cwd, dir + "/sessions"));
await f.prompt("nonce-sdk-20-0");
console.log(
	"file",
	JSON.stringify({ sessionFile: f.sessionFile, history: texts(f) }),
);
fs.writeFileSync(dir + "/session-path.txt", f.sessionFile);
f.dispose();
const fail = await make(SessionManager.inMemory());
let out;
try {
	await fail.prompt("nonce-sdk-77-0");
	out = "resolved";
} catch (e) {
	out = "rejected:" + String(e);
}
console.log(
	"failure",
	JSON.stringify({
		result: out,
		messages: texts(fail),
		streaming: fail.isStreaming,
	}),
);
fail.dispose();
```

### reopen.mjs

```javascript
import fs from "node:fs";
import {
	AuthStorage,
	ModelRegistry,
	SessionManager,
	createAgentSession,
} from "@mariozechner/pi-coding-agent";
const dir = process.env.PI_CODING_AGENT_DIR,
	auth = AuthStorage.create(dir + "/auth.json"),
	registry = ModelRegistry.create(auth, dir + "/models.json"),
	model = registry.find("local", "mock"),
	file = fs.readFileSync(dir + "/session-path.txt", "utf8");
const { session } = await createAgentSession({
	model,
	authStorage: auth,
	modelRegistry: registry,
	sessionManager: SessionManager.open(file),
	tools: [],
});
console.log(
	"reopen",
	JSON.stringify({
		count: session.messages.length,
		found: JSON.stringify(session.messages).includes("nonce-sdk-20-0"),
	}),
);
await session.prompt("nonce-sdk-21-0");
console.log(
	"new",
	JSON.stringify({
		found: JSON.stringify(session.messages.at(-1)).includes("nonce-sdk-21-0"),
	}),
);
session.dispose();
```

### control-driver.py

```python
import os,subprocess,signal
from pathlib import Path
R=Path('/workspace/agent-hud-study/experiment');T=R/'pi-final';node='/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin';env={'PATH':node+':/usr/bin:/bin','HOME':str(T/'home'),'PI_CODING_AGENT_DIR':str(T/'home/control'),'PI_OFFLINE':'1','BACKLOG':'64','DELAY':'2'}
p=subprocess.Popen(['python3',str(T/'model.py')],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,env=env,start_new_session=True)
try:
 port=int(p.stdout.readline());env['MOCK_URL']=f'http://127.0.0.1:{port}'
 for name in ('control.mjs','reopen.mjs'):
  r=subprocess.run(['node',str(T/name)],cwd=R,env=env,capture_output=True,text=True,timeout=90);print(name,'exit',r.returncode,'stdout',r.stdout,'stderr',r.stderr[-1000:],flush=True)
  if r.returncode:break
finally:os.killpg(p.pid,signal.SIGTERM);p.wait()

```

### delivery.mjs

```javascript
import fs from "node:fs";
import {
	AuthStorage,
	ModelRegistry,
	SessionManager,
	createAgentSession,
} from "@mariozechner/pi-coding-agent";
const dir = process.env.PI_CODING_AGENT_DIR,
	url = process.env.MOCK_URL;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(
	dir + "/models.json",
	JSON.stringify({
		providers: {
			local: {
				baseUrl: url + "/v1",
				api: "openai-completions",
				apiKey: "placeholder",
				models: [{ id: "mock" }],
			},
		},
	}),
);
const auth = AuthStorage.create(dir + "/auth.json"),
	registry = ModelRegistry.create(auth, dir + "/models.json"),
	model = registry.find("local", "mock");
const { session } = await createAgentSession({
	model,
	authStorage: auth,
	modelRegistry: registry,
	sessionManager: SessionManager.inMemory(),
	tools: [],
});
const start = session.prompt("nonce-sdk-10-0");
await new Promise((r) => setTimeout(r, 400));
await session.steer("nonce-sdk-11-0");
await session.followUp("nonce-sdk-12-0");
console.log(
	"queued",
	JSON.stringify({
		steer: session.getSteeringMessages(),
		followUp: session.getFollowUpMessages(),
	}),
);
await start;
await session.agent.waitForIdle();
console.log(
	"completed",
	JSON.stringify({
		pending: session.pendingMessageCount,
		messages: session.messages.map((m) => ({
			role: m.role,
			text: (m.content || []).map?.((x) => x.text || "").join("") || "",
			stop: m.stopReason,
		})),
	}),
);
session.dispose();
```
