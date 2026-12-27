import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {serve} from './server.mjs'
import {modelService} from './model-service.mjs'
import {glbFixture} from './src/glb-fixture.mjs'

const bytes=Buffer.from(glbFixture())
const digest=data=>createHash('sha256').update(data).digest('hex')
const asset=digest(bytes)
const key='sk-ws-test.'+'t'.repeat(32)
const providerID='test-provider-task-1'
const cdn='https://openapi.cdn.tripo3d.com/example/cup.glb?auth_key=example-signature'
const guestA={guest:'a'.repeat(64)},guestB={guest:'b'.repeat(64)}
const order={text:'一只蓝边的搪瓷杯',confirmed:true}
const piece={kind:'item',key:'tripo',id:'cup',title:'搪瓷杯',when:'2026-12',story:'早上用它喝牛奶。',
 slot:7,color:0,asset,preview:'data:image/webp;base64,QUJD'}

// Real HTTP and SQLite. Only the upstream API and CDN use a test double.
async function room(t,{configured=true,hold,states=['SUCCEEDED']}={}){
 const calls={starts:[],polls:0,downloads:0}
 const config=()=>configured?{workspace:'ws-test',key}:null
 async function request(url,options){
  const root='https://ws-test.cn-beijing.maas.aliyuncs.com/api/v1/'
  if(url===cdn){
   calls.downloads++
   assert.equal(options.headers,undefined)
   return new Response(bytes)
  }
  assert.equal(options.headers.Authorization,'Bearer '+key)
  if(options.method==='POST'){
   assert.equal(url,root+'services/aigc/video-generation/3d-generation')
   calls.starts.push(JSON.parse(options.body))
   if(hold&&calls.starts.length===1)await hold()
   return Response.json({output:{task_id:providerID,task_status:'PENDING'}})
  }
  assert.equal(url,root+'tasks/'+providerID)
  const task_status=states[calls.polls++]
  return Response.json({output:{task_id:providerID,task_status,results:task_status==='SUCCEEDED'?[{pbr_model_url:cdn}]:undefined}})
 }
 const server=serve(':memory:',{tripo:{config,request}}).listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>new Promise(resolve=>server.close(resolve)))
 const origin='http://127.0.0.1:'+server.address().port
 function browser(identity={}){
  let cookie=''
  return async (path,data={},status=200)=>{
   const r=await fetch(origin+'/api/'+path,{
    method:'POST',headers:{origin,cookie,'content-type':'application/json'},
    body:JSON.stringify({...identity,...data}),signal:AbortSignal.timeout(5000)
   })
   if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
   if(path==='tripoasset'&&r.status===200){
    assert.equal(status,200)
    return Buffer.from(await r.arrayBuffer())
   }
   const value=await r.json()
   assert.equal(r.status,status,path+' '+JSON.stringify(value))
   if(value?.error)assert.doesNotMatch(value.error,/Tripo|百炼|阿里云/i)
   for(const secret of [key,providerID,cdn])assert(!JSON.stringify(value).includes(secret))
   return value
  }
 }
 return {browser,calls}
}

test('missing configuration and missing or ambiguous consent prevent generation',async t=>{
 const offline=await room(t,{configured:false})
 const visitor=offline.browser(guestA)
 assert.equal((await visitor('tripostatus')).ready,false)
 await visitor('tripostart',order,503)
 assert.equal(offline.calls.starts.length,0)

 const {browser,calls}=await room(t)
 const api=browser(guestA)
 const status=await api('tripostatus')
 assert.equal(status.ready,true)
 assert(!Object.hasOwn(status,'model'))
 assert.equal(status.job,null)
 for(const confirmed of [undefined,false,'true'])await api('tripostart',{...order,confirmed},400)
 await api('tripostart',{...order,text:key},400)
 await api('tripostart',{...order,imageUrl:'https://photos.example/cup.png'},400)
 assert.equal(calls.starts.length,0)
})

