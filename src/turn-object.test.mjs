import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import {T,V,scene} from './base.js'
import {defaultDesign} from './design.js'
import {glbFixture} from './glb-fixture.mjs'
import {prepareGLB,forgetGLB} from './glb.js'

// Use the actual room geometry and GLTF loader, substituting only canvas paint.
registerHooks({load(url,context,next){
 if(/\.(jpg|webp|png)$/.test(url))return {format:'module',source:'export default ""',shortCircuit:true}
 return next(url,context)
}})
const data=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)})
const paint=new Proxy({
 createImageData:data,getImageData:(x,y,w,h)=>data(w,h),
 createLinearGradient:()=>paint,createRadialGradient:()=>paint
},{get:(o,k)=>o[k]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>paint})}
globalThis.Image=class {}
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const {turnObject,populate,hits,slots}=await import('./objects.js')
const wake=()=>{}
const model=m=>{
 scene.updateMatrixWorld(true)
 const [x,y,z]=slots[m.slot],position=V(x,y,z)
 let body
 scene.traverse(o=>{
  if(o.userData.contact&&o.parent.position.equals(position))body=o.parent.children[0]
 })
 return body
}
test('inspection uses absolute angles about the fitted model, across async slot rebuilds',async()=>{
 const bytes=glbFixture(false)
 const asset=createHash('sha256').update(bytes).digest('hex')
 const cup={id:'cup',kind:'item',key:'custom',slot:0,design:defaultDesign('mug')}
 const stone={id:'stone',kind:'item',key:'tripo',slot:2,asset}
 const rows=[cup,stone],saved=JSON.stringify(rows)
 populate(rows,wake)
 assert(!turnObject(stone,1))
 assert(!turnObject(cup,NaN))
 assert(!turnObject({...cup,slot:1},1))
 assert(!turnObject({...cup,key:'mug'},1))
 const resting=model(cup).matrixWorld.clone()
 assert(turnObject(cup,1))
 const turned=model(cup).matrixWorld.clone()
 assert(!turned.equals(resting))
 await prepareGLB(asset,bytes.buffer)
 populate(rows,wake)
 assert(model(cup).matrixWorld.equals(turned))
 for(const item of rows){
  assert(turnObject(item,0))
  const initial=model(item).matrixWorld.clone()
  const hit=hits.find(h=>h.record===item),box=hit.box.clone()
  const center=box.getCenter(V()),local=center.clone().applyMatrix4(initial.clone().invert())
  for(const angle of [-.7,Math.PI/2,.4]){
   assert(turnObject(item,angle))
   const changed=model(item).matrixWorld
   assert(!changed.equals(initial))
   assert(local.clone().applyMatrix4(changed).distanceTo(center)<1e-5)
   assert(hit.box.equals(box))
  }
  assert(turnObject(item,0))
  assert(model(item).matrixWorld.equals(initial))
 }
 assert.equal(JSON.stringify(rows),saved)
 assert(turnObject(cup,2))
 populate([],wake)
 assert(!turnObject(cup,0))
 populate(rows,wake)
 assert(model(cup).matrixWorld.equals(resting))
 populate([],wake)
 forgetGLB(asset)
})
