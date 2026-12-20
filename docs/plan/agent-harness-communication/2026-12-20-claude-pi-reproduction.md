# Claude Code 与 Pi 对照的实验材料

> **历史风险**：下列代码含默认 TCP 通配监听、原始输出及未隔离宿主 PID 的做法，请勿直接运行。无凭据本地补测请使用 [安全可复制版本](./2026-12-20-claude-pi-safe-reproduction.md)。该版本为离线模拟，不是历史真实实验。

Agent：Codex Cloud `gpt-6.1-terra`；2026-12-20。下列代码是本轮云环境的临时脚本快照，不是生产实现。执行真实实验会发送请求并可能产生费用，需按当时授权、模型、账单和网络规则独立判断。脚本假设 Linux、`bwrap`、允许用户和网络命名空间、Python `psutil`、Node 和 `/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node`。路径和代理规则是本次环境的实际值，不保证在其他机器可用。

在 `/workspace/claude-pi-study` 的隔离目录安装 `@anthropic-ai/claude-code@2.1.353` 和 `@earendil-works/pi-coding-agent@1.8.0`，安装进程必须剥离凭据。将各代码块按标题存为同名文件。本轮仅代理进程继承 `MAGPIE_KEY`，被测进程只接收临时随机本地 token。脚本依赖现有 HTTPS 代理与 CA 设置，严禁把真实密钥写入文件、命令行或日志。

各轮脚本的额度是根据前序实际使用数人工递减，不是跨进程统一持久预算。不要将这些独立上限当作自动全局 180 次保护。每次恢复或重跑前须先核算已消耗额度，且失败任务不得盲目重放。早期 `calibrate.py` 在未设置 socket 时启动的 TCP 代理没有显式绑定回环地址，而且会直接打印部分结果及 stderr；这是历史脚本缺陷，不应直接运行。`bwrap` 没有 PID 命名空间隔离，挂载了宿主 `/proc`，不能提供完整的凭据进程隔离。最初无工具和工具校准逐步修改过临时脚本，下面保留的是最后工作版本，不能逐字重放所有早期临时校准。完整原始模型正文与请求未保存。历史 JSONL 元数据首行为 `ready`，提交的 JSON 数组通过逐行选取以 `{` 开头的 JSON 记录转换，故不包含该就绪行。

## proxy.mjs

<!-- prettier-ignore -->
```js
import http from 'node:http';
import { Readable } from 'node:stream';
const key=process.env.MAGPIE_KEY, token=process.env.STUDY_TOKEN, model=process.env.STUDY_MODEL;let requests=0,active=0,peak=0,stopped=false;const statuses={};
if(!key||!token||!model)throw Error('configuration missing');
http.createServer(async(req,res)=>{
 if(req.headers['x-api-key']!==token&&req.headers.authorization!==`Bearer ${token}`){res.writeHead(401).end();return}
 if(req.method==='GET'&&req.url==='/stats'){res.end(JSON.stringify({requests,active,peak,stopped,statuses}));return}
 if(req.method!=='POST'||!['/v1/messages','/v1/messages?beta=true'].includes(req.url)){res.writeHead(404).end();return}
 let chunks=[],size=0;for await(const x of req){size+=x.length;if(size>1000000){res.writeHead(413).end();return}chunks.push(x)}let body;try{body=JSON.parse(Buffer.concat(chunks))}catch{res.writeHead(400).end();return}
 if(body.model!==model||stopped||requests>=Number(process.env.STUDY_LIMIT||180)||active>=3){res.writeHead(429).end();return}
 body.max_tokens=Math.min(body.max_tokens||1024,1024); requests++;const number=requests;active++;peak=Math.max(peak,active);console.log(JSON.stringify({kind:'request',at:Date.now(),number,model:body.model,tools:(body.tools||[]).map(x=>x.name),max_tokens:body.max_tokens}));
 try{const u=await fetch('https://magpie.ruan-cat.com/v1/messages',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'},body:JSON.stringify(body),signal:AbortSignal.timeout(120000)});statuses[u.status]=(statuses[u.status]||0)+1;if(!u.ok){stopped=true;res.writeHead(502).end();return}res.writeHead(200,{'content-type':u.headers.get('content-type')||'application/json'});let open=true;res.on('close',()=>open=false);let pending='';for await(const c of Readable.fromWeb(u.body)){if(open)res.write(c);pending+=Buffer.from(c).toString();let parts=pending.split('\n');pending=parts.pop().slice(-8192);for(const line of parts)if(line.startsWith('data: ')){try{const d=JSON.parse(line.slice(6));if(d.message?.model||d.message?.usage||d.usage)console.log(JSON.stringify({kind:'response_meta',at:Date.now(),number,type:d.type,model:d.message?.model,usage:d.message?.usage||d.usage}));}catch{}}}if(open)res.end()}catch{stopped=true;if(!res.headersSent)res.writeHead(502);res.end()}finally{active--}
}).listen(process.env.STUDY_SOCKET || 18470,()=>console.log('ready'));
```

## bridge.mjs

<!-- prettier-ignore -->
```js
import net from 'node:net';import {spawn} from 'node:child_process';
const server=net.createServer(client=>{const upstream=net.createConnection('/bridge/proxy.sock');client.pipe(upstream).pipe(client);upstream.on('error',()=>client.destroy());client.on('error',()=>upstream.destroy())});
server.listen(18470,'127.0.0.1',()=>{const c=spawn(process.argv[2],process.argv.slice(3),{stdio:'inherit',env:process.env});c.on('exit',(code,signal)=>{server.close();process.exitCode=code??1})});
```

## pi.mjs

