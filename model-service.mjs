import {createHash,randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {failureText,glbHeader,maxGLB,tripoClient,validConfig} from './tripo.mjs'

const hash=value=>createHash('sha256').update(value).digest('hex')
const hex=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value)
const bad=(message,status=400)=>{throw Object.assign(Error(message),{status})}
const lifetime=24*60*60*1000
const active=job=>job?.state==='pending'||job?.state==='running'
const account=id=>'user:'+id
function guest(token){
 if(!hex(token))bad('访客身份已改变，请刷新小屋。',401)
 return 'guest:'+hash(token)
}
function scope(owner,data){
 if(owner==null&&data.owner==null)return guest(data.guest)
 if(!owner||owner!==data.owner)bad('登录状态已改变，请刷新小屋。',401)
 return account(owner)
}
function setting(name,file){
 try{return (process.env[name]||readFileSync(new URL('.private/'+file,import.meta.url),'utf8')).trim()}
 catch{return ''}
}
// Used only by the local CLI. Reading on demand allows key rotation.
export function localBailian(){
 const workspace=setting('BAILIAN_WORKSPACE_ID','bailian.workspace')
 const key=setting('DASHSCOPE_API_KEY','bailian.key')
 return validConfig({workspace,key})&&/^sk-[A-Za-z0-9_.-]{16,240}$/.test(key)?{workspace,key}:null
}

