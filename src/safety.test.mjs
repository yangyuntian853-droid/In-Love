import assert from 'node:assert/strict'
import {test} from 'node:test'
import {registerHooks} from 'node:module'
import {visibleFrames} from './reels.js'
import {expired,lifetime,planChange} from './recovery.js'

const photo={id:'p',kind:'photo',image:'data:image/jpeg;base64,YWJj',title:'旧照片',when:'2018-09',slot:1,pocket:0}
const item={id:'o',title:'茶杯',kind:'item',key:'mug',when:'2018-10',slot:1,color:5}
test('30-day expiry prunes media, never the room snapshot',()=>{
 const deleted=planChange([photo],[],{name:'delete',id:'p'},new Map(),2,300)
 const [entry]=deleted.index
 assert.equal(expired(entry,lifetime+299),false)
 assert.equal(expired(entry,lifetime+300),true)
 const before={ref:'before',at:100,count:1}
 assert(!expired(before,10*lifetime))
 assert.throws(()=>planChange([],[entry,before],{name:'restore',refs:[entry.ref]},new Map([[entry.ref,photo]]),4,lifetime+300))
 const next=planChange([item],[entry,before],{name:'delete',id:'o'},new Map(),8,lifetime+300)
 assert.deepEqual(next.remove,[entry.ref])
 assert(next.index.some(e=>e.ref==='before'))
})
test('restore respects independent photo slots, pockets, and furniture',()=>{
 const p=planChange([photo,item],[],{name:'delete',id:'p'},new Map(),1)
 assert.deepEqual(p.rows,[item])
 const action={name:'restore',refs:p.result.refs},payload=new Map([[p.index[0].ref,photo]])
 const free=planChange(p.rows,p.index,action,payload,2)
 assert.deepEqual(free.rows,[photo,item])
 const other={...photo,id:'other'}
 const full=planChange([other,item],p.index,action,payload,3)
 assert.equal(full.rows[0].pocket,undefined)
 assert.equal(full.rows[0].slot,null)
 assert.equal(full.result.boxed,1)
 assert.equal(photo.slot,1)
 assert.deepEqual(full.rows.slice(1),[other,item])
})

test('a recovered gift cannot reattach to a second letter or enter public screenings',()=>{
 const gift={...item,sourceLetterId:'letter',sourceMailId:4,story:'私人留言'}
 const p=planChange([gift],[],{name:'delete',id:gift.id},new Map(),1)
 const current={...gift,id:'receivedAgain',story:'新留言'}
 const saved=planChange([current],p.index,{name:'restore',refs:p.result.refs},new Map([[p.index[0].ref,gift]]),2)
 const copy=saved.rows[0]
 assert.equal(copy.story,gift.story)
 assert.equal(copy.sourceLetterId,undefined)
 assert.equal(copy.sourceMailId,undefined)
 assert.deepEqual(visibleFrames(saved.rows),[])
 assert.deepEqual(visibleFrames(saved.rows,'',copy.id),[copy])
 assert.equal(saved.rows[1],current)
})

registerHooks({load(url,context,next){
 if(url===new URL('./objects.js',import.meta.url).href)return {format:'module',source:'export const slots=Array(12),wall=8',shortCircuit:true}
 return next(url,context)
}})
globalThis.location={protocol:'https:'}
globalThis.window=new EventTarget()
const {save,flush,state,recover,load}=await import('./store.js')
const leaving=()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true}))
test('failed saves protect tab exit, preserve edits for retry, and refuse stale writes',async()=>{
 Object.assign(state,{rows:[{...item}],user:{id:2,rev:8}})
 let response=503
 const calls=[]
 globalThis.fetch=async(url,options)=>{
  calls.push([url,JSON.parse(options.body)])
  return Response.json(response===200?{rev:9}:{error:'暂时未保存'},{status:response})
 }
 await save()
 assert(!state.saved&&leaving())
 assert.equal(state.pending,0)
 assert.equal(state.user.rev,8)
 await assert.rejects(recover({name:'delete',id:'o'}))
 assert.equal(calls.length,1)
 assert.deepEqual(state.rows,[item])
 response=200
 const saving=save()
 assert(state.pending&&leaving())
 await saving
 assert(!leaving()&&state.saved)
 assert.deepEqual(calls[0],calls[1])
 assert.equal(state.user.rev,9)
 response=409
 state.rows[0].title='保留这个名字'
 await save()
 assert(state.conflict&&leaving())
 assert.equal(state.user.rev,9)
 assert.equal(state.rows[0].title,'保留这个名字')
})
test('queued saves preserve the latest text and wait for both revisions',async()=>{
 const steps=[]
 globalThis.fetch=async(url,options)=>{
  const request=JSON.parse(options.body)
  steps.push([request.rev,request.rows[0].title])
  return Response.json({rev:request.rev+1})
 }
 state.rows[0].title='甲';save()
 state.rows[0].title='乙';save()
 assert.equal(state.pending,2)
 await flush()
 assert.deepEqual(steps,[[9,'甲'],[10,'乙']])
 assert.equal(state.user.rev,11)
 assert(!state.pending&&!leaving()&&state.saved)
})

test('guest quota abort keeps the old room and snapshot, then allows a clean retry',async()=>{
 // Stage writes until the commit callback. A browser may run out of quota
 // after every individual request succeeded.
 let disk=new Map([['all',[item]],['revision',9],['history',[{ref:'before',count:1,at:1}]],['recovery:before',[photo]]])
 let full=false
 const storage={transaction(){
  const staged=structuredClone(disk),reads=[]
  const store={
   get(key){const request={result:staged.get(key)};reads.push(request);return request},
   put(value,key){staged.set(key,structuredClone(value))},
   delete(key){staged.delete(key)}
  }
  const tx={objectStore:()=>store,abort(){this.aborted=true}}
  queueMicrotask(()=>{
   for(const req of reads)req.onsuccess?.()
   if(full||tx.aborted){
    if(full)tx.error=new DOMException('quota','QuotaExceededError')
    tx.onabort()
   }else{disk=staged;tx.oncomplete()}
  })
  return tx
 }}
 globalThis.indexedDB={open(){
  const req={result:storage}
  queueMicrotask(()=>req.onsuccess())
  return req
 }}
 globalThis.fetch=async()=>Response.json(null)
 Object.assign(state,{user:null,saved:true,conflict:false,dirty:false})
 await load()
 const original=structuredClone(disk)
 const incoming={name:'import',rows:[{...item,id:'new'}]}
 full=true
 await assert.rejects(recover(incoming),/空间不足/)
 assert.deepEqual(disk,original)
 assert.deepEqual(state.rows,[item])
 assert(!state.pending&&!leaving())
 full=false
 await recover(incoming)
 assert.deepEqual(disk.get('recovery:before'),[item])
 assert.deepEqual(disk.get('all'),incoming.rows)
 assert.equal(disk.get('revision'),10)
 full=true
 state.rows[0].title='请保留'
 await save()
 assert(!state.saved&&leaving())
 assert.match(state.error,/空间不足/)
 assert.equal(disk.get('all')[0].title,item.title)
 full=false
 await save()
 assert(state.saved&&!leaving())
 assert.equal(disk.get('all')[0].title,'请保留')
 assert.equal(disk.get('revision'),11)
})
