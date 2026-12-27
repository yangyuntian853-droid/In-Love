// History payloads live separately from the active room. The small index is
// all a room needs at startup. The guest and account stores run the same plan
// inside a single write transaction, including revision checks.
export const lifetime=30*86400000
export const expired=(entry,now)=>entry.ref!=='before'&&now-entry.at>=lifetime
export function requested(op){
 if(op.name==='swap')return ['before']
 if(op.name!=='restore')return []
 if(!Array.isArray(op.refs)||!op.refs.length||op.refs.length>5000||
    !op.refs.every(s=>typeof s==='string'&&/^d\d+_\d+$/.test(s)))throw Error('未找到待恢复的回忆')
 return [...new Set(op.refs)]
}
export function planChange(rows,index,op,values,rev,now=Date.now()){
 const writes=[],remove=new Set(index.filter(e=>expired(e,now)).map(e=>e.ref))
 const available=ref=>!remove.has(ref)&&index.find(e=>e.ref===ref)
 const put=(meta,value)=>writes.push({meta:{...meta,at:now},value})
 let next=rows,boxed=0,copied=0
 if(op.name==='delete'||op.name==='samples'){
  next=rows.filter((row,i)=>{
   if(op.name==='samples'?!row.sample:row.id!==op.id)return true
   const {title,kind,key,type,who,when}=row
   put({ref:'d'+rev+'_'+i,title,kind,key,type,who,when,position:i},row)
   return false
  })
  if(!writes.length)throw Error('没有找到要移除的回忆')
 }else if(op.name==='restore'){
  next=rows.slice()
  const entries=requested(op).map(ref=>{
   const ent=available(ref)
   if(!ent||!values.has(ref))throw Error('这段回忆已恢复或已过保留期')
   return ent
  }).sort((a,b)=>a.position-b.position)
  for(const ent of entries){
   const row={...values.get(ent.ref)}
   const idTaken=next.some(r=>r.id===row.id)
   const mailTaken=row.mailId!=null&&next.some(r=>r.mailId===row.mailId)
   const giftTaken=(row.sourceMailId!=null&&next.some(r=>r.sourceMailId===row.sourceMailId))||
    (row.sourceLetterId&&next.some(r=>r.sourceLetterId===row.sourceLetterId))
   if(idTaken||mailTaken||giftTaken){
    // An imported backup may already contain this id. Preserve both stories
    // without relinking someone else's copy to a letter.
    row.id='recovered_'+ent.ref
    while(next.some(r=>r.id===row.id))row.id+='_'
    if(row.sourceLetterId||row.sourceMailId!=null)row.privateGift=true
    delete row.mailId;delete row.sourceMailId;delete row.sourceLetterId
    copied++
   }
   if(row.slot!=null&&next.some(r=>r.kind===row.kind&&r.slot===row.slot)){
    row.slot=null;boxed++
   }
   if(row.kind==='photo'&&row.pocket!=null&&next.some(r=>r.kind==='photo'&&r.pocket===row.pocket))delete row.pocket
   next.splice(Math.min(ent.position,next.length),0,row)
   remove.add(ent.ref)
  }
 }else if(op.name==='import'||op.name==='swap'){
  if(op.name==='swap'&&!available('before'))throw Error('还没有可恢复的房间')
  next=op.name==='import'?op.rows:values.get('before')
  if(!Array.isArray(next))throw Error('未能读取房间')
  remove.add('before')
  put({ref:'before',count:rows.length,source:op.name},rows)
 }else if(op.name==='purge'||op.name==='forget'){
  const ref=op.name==='forget'?'before':op.ref
  if((op.name==='purge'&&ref==='before')||!available(ref))throw Error('这份记录已不在这里')
  remove.add(ref)
 }else throw Error('不支持此操作')
 const added=writes.map(w=>w.meta)
 return {rows:next,remove:[...remove],writes,index:[...added,...index.filter(e=>!remove.has(e.ref))],
  result:{refs:added.map(e=>e.ref),boxed,copied}}
}
