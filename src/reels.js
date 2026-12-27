// A reel is just a sequence of references. Never copy the library or account
// into a saved cut, and never substitute another story for a missing one.
export const privateFrame=m=>m.kind==='text'||!!m.privateGift||!!m.sourceLetterId||m.sourceMailId!=null||m.mailId!=null||!!m.far
export function libraryFrames(rows,who=''){
 const list=rows.filter(m=>!who||m.who===who)
 const attached=new Map(list.filter(m=>m.kind==='item'&&m.sourceLetterId).map(m=>[m.sourceLetterId,m]))
 return list.filter(m=>{
  const gift=attached.get(m.id)
  // Keep a separately edited letter available even after its gift changes.
  return !(gift&&m.type==='letters'&&gift.story===m.story&&gift.now===m.now)
 }).sort((a,b)=>a.when.localeCompare(b.when))
}
export function visibleFrames(rows,who='',explicitId){
 const list=libraryFrames(rows,who)
 const requested=list.find(m=>m.id===explicitId)||list.find(m=>m.sourceLetterId&&m.sourceLetterId===explicitId)
 return list.filter(m=>m===requested||!privateFrame(m))
}
export const validReel=r=>r&&typeof r.id==='string'&&/^\w+$/.test(r.id)&&
 typeof r.title==='string'&&!!r.title.trim()&&r.title.length<=36&&
 typeof r.person==='string'&&r.person.length<=64&&
 typeof r.opening==='string'&&r.opening.length<=66&&
 typeof r.ending==='string'&&r.ending.length<=66&&
 Array.isArray(r.ids)&&r.ids.length>0&&r.ids.every(id=>typeof id==='string'&&/^\w+$/.test(id))&&new Set(r.ids).size===r.ids.length
export function selectedFrames(rows,reel){
 const byId=new Map(rows.map(m=>[m.id,m]))
 return reel.ids.map(id=>byId.get(id)).filter(Boolean)
}
export function moveFrame(ids,index,delta){
 const next=index+delta
 if(index<0||index>=ids.length||next<0||next>=ids.length)return
 ids.splice(next,0,...ids.splice(index,1))
}
export const openingFrame=r=>({kind:'opening',title:r.title,story:r.opening})
export const endingFrame=(r,who='')=>r?.ending
 ? {kind:'ending',dedication:true,who:r.person||'你',story:r.ending}
 : {kind:'ending',who:r?.person||who}
export const isOpening=m=>m?.kind==='opening'
export function caption(m){
 if(isOpening(m))return [m.title,m.story].filter(Boolean).join('　')
 if(m.kind==='ending')return [m.who,m.story||'你做过的小事，我都记得。','我爱你。'].filter(Boolean).join('　')
 return [m.when,m.who,m.title,m.story,m.now].filter(Boolean).join('　')
}
