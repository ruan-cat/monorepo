# 无凭据本地假模型的启动补测

Agent：Codex Cloud `gpt-6.1-terra`；2026-12-20。这是 [离线启动补测](./2026-12-20-claude-pi-cold.md) 的安全可复制版本，只实现本地假模型和计时，不连接喜鹊，也不重放历史真实实验。历史 [真实实验脚本快照](./2026-12-20-claude-pi-reproduction.md) 存在 TCP 默认通配监听、原始输出和宿主 `/proc` 未隔离等风险，切勿直接照搬运行。

需 Linux、`bwrap` 用户和网络命名空间、Python 3、Node，以及示例代码中的 Node 可执行路径。在 `/workspace/cold-study` 安装固定版本 `@anthropic-ai/claude-code@2.1.353` 与 `@earendil-works/pi-coding-agent@1.8.0`，安装应使用无真实凭据的独立环境。把以下三段按标题保存到该目录，用 `env -i PATH="$PATH" HOME=/workspace/cold-study python3 /workspace/cold-study/cold.py` 运行。仅样本数字写入 `cold-results.json`。安装如需代理，请仅显式传入必要的代理与 CA 设置。

假服务仅监听私有临时目录中的 Unix socket，不提供 TCP 通配监听；本地网络桥绑定 `127.0.0.1`。执行器采用 `--unshare-net --unshare-pid --proc /proc`，环境只含脚本指定的假密钥。程序不会输出被测进程原始 stdout/stderr、模型请求正文或密钥。`bridge.mjs` 会将被测进程流交给父程序消费，须与此父程序共同运行，不能单独作为生产代理。

在本云环境单独以不带凭据的 `env -i` 运行 PID 隔离测试，沙箱 `/proc` 只见命名空间中的两个 PID，宿主父进程 PID 不可见；隔离能力依赖具体系统和权限，部署环境须重新自检。该脚本只是离线基准工具，未提供生产认证、请求限额或真实上游转发。

## cold.py

