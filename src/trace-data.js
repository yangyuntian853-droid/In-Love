// A record can live in a real 3D slot, in the trunk, or in a book.
export function anchorFor(m,hits){
 const direct=hits.find(h=>h.doit==='read:'+m.id)
 if(direct)return direct
 const fallback=m.kind==='text'?m.type:'box'
 return hits.find(h=>h.doit===fallback)
}

export function trailFor(who,rows,hits){
 const anchors=new Map(),stops=[]
 for(const row of rows.filter(m=>m.who===who).sort((a,b)=>b.when.localeCompare(a.when))){
  const hit=anchorFor(row,hits)
  if(!hit)continue
  if(!anchors.has(hit))anchors.set(hit,[])
  anchors.get(hit).push(row)
  stops.push({hit,row})
 }
 return {anchors,stops}
}

export function dailyKeepsake(items,last,random=Math.random){
 const list=items.filter(m=>m.id!==last)
 const choices=list.length?list:items
 return choices[Math.floor(random()*choices.length)]
}
