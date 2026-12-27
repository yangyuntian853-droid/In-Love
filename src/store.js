import {validateRoom} from './validation.js'
import {projectName} from './brand.js'
import {planChange,requested,expired} from './recovery.js'
import {primePhoto} from './photo-preview.js'
import {api,connected} from './service.js'
import {catalog,examples} from './data.js'
import {slots,wall} from './objects.js'
let db,localRev=0,loadedLocal=false
export const state={rows:[],saved:true,user:null,error:'',pending:0,dirty:false,index:[],conflict:false}
export const call=(action,data={})=>api(action,{...data,owner:state.user?.id})
let queue=Promise.resolve()
export const flush=()=>queue
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10)
export const today=()=>{let d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
const given=[0,1,7,11,4,3,10,null,null,5]
const defaults=()=>[
 ...examples.map((v,i)=>({...v,kind:'item',title:catalog[v.key][0],slot:given[i],sample:true})),
 ...[['mug',2,'2019-10','妈妈','下雨的傍晚，你把杯子温好，才倒进热可可。'],['globe',8,'2011-05','爸爸','你在地球仪上画了一条线，说坐船也可以去很远的地方。'],['house',6,'2014-02','自己','第一次用木头搭了一个家，门口种着一棵小树。']].map(([key,slot,when,who,story])=>({id:key,kind:'item',key,title:catalog[key][0],slot,when,who,story,color:catalog[key][2],mood:0,sample:true})),
 ...[['diary','湖边的下午','2025-09','自己','窗外有一艘白帆。水面那么亮，我眯着眼睛，等它从一格窗子走到另一格。\n\n后来风停了，书也一直翻在同一页。'],['letters','明天见','2017-07','同桌','写给换了座位的你\n\n那封信我没有寄出去。我们约好了明天见，谁都不觉得说这句话需要勇气。\n\n我把它夹在毕业照的背面。'],['diary','听雨','2024-06','自己','唱片放完了，雨声接过了最后一小节。']].map(([type,title,when,who,story],i)=>({id:'n'+i,kind:'text',type,title,when,who,story,mood:1,sample:true}))
]
const request=req=>new Promise((res,rej)=>{req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)})
async function localDB(){
 if(db)return db
 const opening=indexedDB.open('sunroom-keepsakes-1',1)
 opening.onupgradeneeded=()=>opening.result.createObjectStore('library')
 db=await request(opening)
 db.onversionchange=()=>{db.close();db=null}
 db.onclose=()=>{db=null}
 return db
}
const conflict=()=>Object.assign(Error('另一个页面更新了小屋。请先导出这里的回忆，再刷新查看最新版本。'),{status:409})
// All guest keys, including the original 'all' key, participate in the same
// transaction. Never expose a destructive change until the transaction commits.
async function localRoom(mode,rows,op){
 const storage=await localDB()
 const refs=op?requested(op):[]
 return new Promise((resolve,reject)=>{
  const tx=storage.transaction('library','readwrite'),store=tx.objectStore('library')
  let result,error
  tx.oncomplete=()=>resolve(result)
  tx.onabort=()=>reject(error||tx.error||Error('没有写入本机存档'))
  const keys=['revision']
  if(mode==='load'||!loadedLocal)keys.push('all')
  if(mode!=='save')keys.push('history')
  for(const ref of refs)keys.push('recovery:'+ref)
  const reads=keys.map(k=>store.get(k))
  reads.at(-1).onsuccess=()=>{
   try{
    const data=Object.fromEntries(keys.map((k,i)=>[k,reads[i].result]))
    const revision=data.revision??0,index=data.history||[]
    if(mode==='load'){
     const now=Date.now(),live=index.filter(e=>!expired(e,now))
     if(live.length!==index.length){
      for(const entry of index)if(expired(entry,now))store.delete('recovery:'+entry.ref)
      store.put(live,'history')
     }
     result={rows:data.all??defaults(),rev:revision,index:live}
     return
    }
    if(revision!==localRev||(!loadedLocal&&data.all!==undefined))throw conflict()
    if(op){
     const values=new Map(refs.filter(k=>data['recovery:'+k]!==undefined).map(k=>[k,data['recovery:'+k]]))
     const plan=planChange(rows,index,op,values,revision)
     validateRoom({version:1,rows:plan.rows},slots.length,wall)
     for(const ref of plan.remove)store.delete('recovery:'+ref)
     for(const {meta,value} of plan.writes)store.put(value,'recovery:'+meta.ref)
     store.put(plan.index,'history')
     rows=plan.rows
     result={rev:revision+1,index:plan.index,rows,result:plan.result}
    }else result={rev:revision+1}
    store.put(rows,'all');store.put(revision+1,'revision')
   }catch(e){error=e;tx.abort()}
  }
 })
}
export async function load(){
 if(connected){
  try{
   const result=await api('load')
   if(result){
    const {rows,index=[],...user}=result
    state.rows=restore({rows:JSON.parse(rows),version:1})
    state.user=user;state.index=index
    return
   }
  }catch(e){state.serviceError=e.message||'无法读取账号存档'}
 }
 try{
  const data=await localRoom('load')
  localRev=data.rev;loadedLocal=true;state.rows=data.rows;state.index=data.index
 }catch{
  db?.close();db=null;state.saved=false;state.rows=defaults()
  state.error='浏览器存储不可用。请允许本地存储，或离开前导出备份。'
 }
}
function announce(){window.dispatchEvent(new Event('room-saving'))}
function done(){
 state.pending--
 window.dispatchEvent(new Event('saved'))
 announce()
}
const explain=e=>e.name==='QuotaExceededError'?'浏览器空间不足。请先导出备份，腾出空间后重试。':e.message||'无法写入存档，请先导出备份。'
function saved(rev){
 if(state.user)state.user.rev=rev
 else{localRev=rev;loadedLocal=true}
 state.saved=true;state.error='';state.conflict=false
}
export function save(){
 // Paired memories are replaced immutably. Capture edits without duplicating
 // photos or voice recordings while an earlier write is in flight.
 const rows=state.rows.map(row=>({...row}))
 state.pending++;state.dirty=true;announce()
 queue=queue.then(async()=>{
  try{
   const data=state.user?await call('save',{rev:state.user.rev,rows}):await localRoom('save',rows)
   saved(data.rev)
   if(state.pending===1)state.dirty=false
  }catch(e){state.saved=false;state.error=explain(e);state.conflict=[401,409].includes(e.status)}
  finally{done()}
 })
 return queue
}
export async function recover(op){
 await flush()
 if(!state.saved)throw Error('请先保存当前修改，再继续。')
 if(state.pending)throw Error('小屋正在保存，请稍后再试。')
 state.pending++;announce()
 try{
  const data=state.user?await call('recover',{rev:state.user.rev,op}):await localRoom('change',state.rows,op)
  state.rows=data.rows;state.index=data.index
  saved(data.rev)
  return data.result
 }catch(e){
  if([401,409].includes(e.status)){
   state.conflict=true;state.error=explain(e);state.saved=false
  }
  throw Error(explain(e))
 }finally{done()}
}
window.addEventListener('beforeunload',e=>{
 if(state.pending||state.dirty){e.preventDefault();e.returnValue=''}
})
export function occupant(kind,slot){
 return state.rows.find(m=>m.kind===kind&&m.slot===slot)
}
export function free(kind){
 for(let i=0;i<(kind==='item'?slots.length:wall);i++)if(!occupant(kind,i))return i
 return null
}
export async function backup(progress){
 const data={version:1,rows:state.rows.map(row=>({...row}))},owner=state.user?.id
 if(data.rows.some(row=>row.key==='tripo')){
  const {backupModels}=await import('./model-backup.js')
  data.models=await backupModels(data.rows,owner,progress)
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
 a.download=projectName+'-小屋备份-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
export const restore=data=>validateRoom(data,slots.length,wall)
export async function compress(file){
 const image=new Image(),url=URL.createObjectURL(file)
 try{
 image.src=url;await image.decode()
 const c=document.createElement('canvas'),s=Math.min(1,1700/Math.max(image.width,image.height))
 c.width=Math.max(1,Math.round(image.width*s));c.height=Math.max(1,Math.round(image.height*s))
 const ctx=c.getContext('2d')
 ctx.fillStyle='#fdf7ef';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0,c.width,c.height)
 const result=c.toDataURL('image/jpeg',.89)
 if(!result.startsWith('data:image/jpeg;base64,'))throw Error()
 primePhoto(result,c)
 return result
 }finally{URL.revokeObjectURL(url)}
}

// The server inserts the gift and marks the parcel as collected in the same
// revision-checked transaction. Never overwrite an outstanding local edit.
export async function collectParcel({sourceParcelId:id,preview,slot,when}){
 await flush()
 if(!state.user||!state.saved||state.pending||state.dirty)throw Error('请先保存当前小屋，再收下礼物。')
 state.pending++;announce()
 try{
  const data=await call('parcelkeep',{id,rev:state.user.rev,preview,slot,when})
  state.rows=data.rows
  saved(data.rev)
  return data.placed
 }finally{done()}
}
