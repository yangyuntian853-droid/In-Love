import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import {T,scene,V} from './base.js'
import {glbFixture} from './glb-fixture.mjs'
import {prepareGLB,forgetGLB,cloneGLB,releaseGLB} from './glb.js'

// Keep real parcel meshes, picking bounds, camera math and GLB lifetimes.
// Only the account service, painting, timer and browser events are simulated.
registerHooks({load(url,context,next){
 if(url.endsWith('/store.js'))return {format:'module',shortCircuit:true,source:`
  export const state={user:null},requests=[]
  export function call(action){
   const pending=Promise.withResolvers()
   requests.push({action,...pending})
   return pending.promise
  }`}
 if(/\.(jpg|webp|png)$/.test(url))return {format:'module',source:'export default ""',shortCircuit:true}
 return next(url,context)
}})
const noop=()=>{}
const image=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)})
const paint=new Proxy({
 createImageData:image,getImageData:(x,y,w,h)=>image(w,h),
 createLinearGradient:()=>paint,createRadialGradient:()=>paint
},{get:(ctx,key)=>ctx[key]??noop})
globalThis.Image=class {}
globalThis.addEventListener=noop
globalThis.innerWidth=1280
globalThis.innerHeight=720
globalThis.document={addEventListener:noop,body:{append:noop},
 createElement:()=>({dataset:{},getContext:()=>paint})}
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const {doorstep}=await import('./doorstep.js')
const {state,requests}=await import('./store.js')
const items=['rose','honey','sage','rose'].map((style,i)=>({id:11+i,from:'朋友'+i,style,opened:false}))
const bytes=glbFixture(false),asset=createHash('sha256').update(bytes).digest('hex')

async function setup(t,guest=false){
 state.user=guest?null:{id:1}
 document.hidden=false
 const cam=new T.PerspectiveCamera(60,innerWidth/innerHeight,3,3000)
 const reduce={matches:false},before={seated:true},restored=[]
 let badge,poll
 document.body.append=node=>{badge=node}
 t.mock.method(globalThis,'setInterval',fn=>{poll=fn})
 t.mock.method(performance,'now',()=>100)
 const door=doorstep({cam,reduce,renderer:{refresh:noop,illuminate:noop},wake:noop,
  begin:()=>before,restore:pose=>restored.push(pose),daylight:noop,glide:noop})
 const display=scene.children.at(-1)
 t.after(()=>{
  door.leave()
  for(const item of door.list())door.received(item.id)
  display.removeFromParent()
  assert.equal(requests.length,0)
 })
 if(!guest){
  const initial=requests.shift()
  assert.equal(initial.action,'parcels')
  initial.resolve({items})
  await initial.promise
 }
 return {door,badge,poll,display,cam,reduce,before,restored}
}

test('guests never poll or see a delivery badge',async t=>{
 const {door,poll,badge}=await setup(t,true)
 await door.sync()
 assert.equal(poll,undefined)
 assert(badge.hidden)
 assert.deepEqual(door.hits(),[])
 door.lesson(true)
 assert.deepEqual(door.hits(),[door.lessonHit])
 assert.equal(door.lessonHit.doit,'practice')
 door.select({style:'rose'})
 let revealed=false
 door.reveal(undefined,false,()=>revealed=true)
 door.advance(1800)
 assert(revealed)
 door.leave()
 door.lesson(false)
 assert.deepEqual(door.hits(),[])
 assert(badge.hidden)
})

test('tutorial packages are isolated from deliveries arriving mid-tour',async t=>{
 const {door,poll,display}=await setup(t)
 door.lesson(true)
 const box=display.children[0]
 assert.deepEqual(door.hits(),[door.lessonHit])
 const refresh=poll()
 const pending=[...items,{id:26,from:'来访者',style:'honey'}]
 requests.shift().resolve({items:pending})
 await refresh
 assert.equal(display.children[0],box)
 assert.deepEqual(door.list(),pending)
 door.lesson(false)
 assert.deepEqual(door.hits().map(h=>h.doit),['door:11','door:12','door:13'])
 assert.equal(door.list().length,5)
})

