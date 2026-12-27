import {defaultDesign} from './src/design.js'
import {serve} from './server.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
const server=serve(':memory:').listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
function browser(){
 let cookie=''
 return async (path,body={},status=200)=>{
  const r=await fetch(origin+'/api/'+path,{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(body)})
  const data=await r.json()
  assert.equal(r.status,status,JSON.stringify(data))
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
  return data
 }
}
async function recoveryChecks(a,b,visitor,owner,other,rows){
 const read=async client=>{
  const {rev,rows,index}=await client('load')
  return {rev,rows:JSON.parse(rows),index}
 }
 const ordered=index=>index.slice().sort((x,y)=>x.ref.localeCompare(y.ref))
 let rev=1
 async function change(op,expected){
  const result=await a('recover',{owner,rev,op})
  assert.equal(result.rev,++rev)
  assert.deepEqual(result.rows,expected)
  const stored=await read(a)
  assert.equal(stored.rev,rev)
  assert.deepEqual(stored.rows,expected)
  assert.deepEqual(ordered(stored.index),ordered(result.index))
  return result
 }
 async function reject(op,status=400,base=rev){
  const before=await read(a)
  await a('recover',{owner,rev:base,op},status)
  assert.deepEqual(await read(a),before)
 }

 const [letter,globe]=rows
 const deleted=await change({name:'delete',id:globe.id},[letter])
 const [ref]=deleted.result.refs
 assert.equal(deleted.index.length,1)
 assert.equal(deleted.index[0].ref,ref)
 assert.equal(deleted.index[0].title,globe.title)
 assert.ok(!JSON.stringify(deleted.index).includes(globe.voice))
 const restore={name:'restore',refs:[ref]}
 await visitor('recover',{owner,rev,op:restore},401)
 await b('recover',{owner,rev,op:restore},401)
 await b('recover',{owner:other,rev:0,op:restore},400)
 assert.deepEqual(await read(b),{rev:0,rows:[],index:[]})
 await a('save',{owner,rev:rev-1,rows},409)
 await reject(restore,409,rev-1)
 await reject({name:'restore',refs:[ref,'d999999_0']})
 assert.deepEqual((await change(restore,rows)).index,[])
 await reject(restore)

 // Keep a deleted item across an import. The incoming room reuses both
 // its id and its position, so recovery must keep the two memories apart.
 const removed=await change({name:'delete',id:globe.id},[letter])
 const incoming={...globe,title:'另一只雪景球',voice:'data:audio/ogg;base64,ZGVm'}
 const imported=[incoming,{...letter,id:'sample1',sample:true},{...letter,id:'sample2',sample:true}]
 const snapshot=await change({name:'import',rows:imported},imported)
 assert.equal(snapshot.index.find(e=>e.ref==='before').count,1)
 assert.ok(snapshot.index.some(e=>e.ref===removed.result.refs[0]))
 await reject({name:'import',rows:[letter,letter]})
 await reject({name:'swap'},409,rev-1)
 await b('recover',{owner:other,rev:0,op:{name:'swap'}},400)
 assert.deepEqual(await read(b),{rev:0,rows:[],index:[]})
 await change({name:'swap'},[letter])
 await change({name:'swap'},imported)
 const recovered=await a('recover',{owner,rev,op:{name:'restore',refs:removed.result.refs}})
 assert.equal(recovered.rev,++rev)
 assert.equal(recovered.result.copied,1)
 assert.equal(recovered.result.boxed,1)
 const copy=recovered.rows[1]
 assert.notEqual(copy.id,globe.id)
 assert.deepEqual(copy,{...globe,id:copy.id,slot:null})
 const both=[incoming,copy,...imported.slice(1)]
 assert.deepEqual((await read(a)).rows,both)

 const samples=await change({name:'samples'},[incoming,copy])
 assert.equal(samples.result.refs.length,2)
 await change({name:'restore',refs:samples.result.refs.slice().reverse()},both)
 const gone=await change({name:'delete',id:copy.id},imported)
 await change({name:'purge',ref:gone.result.refs[0]},imported)
 await reject({name:'restore',refs:gone.result.refs})
 assert.deepEqual((await change({name:'forget'},imported)).index,[])
 await reject({name:'swap'})
}
try{
 const a=browser(),b=browser(),visitor=browser(),password=randomBytes(12).toString('hex')
 const account={account:'lake_a',password,room:'相机',nick:'阿禾'}
 const demos=[{id:'cup',kind:'item',key:'mug',slot:2,sample:true},{id:'diary',kind:'text',type:'diary',sample:true}]
 await a('join',account)
 await b('join',{...account,account:'lake_b',nick:'小雨',rows:demos,samples:'on'})
 const owner=(await a('load')).id,other=(await b('load')).id
 for(const client of [a,b]){
  const fresh=await client('load')
  assert.deepEqual(JSON.parse(fresh.rows),[])
  assert.deepEqual(fresh.index,[])
  assert.deepEqual((await client('mail',{owner:fresh.id})).inbox,[])
 }
 const rows=[{kind:'text',type:'letters',id:'r1',title:'记得',story:'私密',when:'2026-06',far:true},
  {kind:'item',key:'snowglobe',color:5,slot:9,id:'r2',title:'雪景球',when:'2026-10',voice:'data:audio/ogg;base64,YWJj'}]
 const carry=browser(),personal={...rows[1],sample:false}
 await carry('join',{...account,account:'lake_c',carry:'on',rows:[...demos,personal]})
 const copied=await carry('load')
 assert.deepEqual(JSON.parse(copied.rows),[personal])
 // Old rooms and explicit imports can still contain samples. Login keeps them.
 await carry('save',{owner:copied.id,rev:0,rows:[personal,...demos]})
 await carry('logout',{owner:copied.id})
 await carry('login',{account:'lake_c',password})
 assert.deepEqual(JSON.parse((await carry('load')).rows),[personal,...demos])
 await a('save',{owner,rows,rev:0})
 await a('save',{owner,rows:[],rev:0},409)
 await b('save',{owner,rows:[],rev:1},401)
 assert.deepEqual(JSON.parse((await b('load')).rows),[])
 assert.deepEqual(JSON.parse((await a('load')).rows),rows)
 await a('profile',{owner,nick:'阿禾同学',room:'湖边'})
 const data={owner,body:'记得那天的海。',item:'camera',person:'小雨'}
 const direct=await a('post',{...data,method:'direct',target:'lake_b'})
 assert.equal(direct.link,null)
 const inbox=async()=>(await b('mail',{owner:other})).inbox
 assert.equal((await inbox())[0].item,'camera')
 await b('read',{owner:other,id:direct.id})
 assert.equal((await inbox())[0].opened,1)
 await visitor('mail',{owner:other},401)
 const {link,id}=await a('post',{...data,method:'link'})
 assert.deepEqual(await visitor('letter',{link}),{person:data.person,body:data.body,item:'camera',signature:'阿禾同学'})
 await b('revoke',{id,owner:other},400)
 await a('revoke',{owner,id})
 await visitor('letter',{link},404)
 await a('logout',{owner})
 assert.equal(await a('load'),null)
 await a('login',{...account,password:'wrong-test'},401)
 await a('login',account)
 assert.equal((await a('load')).room,'湖边')
 assert.deepEqual(JSON.parse((await a('load')).rows),rows)
 await recoveryChecks(a,b,visitor,owner,other,rows)
 for(const action of ['dreamstatus','dream']){
  await visitor(action,{},401)
  await b(action,{owner:other},404)
 }
 const piece={kind:'item',key:'custom',title:'灯',id:'lamp',color:0,when:'2026-12',slot:7,design:defaultDesign('lamp'),preview:'data:image/webp;base64,QUJD'}
 const {rev} = await b('save',{owner:other,rev:0,rows:[piece]})
 await b('save',{owner:other,rev,rows:[{...piece,design:{...piece.design,parts:[{}]}}]},400)
 const erased=await b('recover',{owner:other,rev,op:{name:'delete',id:piece.id}})
 const restored=await b('recover',{owner:other,rev:erased.rev,op:{name:'restore',refs:erased.result.refs}})
 assert.deepEqual(restored.rows,[piece])
 assert.deepEqual(JSON.parse((await b('load')).rows),[piece])
 console.log('PASS account sessions, isolation, revision conflicts, inbox, snapshots, revocation and room recovery')
}finally{server.close()}
