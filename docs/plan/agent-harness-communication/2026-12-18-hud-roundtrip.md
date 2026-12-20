# HUD 与 DSH 的本机双向消息实验

Agent：Codex Cloud `gpt-6.1-terra`；2026-12-18。**实测**：Linux、HUD 0.7.11、DSH 0.3.0-rc.4，模型为仅绑定 loopback 的 200 ms 确定性模拟服务。两个会话、工作区、DSH home 和 HUD home 均在云端临时目录创建，未读取用户会话，没有真实外部认证。HUD 临时 Xvfb、解包依赖和 WebKit 沙箱限制见 [统一采样](./2026-12-18-unified-measurement.md)。

## 投递和回信

本次使用真实 DSH web 服务中的两个根会话，经官方 HUD DSH 插件和 `@deepseek-ai/dsh-mcp-client` 调用官方 HUD MCP 中继。隔离 HUD 开启 `agentMessages`；将该实验的 `dsh` 可执行文件加入 HUD 的 PATH 使 HUD 安装其官方插件；在隔离 DSH home 登记官方 MCP `agent-hud`。没有构造调用方身份：插件记录实际调用会话，HUD 决定身份。模型输出由本机模拟器按消息内容生成，触发工具调用的代码不代表真实模型能力。

1. 接收会话先执行一条合成任务并签到；HUD `list_sessions` 报 `reachable: true`。
2. 发送会话的模型调用 `mcp__agent-hud__send_message`，发送唯一内容并设置 `require_reply: true`；工具返回 `{"delivered":true}`。接收会话事件出现带 HUD 原消息 ID 的 `user/message`。
3. 接收会话从该消息的回复指令取得原 ID，以 `send_message` 的 `reply_to` 回送；工具再次返回 `{"delivered":true}`。原发送会话的 `user/message` 出现包含原消息 ID 的 `re` 标记和 `nonce-bridge-ack`。这是 DSH 到 DSH 一次成功往返，不是 Codex 到 DSH，也不证明 Windows 或远程主机可用。

另一次单独计时的成功往返，读取同一 DSH 主机事件时间戳：发送工具调用到接收 `user/message` **646 ms**，接收后到发起回信工具调用 **216 ms**，回信工具调用到发送会话收到 `user/message` **777 ms**，合计 **1639 ms**。n=1，含两次模拟模型工作及轮询等，不能据此计算 p50/p95 或声称性能收益。先前同机无 HUD 的 DSH 三会话模拟热轮 p50/p95 为 290/307 ms，但其测量边界是单次 prompt 至模型答案，任务、往返次数和条件不同，不能直接作 HUD 净增量比较。尚无同任务同口径的无 HUD 往返、阶段 CPU 和内存对照。

