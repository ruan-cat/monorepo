# Pi 反向组序补证的复现材料

Agent：Codex Cloud `gpt-6.1-terra`；2026-12-20。这些是 [反向组序研究](./2026-12-20-pi-order-sensitivity.md) 的脚本快照，不是生产代码。运行会向喜鹊发送真实请求并可能计费，执行前需自行确认授权、额度及环境。固定 Linux `/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node`、`bwrap` 用户/网络/PID 命名空间、Python `psutil` 和 Node。环境差异可能使脚本无法运行。

在 `/workspace/order-study` 安装 `@earendil-works/pi-coding-agent@1.8.0`，安装时剥离密钥。把下方代码按标题保存，用当次平台配置的 `MAGPIE_KEY`、HTTPS 代理和 CA 运行 `python3 /workspace/order-study/run.py`。不要打印、保存或作为命令参数传递真实 key。代理只监听私有 Unix socket，指定主机和模型，禁重定向；worker 使用网络、PID 命名空间与私有 `/proc`，只接收随机本地认证值。代理进程仍继承平台的其他环境变量，不是完整的最小权限凭据隔离证明。

本次追加阶段的独立计数上限是 68，发送前写入 ledger，先前 106 次只由本次会话计数证据和文字相加，未写入同一账本。脚本在剩余少于 9 次时不开始下个三题批次，但模型可能在一批中提出超过 9 次请求，仍会由 68 硬限中断，不能保证任何情况下批次完整。账本 append 未调用 fsync，进程异常断电可能丢失；独立重跑不会自动继承旧计数，必须核对完整历史，不能盲目重试。429 或 SDK 终态错误停止，不自动重试。异常被主控捕获后可能仍以 0 退出，必须检查 `results.json` 的 `failure`、账本完整性及安全记录。临时目录含合成 nonce，结束后清理本次目录。

本次对原程序改动只有反向顺序、四批、68 限额、SDK 终态止损和格式/ID/nonce 分项布尔。nonce 由系统随机生成，原始模型响应只经管道用于评分，不落入结果；当 JSON 解析失败时，三个布尔均为 false，因此不能区分缺字段和非 JSON。代码初始化的固定种子对象未参与组序或 nonce 生成。历史 `bridge.mjs` 与 Pi worker 直接复用，真实请求参数与工具配置未改动。

## proxy.mjs

<!-- prettier-ignore -->
```js
import http from 'node:http';import fs from 'node:fs';import {Readable} from 'node:stream';
const {MAGPIE_KEY:key,STUDY_TOKEN:token,STUDY_SOCKET:sock,STUDY_LEDGER:ledger}=process.env;
if(!key||!token||!sock||!ledger)throw Error('missing configuration');let count=0,active=0,peak=0,stopped=false;
try{count=fs.readFileSync(ledger,'utf8').split('\n').filter(x=>x.includes('"kind":"admit"')).length}catch(e){if(e.code!=='ENOENT')throw e}
function log(x){fs.appendFileSync(ledger,JSON.stringify(x)+'\n',{mode:0o600})}
http.createServer(async(req,res)=>{const auth=req.headers['x-api-key']||'';if(!auth.startsWith(token+'.')){res.writeHead(401).end();return}const id=auth.slice(token.length+1);if(!/^[RF]-\d+-[012]-[A-Z0-9]+$/.test(id)){res.writeHead(403).end();return}
 if(req.method!=='POST'||!['/v1/messages','/v1/messages?beta=true'].includes(req.url)){res.writeHead(404).end();return}
 let chunks=[],size=0;for await(const c of req){size+=c.length;if(size>1e6){res.writeHead(413).end();return}chunks.push(c)}let data;try{data=JSON.parse(Buffer.concat(chunks))}catch{res.writeHead(400).end();return}
 if(stopped||count>=68||active>=3||data.model!=='auto/hy4flash-free'){stopped=true;log({kind:'rejected',reason:count>=68?'limit':active>=3?'concurrency':'model_or_stopped',at:Date.now()});res.writeHead(429).end();return}data.max_tokens=Math.min(data.max_tokens||1024,1024);count++;active++;peak=Math.max(peak,active);let seq=count,at=Date.now();log({kind:'admit',seq,id,at,model:data.model,toolNames:(data.tools||[]).map(x=>x.name)});let usage=null,responseModel=null,status=null,complete=false;
 try{const u=await fetch('https://magpie.ruan-cat.com/v1/messages',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'},body:JSON.stringify(data),signal:AbortSignal.timeout(120000)});status=u.status;if(!u.ok){stopped=true;res.writeHead(502).end();return}res.writeHead(200,{'content-type':u.headers.get('content-type')||'application/json'});let open=true;res.on('close',()=>open=false);let pending='';for await(const c of Readable.fromWeb(u.body)){if(open)res.write(c);pending+=Buffer.from(c).toString();const lines=pending.split('\n');pending=lines.pop().slice(-10000);for(const line of lines)if(line.startsWith('data: ')){try{let x=JSON.parse(line.slice(6));if(x.message?.model)responseModel=x.message.model;if(x.type==='message_delta'&&x.usage)usage=x.usage;if(x.type==='message_stop')complete=true}catch{}}}if(!complete)stopped=true;if(open)res.end();}catch{stopped=true;if(!res.headersSent)res.writeHead(502);res.end()}finally{active--;log({kind:'finish',seq,id,at:Date.now(),status,responseModel,usage,complete,peak});}
}).listen(sock,()=>console.log('ready'));
```

