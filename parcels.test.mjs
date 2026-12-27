import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {serve} from './server.mjs'
import {glbFixture} from './src/glb-fixture.mjs'

// Real HTTP sessions and a private SQLite database. The model and upstream
// task are local fixtures, with no credentials or access to the live service.
const bytes=Buffer.from(glbFixture())
const preview='data:image/webp;base64,QUJD'
const when='2026-12'
const lamp={id:'first',kind:'item',key:'clock',slot:0,title:'小闹钟',color:1,when}
const photo={id:'wall',kind:'photo',slot:0,title:'照片',image:'data:image/jpeg;base64,QUJD',when}
async function setup(t){
 const modelURL='https://openapi.cdn.tripo3d.com/example/gift.glb'
 let calls=0
 const tripo={sample:()=>bytes,config:()=>({workspace:'ws-example',key:'fixture-key'}),request:async(url,{method})=>{
  calls++
  if(url===modelURL)return new Response(bytes)
  const output={task_id:'fixture-task',task_status:method==='POST'?'PENDING':'SUCCEEDED',results:[{model_url:modelURL}]}
  return Response.json({output})
 }}
 const server=serve(':memory:',{tripo}).listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>new Promise(resolve=>server.close(resolve)))
 const origin='http://127.0.0.1:'+server.address().port
 function browser(){
  let cookie='',owner
  async function request(action,data={},status=200){
   const response=await fetch(origin+'/api/'+action,{method:'POST',headers:{cookie,origin,'Content-Type':'application/json'},
    body:JSON.stringify({owner,...data}),signal:AbortSignal.timeout(10000)})
   if(response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0]
   const result=response.headers.get('content-type')==='model/gltf-binary'?Buffer.from(await response.arrayBuffer()):await response.json()
   if(status===null)return {status:response.status,result}
   assert.equal(response.status,status,action+' '+(result?.error||''))
   if(action==='load')owner=result?.id
   return result
  }
  request.join=async(account,nick,rows=[])=>{
   await request('join',{account,nick,rows,password:randomUUID(),room:'小屋'})
   return (await request('load')).id
  }
  return request
 }
 const send=browser(),receive=browser()
 const first=await send.join('river','小河')
 const second=await receive.join('sea','小海',[lamp,photo])
 return {send,receive,first,second,browser,calls:()=>calls}
}

const present=asset=>({token:randomUUID(),asset,title:'蓝宝石',note:'愿你喜欢。',style:'rose',account:'SEA'})
test('only owners can send, sealed parcels expose no model or message, and opening is recipient-only',async t=>{
 const {send,receive,first,second,browser,calls}=await setup(t)
 const outsider=browser(),guest=browser()
 await outsider.join('cloud','小云')
 const {id:job}=await send('tripostart',{confirmed:true,text:'不应寄出的制作描述'})
 const {asset}=await send('tripopoll',{id:job})
 const gift=present(asset)
 for(const action of ['parcels','parcelsend','parcelopen','parcelkeep']){
  await guest(action,{owner:first},401)
  await send(action,{owner:second},401)
 }
 await outsider('parcelsend',gift,403)
 for(const invalid of [{account:'river'},{account:'nowhere'},{title:' '},{title:'杯'.repeat(33)},
  {style:'invalid'},{note:[]},{note:'祝'.repeat(361)},{token:'short'}]){
  await send('parcelsend',{...gift,...invalid},400)
 }
 assert.deepEqual(await receive('parcels'),{items:[]})
 const forged={...gift,signature:'另一人',story:'私人的回忆',preview,who:'仅自己可见'}
 const [a,b]=await Promise.all([send('parcelsend',forged),send('parcelsend',forged)])
 assert.deepEqual(a,b)
 assert.deepEqual(a,{id:1,account:'sea'})
 await send('parcelsend',{...gift,title:'已修改'},409)
 await send('parcelsend',{...gift,account:'cloud'},409)
 await send('profile',{nick:'改名',room:'小屋'})
 const {id}=a
 const {items}=await receive('parcels')
 assert.equal(items.length,1)
 const {created}=items[0]
 assert(Number.isSafeInteger(created))
 assert.deepEqual(items,[{id,from:'小河',style:'rose',opened:false,created}])
 await receive('tripoasset',{asset},404)
 await receive('parcelkeep',{id,rev:0,slot:null,preview,when},400)
 for(const client of [send,outsider]){
  assert.deepEqual(await client('parcels'),{items:[]})
  await client('parcelopen',{id},404)
  await client('parcelkeep',{id,rev:0,slot:null,preview,when},404)
 }
 await receive('parcelopen',{id:String(id)},400)
 const expected={id,from:'小河',style:'rose',created,asset,title:gift.title,note:gift.note}
 for(let i=0;i<2;i++)assert.deepEqual(await receive('parcelopen',{id,asset:'0'.repeat(64)}),expected)
 assert.deepEqual(await receive('parcels'),{items:[{...items[0],opened:true}]})
 assert.deepEqual(await receive('tripoasset',{asset}),bytes)
 await outsider('tripoasset',{asset},404)
 assert.equal((await receive('load')).rev,0)
 assert.equal(calls(),3)
})