test('a concurrent submission cannot create a second billable task, even before the first ID arrives',async t=>{
 const entered=Promise.withResolvers(),release=Promise.withResolvers()
 const {browser,calls}=await room(t,{hold:()=>{entered.resolve();return release.promise}})
 const a=browser(guestA)
 const first=a('tripostart',order)
 try{
  await Promise.race([entered.promise,first.then(()=>assert.fail('provider was not called'))])
  await a('tripostart',order,409)
 }finally{release.resolve()}
 const job=await first
 assert.equal(job.state,'pending')
 await a('tripostart',order,409)
 assert.equal(calls.starts.length,1)
})

test('guests resume only their own task and completed polls use the saved model',async t=>{
 const {browser,calls}=await room(t,{states:['RUNNING','SUCCEEDED']})
 const a=browser(guestA),b=browser(guestB)
 const job=await a('tripostart',order)
 assert.equal(typeof job.id,'string')
 assert(job.title)
 assert(calls.starts[0].input.prompt.includes(order.text))
 assert.equal((await browser(guestA)('tripostatus')).job.id,job.id)
 assert.equal((await b('tripostatus')).job,null)
 const query={id:job.id}
 await b('tripopoll',query,404)
 assert.equal(calls.polls,0)
 assert.equal((await a('tripopoll',query)).state,'running')
 const done=await a('tripopoll',query)
 assert.equal(done.state,'done')
 assert.equal(done.asset,asset)
 assert.equal((await a('tripostatus')).job.asset,asset)
 assert.deepEqual(await a('tripopoll',query),done)
 await b('tripoasset',{asset},404)
 assert.deepEqual(await a('tripoasset',{asset}),bytes)
 assert.equal(calls.starts.length,1)
 assert.equal(calls.polls,2)
 assert.equal(calls.downloads,1)
})

test('a backup must supply matching model bytes and can be restored without a provider key',async t=>{
 const {browser,calls}=await room(t,{configured:false})
 const a=browser(guestA),b=browser(guestB)
 const base64=bytes.toString('base64')
 await a('tripoimport',{asset,base64:Buffer.from(glbFixture(false)).toString('base64')},400)
 await a('tripoasset',{asset},404)
 const truncated=bytes.subarray(0,128)
 await a('tripoimport',{asset:digest(truncated),base64:truncated.toString('base64')},400)
 await a('tripoasset',{asset:digest(truncated)},404)
 assert.deepEqual(await a('tripoimport',{asset,base64}),{asset})
 assert.deepEqual(await a('tripoasset',{asset}),bytes)
 await b('tripoasset',{asset},404)
 assert.deepEqual(calls,{starts:[],polls:0,downloads:0})
})

test('a transient error preserves the paid job, a terminal failure allows a fresh confirmation',async t=>{
 const {browser,calls}=await room(t,{states:[null,'FAILED']})
 const a=browser(guestA)
 const {id}=await a('tripostart',order)
 await a('tripopoll',{id},502)
 assert.equal((await a('tripostatus')).job.id,id)
 await a('tripostart',order,409)
 await a('tripopoll',{id},502)
 assert.equal((await a('tripostatus')).job,null)
 assert.equal(calls.starts.length,1)
 await a('tripostart',{...order,confirmed:false},400)
 assert.notEqual((await a('tripostart',order)).id,id)
 assert.equal(calls.starts.length,2)
})