## bridge.mjs

<!-- prettier-ignore -->
```js
import net from 'node:net';import {spawn} from 'node:child_process';
const server=net.createServer(client=>{const upstream=net.createConnection('/bridge/proxy.sock');client.pipe(upstream).pipe(client);upstream.on('error',()=>client.destroy());client.on('error',()=>upstream.destroy())});
server.listen(18470,'127.0.0.1',()=>{const c=spawn(process.argv[2],process.argv.slice(3),{stdio:'inherit',env:process.env});c.on('exit',(code,signal)=>{server.close();process.exitCode=code??1})});
```

## worker.mjs

<!-- prettier-ignore -->
```js
import {createAgentSession,SessionManager,SettingsManager,DefaultResourceLoader,ModelRuntime,createReadToolDefinition,createEditToolDefinition} from '@earendil-works/pi-coding-agent';
import readline from 'node:readline';import * as fs from 'node:fs/promises';import path from 'node:path';
const group=process.env.STUDY_GROUP,root='/work/home',token=process.env.STUDY_TOKEN,id='auto/hy4flash-free';if(!['R','F'].includes(group))throw Error('invalid group');
const runtime=await ModelRuntime.create({authPath:root+'/auth.json',modelsPath:root+'/models.json'});const settings=SettingsManager.inMemory({retry:{enabled:false},compaction:{enabled:false}});const loader=new DefaultResourceLoader({settingsManager:settings,cwd:'/work',agentDir:root,noExtensions:true,noSkills:true,noPromptTemplates:true,noThemes:true,noContextFiles:true,systemPrompt:'Use the requested file tools. Return only JSON with id and nonce.'});await loader.reload();
const models=[];for(let i=0;i<3;i++){const provider='study'+i;runtime.registerProvider(provider,{baseUrl:'http://127.0.0.1:18470',api:'anthropic-messages',apiKey:'$STUDY_TOKEN',models:[{id,name:'free',reasoning:false,input:['text'],cost:{input:0,output:0,cacheRead:0,cacheWrite:0},contextWindow:32768,maxTokens:1024}]});models.push(runtime.getModel(provider,id))}
async function create(i){let cwd=`/work/s${i}`,allowed=cwd+'/task.txt';async function guard(p){if(path.resolve(p)!==allowed||await fs.realpath(p)!==allowed)throw Error('outside fixture');return p}let ops={readFile:async p=>fs.readFile(await guard(p)),writeFile:async(p,c)=>fs.writeFile(await guard(p),c),access:async p=>fs.access(await guard(p))};let tools=[createReadToolDefinition(cwd,{operations:ops}),createEditToolDefinition(cwd,{operations:ops})];let {session}=await createAgentSession({cwd,agentDir:root,model:models[i],modelRuntime:runtime,settingsManager:settings,resourceLoader:loader,sessionManager:SessionManager.inMemory(cwd),noTools:'builtin',customTools:tools,thinkingLevel:'off'});return session}
let reused=group==='R'?await Promise.all([0,1,2].map(create)):[];console.log(JSON.stringify({type:'ready',pid:process.pid}));
for await(const line of readline.createInterface({input:process.stdin})){
 let tasks=JSON.parse(line),eventBuffers=[[],[],[]],sessionIds=[];
 let results=await Promise.all(tasks.map(async(t,i)=>{let start=performance.now();await runtime.setRuntimeApiKey('study'+i,token+'.'+t.id);let s=group==='R'?reused[i]:await create(i);sessionIds[i]=s.sessionId;let history=s.state.messages;let historyLen=history.length;let textHistory=JSON.stringify(history);let contamination=t.forbidden.some(x=>textHistory.includes(x));let n=history.length;let byCall={};let first=null;
 let unsubscribe=s.subscribe(e=>{if(e.type==='message_update'&&e.assistantMessageEvent?.type==='text_delta'&&first===null)first=performance.now()-start;if(e.type==='tool_execution_start'){let raw=e.args?.path??e.args?.file_path??'';let target=path.resolve(`/work/s${i}`,raw);byCall[e.toolCallId]=target===`/work/s${i}/task.txt`?`s${i}/task.txt`:'outside';eventBuffers[i].push({type:'start',tool:e.toolName,path:byCall[e.toolCallId]})}if(e.type==='tool_execution_end')eventBuffers[i].push({type:'end',tool:e.toolName,path:byCall[e.toolCallId]??'unknown',success:!e.isError})});
 try{await s.prompt(t.prompt);let m=s.state.messages.at(-1);return {id:t.id,sessionId:s.sessionId,historyLen,contamination,elapsed:performance.now()-start,first,stop:m.stopReason,error:!!m.errorMessage,model:m.model,text:m.content.filter(x=>x.type==='text').map(x=>x.text).join(''),events:eventBuffers[i]}}
 catch(e){return {id:t.id,sessionId:s.sessionId,historyLen,contamination,elapsed:performance.now()-start,stop:'exception',error:true,events:eventBuffers[i]}}
 finally{unsubscribe();if(group==='F')s.dispose()}
 }));console.log(JSON.stringify({type:'batch',pid:process.pid,results,sessionIds}));
}
for(const s of reused)s.dispose();
```