test('keeping is atomic, versioned and private, and cannot be repeated after room recovery',async t=>{
 const {send,receive,calls}=await setup(t)
 const {asset}=await send('triposample')
 const first={...present(asset),style:'honey'}
 const {id}=await send('parcelsend',first)
 const second=await send('parcelsend',{...present(asset),note:'',style:'sage'})
 const keep={id,rev:0,slot:0,when,preview}
 await receive('parcelopen',{id})
 for(const invalid of [{when:'2025-15'},{slot:-1},{slot:12},{slot:undefined},{preview:'not an image'}]){
  await receive('parcelkeep',{...keep,...invalid},400)
 }
 assert.deepEqual(JSON.parse((await receive('load')).rows),[lamp,photo])
 const {rev}=await receive('save',{rows:[lamp,photo],rev:0})
 await receive('parcelkeep',keep,409)
 assert.deepEqual((await receive('parcels')).items.map(p=>p.id),[id,second.id])
 const attempts=await Promise.all([1,2].map(()=>receive('parcelkeep',{...keep,rev,story:'fake',title:'fake',asset:'fake',rows:[]},null)))
 assert.deepEqual(attempts.map(a=>a.status).sort(),[200,409])
 const {rows,placed,rev:revision}=attempts.find(a=>a.status===200).result
 assert.equal(revision,rev+1)
 assert.deepEqual(placed,{id:placed.id,kind:'item',key:'tripo',title:first.title,who:'小河',story:first.note,
  slot:0,color:0,asset,preview,when,sourceParcelId:id,privateGift:true})
 assert.deepEqual(rows,[{...lamp,slot:null},photo,placed])
 assert.deepEqual(JSON.parse((await receive('load')).rows),rows)
 assert.deepEqual(await send('parcelsend',first),{id,account:'sea'})
 await receive('parcelopen',{id},409)
 await receive('parcelopen',second)
 const boxed=await receive('parcelkeep',{...keep,id:second.id,rev:revision,slot:null})
 assert.equal(boxed.placed.slot,null)
 assert.equal(boxed.placed.story,'')
 assert.deepEqual(boxed.rows,[...rows,boxed.placed])
 const removed=await receive('recover',{rev:boxed.rev,op:{name:'delete',id:placed.id}})
 const changed=await receive('recover',{rev:removed.rev,op:{name:'import',rows:[]}})
 await receive('parcelkeep',{...keep,rev:changed.rev},409)
 const restored=await receive('recover',{rev:changed.rev,op:{name:'swap'}})
 assert.deepEqual(restored.rows,removed.rows)
 assert.deepEqual(await receive('parcels'),{items:[]})
 assert.equal(calls(),0)
})
