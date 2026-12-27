import {randomInt} from 'node:crypto'
import {catalog} from './src/data.js'

// Extra records reference existing direct letters. Reading the mailbox never
// modifies a room or requires an upgrade of old letters or saved room rows.
export function interactions(db,{one,run,bad,field,token,handle}){
 db.exec(`CREATE TABLE IF NOT EXISTS mail_context(
   id INTEGER PRIMARY KEY REFERENCES mail(id) ON DELETE CASCADE,
   kind TEXT CHECK(kind IN ('invite','photo','later')),
   source TEXT, parent INTEGER UNIQUE REFERENCES mail(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS mail_photos(
   id INTEGER PRIMARY KEY REFERENCES mail(id) ON DELETE CASCADE,image TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS mail_lamps(
   id INTEGER PRIMARY KEY, letter INTEGER NOT NULL UNIQUE REFERENCES mail(id) ON DELETE CASCADE,
   signature TEXT NOT NULL, created INTEGER NOT NULL, dimmed INTEGER NOT NULL DEFAULT 0
  );`)
 const atomic=operation=>(owner,data)=>{
  db.exec('BEGIN IMMEDIATE')
  try{
   const result=operation(owner,data)
   db.exec('COMMIT')
   return result
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 function number(id){
  if(!Number.isSafeInteger(id)||id<=0)bad('请重新打开红邮箱')
  return id
 }
 function target(owner,account){
  const other=one('SELECT id,account FROM users WHERE account=?',handle(account))
  if(!other)bad('没有找到这个收信账号')
  if(other.id===owner)bad('给自己的信可以留在小屋里')
  return other
 }
 function source(owner,{sourceId,rev},kind){
  if(typeof sourceId!=='string'||!/^\w+$/.test(sourceId))bad('请选择小屋中已保存的回忆')
  const room=one('SELECT rev,rows FROM users WHERE id=?',owner)
  if(rev!=null&&rev!==room.rev)bad('小屋已更新，请刷新后重新选择要寄出的回忆',409)
  const rows=JSON.parse(room.rows).filter(row=>row?.id===sourceId)
  if(rows.length!==1||rows[0].kind!==kind)bad('找不到这份回忆，请先保存再试')
  return rows[0]
 }
 const nick=owner=>one('SELECT nick FROM users WHERE id=?',owner).nick
 function send(sender,recipient,person,body,item=null,link=null){
  return run(`INSERT INTO mail(sender,recipient,signature,person,body,item,link,created)
    VALUES(?,?,?,?,?,?,?,?)`,sender,recipient,nick(sender),person,body,item,link,Date.now()).lastInsertRowid
 }
 function post(owner,data){
  const direct=data.method==='direct'
  if(!direct&&data.method!=='link')bad('请选择投递方式')
  const recipient=direct?target(owner,data.target).id:null,link=direct?null:token()
  const item=typeof data.item==='string'&&Object.hasOwn(catalog,data.item)?data.item:null
  const withSource=direct&&data.sourceId!=null
  if(withSource&&(!item||source(owner,data,'item').key!==item))bad('随信物件与原来的物件不一致')
  const id=send(owner,recipient,field(data.person,64),field(data.body,25000),item,link)
  if(withSource)run('INSERT INTO mail_context(id,source) VALUES(?,?)',id,data.sourceId)
  return {id,link}
 }
 function invite(owner,data){
  const other=target(owner,data.target),body=field(data.body,12000)
  const {image}=source(owner,data,'photo')
  // Use only the saved canvas JPEG and the explicitly submitted text. No
  // titles, private annotations, source metadata or thumbnail URLs are sent.
  if(typeof image!=='string'||!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(image))bad('请选择一张已保存的 JPEG 照片')
  const bytes=Buffer.from(image.slice(23),'base64')
  if(bytes.at(-2)!==255||bytes.at(-1)!==217)bad('照片不完整，请重新添加照片')
  const id=send(owner,other.id,other.account,body)
  run("INSERT INTO mail_context(id,kind,source) VALUES(?,'invite',?)",id,data.sourceId)
  run('INSERT INTO mail_photos(id,image) VALUES(?,?)',id,image)
  return {id}
 }
 // The original letter fixes both participants. A second response can never
 // replace the first one after its author has read the other perspective.
 function original(owner,id){
  const m=one(`SELECT m.sender,m.signature,m.item,c.kind FROM mail m
   LEFT JOIN mail_context c ON c.id=m.id
   WHERE m.id=? AND m.recipient=? AND m.link IS NULL AND c.parent IS NULL`,number(id),owner)
  if(!m)bad('找不到可以回应的来信',404)
  return m
 }
 function respond(owner,data){
  const m=original(owner,data.id),body=field(data.body,12000)
  if(!m.item&&m.kind!=='invite')bad('请从随信物件或照片邀请中回应')
  if(one('SELECT 1 FROM mail_context WHERE parent=?',data.id))bad('已经寄过了，请刷新红邮箱',409)
  const id=send(owner,m.sender,m.signature,body,m.item)
  run('INSERT INTO mail_context(id,kind,parent) VALUES(?,?,?)',id,m.item?'later':'photo',data.id)
  return {id}
 }
 function light(owner,{id,signed}){
  const m=original(owner,id)
  if(m.kind||typeof signed!=='boolean')bad('请从普通来信中选择是否署名')
  if(one('SELECT 1 FROM mail_lamps WHERE letter=?',id))bad('已经为这封信留过灯了',409)
  // The lamp's public id is independent of the mail sequence, even when
  // there is only one lamp. The letter reference is never sent to the room.
  run('INSERT INTO mail_lamps(id,letter,signature,created) VALUES(?,?,?,?)',
   randomInt(1,2**47),id,signed?nick(owner):'',Date.now())
  return {}
 }
 function dim(owner,{id}){
  if(!run(`UPDATE mail_lamps SET dimmed=1 WHERE id=?
    AND letter IN (SELECT id FROM mail WHERE sender=?)`,number(id),owner).changes)bad('这盏灯不在小屋里',404)
  return {}
 }
 function mailphoto(owner,{id}){
  const photo=one(`SELECT p.image FROM mail m JOIN mail_context c ON m.id=c.id
   JOIN mail_photos p ON p.id=coalesce(c.parent,c.id)
   WHERE m.id=? AND (m.sender=? OR m.recipient=?)`,number(id),owner,owner)
  if(!photo)bad('没有找到这张照片',404)
  return photo
 }
 function mailbox(owner,{omitImages}){
  const images=omitImages!==true
  function messages(incoming){
   const rows=db.prepare(`SELECT m.id,m.signature,m.person,m.item,m.created,c.kind,
     CASE WHEN m.recipient=? AND c.kind='invite' AND reply.id IS NULL THEN '' ELSE m.body END AS body,
     ${incoming?'m.opened,u.account AS author,l.id IS NOT NULL AS lit,origin.source AS sourceId':
       'm.link,u.account AS target,c.source AS sourceId'},
     c.parent AS parentId,reply.id AS replyId,first.body AS first,first.signature AS firstBy
     ${images?',p.image':''}
    FROM mail m
    LEFT JOIN users u ON u.id=${incoming?'m.sender':'m.recipient'}
    LEFT JOIN mail_context c ON c.id=m.id
    LEFT JOIN mail_context reply ON reply.parent=m.id
    LEFT JOIN mail first ON first.id=c.parent
    ${incoming?'LEFT JOIN mail_lamps l ON l.letter=m.id LEFT JOIN mail_context origin ON origin.id=c.parent':''}
    ${images?'LEFT JOIN mail_photos p ON p.id=coalesce(c.parent,m.id)':''}
    WHERE ${incoming?'m.recipient':'m.sender'}=? ORDER BY m.id DESC`).all(owner,owner)
   for(const m of rows){
    if(m.kind==null)delete m.kind
    if(m.sourceId==null)delete m.sourceId
    if(m.image==null)delete m.image
    if(!m.parentId){delete m.parentId;delete m.first;delete m.firstBy}
    if(incoming&&!m.kind)m.lit=!!m.lit
    else delete m.lit
    if(m.kind!=='invite'&&(m.kind||!m.item||m.link))delete m.replyId
   }
   return rows
  }
  const lamps=db.prepare(`SELECT l.id,l.signature,l.created FROM mail_lamps l
    JOIN mail m ON m.id=l.letter WHERE m.sender=? AND l.dimmed=0 ORDER BY l.created DESC,l.id DESC`).all(owner)
  return {inbox:messages(true),outbox:messages(false),lamps}
 }
 return {post:atomic(post),invite:atomic(invite),respond:atomic(respond),light:atomic(light),dim,mailphoto,mail:mailbox}
}
