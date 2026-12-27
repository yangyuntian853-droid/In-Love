// Run with Node 24: node src/movement.test.mjs
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {createMovement,maxFov} from './movement.js'
import {deskView} from './desk-view.js'
import {roomMap} from './room-map.js'

// Build the real room without a browser. Only image loading and painting are
// stubbed out. Mesh coordinates, scene transforms and collision data are real.
registerHooks({load(url,context,next){
 if(/\.(jpg|png|webp)$/.test(url))return {format:'module',source:'export default ""',shortCircuit:true}
 return next(url,context)
}})
const imageData=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)})
const paint=new Proxy({
 createImageData:imageData,getImageData:(x,y,w,h)=>imageData(w,h),
 createLinearGradient:()=>paint,createRadialGradient:()=>paint,measureText:()=>({width:0})
},{get:(obj,key)=>obj[key]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>paint})}
globalThis.Image=class {}
const {T,V,scene}=await import('./base.js')
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const {shell,solids,outside}=await import('./space.js')
const {views,decor,populate,slots}=await import('./objects.js')
const stops=[]
roomMap({btn:cmd=>{stops.push(cmd);return ''}})
assert.deepEqual(stops.sort(),Object.keys(views).map(id=>'visit:'+id).sort(),'every room viewpoint has one map button')
const {arrange}=await import('./home.js')
const {catalog,examples}=await import('./data.js')
await outside
shell();arrange();decor()
populate(examples.map(row=>({...row,kind:'item'})),()=>{})
scene.updateMatrixWorld(true)
const {move,place,canStand,obstacles}=createMovement(solids)

for(const [id,[x,,z]] of Object.entries(views)){
 const arrival=place(x,z)
 assert(canStand(...arrival),id)
 assert.deepEqual(move(...arrival,0,0),arrival,id)
 assert.deepEqual(arrival,[x,z],id+' should be clear on arrival')
}
for(const {x,z} of obstacles)assert(canStand(...place(x,z)))
for(let z=-190;z<=190;z++)assert(!canStand(-205.01,z),'window')
assert.deepEqual(move(0,50,500,0),[235,50])
assert.deepEqual(move(0,0,-500,0),[-22.5,0])
assert.deepEqual(move(80,30,0,500),[80,249.5])
assert.deepEqual(move(235,50,15,25),[235,75],'slide along photo wall')
// Walk across the former cart site, then between the sofa and the cabinet.
assert.deepEqual(move(0,133,-120,0),[-120,133])
assert.deepEqual(move(-120,110,0,100),[-120,210])
assert.deepEqual(move(-120,110,-9,0),[-129,110])
assert.deepEqual(move(-129,110,0,-192),[-129,-82])

for(const aspect of [9/19,4/3,16/9,21/9,32/9,8]){
 const fov=Math.min(84,maxFov(aspect,3)),half=3*Math.tan(fov*Math.PI/360)
 assert(Math.hypot(3,half*aspect,half)<=8.000001,'near-plane clearance')
 if(aspect<=21/9)assert.equal(fov,84)
}

// Detect disconnected floor pockets and shortcuts placed across a barrier.
const key=(x,z)=>x*1000+z,reached=new Set([key(0,0)]),queue=[[0,0]]
for(const [x,z] of queue){
 for(const [a,b] of [[x-2,z],[x+2,z],[x,z-2],[x,z+2]]){
  if(reached.has(key(a,b))||!canStand(a,b))continue
  reached.add(key(a,b));queue.push([a,b])
 }
}
for(let x=-234;x<=234;x+=2)for(let z=-266;z<=266;z+=2){
 if(canStand(x,z))assert(reached.has(key(x,z)),'isolated floor at '+x+','+z)
}
for(const [id,[x,,z]] of Object.entries(views)){
 assert(queue.some(([a,b])=>Math.hypot(a-x,b-z)<2),id+' should be reachable on foot')
}
console.log('guides',Object.keys(views).length,'connected floor samples',reached.size)

let seed=61571
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
let steps=0
for(const [xx,,zz] of Object.values(views)){
 let [x,z]=place(xx,zz)
 for(let path=0;path<200;path++){
  const angle=rand()*Math.PI*2,speed=.1+rand()*18
  const dx=speed*Math.cos(angle),dz=speed*Math.sin(angle)
  for(let j=0;j<24;j++){
   const [a,b]=move(x,z,dx,dz)
   assert(canStand(a,b),JSON.stringify({x,z,a,b}))
   assert(Math.hypot(a-x,b-z)<=speed+1e-6,'collision added speed')
   x=a;z=b;steps++
  }
 }
}
console.log('steps',steps)