test('doorstep lists every delivery, limits physical boxes and ignores stale replies after pickup',async t=>{
 const {door,badge,poll,display}=await setup(t)
 assert(!badge.hidden)
 assert.match(badge.innerHTML,/4 个包裹/)
 assert.deepEqual(door.list(),items)
 assert.equal(display.children.length,3)
 assert.deepEqual(door.hits().map(h=>h.doit),['door:11','door:12','door:13'])
 assert(door.hits()[0].box.containsPoint(V(80,17,240)))
 door.visible(false)
 assert.deepEqual(door.hits(),[])
 door.visible(true)
 const old=poll()
 door.received(11)
 requests.shift().resolve({items})
 await old
 assert.deepEqual(door.list(),items.slice(1))
 assert.deepEqual(door.hits().map(h=>h.doit),['door:12','door:13','door:14'])
 const slow=door.sync(),fast=door.sync()
 requests.pop().resolve({items:items.slice(-1)})
 await fast
 requests.shift().resolve({items})
 await slow
 assert.deepEqual(door.list(),items.slice(-1))
 assert.match(badge.innerHTML,/门前有个包裹/)
 document.hidden=true
 await poll()
 assert.equal(requests.length,0)
 document.hidden=false
 for(const status of [503,401]){
  const task=poll()
  requests.shift().reject({status})
  await task
  assert.equal(badge.hidden,status===401)
  assert.equal(door.hits().length,status===401?0:1)
 }
})

test('leaving mid-reveal or changing boxes cancels callbacks and frees GLB copies',async t=>{
 const {door,restored,before,cam,display}=await setup(t)
 await prepareGLB(asset,bytes.buffer)
 const probe=cloneGLB(asset)
 let disposed=0,finished=0
 probe.traverse(o=>{if(o.isMesh)o.geometry.addEventListener('dispose',()=>disposed++)})
 releaseGLB(probe)
 const finish=()=>finished++
 door.select(items[1])
 assert(door.active())
 assert.equal(display.children.length,1)
 assert.deepEqual(door.hits(),[])
 assert.throws(()=>door.reveal('missing',false,finish),/没有加载好/)
 door.reveal(asset,false,finish)
 assert(door.advance(900))
 assert.equal(finished,0)
 door.select(items[2])
 assert(!door.advance(2000))
 assert.equal(finished,0)
 door.reveal(asset,false,finish)
 assert(door.advance(550))
 forgetGLB(asset)
 assert.equal(disposed,0)
 door.leave()
 assert.equal(disposed,2)
 assert(!door.advance(3000))
 assert.equal(finished,0)
 assert(!door.active())
 assert(!cam.view.enabled)
 assert.deepEqual(restored,[before])
 assert.equal(door.hits().length,3)
})

test('animated, already opened and reduced-motion reveals finish once and allow rotation',async t=>{
 const {door,display,reduce,cam}=await setup(t)
 await prepareGLB(asset,bytes.buffer)
 t.after(()=>forgetGLB(asset))
 for(const [immediate,reduced] of [[false,false],[true,false],[false,true]]){
  reduce.matches=reduced
  let finished=0
  door.select(items[0])
  door.reveal(asset,immediate,()=>finished++)
  const model=display.children[0].children.at(-1)
  if(!reduced&&!immediate){
   assert(door.advance(150))
   assert(!model.visible)
   assert(door.advance(1100))
   assert(model.visible)
   assert.equal(finished,0)
  }
  assert(!door.advance(reduced||immediate?100:1600))
  assert.equal(finished,1)
  assert(model.visible&&model.position.y>24)
  assert(cam.view.enabled&&Number.isFinite(cam.fov))
  const yaw=model.rotation.y
  door.rotate(.4)
  assert.equal(model.rotation.y,yaw+.4)
  assert(!door.advance(2000))
  assert.equal(finished,1)
  door.leave()
 }
})