<!-- prettier-ignore -->
```python
import os,json,time,tempfile,pathlib,threading,queue,socketserver,http.server,subprocess,statistics,select,shutil
BASE='/workspace/cold-study';events=queue.Queue(); root=tempfile.mkdtemp(prefix='pi-cold-',dir='/workspace');bridge=root+'/bridge';os.mkdir(bridge);sock=bridge+'/proxy.sock'
class Server(socketserver.ThreadingMixIn, socketserver.UnixStreamServer):
 daemon_threads = True
 def handle_error(self, request, client_address):
  print('本地假模型请求失败', flush=True)
class Handler(http.server.BaseHTTPRequestHandler):
 def log_message(self,*x):pass
 def do_POST(self):
  data=json.loads(self.rfile.read(int(self.headers.get('content-length','0'))));assert self.path in ['/v1/messages','/v1/messages?beta=true'];assert data.get('model')=='auto/hy4flash-free';events.put(time.monotonic());
  content='{"id":"off","answer":"42"}';message={'id':'msg_mock','type':'message','role':'assistant','model':'auto/hy4flash-free','content':[],'stop_reason':None,'stop_sequence':None,'usage':{'input_tokens':10,'output_tokens':0}};parts=[('message_start',{'type':'message_start','message':message}),('content_block_start',{'type':'content_block_start','index':0,'content_block':{'type':'text','text':''}}),('content_block_delta',{'type':'content_block_delta','index':0,'delta':{'type':'text_delta','text':content}}),('content_block_stop',{'type':'content_block_stop','index':0}),('message_delta',{'type':'message_delta','delta':{'stop_reason':'end_turn','stop_sequence':None},'usage':{'output_tokens':10}}),('message_stop',{'type':'message_stop'})];payload=''.join('event: '+a+'\ndata: '+json.dumps(b)+'\n\n' for a,b in parts).encode();self.send_response(200);self.send_header('Content-Type','text/event-stream');self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload)
server=Server(sock,Handler);thread=threading.Thread(target=server.serve_forever);thread.start();samples={'A':[],'B':[],'C':[],'C_warm':[]}
def bwrap(work):return ['bwrap','--unshare-net','--unshare-pid','--die-with-parent','--ro-bind','/usr','/usr','--ro-bind','/lib','/lib','--ro-bind','/lib64','/lib64','--ro-bind','/bin','/bin','--dir','/runtime','--ro-bind','/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node','/runtime/node','--ro-bind',BASE,'/app','--bind',work,'/work','--ro-bind',bridge,'/bridge','--tmpfs','/tmp','--proc','/proc','--dev','/dev','--chdir','/work']
def env():return {'PATH':'/runtime:/usr/bin:/bin','HOME':'/work/home','STUDY_ROOT':'/work/home','STUDY_TOKEN':'fake-local','ANTHROPIC_BASE_URL':'http://127.0.0.1:18470','ANTHROPIC_AUTH_TOKEN':'fake-local','ANTHROPIC_API_KEY':'fake-local','NO_PROXY':'127.0.0.1,localhost','DISABLE_TELEMETRY':'1','CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC':'1'}
def clear():
 while not events.empty():events.get_nowait()
def get(n):
 t=[events.get(timeout=40) for _ in range(n)];return min(t)
def line(p):
 r,_,_=select.select([p.stdout],[],[],40)
 if not r:raise RuntimeError('worker output timeout')
 x=p.stdout.readline()
 if not x:raise RuntimeError('worker exited before output')
 return json.loads(x)
def stop(p):
 if p.poll() is None:p.terminate()
 try:p.wait(timeout=10)
 except subprocess.TimeoutExpired:p.kill();p.wait()
try:
 for g in ['A','B','C']:
  for n in range(5):
   work=f'{root}/{g}{n}';pathlib.Path(work+'/home').mkdir(parents=True)
   for i in range(3):pathlib.Path(work+f'/s{i}').mkdir();pathlib.Path(work+f'/s{i}/task.txt').write_text('colour=blue\n')
   if g=='A':args=['/runtime/node','/app/bridge.mjs','/app/node_modules/.bin/claude','-p','--bare','--restricted','--strict-mcp-config','--tools','','--allowedTools','','--permission-mode','acceptEdits','--model','auto/hy4flash-free','--output-format','stream-json','--verbose','Return only JSON with id "off" and answer "42".']
   else:args=['/runtime/node','/app/bridge.mjs','/runtime/node','/app/pi-worker.mjs']
   clear();t=time.monotonic();p=subprocess.Popen(bwrap(work)+args,env=env(),stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,bufsize=1)
   try:
    if g=='A':
     first=get(1);p.stdin.close();p.wait(timeout=40);assert p.returncode==0
    else:
     assert line(p)['type']=='ready';p.stdin.write(json.dumps({'mode':'text','prompts':['Return only JSON with id "off" and answer "42".']*3})+'\n');p.stdin.flush();first=get(3);batch=line(p);assert batch['type']=='batch' and all(x['stop']=='stop' for x in batch['results'])
    samples[g].append(round((first-t)*1000,3))
    if g=='C':
     clear();warm=time.monotonic();p.stdin.write(json.dumps({'mode':'text','prompts':['Return only JSON with id "off" and answer "42".']*3})+'\n');p.stdin.flush();firstwarm=get(3);batch=line(p);assert batch['type']=='batch' and all(x['stop']=='stop' for x in batch['results']);samples['C_warm'].append(round((firstwarm-warm)*1000,3))
    print(g,n+1,'ok',flush=True)
   finally:stop(p)
 print(json.dumps(samples),flush=True);json.dump(samples,open(BASE+'/cold-results.json','w'))
finally:server.shutdown();server.server_close();thread.join();shutil.rmtree(root)
```

## bridge.mjs

