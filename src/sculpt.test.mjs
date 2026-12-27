import {test} from 'node:test'
import assert from 'node:assert/strict'
import {T,V} from './base.js'
import {batch} from './render.js'
import {defaultDesign,designValid} from './design.js'
import {sculpt} from './sculpt.js'

// Only Canvas2D is substituted. The geometry and static batches are real.
const paint=new Proxy({createLinearGradient:()=>paint},{get:(o,k)=>o[k]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>paint})}
const bounds=root=>new T.Box3().setFromObject(root,true)
function check(spec){
 const root=sculpt(spec)
 const before=bounds(root),center=before.getCenter(V())
 assert(Math.abs(center.x)<1e-5&&Math.abs(center.z)<1e-5&&Math.abs(before.min.y)<1e-5)
 batch(root)
 const after=bounds(root)
 assert(after.min.distanceTo(before.min)<1e-5&&after.max.distanceTo(before.max)<1e-5)
 let faces=0
 root.traverse(o=>{
  if(!o.isMesh)return
  for(const a of Object.values(o.geometry.attributes))assert(a.array.every(Number.isFinite))
  faces+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3
 })
 assert(faces>0&&faces<20000)
 return after.getSize(V())
}

test('custom keepsakes sit flat, preserve their bounds through batching and respect both scale controls',()=>{
 const composed={
  shape:'parts',body:'#cb3b36',trim:'#f4d992',accent:'#a4ccdc',material:'metal',
  motif:'none',height:1,width:1,wear:0,parts:[
   {type:'box',size:[3.8,.71,1.62],at:[0,.87,0],rotation:[0,0,0],color:'#cb3b36'},
   {type:'box',size:[2.13,.8,1.48],at:[-.26,1.59,0],rotation:[0,0,0],color:'#cb3b36'},
   {type:'cylinder',size:[.91,.36,.91],at:[-1.2,.46,-.83],rotation:[90,0,0],color:'#302c2a'},
   {type:'cylinder',size:[.31,.11,.31],at:[1.93,.96,.53],rotation:[0,0,90],color:'#f4d992'}
  ]
 }
 const designs=['mug','vase','box','lamp','frame','book','bottle'].map(defaultDesign)
 for(const design of [...designs,composed]){
  assert(designValid(design))
  const size=check(design)
  const wide=check({...design,wear:1,height:.65,width:1.35})
  assert(wide.distanceTo(size.multiply(V(1.35,.65,1.35)))<1e-4)
 }
})
test('composed solids use full extents and rotations in degrees',()=>{
 for(const type of ['box','sphere','cone','cylinder','torus']){
  const part={type,size:[2,5,4],at:[-1,3,4],rotation:[0,0,90],color:'#762537'}
  const size=check({...defaultDesign('parts'),parts:[part]})
  assert(size.distanceTo(V(5,2,4))<1e-5,type)
 }
})
