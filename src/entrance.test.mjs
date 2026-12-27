import {test} from 'node:test'
import assert from 'node:assert/strict'
import {entranceFrame,entrance} from './entrance.js'
import {logoSvg,heartPath,doorPath} from './brand.js'

test('opening starts at the brand artwork and clears all four corners through the arch',()=>{
 assert.ok(logoSvg.includes(heartPath)&&logoSvg.includes(doorPath))
 for(const [w,h] of [[320,568],[390,844],[844,390],[705,854],[1280,720],[1920,1080],[3440,1440]]){
  const unit=Math.min(336,w*.72,h*.68)/1000,mid=h*.46
  const frame=t=>entranceFrame(t,w,h,unit,mid)
  const first=frame(0),last=frame(1)
  assert.ok(Math.abs(first.x+277*unit-w/2)<.001)
  assert.ok(Math.abs(first.y-12*unit-mid)<.001)
  assert.equal(first.scale,unit)
  assert.equal(first.words,1);assert.equal(first.tag,1)
  assert.equal(last.x,w/2);assert.equal(last.y,h/2)
  assert.equal(last.reveal,1);assert.equal(last.swing,1)
  assert.equal(last.walk,1)
  const radius=54-3 // inner edge of the 6-unit jamb
  for(const x of [0,w])for(const y of [0,h]){
   const u=(x-last.x)/last.scale,v=(y-last.y)/last.scale+358
   assert.ok(Math.hypot(u,Math.min(0,v-350))<radius)
   assert.ok(v<410+(u+54)*15/108)
  }
  let prev=first
  for(let n=1;n<=120;n++){
   const f=frame(n/120)
   for(const k of ['scale','light','hinge','swing','reveal','walk'])assert.ok(f[k]>=prev[k])
   prev=f
  }
 }
})

test('direct links and reduced motion leave the requested camera pose untouched',async t=>{
 const listeners=new Map()
 for(const [name,value] of Object.entries({
  location:{hash:''},cancelAnimationFrame(){},
  addEventListener:(name,fn)=>listeners.set(name,fn),
  removeEventListener:name=>listeners.delete(name)
 })){
  globalThis[name]=value
  t.after(()=>{delete globalThis[name]})
 }
 for(const hash of ['','#desk','#inbox','#guide','#album','#gift','#unwrap','#tour']){
  location.hash=hash
  let removed=false
  const wait={removeEventListener(){},remove(){removed=true},replaceChildren(){}}
  const intro=entrance(wait,{matches:!hash||hash==='#tour'},()=>{})
  assert.equal(intro.pose({}),false)
  await intro.play()
  assert.equal(removed,true)
  assert.equal(listeners.size,0)
 }
})

test('the front door, the tour link and in-room replay all offer the same skippable entrance',async t=>{
 const listeners=new Map()
 for(const [name,value] of Object.entries({
  location:{hash:'#guide'},cancelAnimationFrame(){},
  addEventListener:(name,fn)=>listeners.set(name,fn),
  removeEventListener:name=>listeners.delete(name)
 })){
  globalThis[name]=value
  t.after(()=>{delete globalThis[name]})
 }
 for(const hash of ['','#tour']){
  let skip,removed=false
  const wait={insertAdjacentHTML(_,s){assert.match(s,/跳过开场/)},
   addEventListener(type,fn){if(type==='click')skip=fn},removeEventListener(){},
   querySelector(){},remove(){removed=true},replaceChildren(){}}
  const intro=entrance(wait,{matches:false},()=>{},hash)
  assert.equal(typeof skip,'function')
  const cam={position:{x:0,y:0,z:0},rotation:{y:0},fov:59}
  intro.pose(cam)
  assert.ok(cam.position.z>0)
  skip()
  await intro.play()
  assert.ok(removed)
  assert.equal(listeners.size,0)
 }
})