// Every vertex in the eye-height band must be at least 8 cm inside the
// collision envelope, including the low view and oblique near-plane corners.
function protectedPoint(x,z){
 return Math.abs(x)>=243||Math.abs(z)>=275||
  obstacles.some(o=>Math.hypot(Math.max(0,Math.abs(x-o.x)-o.w),Math.max(0,Math.abs(z-o.z)-o.d))<=10)
}
// Test the maximum permitted footprint at every replaceable item slot.
for(const [x,y,z,angle,w,d,h,name] of slots){
 if(y+h<78||y>169)continue
 for(const a of [-w/2,w/2])for(const b of [-d/2,d/2]){
  assert(protectedPoint(x+a,z+b),name)
 }
}
const {hits,projector,setLetterLight,deskCover}=await import('./objects.js')
const {screenCenter,booth}=await import('./projector.js')
const v=V(),{lens}=projector,opaque=[]
let tested=0,unsafe=0
scene.traverse(mesh=>{
 if(!mesh.isMesh)return
 if(!mesh.material.transparent)opaque.push(mesh)
 const pos=mesh.geometry.attributes.position
 for(let i=0;i<pos.count;i++){
  const {x,y,z}=v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
  // Check the full projected rectangles, not just the centre ray. In
  // portrait mode the bottom edge passes just above the tallest flowers.
  if(!mesh.material.transparent&&z<lens.z&&z>screenCenter.z){
   const t=(z-lens.z)/(screenCenter.z-lens.z)
   const dx=Math.abs(x-lens.x-(screenCenter.x-lens.x)*t)
   const dy=Math.abs(y-lens.y-(screenCenter.y-lens.y)*t)
   if(dx<163*t&&dy<90.5*t||dx<67.5*t&&dy<95.5*t)assert.fail('blocked projection at '+v.toArray())
  }
  if(y<78||y>169)continue
  tested++
  if(protectedPoint(x,z))continue
  if(unsafe++<6)console.log('unprotected',x,y,z,mesh.geometry.type)
 }
})
console.log({tested,unsafe})
assert.equal(unsafe,0)

// Check the actual seated projection at both orientations. The desk is
// 146 x 68 cm, centred at (-14, -245), with the writing surface at 77.5 cm.
const lamp=hits.find(h=>h.doit==='lamps')
const standing=V(...views.desk.slice(0,3))
const toward=(eye,point)=>new T.Ray(eye,point.clone().sub(eye).normalize())
function checkLamp(eye){
 assert(lamp.intersect(toward(eye,lamp.box.getCenter(V()))),'desk lamp base')
 for(const h of hits.filter(h=>h.view==='desk'&&h!==lamp)){
  const target=h.box.getCenter(V()),point=lamp.intersect(toward(eye,target))
  assert(!point||point.distanceTo(eye)>target.distanceTo(eye),'lamp captures '+h.name)
 }
}
checkLamp(standing)
for(const [width,height] of [[1440,900],[1280,720],[1024,768],[768,1024],[390,844],[360,880],[844,390],[568,320]]){
 const [x,y,z,yaw,pitch,fov]=deskView(width,height)
 const size=width+'x'+height
 assert(z> -211&&y>77.5&&pitch<0&&pitch> -Math.PI/3,size+' should look down from the chair side')
 const camera=new T.PerspectiveCamera(fov,width/height,3,3000)
 camera.position.set(x,y,z);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld()
 function inFrame(point,name){
  const ndc=point.project(camera)
  assert(Math.max(Math.abs(ndc.x),Math.abs(ndc.y),Math.abs(ndc.z))<1,size+' clips '+name+' at '+ndc.toArray())
 }
 for(const left of [-87,59])for(const edge of [-279,-211]){
  inFrame(V(left,77.5,edge),'desk corner '+[left,edge])
 }
 const front=V(-14,77.5,-211).project(camera)
 assert((1+front.y)*height/2>=(height<=490?62:75),size+' controls overlap the desk')
 inFrame(V(19,139,-251),'lamp shade')
 for(const key of ['album','diary','letters']){
  const cover=deskCover(key)
  for(const u of [-1,1])for(const v of [-1,1])inFrame(cover(u,v),key)
  const hit=hits.find(h=>h.doit===key&&h.box.min.z< -200)
  assert(hit.box.containsPoint(cover(0,0)),key+' pickup should start inside its hit box')
 }
 for(const hit of hits.filter(h=>h.view==='desk'&&h.box.max.z< -200&&h.box.max.y>77.5)){
  inFrame(hit.box.getCenter(V()),hit.name)
 }
 checkLamp(camera.position)
}
assert(lamp.intersect(toward(standing,V(15,129,-251))),'desk lamp shade')
assert(lamp.intersect(toward(standing,V(41,102,-255))),'desk lamp arm')
let bulb
scene.traverse(o=>{if(o.isPointLight&&o.intensity===10200)bulb=o})
const original=bulb.color.clone()
setLetterLight(true)
const lit=bulb.color.clone()
assert(lit.r>original.r)
setLetterLight(true);assert(bulb.color.equals(lit))
setLetterLight(false);assert(bulb.color.equals(original))
const axis=V(screenCenter.x,screenCenter.y,screenCenter.z).sub(projector.lens).normalize()
assert(axis.dot(projector.axis)>.999999,'lens should point at screen center')
const eye=V(...views.front.slice(0,3)),body=hits.find(h=>h.doit==='cinema').box
const housing=scene.children.find(o=>o.position.equals(V(booth.x,booth.top,booth.z)))
const pieces=new Set()
housing.traverse(o=>{if(o.isMesh&&!o.material.transparent)pieces.add(o)})
const unit=new T.Box3()
for(const piece of pieces)unit.union(new T.Box3().setFromObject(piece,true))
assert(body.containsBox(unit),'pick bounds should include the entire projector')
const [cx,,,,cw]=slots[1]
assert(body.min.x>cx+cw/2+1&&body.max.x< -66,'keep the full slot and adjacent speaker free')
assert(unit.min.z>=234&&unit.max.z<=282,'projector should fit the 48 cm cabinet top')
for(const view of [views.front,views.music,views.projector]){
 const origin=V(...view.slice(0,3)),r=toward(origin,body.getCenter(V()))
 const first=new T.Raycaster(r.origin,r.direction).intersectObjects(opaque,false)[0]
 assert(pieces.has(first?.object),'projector hidden behind furniture at '+origin.toArray())
}
for(const [x,y,z] of [slots[0],slots[2],[-77,50,64],[-177,78,-6]]){
 const ray=new T.Ray(eye,V(x,y,z).sub(eye).normalize())
 assert(!ray.intersectsBox(body),'projector obstructs the entrance view of '+[x,y,z])
}
// Check the true bounds after turning, fitting and placing all catalog models.
// Item markers have a 1 cm pick margin, which is intentionally ignored here.
let count=0
for(const key of Object.keys(catalog)){
 const rows=slots.map((s,slot)=>({kind:'item',id:'slot'+slot,slot,key,title:key}))
 populate(rows,()=>{})
 const bounds=hits.slice(-slots.length).map(h=>h.box.clone().expandByScalar(-1))
 for(let i=0;i<slots.length;i++){
 const [x,y,z,,w,d,h,name]=slots[i],b=bounds[i]
 const allowed=new T.Box3().setFromCenterAndSize(V(x,y+h/2,z),V(w,h,d)).expandByScalar(.0001)
 assert(allowed.containsBox(b),key+' at '+name)
 assert(Math.abs(y-b.min.y)<.0001,key+' not seated at '+name)
 for(let j=0;j<i;j++)assert(!bounds[j].intersectsBox(b),key+' overlaps '+slots[j][7]+' at '+name)
 count++
 }
}
console.log('prop and location combinations',count)

