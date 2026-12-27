import assert from 'node:assert/strict'
import {relocate,at,offsets} from './position.js'

for(const [kind,size] of [['photo',8],['item',12]]){
 const make=slot=>({kind,slot,...(kind==='photo'?{dx:0,dy:0}:{})})
 const rows=Array.from({length:size},(_,i)=>make(i))
 const stored=make(null)
 rows.push(stored)
 const initial=structuredClone(rows)
 for(const m of rows){
  for(const target of rows){
   const a=m.slot,b=target.slot
   const undo=relocate(rows,m,b)
   if(m===target){assert.equal(undo,undefined);continue}
   assert.equal(m.slot,b)
   if(b!==null)assert.equal(target.slot,a)
   undo()
   assert.deepEqual(rows,initial)
  }
 }
 assert.equal(relocate(rows,stored,size),undefined)
 assert.equal(relocate(rows,stored,-1),undefined)
 for(let i=0;i<size;i++){
  const withdraw=relocate(rows,rows[i],null)
  const place=relocate(rows,stored,i)
  assert.equal(stored.slot,i)
  place();withdraw()
  assert.deepEqual(rows,initial)
 }
}
for(let i=0;i<8;i++){
 const m={kind:'photo',slot:i,dx:0,dy:0}
 const undo=relocate([m],m,i,{dx:300,dy:-300})
 assert.deepEqual([m.dx,m.dy],[18,i===7?-5:-9])
 undo();assert.deepEqual([m.dx,m.dy],[0,0])
 for(let j=i+1;j<8;j++){
  const [x,y]=at(i,offsets(i,100,-100))
  const [u,v]=at(j,offsets(j,-100,100))
  assert.ok(Math.abs(u-x)>=68||Math.abs(v-y)>=59)
 }
}
console.log('All wall and furniture positions passed')
