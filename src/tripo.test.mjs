import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tripoClient} from '../tripo.mjs'

const config=()=>({workspace:'ws-example',key:'synthetic-test-credential'})
const root='https://ws-example.cn-beijing.maas.aliyuncs.com/api/v1/'
const taskId='0385dc79-5ff8-4d82-bcb6-0123456789ab'
const cdn='https://openapi.cdn.tripo3d.com/'
const pbr=cdn+'task/pbr.glb?auth_key=signature',base=cdn+'task/base.glb'
const result=(task_status,extra={})=>Response.json({output:{task_id:taskId,task_status,...extra}})
const mock=request=>tripoClient({config,request})

test('H3.1 issues one async request per submission with standard 2K PBR and no extra options',async()=>{
 const calls=[]
 const client=mock(async(url,options)=>{
  calls.push({url,...options})
  return result('PENDING')
 })
 const imageUrl='https://photos.example/cup.jpg?signature=a%2Bb'
 assert.equal(await client.start({text:'蓝边搪瓷杯',rows:['sensitive'],parameters:{quad:true}}),taskId)
 assert.equal(await client.start({text:'',imageUrl}),taskId)
 assert.equal(calls.length,2)
 for(const call of calls){
  assert.equal(call.url,root+'services/aigc/video-generation/3d-generation')
  assert.equal(call.method,'POST')
  assert.equal(call.redirect,'error')
  assert(call.signal instanceof AbortSignal)
  assert.deepEqual(call.headers,{'Content-Type':'application/json','X-DashScope-Async':'enable',Authorization:'Bearer '+config().key})
  assert.equal(JSON.parse(call.body).model,'Tripo/Tripo-H3.1')
  assert.deepEqual(JSON.parse(call.body).parameters,{texture:true,pbr:true,face_limit:36000,texture_quality:'standard',geometry_quality:'standard'})
  assert(!call.body.includes(config().key)&&!call.body.includes('sensitive'))
 }
 const input=JSON.parse(calls[0].body).input
 assert.deepEqual(Object.keys(input),['prompt'])
 assert.match(input.prompt,/桌面微缩模型.*不加底座.*蓝边搪瓷杯/)
 assert.deepEqual(JSON.parse(calls[1].body).input,{image:imageUrl})
})

test('invalid input, workspace or task ID never reaches the provider',async()=>{
 let calls=0
 const request=async()=>{calls++;return result('PENDING')}
 const client=mock(request)
 for(const data of [{},{text:' '},{text:'a'.repeat(1025)},{text:'sk-'+'a'.repeat(20)},{text:'a',imageUrl:cdn+'a.jpg'},
  ...['http://images.example/a.png','data:image/png;base64,AA','https://127.0.0.1/a','https://u:p@images.example/test.jpg'].map(imageUrl=>({imageUrl}))]){
  await assert.rejects(client.start(data),{status:400})
 }
 for(const id of ['','../tasks','x?y','a'.repeat(129),{}])await assert.rejects(client.poll(id),{status:400})
 for(const value of [null,{...config(),key:' '},...['a.b','x@host/','-ws','x'.repeat(64)].map(workspace=>({...config(),workspace}))]){
  await assert.rejects(tripoClient({config:()=>value,request}).start({text:'杯子'}),{status:503})
 }
 assert.equal(calls,0)
})

test('polling uses GET, prefers PBR and also accepts the documented model_url fallback',async()=>{
 const queue=[result('PENDING'),result('RUNNING'),result('SUCCEEDED',{results:[{model_url:base,pbr_model_url:pbr}]}),
  result('SUCCEEDED',{results:[{model_url:base}]})]
 const client=mock(async(url,options)=>{
  assert.equal(url,root+'tasks/'+taskId)
  assert.equal(options.method,'GET')
  assert.equal(options.body,undefined)
  assert.deepEqual(options.headers,{Authorization:'Bearer '+config().key})
  assert.equal(options.redirect,'error')
  return queue.shift()
 })
 for(const expected of [{state:'pending'},{state:'running'},{state:'done',url:pbr},{state:'done',url:base}]){
  assert.deepEqual(await client.poll(taskId),expected)
 }
 assert.equal(queue.length,0)
})

test('task failures are terminal, transient poll errors are recoverable and neither leaks provider messages',async()=>{
 for(const state of ['FAILED','CANCELED','UNKNOWN','SUCCEEDED']){
  const client=mock(async()=>result(state,{message:config().key,results:[{model_url:'https://example.org/not-allowed.glb'}]}))
  await assert.rejects(client.poll(taskId),e=>e.status===502&&e.terminal&&!e.message.includes(config().key))
 }
 for(const reply of [result('RUNNING',{task_id:'different'}),new Response(config().key,{status:503})]){
  await assert.rejects(mock(async()=>reply).poll(taskId),{status:502,terminal:false})
 }
})