test('an authenticated owner can save, delete and restore a generated model and its story',async t=>{
 const {browser,calls}=await room(t)
 const a=browser(),visitor=browser(guestB)
 const account={account:'cup_owner',password:randomBytes(12).toString('hex'),nick:'小蓝',room:'杯子',rows:[]}
 await a('join',account)
 const {id:owner,rev}=await a('load')
 const imageUrl='https://photos.example/cup.jpg'
 const job=await a('tripostart',{owner,imageUrl,confirmed:true})
 assert.deepEqual(calls.starts[0].input,{image:imageUrl})
 const result=await a('tripopoll',{owner,id:job.id})
 assert.equal(result.asset,asset)
 const saved=await a('save',{owner,rev,rows:[piece]})
 const erased=await a('recover',{owner,rev:saved.rev,op:{name:'delete',id:piece.id}})
 assert.deepEqual(erased.rows,[])
 const restored=await a('recover',{owner,rev:erased.rev,op:{name:'restore',refs:erased.result.refs}})
 assert.deepEqual(restored.rows,[piece])
 assert.deepEqual(JSON.parse((await a('load')).rows),[piece])
 await visitor('tripoasset',{asset},404)
 assert.deepEqual(await a('tripoasset',{owner,asset}),bytes)
 await a('logout',{owner})
 await a('tripoasset',{owner,asset},401)
 assert.equal(calls.starts.length,1)
})

test('joining grants only the guest models referenced by that room, and forged updates leave it unchanged',async t=>{
 const {browser}=await room(t,{configured:false})
 const a=browser(),visitor=browser(guestA)
 const other=Buffer.from(glbFixture(false)),otherAsset=digest(other)
 for(const data of [bytes,other]){
  await visitor('tripoimport',{asset:digest(data),base64:data.toString('base64')})
 }
 const account={account:'new_guest',password:randomBytes(12).toString('hex'),nick:'小蓝',room:'杯子',rows:[piece]}
 await a('join',{...account,...guestB},400)
 assert.equal(await a('load'),null)
 await a('join',{...account,...guestA})
 const {id:owner,rev}=await a('load')
 assert.deepEqual(await a('tripoasset',{owner,asset}),bytes)
 await a('tripoasset',{owner,asset:otherAsset},404)
 const rows=[{...piece,asset:otherAsset}]
 await a('save',{owner,rev,rows,...guestA},400)
 await a('recover',{owner,rev,op:{name:'import',rows}},400)
 const loaded=await a('load')
 assert.equal(loaded.rev,rev)
 assert.deepEqual(JSON.parse(loaded.rows),[piece])
})

test('a restarted service resumes the saved ID and coalesces concurrent background and foreground polls',async t=>{
 t.mock.timers.enable({apis:['setTimeout','Date']})
 const db=new DatabaseSync(':memory:')
 const methods=[]
 const options={background:true,config:()=>({workspace:'ws-test',key}),request:async(url,{method})=>{
  methods.push(method)
  if(url===cdn)return new Response(bytes)
  const task_status=method==='POST'?'PENDING':methods.length===2?'RUNNING':'SUCCEEDED'
  return Response.json({output:{task_id:providerID,task_status,results:[{model_url:cdn}]}})
 }}
 let service=modelService(db,options)
 t.after(()=>{service.close();db.close()})
 const {id}=await service.api('tripostart',{...guestA,...order})
 service.close()
 service=modelService(db,options)
 const poll=()=>service.api('tripopoll',{...guestA,id})
 t.mock.timers.tick(10000)
 assert.equal(methods.length,2)
 const pair=await Promise.all([poll(),poll()])
 assert.deepEqual(pair.map(job=>job.state),['running','running'])
 assert.deepEqual(methods,['POST','GET'])
 t.mock.timers.tick(15000)
 assert.equal(methods.length,3)
 assert.equal((await poll()).asset,asset)
 t.mock.timers.tick(60000)
 assert.deepEqual(methods,['POST','GET','GET','GET'])
})