<!-- prettier-ignore -->
```js
import {createAgentSession,SessionManager,SettingsManager,DefaultResourceLoader,ModelRuntime} from '@earendil-works/pi-coding-agent';
import readline from 'node:readline';
import {createReadToolDefinition,createEditToolDefinition} from '@earendil-works/pi-coding-agent';
import * as fs from 'node:fs/promises';
import path from 'node:path';
const root=process.env.STUDY_ROOT, id='auto/hy4flash-free';const runtime=await ModelRuntime.create({authPath:root+'/auth.json',modelsPath:root+'/models.json'});
runtime.registerProvider('study',{baseUrl:'http://127.0.0.1:18470',api:'anthropic-messages',apiKey:'$STUDY_TOKEN',models:[{id,name:'free',reasoning:false,input:['text'],cost:{input:0,output:0,cacheRead:0,cacheWrite:0},contextWindow:32768,maxTokens:512}]});await runtime.setRuntimeApiKey('study',process.env.STUDY_TOKEN);
const model=runtime.getModel('study',id),settings=SettingsManager.inMemory({retry:{enabled:false},compaction:{enabled:false}});const loader=new DefaultResourceLoader({settingsManager:settings,cwd:root,agentDir:root,noExtensions:true,noSkills:true,noPromptTemplates:true,noThemes:true,noContextFiles:true,systemPrompt:'Return only the requested JSON.'});await loader.reload();
const allowed='/work/task.txt';async function guard(p){if(path.resolve(p)!==allowed || await fs.realpath(p)!==allowed)throw Error('outside fixture');return p}const operations={readFile:async p=>fs.readFile(await guard(p)),writeFile:async(p,c)=>fs.writeFile(await guard(p),c),access:async p=>fs.access(await guard(p))};const tools=process.env.STUDY_TOOLS==='1'?[createReadToolDefinition('/work',{operations}),createEditToolDefinition('/work',{operations})]:[];
const sessions=[];for(let i=0;i<3;i++){const {session}=await createAgentSession({cwd:root,agentDir:root,model,modelRuntime:runtime,settingsManager:settings,resourceLoader:loader,sessionManager:SessionManager.inMemory(root),noTools:tools.length?'builtin':'all',customTools:tools,thinkingLevel:'off'});session.subscribe(e=>{if(e.type==='tool_execution_start'||e.type==='tool_execution_end')console.log(JSON.stringify({type:e.type,tool:e.toolName,isError:e.isError}))});sessions.push(session)}
console.log(JSON.stringify({type:'ready'}));for await(const line of readline.createInterface({input:process.stdin})){let tasks=JSON.parse(line);let results=await Promise.all(tasks.map(async(t,i)=>{await sessions[i].prompt(t);let m=sessions[i].state.messages.at(-1);return {stop:m.stopReason,error:m.errorMessage,model:m.model,usage:m.usage,text:m.content.filter(x=>x.type==='text').map(x=>x.text).join('')}}));console.log(JSON.stringify({type:'batch',results}))}for(const s of sessions)s.dispose();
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

## calibrate.py

<!-- prettier-ignore -->
```python
import os,subprocess,secrets,json,tempfile
root='/workspace/claude-pi-study';token=secrets.token_urlsafe(40);model='auto/hy4flash-free';env=dict(os.environ,STUDY_TOKEN=token,STUDY_MODEL=model,NODE_USE_ENV_PROXY='1');proxy=subprocess.Popen(['node','--use-env-proxy',root+'/proxy.mjs'],env=env,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True);assert proxy.stdout.readline().strip()=='ready'
try:
 with tempfile.TemporaryDirectory(dir=root) as d:
  e={'PATH':os.environ['PATH'],'HOME':d,'ANTHROPIC_BASE_URL':'http://127.0.0.1:18470','ANTHROPIC_AUTH_TOKEN':token,'ANTHROPIC_API_KEY':token,'NO_PROXY':'127.0.0.1,localhost','DISABLE_TELEMETRY':'1','CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC':'1'}
  p=subprocess.run([root+'/node_modules/.bin/claude','-p','--bare','--restricted','--strict-mcp-config','--tools','','--model',model,'--output-format','json','Return only JSON with id "cal" and answer 42.'],cwd=d,env=e,text=True,capture_output=True,timeout=90)
  print('exit',p.returncode,'stderr',p.stderr[:300],flush=True)
  try:
   j=json.loads(p.stdout);print('subtype',j.get('subtype'),'is_error',j.get('is_error'),'result',j.get('result'),'model_usage',j.get('modelUsage'),'usage',j.get('usage'),flush=True)
  except Exception:print('stdout_category',p.stdout[:200],flush=True)
 with tempfile.TemporaryDirectory(dir=root) as d:
  e={'PATH':os.environ['PATH'],'HOME':d,'STUDY_ROOT':d,'STUDY_TOKEN':token,'NO_PROXY':'127.0.0.1,localhost'}
  p=subprocess.run(['node',root+'/pi.mjs'],input=json.dumps(['Return only JSON with id "pi" and answer 42.'])+'\n',cwd=d,env=e,text=True,capture_output=True,timeout=90)
  print('pi exit',p.returncode,'output',p.stdout[:1200],'stderr',p.stderr[:300],flush=True)
finally:proxy.terminate();proxy.wait()
```

## tool-calibrate.py

<!-- prettier-ignore -->
```python
import os,subprocess,tempfile,secrets,json,pathlib
root='/workspace/claude-pi-study'; token=secrets.token_urlsafe(40); model='auto/hy4flash-free'
with tempfile.TemporaryDirectory(dir=root,prefix='cal-') as d:
 sock=d+'/proxy.sock';e=dict(os.environ,STUDY_TOKEN=token,STUDY_MODEL=model,STUDY_SOCKET=sock,NODE_USE_ENV_PROXY='1');p=subprocess.Popen(['node','--use-env-proxy',root+'/proxy.mjs'],env=e,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True);assert p.stdout.readline().strip()=='ready'
 try:
  os.mkdir(d+'/work');os.mkdir(d+'/work/home');pathlib.Path(d+'/work/task.txt').write_text('colour=blue\n')
  e={'PATH':'/runtime:/usr/bin:/bin','HOME':'/work/home','ANTHROPIC_BASE_URL':'http://127.0.0.1:18470','ANTHROPIC_AUTH_TOKEN':token,'ANTHROPIC_API_KEY':token,'NO_PROXY':'127.0.0.1,localhost','DISABLE_TELEMETRY':'1','CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC':'1'}
  bubble=['bwrap','--unshare-net','--die-with-parent','--ro-bind','/usr','/usr','--ro-bind','/lib','/lib','--ro-bind','/lib64','/lib64','--ro-bind','/bin','/bin','--dir','/runtime','--ro-bind','/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node','/runtime/node','--ro-bind',root,'/app','--bind',d+'/work','/work','--ro-bind',d,'/bridge','--tmpfs','/tmp','--proc','/proc','--dev','/dev','--chdir','/work']
  args=['/runtime/node','/app/bridge.mjs','/app/node_modules/.bin/claude','-p','--bare','--restricted','--strict-mcp-config','--tools','Read,Edit','--allowedTools','Read,Edit','--permission-mode','acceptEdits','--model',model,'--output-format','stream-json','--verbose','Use Read to inspect /work/task.txt. Return only JSON with id "readcal" and answer equal to the colour value.']
  r=subprocess.run(bubble+args,env=e,text=True,capture_output=True,timeout=90);ev=[json.loads(x) for x in r.stdout.splitlines() if x.startswith('{')];tools=[c.get('name') for x in ev if x.get('type')=='assistant' for c in x.get('message',{}).get('content',[]) if c.get('type')=='tool_use'];final=next((x for x in reversed(ev) if x.get('type')=='result'),{});print('claude tool',tools,'exit',r.returncode,'error',final.get('is_error'),'result',final.get('result'),'stderr',r.stderr[:250],flush=True)
  e2={'PATH':'/runtime:/usr/bin:/bin','HOME':'/work/home','STUDY_ROOT':'/work/home','STUDY_TOKEN':token,'STUDY_TOOLS':'1','NO_PROXY':'127.0.0.1,localhost'}
  pi=['/runtime/node','/app/bridge.mjs','/runtime/node','/app/pi.mjs']
  r2=subprocess.run(bubble+pi,env=e2,input=json.dumps(['Use read to inspect /work/task.txt. Return only JSON with id "pical" and answer equal to the colour value.'])+'\n',text=True,capture_output=True,timeout=90)
  lines=[json.loads(x) for x in r2.stdout.splitlines() if x.startswith('{')];print('pi events',[(x.get('type'),x.get('tool'),x.get('isError')) for x in lines if x.get('type','').startswith('tool_')], 'exit',r2.returncode,'result',str([x for x in lines if x.get('type')=='batch'])[:650], 'stderr',r2.stderr[:250],flush=True)
  task='Use Edit to change only colour=blue to colour=green in /work/task.txt. Return JSON with id "editcal" and answer "done".'
  editargs=args[:-1]+[task];r3=subprocess.run(bubble+editargs,env=e,text=True,capture_output=True,timeout=90);ev3=[json.loads(x) for x in r3.stdout.splitlines() if x.startswith('{')];used=[c.get('name') for x in ev3 if x.get('type')=='assistant' for c in x.get('message',{}).get('content',[]) if c.get('type')=='tool_use'];print('claude edit',used,'file_ok',pathlib.Path(d+'/work/task.txt').read_text()=='colour=green\n','exit',r3.returncode,flush=True)
  pathlib.Path(d+'/work/task.txt').write_text('colour=blue\n')
  r4=subprocess.run(bubble+pi,env=e2,input=json.dumps([task])+'\n',text=True,capture_output=True,timeout=90);ev4=[json.loads(x) for x in r4.stdout.splitlines() if x.startswith('{')];print('pi edit',[(x.get('type'),x.get('tool'),x.get('isError')) for x in ev4 if x.get('type','').startswith('tool_')],'file_ok',pathlib.Path(d+'/work/task.txt').read_text()=='colour=green\n','exit',r4.returncode,'stderr',r4.stderr[:200],flush=True)
 finally:p.terminate();p.wait()
