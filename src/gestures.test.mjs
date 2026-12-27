// node src/gestures.test.mjs — real scene and static batching, stubbed painting.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
registerHooks({load(url,context,next){
 if(/\.(jpg|webp|png)$/.test(url))return {format:'module',source:'export default ""',shortCircuit:true}
 return next(url,context)
}})
const data=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)})
const paint=new Proxy({
 createImageData:data,getImageData:(x,y,w,h)=>data(w,h),
 createLinearGradient:()=>paint,createRadialGradient:()=>paint
},{get:(obj,key)=>obj[key]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>paint})}
globalThis.Image=class {}
const {T,scene,V}=await import('./base.js')
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const {shell,outside}=await import('./space.js')
const {arrange}=await import('./home.js')
const {batch}=await import('./render.js')
const {decor,populate,gestureLabel,playGesture,cancelGesture,advanceGesture,setDrawer,hits,views}=await import('./objects.js')
await outside
shell();arrange();decor();batch()
const keys=['mug','player','orange','cactus','radio','flower','train','globe','camera','bear','mail']
const rows=keys.map((key,i)=>({id:key,kind:'item',title:key,key,slot:[2,1,4,6,5,7,10,8,0,3,11][i]}))
populate(rows,()=>{})
const pick=(key,point)=>{
 const hit=hits.find(h=>h.doit===key)
 const from=V(...point.slice(0,3)),ray=new T.Ray(from,hit.box.getCenter(V()).sub(from).normalize())
 const dist=h=>ray.intersectBox(h.box,V())?.distanceTo(from)??Infinity
 assert.equal(hits.slice().sort((a,b)=>dist(a)-dist(b))[0],hit)
}
pick('people',views.front)
pick('people',views.shelf)
pick('far',views.front)
const drawer=scene.getObjectByName('letterDrawer'),start=drawer.position.z
setDrawer(true,0)
assert.equal(advanceGesture(200),true)
assert(drawer.position.z>start)
assert.equal(advanceGesture(510),false)
assert.equal(drawer.position.z,start+19)
setDrawer(false,520)
assert.equal(advanceGesture(1000),false)
assert.equal(drawer.position.z,start)
const pose=()=>{
 const items=[]
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  if(!o.isMesh&&!o.isSprite)return
  assert(o.matrixWorld.elements.every(Number.isFinite))
  items.push(o.matrixWorld.elements.map(x=>Math.round(x*1e5)).join(','))
 })
 return items.join(' ')
}
const before=pose(),serialized=JSON.stringify(rows)
for(const row of rows){
 assert(gestureLabel(row))
 assert(!gestureLabel({...row,slot:null}))
 assert(playGesture(row,0))
 assert(advanceGesture(920))
 assert(pose()!==before,row.key+' did not move')
 assert.equal(advanceGesture(3300),false)
 cancelGesture()
 assert(pose()===before,row.key+' did not reset')
}
globalThis.matchMedia=()=>({matches:true})
for(const row of rows){
 assert(playGesture(row,0))
 assert.equal(advanceGesture(100),false)
 assert(pose()!==before,row.key+' needs a still pose')
 cancelGesture()
 assert(pose()===before,row.key+' did not reset from reduced motion')
}
setDrawer(true,0)
assert.equal(drawer.position.z,start+19)
assert.equal(JSON.stringify(rows),serialized)
// The cabinet has no exceptions. Every item should do something with and
// without motion, and reuse the neutral pose when switching to another item.
const {catalog}=await import('./data.js')
for(const key of Object.keys(catalog).filter(k=>!keys.includes(k))){
 const row={id:key,title:key,kind:'item',key,slot:4}
 populate([row],()=>{})
 const neutral=pose()
 assert(gestureLabel(row),key)
 assert(!gestureLabel({...row,slot:null}))
 for(const matches of [false,true]){
  globalThis.matchMedia=()=>({matches})
  assert(playGesture(row,0),key)
  assert.equal(advanceGesture(920),!matches,key)
  assert(pose()!==neutral,key+' did not move, reduced motion: '+matches)
  assert.equal(advanceGesture(4000),false)
  cancelGesture()
  assert(pose()===neutral,key+' did not reset')
 }
}
console.log('Gesture and reduced-motion checks passed for',Object.keys(catalog).length,'items · book and drawer ready')