test('activation failures explain authorization without naming the provider or echoing upstream details',async()=>{
 const code='InvalidParameter'
 const message='The product is not activated, please confirm that you have activated products and try again after activation.'
 const hint=error=>error.status===502&&/尚未开通.*授权/.test(error.message)&&!/Tripo|百炼|阿里云/i.test(error.message)
  &&!error.message.includes(config().key)&&!error.message.includes('activated')
 const client=mock(async()=>result('FAILED',{code,message:message+' '+config().key}))
 await assert.rejects(client.poll(taskId),error=>error.terminal&&hint(error))
 const refused=mock(async()=>Response.json({code,message},{status:400}))
 await assert.rejects(refused.start({text:'杯子'}),hint)
 const other=mock(async()=>result('FAILED',{code,message:'The parameter is invalid '+config().key}))
 await assert.rejects(other.poll(taskId),error=>error.terminal&&!/开通/.test(error.message)&&!error.message.includes(config().key))
})

test('known provider error codes return only locally defined reminders',async()=>{
 for(const [code,match] of [['Arrearage',/账号状态/],['InvalidApiKey',/密钥无效/],['DataInspectionFailed',/审核/]]){
  const client=mock(async()=>result('FAILED',{code,message:config().key}))
  await assert.rejects(client.poll(taskId),e=>e.terminal&&match.test(e.message)&&!/Tripo|百炼|阿里云/i.test(e.message)&&!e.message.includes(config().key))
 }
})

test('lost or invalid responses never trigger a second paid request or echo raw errors',async()=>{
 for(const reply of [null,result('PENDING',{task_id:'../x'}),new Response(config().key),new Response(config().key,{status:401}),
  Response.json({code:'InvalidApiKey',message:config().key})]){
  let calls=0
  const client=mock(async()=>{
   calls++
   if(!reply)throw Error(config().key)
   return reply
  })
  await assert.rejects(client.start({text:'杯子'}),e=>e.status===502&&!e.message.includes(config().key))
  assert.equal(calls,1)
 }
})

test('a key echoed in a task identifier or download URL cannot leave the provider adapter',async()=>{
 const id=mock(async()=>result('PENDING',{task_id:config().key}))
 const url=mock(async()=>result('SUCCEEDED',{results:[{model_url:base+'?echo='+config().key}]}))
 const brokenConfig=tripoClient({config(){throw Error(config().key)},request:assert.fail})
 for(const call of [()=>id.start({text:'杯子'}),()=>url.poll(taskId),()=>brokenConfig.poll(taskId)]){
  await assert.rejects(call(),e=>[502,503].includes(e.status)&&!e.message.includes(config().key))
 }
})

function glb(){
 const json='{"asset":{"version":"2.0"}} '
 const bytes=Buffer.alloc(20+json.length)
 bytes.write('glTF')
 bytes.writeUInt32LE(2,4)
 bytes.writeUInt32LE(bytes.length,8)
 bytes.writeUInt32LE(json.length,12)
 bytes.write('JSON'+json,16)
 return bytes
}
test('only a trusted GLB URL is fetched and credentials never reach the CDN',async()=>{
 let calls=0
 const client=mock(async(url,options)=>{
  calls++
  assert.equal(url,pbr)
  assert.equal(options.credentials,'omit')
  assert.equal(options.redirect,'error')
  assert.equal(options.headers,undefined)
  assert(options.signal instanceof AbortSignal)
  return new Response(glb())
 })
 for(const url of [pbr.replace('https','http'),pbr.replace('.com/','.com.example/'),pbr.replace('.com/','.com:8443/'),
  pbr.replace('//','//user@'),cdn+'preview.webp','file:///tmp/test.glb','https://localhost/test.glb',undefined]){
  await assert.rejects(client.download(url),{status:502,terminal:true})
 }
 assert.equal(calls,0)
 assert.deepEqual(await client.download(pbr),glb())
 assert.equal(calls,1)
})

test('wrong magic, version, length, JSON chunk and truncated GLBs are rejected',async()=>{
 for(const offset of [0,4,8,12,16]){
  const bytes=glb()
  bytes[offset]=255
  await assert.rejects(mock(async()=>new Response(bytes)).download(pbr),{status:502,terminal:true})
 }
 await assert.rejects(mock(async()=>new Response('HTML')).download(pbr),{status:502,terminal:true})
 await assert.rejects(mock(async()=>{throw Error(pbr)}).download(pbr),e=>!e.terminal&&!e.message.includes('signature'))
})

test('32 MiB limit cancels oversized bodies even without content-length',async()=>{
 for(const headers of [{'content-length':String(32*1024**2+1)},{}]){
  let canceled=false
  const chunk=Buffer.alloc(1024**2)
  const body=new ReadableStream({pull(controller){controller.enqueue(chunk)},cancel(){canceled=true}})
  await assert.rejects(mock(async()=>new Response(body,{headers})).download(pbr),/32 MiB/)
  assert(canceled)
 }
})

test('old job messages do not expose provider, currency or billing prompts',async()=>{
 const {failureText}=await import('../tripo.mjs')
 for(const old of ['Tripo 尚未开通。请在百炼控制台选择地域。','请在阿里云「费用与成本」中检查账号余额和欠费状态。','请先确认这次付费生成。','本次内容未通过百炼审核。']){
  assert.doesNotMatch(failureText(old),/Tripo|阿里云|百炼|付费|欠费|费用|余额|计费|账单/)
 }
})