```

## worker-calibrate.py

<!-- prettier-ignore -->
```python
import os,subprocess,tempfile,secrets,json,pathlib
root='/workspace/claude-pi-study'; token=secrets.token_urlsafe(40); model='auto/hy4flash-free'
with tempfile.TemporaryDirectory(dir=root,prefix='cal-') as d:
 sock=d+'/proxy.sock';e=dict(os.environ,STUDY_TOKEN=token,STUDY_MODEL=model,STUDY_SOCKET=sock,NODE_USE_ENV_PROXY='1');p=subprocess.Popen(['node','--use-env-proxy',root+'/proxy.mjs'],env=e,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True);assert p.stdout.readline().strip()=='ready'
 try:
  os.mkdir(d+'/work');os.mkdir(d+'/work/home');pathlib.Path(d+'/work/task.txt').write_text('colour=blue\n')
  e={'PATH':'/runtime:/usr/bin:/bin','HOME':'/work/home','ANTHROPIC_BASE_URL':'http://127.0.0.1:18470','ANTHROPIC_AUTH_TOKEN':token,'ANTHROPIC_API_KEY':token,'NO_PROXY':'127.0.0.1,localhost','DISABLE_TELEMETRY':'1','CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC':'1'}
  bubble=['bwrap','--unshare-net','--die-with-parent','--ro-bind','/usr','/usr','--ro-bind','/lib','/lib','--ro-bind','/lib64','/lib64','--ro-bind','/bin','/bin','--dir','/runtime','--ro-bind','/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node','/runtime/node','--ro-bind',root,'/app','--bind',d+'/work','/work','--ro-bind',d,'/bridge','--tmpfs','/tmp','--proc','/proc','--dev','/dev','--chdir','/work']
  args=['/runtime/node','/app/bridge.mjs','/app/node_modules/.bin/claude','-p','--bare','--restricted','--strict-mcp-config','--tools','Read,Edit','--allowedTools','Read,Edit','--permission-mode','acceptEdits','--model',model,'--output-format','stream-json','--verbose','Use Read to inspect /work/task.txt. Return only JSON with id "readcal" and answer equal to the colour value.']
  r=subprocess.run(bubble+args,env=e,text=True,capture_output=True,timeout=90);ev=[json.loads(x) for x in r.stdout.splitlines() if x.startswith('{')];tools=[c.get('name') for x in ev if x.get('type')=='assistant' for c in x.get('message',{}).get('content',[]) if c.get('type')=='tool_use'];final=next((x for x in reversed(ev) if x.get('type')=='result'),{});print('claude tool',tools,'exit',r.returncode,'error',final.get('is_error'),'result',final.get('result'),'stderr',r.stderr[:250],flush=True)
  e2={'PATH':'/runtime:/usr/bin:/bin','HOME':'/work/home','STUDY_ROOT':'/work/home','STUDY_TOKEN':token,'STUDY_TOOLS':'1','NO_PROXY':'127.0.0.1,localhost'}
  pi=['/runtime/node','/app/bridge.mjs','/runtime/node','/app/pi.mjs']
  r2=subprocess.run(bubble+pi,env=e2,input=json.dumps(['Use read to inspect /work/task.txt. Return only JSON with id "pical" and answer equal to the colour value.'])+'\n',text=True,capture_output=True,timeout=90)
  lines=[json.loads(x) for x in r2.stdout.splitlines() if x.startswith('{')];print('pi events',[(x.get('type'),x.get('tool'),x.get('isError')) for x in lines if x.get('type','').startswith('tool_')], 'exit',r2.returncode,'result',str([x for x in lines if x.get('type')=='batch'])[:650], 'stderr',r2.stderr[:250],flush=True)
  for k in range(3):
   pathlib.Path(d+f'/work/s{k}').mkdir();pathlib.Path(d+f'/work/s{k}/task.txt').write_text('colour=blue\n')
  wire={'mode':'read','prompts':[f'Use read to inspect /work/s{k}/task.txt. Return only JSON with id "w{k}" and answer equal to colour.' for k in range(3)]}
  work=['/runtime/node','/app/bridge.mjs','/runtime/node','/app/pi-worker.mjs'];r=subprocess.run(bubble+work,env=e2,input=json.dumps(wire)+'\n',text=True,capture_output=True,timeout=90)
  print('worker exit',r.returncode,'output',r.stdout[:1600],'stderr',r.stderr[:500],flush=True)
 finally:p.terminate();p.wait()
