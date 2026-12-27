import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {createMovement,maxFov} from './movement.js'
import {tourStops,tourAction,tourView,offerTour,rememberTour,tourKey} from './tour-route.js'

test('first visit, direct links, replay and blocked storage',t=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 t.after(()=>{
  if(previous)Object.defineProperty(globalThis,'localStorage',previous)
  else delete globalThis.localStorage
 })
 const data=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)
 }})
 for(const route of ['guide','desk','dream','album','diary','inbox','unwrap','gift'])assert.equal(offerTour(route),false)
 assert.equal(offerTour(''),true)
 assert.equal(data.size,0)
 rememberTour()
 assert.deepEqual([...data.keys()],[tourKey])
 assert.equal(offerTour(''),false)
 assert.equal(offerTour('tour'),true)
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked')}})
 assert.equal(offerTour(''),true)
 assert.doesNotThrow(rememberTour)
})

// Keep the real room and its picking boxes. Only the image and paint APIs are stubs.
registerHooks({load(url,context,next){
 if(url.endsWith('/web/photos.webp'))return {format:'module',source:'export default "guest-prints"',shortCircuit:true}
 if(/\.(jpg|png|webp)$/.test(url))return {format:'module',source:'export default ""',shortCircuit:true}
 return next(url,context)
}})
const pixels=(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)})
const paint=new Proxy({
 createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
 createLinearGradient:()=>paint,createRadialGradient:()=>paint,measureText:()=>({width:0})
},{get:(obj,key)=>obj[key]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>paint})}
globalThis.Image=class {}
const {T,V}=await import('./base.js')
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const {shell,solids,outside}=await import('./space.js')
const {arrange}=await import('./home.js')
const {views,decor,populate,hits,slots,wall}=await import('./objects.js')
await outside
shell();arrange(false);decor(false)
const {canStand}=createMovement(solids)
const practice={doit:'practice',box:new T.Box3().setFromCenterAndSize(V(80,17,240),V(43,34,36))}
const route=rows=>{populate(rows,()=>{});return tourStops(hits,false,practice)}
const mug={id:'cup',key:'mug',slot:2,kind:'item',title:'secret-title',story:'secret-story',who:'secret-name'}
const camera={...mug,key:'camera',slot:0,id:'camera'}
const frame={...mug,id:'photo',kind:'photo',slot:2,image:'stub',sourceMailId:5}

test('account starts without props or sample photos and retains every usable spot',t=>{
 const original=globalThis.Image,images=[]
 globalThis.Image=class{constructor(){images.push(this)}}
 t.after(()=>{globalThis.Image=original})
 const render=rows=>populate(rows,()=>{},false,false)
 render([])
 assert.equal(images.length,0)
 assert.equal(slots.length,12)
 assert.equal(wall,8)
 assert.equal(hits.filter(h=>h.record).length,0)
 const frames=hits.filter(h=>Number.isInteger(h.frame))
 assert.deepEqual(frames.map(h=>h.doit),Array.from({length:wall},(_,i)=>'upload:'+i))
 const stops=tourStops(hits,false,practice,true)
 assert.equal(stops.find(s=>s.id==='table').art,'album')
 assert.match(stops.find(s=>s.id==='projector').text,/添加第一段回忆/)
 const placed=slots.map((_,slot)=>({...mug,slot,id:'cup'+slot}))
 render([...placed,frame])
 assert.equal(hits.filter(h=>h.record?.kind==='item').length,slots.length)
 assert.equal(frames[2].doit,'read:photo')
 assert.deepEqual(images.map(img=>img.src),['stub'])
 render([])
 assert.equal(frames[2].doit,'upload:2')
 assert.equal(images.length,1)
 assert.ok(!hits.some(h=>h.record))
 populate([],()=>assert.fail('late guest photos must not repaint an empty account'))
 assert.deepEqual(images.slice(1).map(img=>img.src),Array(wall).fill('guest-prints'))
 render([])
 for(const guest of images.slice(1))guest.onload()
})

