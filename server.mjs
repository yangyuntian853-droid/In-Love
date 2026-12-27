import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {readFileSync,mkdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {localBailian,modelService} from './model-service.mjs'
import {interactions} from './interactions.mjs'
import {parcels} from './parcels.mjs'
import {projectName} from './src/brand.js'
import {validateRoom} from './src/validation.js'
import {planChange,requested,lifetime} from './src/recovery.js'
const here=fileURLToPath(new URL('.',import.meta.url))
const token=()=>randomBytes(32).toString('hex')
const digest=s=>createHash('sha256').update(s).digest('hex')
const hash=(pass,salt)=>promisify(scrypt)(pass,salt,64,{N:131072,r:8,p:1,maxmem:192*1024**2})
const bad=(message,status=400)=>{throw Object.assign(Error(message),{status})}
function field(s,max){
 if(typeof s!=='string'||!s.trim()||s.length>max)bad('请检查填写的内容和长度')
 return s.trim()
}
function handle(s){
 const a=field(s,24).toLowerCase()
 if(!/^[a-z0-9_]{3,24}$/.test(a))bad('账号请用 3 至 24 位字母、数字或下划线')
 return a
}
function room(rows){
 if(!Array.isArray(rows)||rows.length>5000)bad('请检查房间存档')
 if(rows.some(m=>m?.pairs!=null||m?.key==='custom'||m?.key==='tripo'||m?.asset!=null||m?.design!=null||m?.preview!=null)){
  try{validateRoom({version:1,rows})}catch{bad('回忆、信物参数或存档有误，已保留原来的房间')}
 }
 const json=JSON.stringify(rows)
 if(Buffer.byteLength(json)>48*1024**2)bad('存档超过 48 MB，请先导出备份')
 return json
}
export function serve(file,options={}){
 const db=new DatabaseSync(file)
 db.exec(`PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,account TEXT UNIQUE,nick TEXT,room TEXT,salt TEXT,pass BLOB,rows TEXT,rev INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS room_history(owner INTEGER REFERENCES users(id),ref TEXT,at INTEGER,info TEXT,payload TEXT,PRIMARY KEY(owner,ref));
 CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY,owner INTEGER REFERENCES users(id),expires INTEGER);
 CREATE TABLE IF NOT EXISTS mail(id INTEGER PRIMARY KEY,sender INTEGER REFERENCES users(id),recipient INTEGER REFERENCES users(id),signature TEXT,person TEXT,body TEXT,item TEXT,link TEXT UNIQUE,opened INTEGER DEFAULT 0,created INTEGER);
 CREATE INDEX IF NOT EXISTS received ON mail(recipient);
 CREATE INDEX IF NOT EXISTS sent ON mail(sender);`)
 const models=modelService(db,options.tripo)
 const one=(query,...args)=>db.prepare(query).get(...args)
 const run=(query,...args)=>db.prepare(query).run(...args)
 const letters=interactions(db,{one,run,bad,field,token,handle})
 const gifts=parcels(db,{one,run,bad,field,token,handle,models,room})
 const history=owner=>db.prepare('SELECT info FROM room_history WHERE owner=? ORDER BY at DESC,ref').all(owner).map(x=>JSON.parse(x.info))
 function change(owner,data){
  db.exec('BEGIN IMMEDIATE')
  try{
   const old=one('SELECT rows,rev FROM users WHERE id=?',owner)
   if(data.rev!==old.rev)bad('另一页已更新。请先导出备份，再刷新房间。',409)
   const op=data.op,values=new Map()
   let plan
   try{
    for(const ref of requested(op)){
     const record=one('SELECT payload FROM room_history WHERE owner=? AND ref=?',owner,ref)
     if(record)values.set(ref,JSON.parse(record.payload))
    }
    plan=planChange(JSON.parse(old.rows),history(owner),op,values,old.rev)
   }catch(e){bad(e instanceof TypeError?'请检查操作内容':e.message)}
   try{validateRoom({version:1,rows:plan.rows})}catch{bad('房间记录格式有误，已保留原来的房间')}
   const next=room(plan.rows)
   models.checkRoom(owner,plan.rows)
   for(const ref of plan.remove)run('DELETE FROM room_history WHERE owner=? AND ref=?',owner,ref)
   for(const {meta,value} of plan.writes){
    run('INSERT INTO room_history(owner,ref,at,info,payload) VALUES(?,?,?,?,?)',owner,meta.ref,meta.at,JSON.stringify(meta),JSON.stringify(value))
   }
   run('UPDATE users SET rows=?,rev=rev+1 WHERE id=?',next,owner)
   db.exec('COMMIT')
   return {rev:old.rev+1,rows:plan.rows,index:plan.index,result:plan.result}
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 const attempts=new Map()
 let active=0
 async function api(action,data,req,res){
  const cookie=req.headers.cookie?.match(/(?:^|;\s*)memories=([a-f0-9]{64})(?:;|$)/)?.[1]||''
  const sid=digest(cookie)
  const session=one('SELECT owner FROM sessions WHERE key=? AND expires>?',sid,Date.now())
  const owner=session?.owner
  const setCookie=(key,age)=>res.setHeader('Set-Cookie','memories='+key+'; Max-Age='+age+'; Path=/; HttpOnly; SameSite=Strict')
  if(action.startsWith('tripo'))return models.api(action,data,owner)
  if(action==='load'){
   if(!owner)return null
   run("DELETE FROM room_history WHERE owner=? AND ref!='before' AND at<=?",owner,Date.now()-lifetime)
   return {...one('SELECT id,account,nick,room,rev,rows FROM users WHERE id=?',owner),index:history(owner)}
  }
  if(action==='login'||action==='join'){
   const account=handle(data.account),pw=data.password
   if(typeof pw!=='string'||pw.length<8||pw.length>128)bad('密码需要 8 至 128 个字符')
   if(owner)bad('账号已切换，请刷新页面',409)
   const now=Date.now()
   for(const [k,v] of attempts)if(v.end<now)attempts.delete(k)
   const key=req.socket.remoteAddress
   const limit=attempts.get(key)||{n:0,end:now+60000}
   attempts.set(key,limit)
   if(++limit.n>20||active>=2)bad('请稍后再试',429)
   let user=one('SELECT id,salt,pass FROM users WHERE account=?',account)
   const salt=user?.salt||token()
   active++
   let secret
   try{secret=await hash(pw,salt)}finally{active--}
   if(action==='join'){
    if(user||one('SELECT id FROM users WHERE account=?',account))bad('这个账号已经有人用了')
    // Older guest pages sent their demo records by default. Only filter at
    // creation, never on login, save or restore of an existing room.
    const {rows=[]}=data
    if(!Array.isArray(rows))bad('请检查房间存档')
    const initial=rows.filter(m=>!m?.sample)
    db.exec('BEGIN IMMEDIATE')
    try{
     const result=run('INSERT INTO users(account,nick,room,salt,pass,rows) VALUES(?,?,?,?,?,?)',account,field(data.nick,16),field(data.room,24),salt,secret,room(initial))
     user={id:result.lastInsertRowid}
     models.checkRoom(user.id,initial,data.guest)
     db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
   }else if(!user||!timingSafeEqual(secret,user.pass))bad('账号或密码不正确',401)
   const keyNew=token()
   run('DELETE FROM sessions WHERE expires<=? OR key=?',now,sid)
   run('INSERT INTO sessions VALUES(?,?,?)',digest(keyNew),user.id,now+604800000)
   setCookie(keyNew,604800)
   return {}
  }
  if(action==='letter'){
   const m=one('SELECT signature,person,body,item FROM mail WHERE link=?',field(data.link,64))
   if(!m)bad('这封信已收回，或链接不完整。',404)
   return m
  }
  if(!owner||owner!==data.owner)bad('登录状态已改变，请先备份再刷新',401)
  if(action==='logout'){
   run('DELETE FROM sessions WHERE key=?',sid);setCookie('',0);return {}
  }
  if(action==='profile'){
   run('UPDATE users SET nick=?,room=? WHERE id=?',field(data.nick,16),field(data.room,24),owner)
   return {}
  }
  if(action==='recover')return change(owner,data)
  if(action==='save'){
   const rows=room(data.rows)
   models.checkRoom(owner,data.rows)
   if(!Number.isSafeInteger(data.rev)||!run('UPDATE users SET rows=?,rev=rev+1 WHERE id=? AND rev=?',rows,owner,data.rev).changes)
    bad('另一页已更新。请先导出备份，再刷新房间。',409)
   return {rev:data.rev+1}
  }
  if(Object.hasOwn(letters,action))return letters[action](owner,data)
  if(Object.hasOwn(gifts,action))return gifts[action](owner,data)
  if(action==='read'){run('UPDATE mail SET opened=1 WHERE id=? AND recipient=?',data.id,owner);return {}}
  if(action==='revoke'){
   if(!run('DELETE FROM mail WHERE sender=? AND id=? AND link IS NOT NULL',owner,data.id).changes)bad('链接不可用')
   return {}
  }
  bad('没有这个操作',404)
 }
 const app=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','DENY')
  const json=x=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(x))}
  try{
   const origin='http://127.0.0.1:'+app.address().port
   if('http://'+req.headers.host!==origin)bad('请从本机房间入口访问',403)
   if(req.method==='GET'&&['/','/Memories.html'].includes(req.url)){
    res.setHeader('Content-Type','text/html; charset=utf-8')
    return res.end(readFileSync(here+'Memories.html'))
   }
   if(req.url==='/favicon.ico'){res.writeHead(204);return res.end()}
   if(req.method!=='POST'||!/^\/api\/[a-z]+$/.test(req.url))bad('没有找到页面',404)
   if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')bad('请求来源有误',403)
   let n=0,chunks=[]
   for await(const chunk of req){n+=chunk.length;if(n>50*1024**2)bad('存档太大，请先备份',413);chunks.push(chunk)}
   let data
   try{data=JSON.parse(Buffer.concat(chunks))}catch{bad('请求格式有误')}
   if(!data||typeof data!=='object')bad('请求格式有误')
   const result=await api(req.url.slice(5),data,req,res)
   if(Buffer.isBuffer(result)){
    res.setHeader('Content-Type','model/gltf-binary')
    return res.end(result)
   }
   json(result)
  }catch(e){res.statusCode=e.status||500;json({error:e.status?e.message:'暂时无法操作，请稍后重试'})}
 })
 app.on('close',()=>{models.close();db.close()})
 return app
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 process.umask(0o077)
 mkdirSync(here+'.private',{recursive:true,mode:0o700})
 const port=Number(process.env.PORT||4397)
 const example=here+'examples/木雕小猫.glb'
 const sample=existsSync(example)?()=>readFileSync(example):null
 serve(here+'.private/room.sqlite',{tripo:{config:localBailian,background:true,sample}}).listen(port,'127.0.0.1',()=>console.log(projectName+' · 回忆小屋  http://127.0.0.1:'+port))
}