```

## experiment.py

<!-- prettier-ignore -->
```python
import os,sys,json,time,random,secrets,subprocess,tempfile,pathlib,threading,psutil,concurrent.futures,statistics
ROOT='/workspace/claude-pi-study'; token=secrets.token_urlsafe(40);model='auto/hy4flash-free';out=ROOT+'/result.json';rng=random.Random(20261220); results=[];samples=[];roots={};lock=threading.Lock();running=True
base=tempfile.mkdtemp(dir=ROOT,prefix='run-');sock=base+'/proxy.sock';meta=open(ROOT+'/proxy-metadata.jsonl','w');env=dict(os.environ,STUDY_TOKEN=token,STUDY_MODEL=model,STUDY_SOCKET=sock,NODE_USE_ENV_PROXY='1',STUDY_LIMIT='140');proxy=subprocess.Popen(['node','--use-env-proxy',ROOT+'/proxy.mjs'],env=env,stdout=meta,stderr=subprocess.DEVNULL,text=True)
for _ in range(100):
 if os.path.exists(sock):break
 time.sleep(.05)
else:raise RuntimeError('proxy did not start')
def sample():
 while running:
  with lock:current=list(roots.items())
  for label,p in current:
   try:
    tree=[psutil.Process(p.pid)];tree+=tree[0].children(recursive=True);pss=uss=cpu=0
    for x in tree:
     try:m=x.memory_full_info();pss+=getattr(m,'pss',0);uss+=m.uss;c=x.cpu_times();cpu+=c.user+c.system
     except (psutil.Error,OSError):pass
    samples.append(dict(group=label,time=time.monotonic(),pss=pss,uss=uss,cpu=cpu,pids=[x.pid for x in tree]))
   except (psutil.Error,OSError):pass
  time.sleep(1)
thread=threading.Thread(target=sample);thread.start()
def bubble(work):return ['bwrap','--unshare-net','--die-with-parent','--ro-bind','/usr','/usr','--ro-bind','/lib','/lib','--ro-bind','/lib64','/lib64','--ro-bind','/bin','/bin','--dir','/runtime','--ro-bind','/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node','/runtime/node','--ro-bind',ROOT,'/app','--bind',work,'/work','--ro-bind',base,'/bridge','--tmpfs','/tmp','--proc','/proc','--dev','/dev','--chdir','/work']
def environment():return {'PATH':'/runtime:/usr/bin:/bin','HOME':'/work/home','STUDY_ROOT':'/work/home','STUDY_TOKEN':token,'ANTHROPIC_BASE_URL':'http://127.0.0.1:18470','ANTHROPIC_AUTH_TOKEN':token,'ANTHROPIC_API_KEY':token,'NO_PROXY':'127.0.0.1,localhost','DISABLE_TELEMETRY':'1','CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC':'1'}
def fixture(work):
 pathlib.Path(work+'/home').mkdir(parents=True,exist_ok=True)
 for i in range(3):
  pathlib.Path(work+f'/s{i}').mkdir(exist_ok=True);pathlib.Path(work+f'/s{i}/task.txt').write_text('colour=blue\n')
def prompt(mode,ident,path):
 if mode=='text':return f'Return only JSON with id "{ident}" and answer "42".'
 if mode=='read':return f'Use the file read tool to inspect {path}. Return only JSON with id "{ident}" and answer equal to the colour value.'
 return f'Use the file editing tool to change only colour=blue to colour=green in {path}. Return only JSON with id "{ident}" and answer "done".'
def valid(text,ident,answer):
 try:return json.loads(text)=={'id':ident,'answer':answer}
 except (ValueError,TypeError):return False
