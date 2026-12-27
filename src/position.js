// Wall coordinates in centimetres, shared by the scene and the editor.
// Each frame's trim stays clear of its neighbours, the chest and the plant.
export const anchor=i=>[(i%4-1.5)*107,[204,219,198,226,115,128,110,145][i]]
const clamp=(v,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):0
export function offsets(i,dx,dy){
 if(i==null)return {dx:0,dy:0}
 return {dx:clamp(dx,-18,18),dy:clamp(dy,i<4?-9:i===7?-5:-9,i<4?Math.min(22,249-anchor(i)[1]):9)}
}
export function at(i,m){
 const [x,y]=anchor(i),{dx,dy}=offsets(i,m?.dx,m?.dy)
 return [x+dx,y+dy]
}
export function relocate(rows,m,dest,shift){
 if(!m||m.kind==='text'||dest!==null&&(!Number.isInteger(dest)||dest<0||dest>=(m.kind==='photo'?8:12)))return
 const old=dest==null?null:rows.find(r=>r.kind===m.kind&&r.slot===dest)
 if(m.slot===dest&&(!shift||m.kind!=='photo'))return
 const changed=old&&old!==m?[m,old]:[m]
 const memo=changed.map(r=>({r,slot:r.slot??null,dx:r.dx,dy:r.dy}))
 const assign=(target,slot,s)=>{
 target.slot=slot
 if(target.kind==='photo')Object.assign(target,offsets(slot,s?.dx,s?.dy))
 }
 const spot=shift||{dx:old?.dx,dy:old?.dy}
 if(old&&old!==m)assign(old,m.slot??null,memo[0])
 assign(m,dest,spot)
 return ()=>memo.forEach(({r,slot,dx,dy})=>assign(r,slot,{dx,dy}))
}
