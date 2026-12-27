import {staging} from './src/keepsake-data.js'

// Delivery is independent of either room's history. A restored snapshot
// cannot reissue a parcel, and opening a parcel never overwrites room edits.
export function parcels(db,{one,run,bad,field,token,handle,models,room}){
 db.exec(`CREATE TABLE IF NOT EXISTS parcels(
  id INTEGER PRIMARY KEY, sender INTEGER NOT NULL REFERENCES users(id),
  recipient INTEGER NOT NULL REFERENCES users(id), signature TEXT NOT NULL,
  asset TEXT NOT NULL REFERENCES model_blobs(asset), title TEXT NOT NULL, note TEXT NOT NULL,
  style TEXT NOT NULL, token TEXT NOT NULL, created INTEGER NOT NULL,
  opened INTEGER NOT NULL DEFAULT 0, kept INTEGER NOT NULL DEFAULT 0,
  UNIQUE(sender,token), CHECK(sender<>recipient)
 );
 CREATE INDEX IF NOT EXISTS doorstep ON parcels(recipient,created,id) WHERE kept=0;`)

 const atomic=operation=>(owner,data)=>{
  db.exec('BEGIN IMMEDIATE')
  try{
   const result=operation(owner,data)
   db.exec('COMMIT')
   return result
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 function send(owner,data){
  const {asset,style,token:key,note=''}=data
  const title=field(data.title,32)
  if(typeof note!=='string'||note.length>360)bad('请把赠言写在 360 字以内。')
  if(!['rose','honey','sage'].includes(style))bad('请选择礼物包装。')
  if(typeof key!=='string'||!/^[a-zA-Z0-9_-]{12,80}$/.test(key))bad('请重新确认这份礼物。')
  const other=one('SELECT id,account FROM users WHERE account=?',handle(data.account))
  if(!other)bad('没有找到这个收礼账号。')
  if(other.id===owner)bad('请填写另一位用户的小屋账号。')
  if(!models.ownsAsset(owner,asset))bad('请从自己的小屋选择一件立体信物。',403)
  const prior=one('SELECT id,recipient,asset,title,note,style FROM parcels WHERE sender=? AND token=?',owner,key)
  if(prior){
   if(prior.recipient!==other.id||prior.asset!==asset||prior.title!==title||prior.note!==note.trim()||prior.style!==style){
    bad('这份礼物已经寄出。请重新准备一份礼物。',409)
   }
   return {id:prior.id,account:other.account}
  }
  const {nick}=one('SELECT nick FROM users WHERE id=?',owner)
  const result=run(`INSERT INTO parcels(sender,recipient,signature,asset,title,note,style,token,created)
   VALUES(?,?,?,?,?,?,?,?,?)`,owner,other.id,nick,asset,title,note.trim(),style,key,Date.now())
  return {id:result.lastInsertRowid,account:other.account}
 }
 function list(owner){
  const items=db.prepare(`SELECT id,signature AS "from",style,opened,created FROM parcels
   WHERE recipient=? AND kept=0 ORDER BY created,id`).all(owner)
  for(const item of items)item.opened=!!item.opened
  return {items}
 }
 function pending(owner,id){
  if(!Number.isSafeInteger(id)||id<=0)bad('请重新选择包裹。')
  const item=one(`SELECT id,signature AS "from",style,created,asset,title,note,opened,kept
   FROM parcels WHERE id=? AND recipient=?`,id,owner)
  if(!item)bad('门前没有这个包裹。',404)
  if(item.kept)bad('你已经收下这份礼物了。',409)
  return item
 }
 function open(owner,{id}){
  const {opened,kept,...parcel}=pending(owner,id)
  if(!opened){
   models.grantAsset(owner,parcel.asset)
   run('UPDATE parcels SET opened=1 WHERE id=?',id)
  }
  return parcel
 }
 function keep(owner,{id,rev,slot,when,preview}){
  const parcel=pending(owner,id)
  if(!parcel.opened)bad('请先拆开包裹。')
  if(slot!==null&&!Number.isInteger(slot))bad('请选择摆放位置或收进收藏箱。')
  const current=one('SELECT rows,rev FROM users WHERE id=?',owner)
  if(current.rev!==rev)bad('小屋已更新，请刷新后再收下礼物。',409)
  const item={id:'parcel_'+token().slice(0,24),kind:'item',key:'tripo',color:0,
   asset:parcel.asset,title:parcel.title,story:parcel.note,who:parcel.from,
   privateGift:true,sourceParcelId:id,when,preview}
  const {rows,placed}=staging(JSON.parse(current.rows),item,slot)
  const saved=room(rows)
  models.checkRoom(owner,rows)
  run('UPDATE users SET rows=?,rev=rev+1 WHERE id=?',saved,owner)
  run('UPDATE parcels SET kept=1 WHERE id=?',id)
  return {rows,placed,rev:rev+1}
 }
 return {parcels:list,parcelsend:atomic(send),parcelopen:atomic(open),parcelkeep:atomic(keep)}
}
