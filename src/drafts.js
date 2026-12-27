// Drafts are local to this browser. Keep them out of the room, backups and film.
const validDraft=d=>typeof d.body==='string'&&typeof d.person==='string'
export function draftShelf(user,kind='letters',validate=validDraft){
 const owner=user?'user.'+user.id+'.'+user.account:'guest'
 const prefix='sunroom.drafts.v1.'+owner+'.'+kind+'.'
 const rows=new Map(),temporary=new Set()
 const valid=d=>d&&typeof d.id==='string'&&/^\w+$/.test(d.id)&&validate(d)
 try{
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i)
   if(!key?.startsWith(prefix))continue
   try{
    const d=JSON.parse(localStorage.getItem(key))
    if(valid(d)&&key===prefix+d.id)rows.set(d.id,d)
   }catch{}
  }
 }catch{}
 return {
  get:id=>rows.get(id),
  temporary:id=>temporary.has(id),
  all:()=>[...rows.values()].sort((a,b)=>b.updated-a.updated),
  put(d){
   if(!valid(d))return false
   const row={...d,updated:Date.now()}
   rows.set(row.id,row)
   try{
    localStorage.setItem(prefix+row.id,JSON.stringify(row))
    temporary.delete(row.id)
    return true
   }catch{temporary.add(row.id);return false}
  },
  remove(id){
   try{localStorage.removeItem(prefix+id)}
   catch{if(!temporary.has(id))return false}
   rows.delete(id)
   temporary.delete(id)
   return true
  }
 }
}