export function modelService(db,{config=()=>null,request,background=false,sample}={}){
 const client=tripoClient({config,request})
 const one=(sql,...params)=>db.prepare(sql).get(...params)
 const run=(sql,...params)=>db.prepare(sql).run(...params)
 db.exec(`CREATE TABLE IF NOT EXISTS model_blobs(asset TEXT PRIMARY KEY, bytes BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS model_grants(scope TEXT, asset TEXT REFERENCES model_blobs(asset), PRIMARY KEY(scope,asset));
 CREATE TABLE IF NOT EXISTS model_evictions(scope TEXT, asset TEXT, PRIMARY KEY(scope,asset));
 CREATE TRIGGER IF NOT EXISTS evict_guest_preview AFTER DELETE ON model_grants
 WHEN OLD.scope LIKE 'guest:%' BEGIN
   INSERT OR IGNORE INTO model_evictions(scope,asset) VALUES(OLD.scope,OLD.asset);
 END;
 CREATE TRIGGER IF NOT EXISTS keep_restored_preview AFTER INSERT ON model_grants
 WHEN NEW.scope LIKE 'guest:%' BEGIN
   DELETE FROM model_evictions WHERE scope=NEW.scope AND asset=NEW.asset;
 END;
 CREATE TABLE IF NOT EXISTS model_jobs(id TEXT PRIMARY KEY, scope TEXT NOT NULL, task TEXT NOT NULL,
   title TEXT NOT NULL, created INTEGER NOT NULL, state TEXT NOT NULL, asset TEXT REFERENCES model_blobs(asset), failure TEXT);
 CREATE INDEX IF NOT EXISTS model_by_scope ON model_jobs(scope,created DESC);`)
 if(!db.prepare('PRAGMA table_info(model_jobs)').all().some(column=>column.name==='failure')){
  db.exec('ALTER TABLE model_jobs ADD COLUMN failure TEXT')
 }
 const owns=(who,asset)=>one('SELECT 1 FROM model_grants WHERE scope=? AND asset=?',who,asset)
 const grant=(who,asset)=>run('INSERT OR IGNORE INTO model_grants(scope,asset) VALUES(?,?)',who,asset)
 // Room writes are synchronous. On join, the server wraps the user insert
 // and the transfer of just the referenced grants in the same transaction.
 function checkRoom(owner,rows,fromGuest){
  const who=account(owner)
  for(const asset of new Set(rows.filter(m=>m?.kind==='item'&&m.key==='tripo').map(m=>m.asset))){
   if(owns(who,asset))continue
   if(!hex(fromGuest)||!owns(guest(fromGuest),asset))bad('房间里有尚未导入的 3D 信物。')
   grant(who,asset)
  }
 }
 function store(who,bytes,asset=hash(bytes)){
  run('INSERT OR IGNORE INTO model_blobs(asset,bytes) VALUES(?,?)',asset,bytes)
  grant(who,asset)
  return asset
 }
 function restore(who,{asset,base64}){
  if(!hex(asset)||typeof base64!=='string'||base64.length>4*Math.ceil(maxGLB/3))bad('请检查 3D 模型备份。')
  const bytes=Buffer.from(base64,'base64')
  if(!glbHeader(bytes)||hash(bytes)!==asset||bytes.toString('base64')!==base64)bad('模型备份已损坏或与信物不匹配。')
  return {asset:store(who,bytes,asset)}
 }
 function read(who,asset){
  if(!hex(asset))bad('请检查 3D 模型编号。')
  const row=one('SELECT bytes FROM model_grants JOIN model_blobs USING(asset) WHERE scope=? AND asset=?',who,asset)
  if(!row)bad('未找到这件 3D 信物。',404)
  return Buffer.from(row.bytes)
 }
 // Keep the API task ID and signed link off the wire. Only a local job ID
 // may be used by the browser, and only in its original account or guest.
 function view({id,title,state,asset}){
  return asset?{id,title,state,asset}:{id,title,state}
 }
 const starting=new Set(),polling=new Map(),timers=new Map()
 let closed=false
 function schedule(job,delay){
  if(!background||closed||!active(job))return
  clearTimeout(timers.get(job.id))
  const timer=setTimeout(()=>{
   timers.delete(job.id)
   poll(job.scope,job.id).catch(()=>{}) // The job state drives retries. Never repeat the POST.
  },delay)
  timers.set(job.id,timer.unref())
 }
 function latest(who){
  const job=one('SELECT * FROM model_jobs WHERE scope=? ORDER BY created DESC,rowid DESC LIMIT 1',who)
  if(!job||(active(job)&&Date.now()-job.created>=lifetime))return null
  return job
 }
 async function start(who,{text,imageUrl,confirmed}){
  if(confirmed!==true)bad('请先确认这次制作。')
  if(text!=null&&(typeof text!=='string'||text.length>400))bad('请用 400 个字以内描述信物。')
  if(starting.has(who)||active(latest(who)))bad('已有一件信物正在制作，请先查看进度。',409)
  starting.add(who)
  try{
   const task=await client.start({text,imageUrl})
   const title=text?.trim().slice(0,32)||'照片里的信物'
   const job={id:randomBytes(32).toString('hex'),scope:who,title,state:'pending'}
   run('INSERT INTO model_jobs(id,scope,task,title,created,state) VALUES(?,?,?,?,?,?)',job.id,who,task,title,Date.now(),job.state)
   schedule(job,10000)
   return view(job)
  }finally{starting.delete(who)}
 }
 async function refresh(job){
  try{
   const result=await client.poll(job.task)
   if(result.state==='done'){
    const bytes=await client.download(result.url)
    if(closed)return
    job.asset=store(job.scope,bytes)
   }
   if(closed)return
   run('UPDATE model_jobs SET state=?,asset=? WHERE id=?',result.state,job.asset,job.id)
   job.state=result.state
   return view(job)
  }catch(error){
   if(!closed&&error.terminal){
    job.state='failed'
    // The adapter maps terminal errors to fixed local messages. A timer
    // can receive the failure before the browser asks about this job.
    run('UPDATE model_jobs SET state=?,failure=? WHERE id=?',job.state,error.message,job.id)
   }
   throw error
  }finally{
   polling.delete(job.id)
   schedule(job,15000)
  }
 }
 async function poll(who,id){
  const job=hex(id)&&one('SELECT * FROM model_jobs WHERE scope=? AND id=?',who,id)
  if(!job)bad('未找到这次制作任务。',404)
  if(job.state==='done')return view(job)
  if(job.state==='failed')bad(failureText(job.failure),502)
  if(Date.now()-job.created>=lifetime)bad('已超过 24 小时查询期限。',410)
  if(!polling.has(id)){
   clearTimeout(timers.get(id))
   timers.delete(id)
   polling.set(id,refresh(job))
  }
  return polling.get(id)
 }
 async function api(action,data,owner){
  const who=scope(owner,data)
  switch(action){
   case 'tripostatus':{
    const job=latest(who),status={ready:validConfig(config()),job:null}
    if(job?.state==='failed')status.lastError=failureText(job.failure)
    else if(job)status.job=view(job)
    if(owner==null){
     const expired=db.prepare('SELECT asset FROM model_evictions WHERE scope=? LIMIT 100').all(who)
     if(expired.length)status.evicted=expired.map(row=>row.asset)
    }
    if(sample)status.sample=true
    return status
   }
   case 'tripoack':{
    if(owner!=null||!Array.isArray(data.assets)||data.assets.length>100||!data.assets.every(hex))bad('请检查本机缓存记录。')
    for(const id of data.assets)run('DELETE FROM model_evictions WHERE scope=? AND asset=?',who,id)
    return {}
   }
   case 'triposample':{
    if(!sample)bad('未找到示例模型。',404)
    const bytes=sample()
    if(!glbHeader(bytes))bad('示例模型已损坏。')
    return {asset:store(who,bytes)}
   }
   case 'tripostart':return start(who,data)
   case 'tripopoll':return poll(who,data.id)
   case 'tripoasset':return read(who,data.asset)
   case 'tripoimport':return restore(who,data)
   default:bad('没有这个操作',404)
  }
 }
 if(background){
  const jobs=db.prepare("SELECT * FROM model_jobs WHERE state IN ('pending','running') AND created>?").all(Date.now()-lifetime)
  for(const job of jobs)schedule(job,Math.max(1000,job.created+10000-Date.now()))
 }
 function close(){
  closed=true
  for(const timer of timers.values())clearTimeout(timer)
  timers.clear()
 }
 // Only the authenticated parcel handlers can transfer an account model.
 // They pass the asset stored in the sealed parcel when it is opened.
 const ownsAsset=(owner,asset)=>hex(asset)&&!!owns(account(owner),asset)
 const grantAsset=(owner,asset)=>grant(account(owner),asset)
 return {api,checkRoom,ownsAsset,grantAsset,close}
}