<!-- prettier-ignore -->
```js
import net from 'node:net';import {spawn} from 'node:child_process';
const server=net.createServer(client=>{const upstream=net.createConnection('/bridge/proxy.sock');client.pipe(upstream).pipe(client);upstream.on('error',()=>client.destroy());client.on('error',()=>upstream.destroy())});
server.listen(18470,'127.0.0.1',()=>{const c=spawn(process.argv[2],process.argv.slice(3),{stdio:'inherit',env:process.env});c.on('exit',(code,signal)=>{server.close();process.exitCode=code??1})});
```

## pi-worker.mjs

<!-- prettier-ignore -->
```js
import {createAgentSession,SessionManager,SettingsManager,DefaultResourceLoader,ModelRuntime,createReadToolDefinition,createEditToolDefinition} from '@earendil-works/pi-coding-agent';
import readline from 'node:readline';import * as fs from 'node:fs/promises';import path from 'node:path';
const root='/work/home',id='auto/hy4flash-free',runtime=await ModelRuntime.create({authPath:root+'/auth.json',modelsPath:root+'/models.json'});
runtime.registerProvider('study',{baseUrl:'http://127.0.0.1:18470',api:'anthropic-messages',apiKey:'$STUDY_TOKEN',models:[{id,name:'free',reasoning:false,input:['text'],cost:{input:0,output:0,cacheRead:0,cacheWrite:0},contextWindow:32768,maxTokens:1024}]});await runtime.setRuntimeApiKey('study',process.env.STUDY_TOKEN);
const model=runtime.getModel('study',id),settings=SettingsManager.inMemory({retry:{enabled:false},compaction:{enabled:false}});const loader=new DefaultResourceLoader({settingsManager:settings,cwd:'/work',agentDir:root,noExtensions:true,noSkills:true,noPromptTemplates:true,noThemes:true,noContextFiles:true,systemPrompt:'Follow the user request and output only JSON.'});await loader.reload();
const sessions=[];let eventBuffer=[];
for(let i=0;i<3;i++){
 const cwd=`/work/s${i}`,allowed=cwd+'/task.txt';async function guard(p){if(path.resolve(p)!==allowed||await fs.realpath(p)!==allowed)throw Error('outside assigned fixture');return p}
 const ops={readFile:async p=>fs.readFile(await guard(p)),writeFile:async(p,c)=>fs.writeFile(await guard(p),c),access:async p=>fs.access(await guard(p))};const tools=[createReadToolDefinition(cwd,{operations:ops}),createEditToolDefinition(cwd,{operations:ops})];
 const {session}=await createAgentSession({cwd,agentDir:root,model,modelRuntime:runtime,settingsManager:settings,resourceLoader:loader,sessionManager:SessionManager.inMemory(cwd),noTools:'builtin',customTools:tools,thinkingLevel:'off'});
 session.subscribe(e=>{if(e.type==='tool_execution_start'||e.type==='tool_execution_end')eventBuffer.push({session:i,type:e.type,tool:e.toolName,isError:e.isError})});sessions.push(session);
}
console.log(JSON.stringify({type:'ready'}));for await(const line of readline.createInterface({input:process.stdin})){
 let {prompts,mode}=JSON.parse(line);eventBuffer=[];const results=await Promise.all(prompts.map(async(t,i)=>{const s=sessions[i],n=s.state.messages.length;s.setActiveToolsByName(mode==='text'?[]:['read','edit']);let t0=performance.now(),first=null;s.subscribe(e=>{if(first===null&&e.type==='message_update'&&e.assistantMessageEvent?.type==='text_delta')first=performance.now()-t0});await s.prompt(t);const m=s.state.messages.at(-1);return {session:i,elapsed:performance.now()-t0,first,stop:m.stopReason,error:m.errorMessage,model:m.model,usage:s.state.messages.slice(n).filter(x=>x.role==='assistant').map(x=>x.usage),text:m.content.filter(x=>x.type==='text').map(x=>x.text).join('')}}));console.log(JSON.stringify({type:'batch',results,events:eventBuffer}));
}for(const s of sessions)s.dispose();
```
