import {api,connected} from './service.js'

const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
const token='sunroom-model-guest-1'
export function modelIdentity(owner){
 if(owner!=null)return {owner}
 try{
  let guest=localStorage.getItem(token)
  if(!/^[0-9a-f]{64}$/.test(guest||'')){
   guest=hex(crypto.getRandomValues(new Uint8Array(32)))
   localStorage.setItem(token,guest)
  }
  return {guest}
 }catch{throw Error('请允许本地存储，以便找回你的 3D 信物。')}
}
export function toBase64(bytes){
 const view=new Uint8Array(bytes)
 if(view.toBase64)return view.toBase64()
 const parts=[]
 for(let i=0;i<view.length;i+=24576)parts.push(btoa(String.fromCharCode(...view.subarray(i,i+24576))))
 return parts.join('')
}
export function fromBase64(text){
 if(!/^[A-Za-z0-9+/]+={0,2}$/.test(text)||text.length%4)throw Error('模型备份格式有误')
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text,{lastChunkHandling:'strict'}).buffer
 const binary=atob(text),bytes=new Uint8Array(binary.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i)
 return bytes.buffer
}
export async function verifyModel(asset,bytes){
 const bad=()=>{throw Error('模型文件与信物不匹配。')}
 if(!(bytes instanceof ArrayBuffer)||bytes.byteLength<32||bytes.byteLength>32*1024**2||bytes.byteLength%4)bad()
 const header=new DataView(bytes),n=i=>header.getUint32(i,true)
 if(n(0)!==0x46546c67||n(4)!==2||n(8)!==bytes.byteLength||!n(12)||n(12)%4||
  n(12)>bytes.byteLength-20||n(16)!==0x4e4f534a)bad()
 if(hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))!==asset)bad()
}

// Guest rooms live in the browser. Keep binary assets outside the frequently
// rewritten JSON. Account assets stay in the account's server-side storage.
async function guestTransaction(mode,operation){
 const db=await new Promise((resolve,reject)=>{
  const opening=indexedDB.open('sunroom-models-1',1)
  opening.onupgradeneeded=()=>opening.result.createObjectStore('glb')
  opening.onsuccess=()=>resolve(opening.result)
  opening.onerror=()=>reject(opening.error)
 })
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('glb',mode)
   const request=operation(tx.objectStore('glb'))
   tx.oncomplete=()=>resolve(request?.result)
   tx.onabort=()=>reject(tx.error||Error('无法保存 3D 模型'))
  })
 }finally{db.close()}
}
function guestStore(asset,bytes){
 return guestTransaction(bytes?'readwrite':'readonly',store=>bytes?store.put(bytes,asset):store.get(asset))
}
// Evict only explicitly revoked previews for this guest. Never infer deletion
// from an empty server response, a lost connection or an offline room.
export async function evictPreviews(ids,rows){
 const keep=new Set(rows.map(row=>row.asset))
 const assets=ids.filter(id=>typeof id==='string'&&/^[0-9a-f]{64}$/.test(id)&&!keep.has(id))
 if(!assets.length)return
 await guestTransaction('readwrite',store=>{for(const id of assets)store.delete(id)})
 await api('tripoack',{...modelIdentity(),assets})
}
export async function modelBytes(asset,owner){
 if(owner==null){
  const local=await guestStore(asset).catch(()=>null)
  if(local){
   try{await verifyModel(asset,local);return local}catch{if(!connected)throw Error('本机模型已损坏，请从备份恢复。')}
  }
 }
 if(!connected)throw Error('未找到本机模型，请导入包含模型的备份。')
 const res=await fetch('/api/tripoasset',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({...modelIdentity(owner),asset}),signal:AbortSignal.timeout?.(90000)})
 if(!res.ok||res.headers.get('content-type')!=='model/gltf-binary')throw Error('无法读取这件信物，请检查本机服务和当前小屋。')
 const bytes=await res.arrayBuffer()
 await verifyModel(asset,bytes)
 if(owner==null)await guestStore(asset,bytes).catch(()=>{})
 return bytes
}
export async function importModel(asset,bytes,owner){
 await verifyModel(asset,bytes)
 if(connected)await api('tripoimport',{...modelIdentity(owner),asset,base64:toBase64(bytes)})
 if(owner==null)await guestStore(asset,bytes)
}