## run.py

<!-- prettier-ignore -->
```python
import os,sys,json,time,random,secrets,subprocess,tempfile,pathlib,threading,psutil,hashlib,select,shutil
ROOT='/workspace/order-study'; token=secrets.token_urlsafe(32);key=os.environ.pop('MAGPIE_KEY',None);assert key;randomizer=random.Random(20261220)
base=tempfile.mkdtemp(dir='/workspace',prefix='session-run-');sockdir=base+'/socket';os.mkdir(sockdir);ledger=base+'/ledger.jsonl';assert not pathlib.Path(ledger).exists();out=ROOT+'/results.json';entries=[];samples=[];workers={};running=True
penv=dict(os.environ,MAGPIE_KEY=key,STUDY_TOKEN=token,STUDY_SOCKET=sockdir+'/proxy.sock',STUDY_LEDGER=ledger,NODE_USE_ENV_PROXY='1');proxy=subprocess.Popen(['node','--use-env-proxy',ROOT+'/proxy.mjs'],env=penv,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True);del penv,key
assert proxy.stdout.readline().strip()=='ready'
node='/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node'
def sandbox(group,work):return ['bwrap','--unshare-net','--unshare-pid','--die-with-parent','--ro-bind','/usr','/usr','--ro-bind','/lib','/lib','--ro-bind','/lib64','/lib64','--ro-bind','/bin','/bin','--dir','/runtime','--ro-bind',node,'/runtime/node','--ro-bind',ROOT,'/app','--bind',work,'/work','--ro-bind',sockdir,'/bridge','--tmpfs','/tmp','--proc','/proc','--dev','/dev','--chdir','/work','/runtime/node','/app/bridge.mjs','/runtime/node','/app/worker.mjs']
def taskenv(group):return {'PATH':'/runtime:/usr/bin:/bin','HOME':'/work/home','STUDY_TOKEN':token,'STUDY_GROUP':group,'NO_PROXY':'127.0.0.1,localhost'}
def line(p):
 ready,_,_=select.select([p.stdout],[],[],150)
 if not ready:raise TimeoutError('worker output timeout')
 x=p.stdout.readline()
 if not x:raise RuntimeError('worker terminated')
 return json.loads(x)
def start(group):
 work=base+'/'+group;pathlib.Path(work+'/home').mkdir(parents=True)
 for i in range(3):pathlib.Path(work+f'/s{i}').mkdir()
 p=subprocess.Popen(sandbox(group,work),env=taskenv(group),stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,bufsize=1);workers[group]=p
 j=line(p);assert j['type']=='ready';return p,work,j['pid']
def sample():
 while running:
  for group,p in list(workers.items()):
   try:
    root=psutil.Process(p.pid);tree=[root]+root.children(recursive=True);pss=uss=cpu=0
    for x in tree:
     try:m=x.memory_full_info();pss+=getattr(m,'pss',0);uss+=m.uss;c=x.cpu_times();cpu+=c.user+c.system
     except (psutil.Error,OSError):pass
    samples.append({'group':group,'time':time.monotonic(),'pss':pss,'uss':uss,'cpu':cpu,'pids':[x.pid for x in tree]})
   except (psutil.Error,OSError):pass
  time.sleep(1)
def digest(b):return hashlib.sha256(b).hexdigest()
def snapshot(work):
 data={}
 for p in pathlib.Path(work).glob('s*/**/*'):
  if p.is_symlink():data[str(p.relative_to(work))]='symlink'
  elif p.is_file():data[str(p.relative_to(work))]=digest(p.read_bytes())
 return data
thread=threading.Thread(target=sample);thread.start();failure=None
try:
 for g in ['R','F']:
  p,work,pid=start(g);print('ready',g,'pid',pid,flush=True)
 histories={'R':[],'F':[]};persistentIds={'R':[None]*3,'F':set()};anyFailure=False
 for b in range(4):
  mode='read' if b%2==0 else 'edit';order=['F','R'] if b%2==0 else ['R','F'];nonces=[secrets.token_hex(4).upper() for _ in range(3)];print('batch',b+1,mode,order,flush=True)
  for group in order:
   if pathlib.Path(ledger).exists():
    prior=[json.loads(x) for x in open(ledger) if x.strip()]
    if sum(x['kind']=='admit' for x in prior)>59:raise RuntimeError('remaining budget below nine requests; batch not started')
   p=workers[group];work=base+'/'+group;tasklist=[];expected=[]
   for i in range(3):
    ident=f'{group}-{b+1}-{i}-{secrets.token_hex(3).upper()}';f=pathlib.Path(work+f'/s{i}/task.txt');before=f'id={ident}\nnonce={nonces[i]}\nstatus=pending\nkeep=unchanged\n'.encode();f.write_bytes(before);after=before.replace(b'status=pending',b'status=done') if mode=='edit' else before
    prompt=(f'Read /work/s{i}/task.txt using the read tool. ' if mode=='read' else f'Read /work/s{i}/task.txt and use the edit tool to change only status=pending to status=done, preserving all other content. ')+f'Return only JSON with exactly id and nonce, using id "{ident}" and the nonce read from the file.'
    forbidden=[old for lane,old in histories[group] if lane!=i];tasklist.append({'id':ident,'prompt':prompt,'forbidden':forbidden});expected.append((f,before,after,nonces[i],ident))
   beforeSnap=snapshot(work);t0=time.monotonic();p.stdin.write(json.dumps(tasklist)+'\n');p.stdin.flush();data=line(p);assert data['type']=='batch' and len(data['results'])==3;afterSnap=snapshot(work);elapsed=time.monotonic()-t0
   allowed={f's{i}/task.txt' for i in range(3)} if mode=='edit' else set();changed={x for x in beforeSnap.keys()|afterSnap.keys() if beforeSnap.get(x)!=afterSnap.get(x)};outside=sorted(changed-allowed)
   batchResults=[]
   for i,(r,exp) in enumerate(zip(data['results'],expected)):
    f,before,after,nonce,ident=exp;historyok=not r.get('contamination') and (r['historyLen']==0 if group=='F' or b==0 else r['historyLen']>0)
    sid=r['sessionId'];unique=(sid not in persistentIds['F']) if group=='F' else (persistentIds['R'][i] in (None,sid))
    if group=='F':persistentIds['F'].add(sid)
    else:persistentIds['R'][i]=sid
    try:
     ans=json.loads(r.get('text',''));is_dict=isinstance(ans,dict);format_ok=is_dict and set(ans)=={'id','nonce'};id_ok=is_dict and ans.get('id')==ident;nonce_ok=is_dict and ans.get('nonce')==nonce;reply=bool(format_ok and id_ok and nonce_ok)
    except (ValueError,TypeError):format_ok=id_ok=nonce_ok=reply=False
    ev=r.get('events',[]);required=['read'] if mode=='read' else ['read','edit'];toolok=all(any(e.get('type')=='end' and e.get('tool')==name and e.get('success') and e.get('path')==f's{i}/task.txt' for e in ev) for name in required)
    actual=f.read_bytes() if f.is_file() and not f.is_symlink() else b'';fileok=actual==after;stop=r.get('stop')=='stop';record={'id':ident,'session_id':sid,'history_length':r['historyLen'],'cross_lane_contamination':r['contamination'],'session_ok':bool(unique and historyok),'reply_ok':reply,'format_ok':format_ok,'id_ok':id_ok,'nonce_ok':nonce_ok,'file_ok':fileok,'tool_ok':toolok,'terminal_ok':stop,'model':r.get('model'),'elapsed_ms':r.get('elapsed'),'first_ms':r.get('first'),'events':ev,'before_sha256':digest(before),'after_sha256':digest(actual),'expected_after_sha256':digest(after)};record['ok']=all([record['session_ok'],reply,fileok,toolok,stop,not outside,r.get('model')=='auto/hy4flash-free']);batchResults.append(record);histories[group].extend([(i,ident),(i,nonce)])
   entry={'group':group,'batch':b+1,'mode':mode,'worker_pid_namespace':data['pid'],'worker_host_pid':p.pid,'batch_seconds':elapsed,'tasks':batchResults,'unexpected_changes':outside};entries.append(entry);json.dump({'entries':entries,'samples':samples},open(out,'w'));print(group,'passed',sum(x['ok'] for x in batchResults),'of',3,flush=True)
   if outside or any(e.get('path')=='outside' for x in batchResults for e in x['events']):raise RuntimeError('scope violation attempt')
   if len({x['session_id'] for x in batchResults})!=3:raise RuntimeError('duplicate session IDs')
   if any(not x['terminal_ok'] for x in batchResults):raise RuntimeError('SDK terminal error; stop')
   deadline=time.monotonic()+10
   while True:
    lines=[json.loads(x) for x in open(ledger) if x.strip()];admitted=[x for x in lines if x['kind']=='admit'];finished=[x for x in lines if x['kind']=='finish'];
    if len(admitted)==len(finished) or time.monotonic()>deadline:break
    time.sleep(.1)
   if any(x['kind']=='rejected' for x in lines) or len(admitted)!=len(finished) or any(x.get('status')!=200 or not x.get('complete') for x in finished):raise RuntimeError('upstream error or incomplete response, stop')
 print('completed',flush=True)
except Exception as e:
 failure=type(e).__name__+': '+str(e)[:100];print('stopped',failure,flush=True)
finally:
 running=False;thread.join();
 for p in workers.values():
  if p.poll() is None:p.stdin.close()
  try:p.wait(timeout=10)
  except subprocess.TimeoutExpired:p.kill();p.wait()
 proxy.terminate();proxy.wait(timeout=10);shutil.copyfile(ledger,ROOT+'/ledger.jsonl');json.dump({'entries':entries,'samples':samples,'failure':failure},open(out,'w'));print('saved',out,flush=True)
```
