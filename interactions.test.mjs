// node interactions.test.mjs — isolated HTTP sessions and an in-memory database.
import {strict as assert} from 'node:assert'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {serve} from './server.mjs'
import {collectPair} from './src/echo-data.js'

const server=serve(':memory:').listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
function browser(){
 let cookie='',owner
 async function call(path,data={},expected=200){
  const r=await fetch(origin+'/api/'+path,{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify({owner,...data})})
  const result=await r.json()
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
  if(path==='load')owner=result?.id
  if(!expected)return {status:r.status,...result}
  assert.equal(r.status,expected,path+' '+(result?.error||''))
  return result
 }
 call.join=async(account,nick,rows=[])=>{
  await call('join',{account,nick,room:'湖边',password:randomBytes(16).toString('hex'),rows})
  return (await call('load')).id
 }
 return call
}
const no=(row,...names)=>{for(const name of names)assert(!Object.hasOwn(row,name),'unexpected '+name)}
const from=async(client,box,id)=>(await client('mail',{omitImages:true}))[box].find(m=>m.id===id)
const received=(client,id)=>from(client,'inbox',id)
const sent=(client,id)=>from(client,'outbox',id)
async function race(client,action,data){
 const results=await Promise.all([client(action,data,null),client(action,data,null)])
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409])
 return results.find(r=>r.status===200)
}
try{
 const alice=browser(),bob=browser(),third=browser(),guest=browser()
 const jpg=readFileSync(new URL('./src/musicplate.jpg',import.meta.url))
 const image='data:image/jpeg;base64,'+jpg.toString('base64')
 const photo={id:'photo_private',kind:'photo',image,title:'私人标题',story:'私密照片故事',when:'2025-09'}
 const item={id:'gift_private',kind:'item',key:'orange',title:'私人信物',color:0,story:'私密物件故事',when:'2026-10'}
 const owner=await alice.join('lake_a','小禾',[item,photo])
 const other=await bob.join('lake_b','小雨')
 await third.join('lake_c','小鹿')
 const target='lake_b',direct={target,person:'小雨',method:'direct',body:'每次我都先尝一瓣。'}
 const invite={target,sourceId:photo.id,body:'那天我在等你。',rev:0}
 const gift={...direct,item:item.key,sourceId:item.id}
 for(const action of ['invite','respond','light','dim','mailphoto','mail']){
  await guest(action,{owner},401)
  await alice(action,{owner:other},401)
 }
 // No room fields are accepted from the request as an attachment.
 await alice('invite',{...invite,target:'lake_a'},400)
 await alice('invite',{...invite,target:'missing'},400)
 await bob('invite',{...invite,target:'lake_a',image},400)
 await alice('invite',{...invite,sourceId:item.id},400)
 await alice('invite',{...invite,body:' '},400)
 await alice('invite',{...invite,body:'一'.repeat(12001)},400)
 await alice('invite',{...invite,rev:1},409)
 await alice('post',{...gift,item:'camera'},400)
 await alice('post',{...gift,sourceId:photo.id},400)
 await alice('post',{...gift,sourceId:'absent'},400)
 assert.equal((await bob('mail')).inbox.length,0)
 const {id}=await alice('invite',{...invite,image:'forged',item:'orange',signature:'小鹿'})
 const giftMail=await alice('post',gift)
 const legacy=await alice('post',{...direct,item:'orange'})
 const normal=await alice('post',direct)
 const link=await alice('post',{...gift,method:'link'})
 assert.deepEqual(await guest('letter',{link:link.link}),{signature:'小禾',person:direct.person,body:direct.body,item:'orange'})
 await alice('revoke',{id},400)
 await alice('revoke',{id:giftMail.id},400)
 for(const client of [alice,bob,third]){
  await client('respond',{id:link.id,body:'链接不能回应'},404)
  await client('light',{id:link.id,signed:false},404)
  await client('mailphoto',{id:link.id},404)
 }
 await third('mailphoto',{id},404)
 await bob('mailphoto',{id:normal.id},404)
 await third('respond',{id,body:'他人不能回应'},404)
 await alice('respond',{id,body:'发起者不能回应'},404)
 await bob('respond',{id,body:' '},400)
 await bob('respond',{id,body:'二'.repeat(12001)},400)
 await bob('respond',{id:normal.id,body:'无赠物'},400)
 await bob('light',{id,signed:false},400)
 await bob('light',{id:normal.id,signed:'false'},400)
 await alice('light',{id:normal.id,signed:false},404)
 await third('light',{id:normal.id,signed:true},404)
 // Reading a photo or marking its envelope opened must not disclose its text.
 await bob('read',{id})
 const before=await bob('mail')
 const invitation=before.inbox.find(m=>m.id===id)
 assert.equal(invitation.kind,'invite')
 assert.equal(invitation.body,'')
 assert.equal(invitation.replyId,null)
 assert.equal(invitation.signature,'小禾')
 assert.ok(invitation.image===image)
 assert.equal(invitation.item,null)
 assert(!JSON.stringify(before).includes(invite.body))
 for(const value of [photo.title,photo.story,item.title,item.story,photo.id,item.id])assert(!JSON.stringify(before).includes(value))
 no(invitation,'lit','first','firstBy','parentId','sourceId')
 no(await received(bob,id),'image')
 const original=await sent(alice,id)
 no(original,'opened','lit','image')
 assert.equal(original.sourceId,photo.id)
 assert.equal(original.body,invite.body)
 assert.equal((await sent(alice,giftMail.id)).sourceId,item.id)
 no(await received(bob,giftMail.id),'sourceId')
 no(await sent(alice,link.id),'sourceId','replyId')

 // Editing the room, changing nicknames and unlinking a public copy do not
 // change either invitation or the original signed letter.
 await alice('profile',{room:'新小屋',nick:'小禾改名了'})
 await alice('save',{rev:0,rows:[]})
 await alice('revoke',{id:link.id})
 await guest('letter',{link:link.link},404)
 for(const client of [alice,bob])assert.ok((await client('mailphoto',{id})).image===image)
 const second='那天我也在找你。'
 const reply=await race(bob,'respond',{id,body:second,target:'lake_c',first:'伪造正文',signature:'小鹿'})
 const later=await race(bob,'respond',{id:giftMail.id,body:'现在，我也先尝一瓣。'})
 for(const [originId,answer,kind,first,sourceId] of [[id,reply,'photo',invite.body,photo.id],[giftMail.id,later,'later',gift.body,item.id]]){
  const returned=await received(alice,answer.id)
  const outbound=await sent(bob,answer.id)
  assert.equal(returned.sourceId,sourceId)
  no(outbound,'sourceId','opened','lit')
  no(await received(bob,originId),'sourceId')
  for(const m of [returned,outbound]){
   assert.equal(m.kind,kind)
   assert.equal(m.first,first)
   assert.equal(m.firstBy,'小禾')
   assert.equal(m.signature,'小雨')
   assert.equal(m.body,kind==='photo'?second:'现在，我也先尝一瓣。')
   assert.equal(m.item,kind==='photo'?null:'orange')
   assert.equal(m.parentId,originId)
   no(m,'replyId','image','lit')
  }
  for(const row of [await received(bob,originId),await sent(alice,originId)]){
   assert.equal(row.replyId,answer.id)
   assert.equal(row.body,first)
  }
  await alice('respond',{id:answer.id,body:'不可套娃'},404)
  await alice('light',{id:answer.id,signed:true},404)
  await bob('respond',{id:originId,body:'不可改写'},409)
 }
 for(const client of [alice,bob])assert.ok((await client('mailphoto',{id:reply.id})).image===image)
 await third('mailphoto',{id:reply.id},404)
 assert.ok((await alice('mail')).inbox.find(m=>m.id===reply.id).image===image)
 assert.equal((await alice('mail')).inbox.length,2)
 assert.deepEqual(await third('mail'),{inbox:[],outbox:[],lamps:[]})
 // Older gifts without an associated source row work too.
 const old=await bob('respond',{id:legacy.id,body:'这一次，换我来。'})
 no(await received(alice,old.id),'sourceId')

 const anonymous={id:normal.id,signed:false}
 assert.equal((await received(bob,normal.id)).lit,false)
 await race(bob,'light',anonymous)
 assert.equal((await received(bob,normal.id)).lit,true)
 no(await sent(alice,normal.id),'opened','lit')
 const lamps=async client=>(await client('mail',{omitImages:true})).lamps
 const [lamp]=await lamps(alice)
 assert.deepEqual(Object.keys(lamp).sort(),['created','id','signature'])
 assert.equal(lamp.signature,'')
 assert.equal((await lamps(bob)).length,0)
 await bob('dim',{id:lamp.id},404)
 await third('dim',{id:lamp.id},404)
 await bob('light',{id:giftMail.id,signed:true,signature:'伪造署名'})
 assert.equal((await lamps(alice)).length,2)
 await alice('dim',{id:lamp.id})
 await alice('dim',{id:lamp.id})
 await bob('light',anonymous,409)
 const [signed]=await lamps(alice)
 assert.equal(signed.signature,'小雨')
 assert.equal((await lamps(alice)).length,1)
 await alice('dim',{id:signed.id})
 assert.deepEqual(await lamps(alice),[])
 assert.equal((await received(bob,normal.id)).lit,true)
 assert.equal((await bob('load')).rev,0)
 assert.deepEqual(JSON.parse((await alice('load')).rows),[])
 // Collecting explicitly saves the pair, without changing the other person's
 // room. A malformed pair cannot make a previously readable room unloadable.
 const collection=[]
 const copy=collectPair(collection,await received(alice,reply.id),true,image,'copy')
 const secondCopy=collectPair(collection,await received(alice,later.id),true,null,'second')
 assert.equal(copy.pairs[0].second,second)
 assert.equal(secondCopy.key,item.key)
 await alice('save',{rev:1,rows:collection})
 await alice('save',{rev:2,rows:[{...copy,pairs:[{...copy.pairs[0],kind:'later'}]}]},400)
 const stored=await alice('load')
 assert.equal(stored.rev,2)
 assert.deepEqual(JSON.parse(stored.rows),collection)
 assert.deepEqual(JSON.parse((await bob('load')).rows),[])
 console.log('PASS isolated accounts, blind photo exchange, gift echoes, private lamps and duplicate submissions')
}finally{server.close()}
