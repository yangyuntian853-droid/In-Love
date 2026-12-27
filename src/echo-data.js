import {catalog} from './data.js'

const phrase=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n
export function validPairs(row){
 if(row.pairs==null)return true
 const kind=row.kind==='item'?'later':row.kind==='photo'?'photo':null
 const ids=new Set()
 return !!kind&&Array.isArray(row.pairs)&&row.pairs.every(p=>{
  if(!p||p.kind!==kind||!Number.isSafeInteger(p.id)||p.id<=0||ids.has(p.id))return false
  ids.add(p.id)
  return phrase(p.first,25000)&&phrase(p.second,12000)&&phrase(p.firstBy,16)&&phrase(p.secondBy,16)&&
   typeof p.when==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(p.when)
 })
}

export function snapshot(message){
 const {id,kind,first,firstBy,signature,body,created}=message
 const date=new Date(created)
 const when=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')
 return {id,kind,first,firstBy,second:body,secondBy:signature,when}
}
// A backup imported from another local server can contain the same mail id.
export function collectedPair(rows,p){
 return rows.find(m=>m.pairs?.some(q=>q.id===p.id&&q.kind===p.kind&&q.firstBy===p.firstBy&&
  q.secondBy===p.secondBy&&q.first===p.first&&q.second===p.second&&q.when===p.when))
}
export function matchSource(rows,message,incoming,image){
 const {kind,item,parentId,sourceId}=message
 if(incoming)return rows.find(r=>r.id===sourceId&&(kind==='photo'
   ?r.kind==='photo'&&r.image===image:r.kind==='item'&&r.key===item))
 if(kind==='later')return rows.find(r=>r.kind==='item'&&r.key===item&&r.sourceMailId===parentId)
}
// Explicitly taking a pair keeps a snapshot. A removed original is never
// resurrected or matched by display name. Keep the copy off the wall by default.
export function collectPair(rows,message,incoming,image,id){
 const p=snapshot(message),existing=collectedPair(rows,p)
 if(existing)return existing
 const photo=p.kind==='photo'
 const {item,parentId}=message
 const source=matchSource(rows,message,incoming,image)
 const row=source||{id,slot:null,when:p.when,who:incoming?p.secondBy:p.firstBy,privateGift:true,
  ...(photo?{kind:'photo',image,title:'那天，在我这边'}:
    {kind:'item',key:item,title:catalog[item][0],color:catalog[item][2],story:p.first,
     ...(!incoming?{sourceMailId:parentId}:{})})}
 const pairs=[...row.pairs||[],p]
 if(!validPairs({...row,pairs})||photo&&!/^data:image\/jpeg;base64,/.test(image))throw Error('请从红邮箱重新打开这段回忆')
 row.pairs=pairs
 row.sample=false
 if(!source)rows.push(row)
 return row
}