test('empty rooms keep working anchors, including the table album and a safe wall preview',()=>{
 const stops=route([])
 assert.deepEqual(stops.map(s=>s.id),['front','table','shelf','desk','clock','wall','projector','parcel'])
 assert.notEqual(stops[0].text,tourStops(hits,true)[0].text)
 const commands=Object.fromEntries(stops.map(s=>[s.id,s.targets.map(t=>t.cmd).sort()]))
 assert.deepEqual(commands,{
  front:[],table:['album'],shelf:['people'],desk:['diary','inbox','letters'],
  clock:['timeline'],wall:['album','box'],projector:['cinema'],parcel:['practice']
 })
 for(const {id,targets} of stops)for(const {hit,cmd} of targets){
  assert.ok(id==='parcel'?hit===practice:hits.includes(hit))
  if(id==='table')assert.ok(hit.box.min.z>0,'must not point to the desk album')
  if(id==='wall'&&cmd==='album')assert.ok(Number.isInteger(hit.frame))
  else assert.equal(cmd,hit.doit)
 }
})

test('personal captions, private gifts and mail never become tutorial prompts',()=>{
 const onlyGift=route([{...mug,privateGift:true}]).find(s=>s.id==='table')
 assert.deepEqual(onlyGift.targets.map(t=>t.cmd),['album'])
 for(const flag of [{privateGift:true},{sourceLetterId:'letter'},{sourceMailId:1},{mailId:1},{far:true}]){
  const stops=route([{...mug,...flag},camera,frame])
  const commands=stops.flatMap(s=>s.targets.map(t=>t.cmd))
  assert.deepEqual(commands.filter(c=>c.startsWith('read:')),['read:camera'])
  const copy=stops.map(({targets,...stop})=>[stop,targets.map(t=>t.label)])
  assert.doesNotMatch(JSON.stringify(copy),/secret-/)
 }
})

test('secondary objects work without extra labels or unrequested photo inputs',()=>{
 const stops=route([mug,camera,frame])
 const action=(id,hit)=>tourAction(stops.find(s=>s.id===id),hit)
 const cameraHit=hits.find(h=>h.record===camera)
 assert.equal(action('table',cameraHit),'read:camera')
 assert.equal(action('table',{...cameraHit,record:{...camera,privateGift:true}}),undefined)
 assert.equal(action('table',{...hits.find(h=>h.record===mug)}),'read:cup')
 assert.equal(action('desk',hits.find(h=>h.doit==='far')),'far')
 assert.equal(action('desk',cameraHit),undefined)
 assert.equal(action('parcel',{doit:'door:42',box:practice.box}),undefined)
 for(const h of hits.filter(h=>Number.isInteger(h.frame)))assert.equal(action('wall',h),'album')
 for(const stop of stops)for(const {hit,cmd} of stop.targets)assert.equal(tourAction(stop,hit),cmd)
})

test('real targets remain tappable above the note in portrait and landscape',()=>{
 const stops=route([mug,camera])
 assert.ok(stops.find(s=>s.id==='table').targets.some(t=>t.hit.record===mug))
 for(const [w,h,card] of [[1280,720,185],[390,844,202],[320,568,184],[740,360,116]]){
  for(const stop of stops.slice(1)){
   const [x,y,z,yaw,pitch,fov]=tourView(stop,views,w,h,card)
   assert.ok(canStand(x,z),stop.id)
   assert.ok(fov>0&&fov<=maxFov(w/h,3))
   const cam=new T.PerspectiveCamera(fov,w/h,3,3000)
   cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld()
   const pins=[]
   for(const {hit,cmd} of stop.targets){
    const p=hit.box.getCenter(V()).project(cam)
    const u=(1+p.x)*w/2,v=(1-p.y)*h/2
    const where=w+'×'+h+' '+stop.id+' '+cmd+' at '+[Math.round(u),Math.round(v)]
    assert.ok(Math.abs(p.z)<1&&u>=22&&u<=w-22&&v>=22&&v<=h-card-22,where)
    for(const [a,b] of pins)assert.ok(Math.hypot(u-a,v-b)>=44,where+' overlaps another pin')
    pins.push([u,v])
    const caster=new T.Raycaster()
    caster.setFromCamera(p,cam)
    const {ray}=caster
    const distance=o=>(o.intersect?o.intersect(ray):ray.intersectBox(o.box,V()))?.distanceTo(cam.position)??Infinity
    const depth=distance(hit)
    assert.ok(Number.isFinite(depth)&&hits.every(other=>distance(other)>=depth),where+' is occluded')
   }
  }
 }
})