最早的独立 MCP 探针没有客户端会话身份：调用 `send_message` 得到 `Agent HUD could not tell which session is calling, and it sends no anonymous messages.`，`delivered: false`。第一次 HUD 启动时未发现 DSH，`list_sessions` 为空；把实验 DSH CLI 加入隔离 HUD 的 PATH 后，官方插件签到，目标变为可达。两次失败分别说明身份和发现条件，不能靠伪造 sender 绕过。官方 [sender 与能力说明](https://github.com/jazzenchen/agent-hud-open/blob/b689554ebbc34ee82c805a0ea4ddd8305b78863b/docs/agent-messages.md#L238-L242) 与 [DSH 插件说明](https://github.com/jazzenchen/agent-hud-open/blob/b689554ebbc34ee82c805a0ea4ddd8305b78863b/docs/agent-messages.md#L139-L147) 给出身份、签到和队列条件。Codex CLI 发送工具调用、Codex 主线唤醒、Pi 收发、故障重试与跨机链路本次未测。

## Codex app-server 空闲基线

隔离 `CODEX_HOME`，官方 CLI 0.179.0，启动后 5 秒与 10 秒两次采样，进程树 PSS / 近似 USS / RSS（MiB）及两次 CPU 时间差折算：

| 配置            | 存活进程数 |    PSS | 近似 USS |    RSS | CPU 秒/分钟 |
| --------------- | ---------: | -----: | -------: | -----: | ----------: |
| 一个 app-server |          1 |  84.26 |    84.25 |  84.27 |        0.12 |
| 三个 app-server |          3 | 117.36 |    51.00 | 240.98 |        0.36 |

每组 n=1、空闲短测；RSS 合计重复共享页，PSS 与私有驻留不是 Windows 提交内存。没有运行桌面主会话或模型，不是三条活跃主线基线；该结果不能估算真实工作负载。

## 500 MiB 门槛的口径

[统一采样](./2026-12-18-unified-measurement.md) 的 HUD GUI/WebKit 和 MCP/engine 近似 USS 分别 **432.14 + 59.75 = 491.89 MiB**，算术上距 500 MiB 仅 **8.11 MiB**。这不是达标结论：USS 是 Linux 私有物理驻留近似值，原门槛是 Windows 私有提交增量；采样时间、共享页、额外进程、Xvfb、DSH 插件与任务负载未统一，HUD 启动环境也经过临时修补。不能用 PSS 或该 USS 总和替代 Windows Private Bytes 判定；需按原 Windows A/B 同时采完整进程树、基线增量和 8 小时趋势。

## 可复现的隔离探针

以下两个脚本使用实验目录中的官方 npm CLI、HUD 0.7.11、临时 WebKit/Xvfb、`home/hud-test` 的隔离设置模板，并在其下单独建立 `bridge` home。先按 [统一采样文档](./2026-12-18-unified-measurement.md) 准备依赖并替换路径；不得指向用户 home 或真实凭据。先启动一次 HUD 让其在隔离 DSH home 写入官方插件补丁，再运行探针；探针使用本地占位密钥，正常结束时关闭自己启动的进程。脚本打印的 session ID 都是合成会话。

### 本地模拟模型

```python
import http.server,socketserver,json,re,time
class H(http.server.BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):
  body=json.loads(self.rfile.read(int(self.headers.get('content-length','0'))));messages=body.get('messages',[]);text=json.dumps(messages,ensure_ascii=False); calls=[x.get('name') for x in body.get('tools',[])];is_title='Generate the session title' in text;match=re.findall(r'DISPATCH:(session-[a-f0-9-]+)',text);is_result='tool_result' in json.dumps(messages[-1] if messages else {})
  last=json.dumps(messages[-1] if messages else {},ensure_ascii=False);dispatch=re.search(r'DISPATCH:(session-[a-f0-9-]+)',last);reply=re.search(r'reply_to:\s*(m-[a-f0-9]+)',last);use=bool((dispatch or reply) and not is_title and not is_result and 'mcp__agent-hud__send_message' in calls);nonce=re.findall(r'nonce-dsh-\d+-\d+',text);answer=nonce[-1] if nonce else 'synthetic-complete'
  if use:
   args={'reply_to':reply.group(1),'text':'synthetic reply nonce-bridge-ack'} if reply else {'to':'deepseek:'+dispatch.group(1),'text':'synthetic hud message nonce-bridge-123','require_reply':True}
   block={'type':'tool_use','id':'toolu_local_1','name':'mcp__agent-hud__send_message','input':args};finish='tool_use'
  else:block={'type':'text','text':answer};finish='end_turn'
  time.sleep(.2);self.send_response(200);self.send_header('content-type','text/event-stream');self.end_headers();events=[('message_start',{'type':'message_start','message':{'id':'mock','type':'message','role':'assistant','model':'deepseek-flash','content':[],'stop_reason':None,'stop_sequence':None,'usage':{'input_tokens':1,'output_tokens':1}}}),('content_block_start',{'type':'content_block_start','index':0,'content_block':block}),('content_block_stop',{'type':'content_block_stop','index':0}),('message_delta',{'type':'message_delta','delta':{'stop_reason':finish,'stop_sequence':None},'usage':{'output_tokens':1}}),('message_stop',{'type':'message_stop'})]
  for n,e in events:self.wfile.write(('event: '+n+'\ndata: '+json.dumps(e)+'\n\n').encode())
  print(json.dumps({'kind':'tool' if use else 'text','tool_available':'mcp__agent-hud__send_message' in calls,'title':is_title}),flush=True)
class S(socketserver.ThreadingMixIn,http.server.HTTPServer):daemon_threads=True
s=S(('127.0.0.1',0),H);print(s.server_port,flush=True);s.serve_forever()

```

### 会话与 MCP 编排

```python
import os,json,time,subprocess,signal,re,urllib.request,urllib.error,uuid,select,shutil
from pathlib import Path
R=Path('/workspace/agent-hud-study/experiment');B=R/'bridge';H=B/'hud';D=B/'dsh';D.mkdir(parents=True,exist_ok=True);H.mkdir(parents=True,exist_ok=True)
settings=H/'data/app.agenthud.linux/settings.json';settings.parent.mkdir(parents=True,exist_ok=True);src=R/'home/hud-test/data/app.agenthud.linux/settings.json';obj=json.loads(src.read_text());obj['settings']['agentMessages']=True;settings.write_text(json.dumps(obj))
node='/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin';baseenv={'PATH':str(R/'node_modules/.bin')+':'+node+':/usr/bin:/bin','HOME':str(H),'DSH_HOME':str(D),'XDG_CONFIG_HOME':str(H/'config'),'XDG_DATA_HOME':str(H/'data'),'XDG_CACHE_HOME':str(H/'cache'),'LD_LIBRARY_PATH':str(R/'hud-libs/usr/lib/x86_64-linux-gnu'),'DISPLAY':':97','WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS':'1','NO_COLOR':'1'}
procs=[]
def start(args,**kw):
 p=subprocess.Popen(args,start_new_session=True,**kw);procs.append(p);return p
def close():
 for p in reversed(procs):
  if p.poll() is None:
   try:os.killpg(p.pid,signal.SIGTERM);p.wait(timeout=4)
   except:os.killpg(p.pid,signal.SIGKILL);p.wait()
try:
 mock=start(['python3',str(R/'bridge-model.py')],stdout=subprocess.PIPE,text=True,env=baseenv);port=int(mock.stdout.readline());env=baseenv|{'DEEPSEEK_BASE_URL':f'http://127.0.0.1:{port}','DEEPSEEK_API_KEY':'local-placeholder'}
 x=start([str(R/'hud-libs/usr/bin/Xvfb'),':97','-screen','0','1024x768x24','-nolisten','tcp'],env=baseenv,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(2)
 hud=start([str(R/'hud/usr/bin/Agent HUD')],env=baseenv,cwd=R,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(6)
 print('HUD',hud.poll() is None,'PLUGIN_FILES',[str(p.relative_to(D)) for p in D.rglob('*') if p.is_file()][:12],flush=True)
 patch=D/'cordis.patch.yml'; patch.write_text(patch.read_text().split('# <<< agent-hud-plugin')[0]+'# <<< agent-hud-plugin\n'+f'\n- insert:\n    - id: isolated-hud-mcp\n      name: "@deepseek-ai/dsh-mcp-client"\n      config:\n        serverName: agent-hud\n        transport: stdio\n        command: "{R}/hud/usr/bin/Agent HUD"\n        args: ["--mcp"]\n')
 dsh=start([str(R/'node_modules/.bin/dsh'),'web','--host','127.0.0.1','--port','0','--no-open'],env=env,cwd=R,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
 m=None
 for _ in range(150):
  line=dsh.stdout.readline()
  if not line:break
  m=re.search(r'(http://127\.0\.0\.1:\d+).*?token=([A-Za-z0-9._~-]+)',line)
  if m:break
 if not m:print('DSH_START_FAILED',flush=True);raise SystemExit(1)
 base,token=m.groups();opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor())
 try:opener.open(base+'/connect?token='+token+'&interactions=none')
 except urllib.error.HTTPError as e:
  if e.code!=404:raise
 def call(method,args):
  q=urllib.request.Request(base+'/api/'+method,data=json.dumps({'type':'client-request','rpcId':str(uuid.uuid4()),'method':method,'payload':{'args':args}}).encode(),headers={'Content-Type':'application/json'});return json.load(opener.open(q,timeout=15))
 s=call('session/create',{'request':{'cwd':str(B)}});sid=s['result']['value']['sessionId'];res=call('session/prompt',{'request':{'sessionId':sid,'requestId':str(uuid.uuid4()),'mode':'queue','content':[{'type':'text','text':'nonce-dsh-0-0'}]}});print('DSH_CREATE_PROMPT',s['result']['ok'],res['result'],flush=True);time.sleep(8)
 sender=call('session/create',{'request':{'cwd':str(B)}})['result']['value']['sessionId']; out=call('session/prompt',{'request':{'sessionId':sender,'requestId':str(uuid.uuid4()),'mode':'queue','content':[{'type':'text','text':'DISPATCH:'+sid}]}}); print('SENDER_PROMPT',out['result'],flush=True);time.sleep(18)
 for name,which in [('SENDER',sender),('RECIPIENT',sid)]:
  ev=call('session/events',{'request':{'address':{'kind':'session','sessionId':which},'maxMessages':20}}); clean=[{'type':x['event']['type'],'time':x['event']['time'],'data':x['event']['data']} for x in ev['result']['value']['records'] if x['event']['type'] in ('assistant/message','tool/result','tool/call','turn/end') or (x['event']['type']=='user/message' and 'Agent HUD' in json.dumps(x['event']['data']))];print(name+'_EVENTS',json.dumps([x for x in clean if 'nonce-bridge' in json.dumps(x,ensure_ascii=False) or x['type']=='tool/result'],ensure_ascii=False)[-7000:],flush=True)
 print('PLUGIN_FILES_AFTER',[str(p.relative_to(D)) for p in D.rglob('*') if p.is_file() and ('cordis' in p.name or 'hud' in p.name)][:20],flush=True)
 relay=start([str(R/'hud/usr/bin/Agent HUD'),'--mcp'],env=baseenv,cwd=R,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
 def rpc(id,method,params):
  relay.stdin.write(json.dumps({'jsonrpc':'2.0','id':id,'method':method,'params':params})+'\n');relay.stdin.flush();end=time.monotonic()+10
  while time.monotonic()<end:
   if not select.select([relay.stdout],[],[],max(0,end-time.monotonic()))[0]:break
   response=json.loads(relay.stdout.readline())
   if response.get('id')==id:return response
  return {'error':'timeout'}
 print('MCP_INIT',json.dumps(rpc(1,'initialize',{'protocolVersion':'2025-03-26','capabilities':{},'clientInfo':{'name':'local-test','version':'1'}}))[:500],flush=True);relay.stdin.write(json.dumps({'jsonrpc':'2.0','method':'notifications/initialized'})+'\n');relay.stdin.flush()
 tools=rpc(2,'tools/list',{});entries=tools.get('result',{}).get('tools',[]);print('MESSAGE_SCHEMAS',json.dumps([{'name':v['name'],'schema':v.get('inputSchema')} for v in entries if v['name'] in ('list_sessions','send_message')]),flush=True)
 result=rpc(3,'tools/call',{'name':'list_sessions','arguments':{}});print('LIST_SESSIONS',json.dumps(result)[:5000],flush=True)
 args={'to':'deepseek:'+sid,'text':'synthetic test request'};result=rpc(4,'tools/call',{'name':'send_message','arguments':args});print('DIRECT_SEND_NO_SENDER',json.dumps(result)[:2500],flush=True)
finally:close()

```