test('an activation failure caught in the background stays private and readable across restarts',async t=>{
 t.mock.timers.enable({apis:['setTimeout','Date']})
 const db=new DatabaseSync(':memory:')
 // Simulate an existing room database from before failure hints were stored.
 db.exec('CREATE TABLE model_jobs(id TEXT PRIMARY KEY,scope TEXT,task TEXT,title TEXT,created INTEGER,state TEXT,asset TEXT)')
 const methods=[]
 const options={background:true,config:()=>({workspace:'ws-test',key}),request:async(url,{method})=>{
  methods.push(method)
  if(method==='POST')return Response.json({output:{task_id:providerID,task_status:'PENDING'}})
  return Response.json({output:{task_id:providerID,task_status:'FAILED',code:'InvalidParameter',
   message:'The product is not activated, please confirm that you have activated products and try again after activation. '+key}})
 }}
 let service=modelService(db,options)
 t.after(()=>{service.close();db.close()})
 const {id}=await service.api('tripostart',{...guestA,...order})
 t.mock.timers.tick(10000)
 await new Promise(resolve=>setImmediate(resolve))
 service.close()
 service=modelService(db,options)
 const status=await service.api('tripostatus',guestA)
 assert.equal(status.job,null)
 assert.match(status.lastError,/开通.*授权/)
 assert.doesNotMatch(status.lastError,/Tripo|百炼|阿里云/i)
 assert(!status.lastError.includes(key))
 assert.equal((await service.api('tripostatus',guestB)).lastError,undefined)
 await assert.rejects(service.api('tripopoll',{...guestA,id}),{message:status.lastError,status:502})
 await assert.rejects(service.api('tripopoll',{...guestB,id}),{status:404})
 // The last error can come from a job saved before the UI changed.
 db.prepare('UPDATE model_jobs SET failure=? WHERE id=?').run('本次内容未通过百炼审核，请调整描述或更换图片。',id)
 const previous=await service.api('tripostatus',guestA)
 assert.equal(previous.lastError,'本次内容未通过审核，请调整描述或更换图片。')
 await assert.rejects(service.api('tripopoll',{...guestA,id}),{message:previous.lastError,status:502})
 t.mock.timers.tick(60000)
 assert.deepEqual(methods,['POST','GET'])
 await service.api('tripostart',{...guestA,...order})
 assert.equal((await service.api('tripostatus',guestA)).lastError,undefined)
})

test('the installed sample is local, reusable and scoped, with no cloud jobs or calls',async t=>{
 const db=new DatabaseSync(':memory:')
 let calls=0
 const service=modelService(db,{sample:()=>bytes,request:async()=>{calls++;throw Error('no cloud calls')}})
 t.after(()=>{service.close();db.close()})
 const status=()=>service.api('tripostatus',guestA)
 assert.equal((await status()).sample,true)
 assert.equal((await status()).ready,false)
 for(let i=0;i<2;i++)assert.deepEqual(await service.api('triposample',guestA),{asset})
 assert.equal((await status()).job,null)
 assert.deepEqual(await service.api('tripoasset',{...guestA,asset}),bytes)
 await assert.rejects(service.api('tripoasset',{...guestB,asset}),{status:404})
 assert.equal(calls,0)
})

test('retired guest previews are evicted only for their owner, and reimport cancels eviction',async t=>{
 const db=new DatabaseSync(':memory:')
 const service=modelService(db,{sample:()=>bytes,request:assert.fail})
 t.after(()=>{service.close();db.close()})
 const status=who=>service.api('tripostatus',who)
 const ack=who=>service.api('tripoack',{...who,assets:[asset]})
 for(const guest of [guestA,guestB])await service.api('triposample',guest)
 const revoke=()=>db.prepare('DELETE FROM model_grants WHERE scope=? AND asset=?').run('guest:'+digest(guestA.guest),asset)
 revoke()
 assert.equal((await status(guestB)).evicted,undefined)
 await ack(guestB)
 assert.deepEqual((await status(guestA)).evicted,[asset])
 await service.api('tripoimport',{...guestA,asset,base64:bytes.toString('base64')})
 assert.equal((await status(guestA)).evicted,undefined)
 revoke()
 await ack(guestA)
 assert.equal((await status(guestA)).evicted,undefined)
 assert.deepEqual(await service.api('tripoasset',{...guestB,asset}),bytes)
})