// The real curved spines must survive the same static batching as the room.
// They remain outside the registry used by both hover tips and pin buttons.
const {batch}=await import('./render.js')
const {spineAt}=await import('./bindings.js')
const {readingOrder}=await import('./postcard.js')
populate([],()=>{})
batch();scene.updateMatrixWorld(true)
const shelfEye=V(...views.shelf.slice(0,3))
const cast=(x,y,z)=>{
 const ray=toward(shelfEye,V(x,y,z))
 assert(!hits.some(h=>ray.intersectsBox(h.box)),'ordinary marker masks the binding')
 return spineAt(new T.Raycaster(ray.origin,ray.direction))
}
const trio=[[-126.5,211,-240],[-121.25,207,-240.5],[-115.9,215,-240]]
assert.deepEqual(trio.map(v=>cast(...v)),[0,1,2])
assert.equal(cast(-138,206,-240),-1)
assert.equal(cast(-109,206,-240),-1)
for(const aspect of [16/9,9/16,4/3,390/844]){
 const [x,y,z,yaw,pitch,fov]=views.shelf
 const camera=new T.PerspectiveCamera(fov+(aspect<1?24:0),aspect,3,3000)
 camera.position.set(x,y,z);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld()
 trio.forEach((pos,index)=>{
  const r=new T.Raycaster(),ndc=V(...pos).project(camera)
  assert(Math.max(Math.abs(ndc.x),Math.abs(ndc.y))<1)
  r.setFromCamera(ndc,camera)
  assert.equal(spineAt(r),index)
 })
 camera.fov=27;camera.updateProjectionMatrix()
 for(const [x,,z] of trio){
  for(const y of [197,226]){
   const ndc=V(x,y,z).project(camera)
   assert(Math.max(Math.abs(ndc.x),Math.abs(ndc.y))<1,'keep titles visible at standard zoom')
  }
 }
}
const read=readingOrder()
for(const seq of [[2,1,0,2],[0,1,-1,2],[0,1,1,2],[1,0,2,1,2]]){
 for(const index of seq)assert.equal(read(index),false)
}
assert.deepEqual([0,0,1,2,2,0,1,2].map(read),[false,false,false,true,false,false,false,true])