def claude_one(mode,ident,i,batch):
 work=f'{base}/a-{batch}-{i}';pathlib.Path(work+'/home').mkdir(parents=True);f=pathlib.Path(work+'/task.txt');f.write_text('colour=blue\n');args=['/runtime/node','/app/bridge.mjs','/app/node_modules/.bin/claude','-p','--bare','--restricted','--strict-mcp-config','--tools','' if mode=='text' else 'Read,Edit','--allowedTools','' if mode=='text' else 'Read,Edit','--permission-mode','acceptEdits','--model',model,'--output-format','stream-json','--verbose',prompt(mode,ident,'/work/task.txt')];t0=time.monotonic();p=subprocess.Popen(bubble(work)+args,env=environment(),stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
 with lock:roots[f'A{i}']=p
 try:
  stdout,_=p.communicate(timeout=120);duration=time.monotonic()-t0;ev=[json.loads(x) for x in stdout.splitlines() if x.startswith('{')];final=next((x for x in reversed(ev) if x.get('type')=='result'),{});used=[c.get('name') for x in ev if x.get('type')=='assistant' for c in x.get('message',{}).get('content',[]) if c.get('type')=='tool_use'];answer={'text':'42','read':'blue','edit':'done'}[mode];fileok=f.read_text()==('colour=green\n' if mode=='edit' else 'colour=blue\n');toolok=(not used if mode=='text' else ('Read' in used if mode=='read' else 'Edit' in used));return dict(id=ident,ok=p.returncode==0 and not final.get('is_error',True) and list((final.get('modelUsage') or {}).keys())==[model] and valid(final.get('result'),ident,answer) and fileok and toolok,elapsed=duration,tools=used,usage=final.get('usage'),model=list((final.get('modelUsage') or {}).keys()),exit=p.returncode)
 finally:
  if p.poll() is None:p.kill();p.wait()
  with lock:roots.pop(f'A{i}',None)
def spawn_pi(group,work):
 args=['/runtime/node','/app/bridge.mjs','/runtime/node','/app/pi-worker.mjs'];t0=time.monotonic();p=subprocess.Popen(bubble(work)+args,env=environment(),stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,bufsize=1)
 with lock:roots[group]=p
 line=p.stdout.readline();assert line and json.loads(line)['type']=='ready';return p,time.monotonic()-t0
def pi_batch(p,work,mode,ids):
 for i in range(3):pathlib.Path(work+f'/s{i}/task.txt').write_text('colour=blue\n')
 prompts=[prompt(mode,ids[i],f'/work/s{i}/task.txt') for i in range(3)];t=time.monotonic();p.stdin.write(json.dumps({'mode':mode,'prompts':prompts})+'\n');p.stdin.flush();line=p.stdout.readline();assert line;data=json.loads(line);assert data['type']=='batch';ends=[]
 for x in data['results']:
  i=x['session'];tools=[z['tool'] for z in data['events'] if z['session']==i and z['type']=='tool_execution_end' and not z.get('isError')];answer={'text':'42','read':'blue','edit':'done'}[mode];fileok=pathlib.Path(work+f'/s{i}/task.txt').read_text()==('colour=green\n' if mode=='edit' else 'colour=blue\n');toolok=not tools if mode=='text' else ('read' in tools if mode=='read' else 'edit' in tools);ends.append(dict(id=ids[i],ok=x['stop']=='stop' and x['model']==model and valid(x['text'],ids[i],answer) and fileok and toolok,elapsed=x['elapsed']/1000,first=None if x['first'] is None else x['first']/1000,tools=tools,usage=x['usage'],model=x['model']))
 return ends,time.monotonic()-t
def stop(p,g):
 p.stdin.close();p.wait(timeout=15)
 with lock:roots.pop(g,None)
workC=base+'/c';fixture(workC);persistent=None;failure=None
try:
 schedule=[]
 for mode in ['text','read','edit']:
  for b in range(3):
   order=['A','B','C'];rng.shuffle(order);schedule.append((mode,b,order))
 for round_no,(mode,b,order) in enumerate(schedule):
  print('round',round_no+1,mode,order,flush=True)
  for g in order:
   ids=[f'{g}-{round_no}-{i}-{rng.randrange(100000,999999)}' for i in range(3)];start=time.monotonic();wall=time.time();ready=None
   if g=='A':
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:tasks=list(pool.map(lambda i:claude_one(mode,ids[i],i,round_no),range(3)))
   else:
    work=workC if g=='C' else f'{base}/b-{round_no}'
    if g=='B':fixture(work)
    if g=='B' or persistent is None:
     p,ready=spawn_pi(g,work)
     if g=='C':persistent=p
    else:p=persistent
    tasks,tasktime=pi_batch(p,work,mode,ids)
    if g=='B':stop(p,g)
   entry={'group':g,'mode':mode,'round':round_no+1,'batch_seconds':time.monotonic()-start,'start_wall':wall,'end_wall':time.time(),'ready_seconds':ready,'tasks':tasks};results.append(entry);print(json.dumps({'group':g,'mode':mode,'round':round_no+1,'ok':sum(x['ok'] for x in tasks),'seconds':round(entry['batch_seconds'],2)}),flush=True)
   if any(not x['ok'] for x in tasks):failure=f'{g} {mode} round {round_no+1} failed';print('FAIL',failure,flush=True);raise RuntimeError(failure)
   json.dump({'results':results,'samples':samples,'schedule':schedule},open(out,'w'))
 print('P2 idle 300s started',flush=True);idle_start=time.monotonic();time.sleep(300);print('P2 idle complete',round(time.monotonic()-idle_start,2),flush=True)
 old=persistent.pid;stop(persistent,'C');persistent=None;p,ready=spawn_pi('C',workC);print('P2 restarted',old,p.pid,'ready',ready,flush=True);stop(p,'C')
except Exception as e:
 failure=str(e);print('stopped',failure,flush=True)
finally:
 running=False;thread.join();
 with lock:procs=list(roots.values())
 for p in procs:
  if p.poll() is None:p.terminate()
  try:p.wait(timeout=10)
  except subprocess.TimeoutExpired:p.kill()
 proxy.terminate();proxy.wait(timeout=10);meta.close();json.dump({'results':results,'samples':samples,'schedule':locals().get('schedule'),'failure':failure,'idle_start':locals().get('idle_start')},open(out,'w'));print('saved',out,flush=True)
```

## edit-study.py

<!-- prettier-ignore -->
```python
import os,sys,json,time,random,secrets,subprocess,tempfile,pathlib,threading,psutil,concurrent.futures,statistics
ROOT='/workspace/claude-pi-study'; token=secrets.token_urlsafe(40);model='auto/hy4flash-free';out=ROOT+'/edit-result.json';rng=random.Random(20261220); results=[];samples=[];roots={};lock=threading.Lock();running=True
base=tempfile.mkdtemp(dir=ROOT,prefix='run-');sock=base+'/proxy.sock';meta=open(ROOT+'/edit-proxy-metadata.jsonl','w');env=dict(os.environ,STUDY_TOKEN=token,STUDY_MODEL=model,STUDY_SOCKET=sock,NODE_USE_ENV_PROXY='1',STUDY_LIMIT='58');proxy=subprocess.Popen(['node','--use-env-proxy',ROOT+'/proxy.mjs'],env=env,stdout=meta,stderr=subprocess.DEVNULL,text=True)
for _ in range(100):
 if os.path.exists(sock):break
 time.sleep(.05)
else:raise RuntimeError('proxy did not start')
def sample():
 while running:
  with lock:current=list(roots.items())
  for label,p in current:
   try:
    tree=[psutil.Process(p.pid)];tree+=tree[0].children(recursive=True);pss=uss=cpu=0
    for x in tree:
     try:m=x.memory_full_info();pss+=getattr(m,'pss',0);uss+=m.uss;c=x.cpu_times();cpu+=c.user+c.system
     except (psutil.Error,OSError):pass
    samples.append(dict(group=label,time=time.monotonic(),pss=pss,uss=uss,cpu=cpu,pids=[x.pid for x in tree]))
   except (psutil.Error,OSError):pass
  time.sleep(1)
thread=threading.Thread(target=sample);thread.start()
def bubble(work):return ['bwrap','--unshare-net','--die-with-parent','--ro-bind','/usr','/usr','--ro-bind','/lib','/lib','--ro-bind','/lib64','/lib64','--ro-bind','/bin','/bin','--dir','/runtime','--ro-bind','/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node','/runtime/node','--ro-bind',ROOT,'/app','--bind',work,'/work','--ro-bind',base,'/bridge','--tmpfs','/tmp','--proc','/proc','--dev','/dev','--chdir','/work']
def environment():return {'PATH':'/runtime:/usr/bin:/bin','HOME':'/work/home','STUDY_ROOT':'/work/home','STUDY_TOKEN':token,'ANTHROPIC_BASE_URL':'http://127.0.0.1:18470','ANTHROPIC_AUTH_TOKEN':token,'ANTHROPIC_API_KEY':token,'NO_PROXY':'127.0.0.1,localhost','DISABLE_TELEMETRY':'1','CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC':'1'}
def fixture(work):
 pathlib.Path(work+'/home').mkdir(parents=True,exist_ok=True)
 for i in range(3):
  pathlib.Path(work+f'/s{i}').mkdir(exist_ok=True);pathlib.Path(work+f'/s{i}/task.txt').write_text('colour=blue\n')
def prompt(mode,ident,path):
 if mode=='text':return f'Return only JSON with id "{ident}" and answer "42".'
 if mode=='read':return f'Use the file read tool to inspect {path}. Return only JSON with id "{ident}" and answer equal to the colour value.'
 return f'Use the file editing tool to change only colour=blue to colour=green in {path}. Return only JSON with id "{ident}" and answer "done".'
def valid(text,ident,answer):
 try:return json.loads(text)=={'id':ident,'answer':answer}
 except (ValueError,TypeError):return False
def claude_one(mode,ident,i,batch):
 work=f'{base}/a-{batch}-{i}';pathlib.Path(work+'/home').mkdir(parents=True);f=pathlib.Path(work+'/task.txt');f.write_text('colour=blue\n');args=['/runtime/node','/app/bridge.mjs','/app/node_modules/.bin/claude','-p','--bare','--restricted','--strict-mcp-config','--tools','' if mode=='text' else 'Read,Edit','--allowedTools','' if mode=='text' else 'Read,Edit','--permission-mode','acceptEdits','--model',model,'--output-format','stream-json','--verbose',prompt(mode,ident,'/work/task.txt')];t0=time.monotonic();p=subprocess.Popen(bubble(work)+args,env=environment(),stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
 with lock:roots[f'A{i}']=p
 try:
  stdout,_=p.communicate(timeout=120);duration=time.monotonic()-t0;ev=[json.loads(x) for x in stdout.splitlines() if x.startswith('{')];final=next((x for x in reversed(ev) if x.get('type')=='result'),{});used=[c.get('name') for x in ev if x.get('type')=='assistant' for c in x.get('message',{}).get('content',[]) if c.get('type')=='tool_use'];answer={'text':'42','read':'blue','edit':'done'}[mode];fileok=f.read_text()==('colour=green\n' if mode=='edit' else 'colour=blue\n');toolok=(not used if mode=='text' else ('Read' in used if mode=='read' else 'Edit' in used));return dict(id=ident,ok=p.returncode==0 and not final.get('is_error',True) and list((final.get('modelUsage') or {}).keys())==[model] and valid(final.get('result'),ident,answer) and fileok and toolok,elapsed=duration,tools=used,usage=final.get('usage'),model=list((final.get('modelUsage') or {}).keys()),exit=p.returncode)
 finally:
  if p.poll() is None:p.kill();p.wait()
  with lock:roots.pop(f'A{i}',None)
def spawn_pi(group,work):
 args=['/runtime/node','/app/bridge.mjs','/runtime/node','/app/pi-worker.mjs'];t0=time.monotonic();p=subprocess.Popen(bubble(work)+args,env=environment(),stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,bufsize=1)
 with lock:roots[group]=p
 line=p.stdout.readline();assert line and json.loads(line)['type']=='ready';return p,time.monotonic()-t0
def pi_batch(p,work,mode,ids):
 for i in range(3):pathlib.Path(work+f'/s{i}/task.txt').write_text('colour=blue\n')
 prompts=[prompt(mode,ids[i],f'/work/s{i}/task.txt') for i in range(3)];t=time.monotonic();p.stdin.write(json.dumps({'mode':mode,'prompts':prompts})+'\n');p.stdin.flush();line=p.stdout.readline();assert line;data=json.loads(line);assert data['type']=='batch';ends=[]
 for x in data['results']:
  i=x['session'];tools=[z['tool'] for z in data['events'] if z['session']==i and z['type']=='tool_execution_end' and not z.get('isError')];answer={'text':'42','read':'blue','edit':'done'}[mode];fileok=pathlib.Path(work+f'/s{i}/task.txt').read_text()==('colour=green\n' if mode=='edit' else 'colour=blue\n');toolok=not tools if mode=='text' else ('read' in tools if mode=='read' else 'edit' in tools);ends.append(dict(id=ids[i],ok=x['stop']=='stop' and x['model']==model and valid(x['text'],ids[i],answer) and fileok and toolok,elapsed=x['elapsed']/1000,first=None if x['first'] is None else x['first']/1000,tools=tools,usage=x['usage'],model=x['model']))
 return ends,time.monotonic()-t
def stop(p,g):
 p.stdin.close();p.wait(timeout=15)
 with lock:roots.pop(g,None)
workC=base+'/c';fixture(workC);persistent=None;failure=None
try:
 schedule=[]
 for mode in ['edit']:
  for b in range(3):
   order=['A','B','C'];rng.shuffle(order);schedule.append((mode,b,order))
 for round_no,(mode,b,order) in enumerate(schedule):
  print('round',round_no+1,mode,order,flush=True)
  for g in order:
   ids=[f'{g}-{round_no}-{i}-{rng.randrange(100000,999999)}' for i in range(3)];start=time.monotonic();wall=time.time();ready=None
   if g=='A':
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:tasks=list(pool.map(lambda i:claude_one(mode,ids[i],i,round_no),range(3)))
   else:
    work=workC if g=='C' else f'{base}/b-{round_no}'
    if g=='B':fixture(work)
    if g=='B' or persistent is None:
     p,ready=spawn_pi(g,work)
     if g=='C':persistent=p
    else:p=persistent
    tasks,tasktime=pi_batch(p,work,mode,ids)
    if g=='B':stop(p,g)
   entry={'group':g,'mode':mode,'round':round_no+1,'batch_seconds':time.monotonic()-start,'start_wall':wall,'end_wall':time.time(),'ready_seconds':ready,'tasks':tasks};results.append(entry);print(json.dumps({'group':g,'mode':mode,'round':round_no+1,'ok':sum(x['ok'] for x in tasks),'seconds':round(entry['batch_seconds'],2)}),flush=True)
   if any(not x['ok'] for x in tasks):failure=f'{g} {mode} round {round_no+1} failed';print('FAIL',failure,flush=True);raise RuntimeError(failure)
   json.dump({'results':results,'samples':samples,'schedule':schedule},open(out,'w'))
 print('P2 idle 300s started',flush=True);idle_start=time.monotonic();time.sleep(300);print('P2 idle complete',round(time.monotonic()-idle_start,2),flush=True)
 old=persistent.pid;stop(persistent,'C');persistent=None;p,ready=spawn_pi('C',workC);print('P2 restarted',old,p.pid,'ready',ready,flush=True);stop(p,'C')
except Exception as e:
 failure=str(e);print('stopped',failure,flush=True)
finally:
 running=False;thread.join();
 with lock:procs=list(roots.values())
 for p in procs:
  if p.poll() is None:p.terminate()
  try:p.wait(timeout=10)
  except subprocess.TimeoutExpired:p.kill()
 proxy.terminate();proxy.wait(timeout=10);meta.close();json.dump({'results':results,'samples':samples,'schedule':locals().get('schedule'),'failure':failure,'idle_start':locals().get('idle_start')},open(out,'w'));print('saved',out,flush=True)
```

## remaining-study.py

<!-- prettier-ignore -->
```python
import os,sys,json,time,random,secrets,subprocess,tempfile,pathlib,threading,psutil,concurrent.futures,statistics
ROOT='/workspace/claude-pi-study'; token=secrets.token_urlsafe(40);model='auto/hy4flash-free';out=ROOT+'/remaining-result.json';rng=random.Random(20261220); results=[];samples=[];roots={};lock=threading.Lock();running=True
base=tempfile.mkdtemp(dir=ROOT,prefix='run-');sock=base+'/proxy.sock';meta=open(ROOT+'/remaining-proxy-metadata.jsonl','w');env=dict(os.environ,STUDY_TOKEN=token,STUDY_MODEL=model,STUDY_SOCKET=sock,NODE_USE_ENV_PROXY='1',STUDY_LIMIT='49');proxy=subprocess.Popen(['node','--use-env-proxy',ROOT+'/proxy.mjs'],env=env,stdout=meta,stderr=subprocess.DEVNULL,text=True)
for _ in range(100):
 if os.path.exists(sock):break
 time.sleep(.05)
else:raise RuntimeError('proxy did not start')
def sample():
 while running:
  with lock:current=list(roots.items())
  for label,p in current:
   try:
    tree=[psutil.Process(p.pid)];tree+=tree[0].children(recursive=True);pss=uss=cpu=0
    for x in tree:
     try:m=x.memory_full_info();pss+=getattr(m,'pss',0);uss+=m.uss;c=x.cpu_times();cpu+=c.user+c.system
     except (psutil.Error,OSError):pass
    samples.append(dict(group=label,time=time.monotonic(),pss=pss,uss=uss,cpu=cpu,pids=[x.pid for x in tree]))
   except (psutil.Error,OSError):pass
  time.sleep(1)
thread=threading.Thread(target=sample);thread.start()
def bubble(work):return ['bwrap','--unshare-net','--die-with-parent','--ro-bind','/usr','/usr','--ro-bind','/lib','/lib','--ro-bind','/lib64','/lib64','--ro-bind','/bin','/bin','--dir','/runtime','--ro-bind','/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node','/runtime/node','--ro-bind',ROOT,'/app','--bind',work,'/work','--ro-bind',base,'/bridge','--tmpfs','/tmp','--proc','/proc','--dev','/dev','--chdir','/work']
def environment():return {'PATH':'/runtime:/usr/bin:/bin','HOME':'/work/home','STUDY_ROOT':'/work/home','STUDY_TOKEN':token,'ANTHROPIC_BASE_URL':'http://127.0.0.1:18470','ANTHROPIC_AUTH_TOKEN':token,'ANTHROPIC_API_KEY':token,'NO_PROXY':'127.0.0.1,localhost','DISABLE_TELEMETRY':'1','CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC':'1'}
def fixture(work):
 pathlib.Path(work+'/home').mkdir(parents=True,exist_ok=True)
 for i in range(3):
  pathlib.Path(work+f'/s{i}').mkdir(exist_ok=True);pathlib.Path(work+f'/s{i}/task.txt').write_text('colour=blue\n')
def prompt(mode,ident,path):
 if mode=='text':return f'Return only JSON with id "{ident}" and answer "42".'
 if mode=='read':return f'Use the file read tool to inspect {path}. Return only JSON with id "{ident}" and answer equal to the colour value.'
 return f'Use the file editing tool to change only colour=blue to colour=green in {path}. Return only JSON with id "{ident}" and answer "done".'
def valid(text,ident,answer):
 try:return json.loads(text)=={'id':ident,'answer':answer}
 except (ValueError,TypeError):return False
def claude_one(mode,ident,i,batch):
 work=f'{base}/a-{batch}-{i}';pathlib.Path(work+'/home').mkdir(parents=True);f=pathlib.Path(work+'/task.txt');f.write_text('colour=blue\n');args=['/runtime/node','/app/bridge.mjs','/app/node_modules/.bin/claude','-p','--bare','--restricted','--strict-mcp-config','--tools','' if mode=='text' else 'Read,Edit','--allowedTools','' if mode=='text' else 'Read,Edit','--permission-mode','acceptEdits','--model',model,'--output-format','stream-json','--verbose',prompt(mode,ident,'/work/task.txt')];t0=time.monotonic();p=subprocess.Popen(bubble(work)+args,env=environment(),stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
 with lock:roots[f'A{i}']=p
 try:
  stdout,_=p.communicate(timeout=120);duration=time.monotonic()-t0;ev=[json.loads(x) for x in stdout.splitlines() if x.startswith('{')];final=next((x for x in reversed(ev) if x.get('type')=='result'),{});used=[c.get('name') for x in ev if x.get('type')=='assistant' for c in x.get('message',{}).get('content',[]) if c.get('type')=='tool_use'];answer={'text':'42','read':'blue','edit':'done'}[mode];fileok=f.read_text()==('colour=green\n' if mode=='edit' else 'colour=blue\n');toolok=(not used if mode=='text' else ('Read' in used if mode=='read' else 'Edit' in used));return dict(id=ident,ok=p.returncode==0 and not final.get('is_error',True) and list((final.get('modelUsage') or {}).keys())==[model] and valid(final.get('result'),ident,answer) and fileok and toolok,elapsed=duration,tools=used,usage=final.get('usage'),model=list((final.get('modelUsage') or {}).keys()),exit=p.returncode)
 finally:
  if p.poll() is None:p.kill();p.wait()
  with lock:roots.pop(f'A{i}',None)
def spawn_pi(group,work):
 args=['/runtime/node','/app/bridge.mjs','/runtime/node','/app/pi-worker.mjs'];t0=time.monotonic();p=subprocess.Popen(bubble(work)+args,env=environment(),stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,bufsize=1)
 with lock:roots[group]=p
 line=p.stdout.readline();assert line and json.loads(line)['type']=='ready';return p,time.monotonic()-t0
def pi_batch(p,work,mode,ids):
 for i in range(3):pathlib.Path(work+f'/s{i}/task.txt').write_text('colour=blue\n')
 prompts=[prompt(mode,ids[i],f'/work/s{i}/task.txt') for i in range(3)];t=time.monotonic();p.stdin.write(json.dumps({'mode':mode,'prompts':prompts})+'\n');p.stdin.flush();line=p.stdout.readline();assert line;data=json.loads(line);assert data['type']=='batch';ends=[]
 for x in data['results']:
  i=x['session'];tools=[z['tool'] for z in data['events'] if z['session']==i and z['type']=='tool_execution_end' and not z.get('isError')];answer={'text':'42','read':'blue','edit':'done'}[mode];fileok=pathlib.Path(work+f'/s{i}/task.txt').read_text()==('colour=green\n' if mode=='edit' else 'colour=blue\n');toolok=not tools if mode=='text' else ('read' in tools if mode=='read' else 'edit' in tools);ends.append(dict(id=ids[i],ok=x['stop']=='stop' and x['model']==model and valid(x['text'],ids[i],answer) and fileok and toolok,elapsed=x['elapsed']/1000,first=None if x['first'] is None else x['first']/1000,tools=tools,usage=x['usage'],model=x['model']))
 return ends,time.monotonic()-t
def stop(p,g):
 p.stdin.close();p.wait(timeout=15)
 with lock:roots.pop(g,None)
workC=base+'/c';fixture(workC);persistent=None;failure=None;disabled=set()
try:
 schedule=[]
 for mode in ['edit']:
  for b in range(3):
   order=['A','C'];rng.shuffle(order);schedule.append((mode,b,order))
 for round_no,(mode,b,order) in enumerate(schedule):
  print('round',round_no+1,mode,order,flush=True)
  for g in order:
   if g in disabled:continue
   ids=[f'{g}-{round_no}-{i}-{rng.randrange(100000,999999)}' for i in range(3)];start=time.monotonic();wall=time.time();ready=None
   if g=='A':
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:tasks=list(pool.map(lambda i:claude_one(mode,ids[i],i,round_no),range(3)))
   else:
    work=workC if g=='C' else f'{base}/b-{round_no}'
    if g=='B':fixture(work)
    if g=='B' or persistent is None:
     p,ready=spawn_pi(g,work)
     if g=='C':persistent=p
    else:p=persistent
    tasks,tasktime=pi_batch(p,work,mode,ids)
    if g=='B':stop(p,g)
   entry={'group':g,'mode':mode,'round':round_no+1,'batch_seconds':time.monotonic()-start,'start_wall':wall,'end_wall':time.time(),'ready_seconds':ready,'tasks':tasks};results.append(entry);print(json.dumps({'group':g,'mode':mode,'round':round_no+1,'ok':sum(x['ok'] for x in tasks),'seconds':round(entry['batch_seconds'],2)}),flush=True)
   if any(not x['ok'] for x in tasks):
    failure=f'{g} {mode} round {round_no+1} failed';print('FAIL',failure,flush=True);disabled.add(g)
    if g=='C' and persistent is not None:stop(persistent,'C');persistent=None
   json.dump({'results':results,'samples':samples,'schedule':schedule},open(out,'w'))
 if persistent is not None:
  print('P2 idle 300s started',flush=True);idle_start=time.monotonic();time.sleep(300);print('P2 idle complete',round(time.monotonic()-idle_start,2),flush=True)
  old=persistent.pid;stop(persistent,'C');persistent=None;p,ready=spawn_pi('C',workC);print('P2 restarted',old,p.pid,'ready',ready,flush=True);stop(p,'C')
except Exception as e:
 failure=str(e);print('stopped',failure,flush=True)
finally:
 running=False;thread.join();
 with lock:procs=list(roots.values())
 for p in procs:
  if p.poll() is None:p.terminate()
  try:p.wait(timeout=10)
  except subprocess.TimeoutExpired:p.kill()
 proxy.terminate();proxy.wait(timeout=10);meta.close();json.dump({'results':results,'samples':samples,'schedule':locals().get('schedule'),'failure':failure,'idle_start':locals().get('idle_start')},open(out,'w'));print('saved',out,flush=True)
```

## idle-control.py

<!-- prettier-ignore -->
```python
import os,subprocess,secrets,tempfile,pathlib,json,time,psutil
root='/workspace/claude-pi-study';token=secrets.token_urlsafe(40);base=tempfile.mkdtemp(dir=root,prefix='idle-');sock=base+'/proxy.sock';work=base+'/work';pathlib.Path(work+'/home').mkdir(parents=True)
for i in range(3):pathlib.Path(work+f'/s{i}').mkdir();pathlib.Path(work+f'/s{i}/task.txt').write_text('colour=blue\n')
env=dict(os.environ,STUDY_TOKEN=token,STUDY_MODEL='auto/hy4flash-free',STUDY_SOCKET=sock,STUDY_LIMIT='5',NODE_USE_ENV_PROXY='1');log=open(root+'/idle-proxy-metadata.jsonl','w');proxy=subprocess.Popen(['node','--use-env-proxy',root+'/proxy.mjs'],env=env,stdout=log,stderr=subprocess.DEVNULL,text=True)
for _ in range(100):
 if os.path.exists(sock):break
 time.sleep(.05)
else:raise RuntimeError('proxy start')
e={'PATH':'/runtime:/usr/bin:/bin','HOME':'/work/home','STUDY_ROOT':'/work/home','STUDY_TOKEN':token,'NO_PROXY':'127.0.0.1,localhost'}
cmd=['bwrap','--unshare-net','--die-with-parent','--ro-bind','/usr','/usr','--ro-bind','/lib','/lib','--ro-bind','/lib64','/lib64','--ro-bind','/bin','/bin','--dir','/runtime','--ro-bind','/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node','/runtime/node','--ro-bind',root,'/app','--bind',work,'/work','--ro-bind',base,'/bridge','--tmpfs','/tmp','--proc','/proc','--dev','/dev','--chdir','/work','/runtime/node','/app/bridge.mjs','/runtime/node','/app/pi-worker.mjs']
def start():
 t=time.monotonic();p=subprocess.Popen(cmd,env=e,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True);assert json.loads(p.stdout.readline())['type']=='ready';return p,time.monotonic()-t
def tree(p):
 pr=psutil.Process(p.pid);nodes=[pr]+pr.children(recursive=True);m=[x.memory_full_info() for x in nodes];c=[x.cpu_times() for x in nodes];return {'pss':sum(getattr(x,'pss',0) for x in m),'uss':sum(x.uss for x in m),'cpu':sum(x.user+x.system for x in c),'pids':[x.pid for x in nodes]}
p=None;res={}
try:
 p,ready=start();ids=['idle-a','idle-b','idle-c'];p.stdin.write(json.dumps({'mode':'text','prompts':[f'Return only JSON with id "{x}" and answer "42".' for x in ids]})+'\n');p.stdin.flush();batch=json.loads(p.stdout.readline());actual=[]
 for x in batch['results']:
  try:actual.append(x['stop']=='stop' and json.loads(x['text'])=={'id':ids[x['session']],'answer':'42'})
  except (ValueError,KeyError):actual.append(False)
 res={'seed_correct':actual,'startup_seconds':ready,'original_pid':p.pid,'idle':[]};print('seed',actual,flush=True);t0=time.monotonic()
 for seconds in [1,30,60,300]:
  time.sleep(max(0,t0+seconds-time.monotonic()));assert p.poll() is None;item=tree(p);item['elapsed']=time.monotonic()-t0;res['idle'].append(item);print('idle',seconds,flush=True)
 p.stdin.close();rc=p.wait(timeout=15);res['exit']=rc;old=p.pid;p=None;p,ready=start();res.update(new_pid=p.pid,restart_seconds=ready,different_pid=p.pid!=old);p.stdin.close();p.wait(timeout=15);p=None
finally:
 if p and p.poll() is None:p.terminate();p.wait(timeout=5)
 proxy.terminate();proxy.wait(timeout=5);log.close();json.dump(res,open(root+'/idle-result.json','w'));print('idle control saved',flush=True)
```
