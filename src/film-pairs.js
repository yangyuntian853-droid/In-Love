import {privateFrame} from './reels.js'

// Only the local player unfolds a pair. Saved cuts, exports and room rows
// continue to address the original memory by its single ID.
export const side=Symbol('film side')
const clean=s=>s?.trim()||''
function unfold(m){
 if(!Array.isArray(m.pairs)||!['item','photo'].includes(m.kind))return [m]
 const photo=m.kind==='photo'
 const pairs=m.pairs.filter(p=>p?.kind===(photo?'photo':'later')&&Number.isSafeInteger(p.id)&&p.id>0&&
  typeof p.first==='string'&&typeof p.second==='string'&&typeof p.firstBy==='string'&&typeof p.secondBy==='string'&&
  /^\d{4}-(0[1-9]|1[0-2])$/.test(p.when))
 if(!pairs.length)return [m]

 // The owner may be either photographer. Keep an independently edited
 // story as its own frame, but don't show an unchanged text twice.
 const story=clean(m.story),note=clean(m.now),both=[story,note].filter(Boolean).join('\n\n')
 const texts=new Set(pairs.flatMap(p=>[clean(p.first),clean(p.second)]))
 const separate=!!both&&!texts.has(both)&&!texts.has(story||note)
 const result=separate?[m]:[]
 let carried=separate
 for(const p of pairs){
  for(const back of [false,true]){
   const text=back?p.second:p.first
   const original=!carried&&(!both||clean(text)===both||clean(text)===(story||note))
   const label=photo?(back?'背面':'正面'):(back?'后来':'那时')
   result.push({...m,
    when:!photo&&back?p.when:m.when,
    story:text,now:original&&clean(text)!==both&&!texts.has(note)?m.now:'',
    voice:original?m.voice:undefined,
    [side]:{id:p.id,back,label,author:back?p.secondBy:p.firstBy}
   })
   if(original)carried=true
  }
 }
 return result
}
export const localFrames=rows=>rows.flatMap(unfold)
export function firstIndex(frames,id,pairId){
 if(!id)return 0
 if(pairId!=null){
  const pair=frames.findIndex(m=>m.id===id&&m[side]?.id===pairId)
  if(pair>=0)return pair
 }
 const pos=frames.findIndex(m=>m.id===id)
 return pos>=0?pos:Math.max(0,frames.findIndex(m=>m.sourceLetterId===id))
}
// Paired frames are temporary views of an item, not new furniture. Replace
// only the corresponding row while walking into this moment in time.
export function pastRows(rows,m){
 return rows.filter(r=>r.id===m.id||r.when<=m.when&&!privateFrame(r)).map(r=>r.id===m.id?m:r)
}
