import {heirloomActions} from './heirloom-actions.js'
import {keepsakeActions} from './keepsake-actions.js'
import {treasureActions} from './treasure-actions.js'
import {refinedActions} from './refinements.js'
import {T,pi,tau,surface} from './base.js'
import {sound} from './sound.js'

// The room batches static surfaces by material. Preserve just the individual
// moving joints on the source model, then animate only its placed clone.
export function joint(node,name){
 node.name=name
 node.traverse(o=>{o.userData.movable=true})
 return node
}
export const reduced=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const clamp=t=>Math.min(1,Math.max(0,t))
const ease=t=>{const u=clamp(t);return u*u*(3-2*u)}

// Reuse a small set of depth-tested, camera-facing wisps. The local origin
// follows the drink surface even after a mug is moved or resized.
let vapor
function steam(body){
 if(!vapor){
  vapor=new T.Group()
  const map=surface(64,64,(c,w,h)=>{
   const g=c.createRadialGradient(32,32,0,32,32,31)
   g.addColorStop(0,'#fff');g.addColorStop(.48,'#ffffff6b');g.addColorStop(1,'#ffffff00')
   c.fillStyle=g;c.fillRect(0,0,w,h)
  })
  for(let i=0;i<24;i++){
   const sprite=new T.Sprite(new T.SpriteMaterial({map,color:0xfff6df,transparent:true,depthWrite:false}))
   vapor.add(sprite)
  }
 }
 const cup=body.getObjectByName('cup')
 return t=>{
  if(t===0||t===1){vapor.removeFromParent();return}
  if(!vapor.parent)cup.add(vapor)
  const opacity=ease(t*6)*ease((1-t)*5)
  vapor.children.forEach((p,i)=>{
   const lane=i%3-1,u=(t*1.82+i/24)%1,a=u*7-t*10+lane*2
   const w=1.1+u*3.2
   p.position.set(lane*1.55+u*Math.sin(a)*1.32+u*u,7.12+13*u,.82*Math.sin(3*u+lane))
   p.scale.set(w,w*1.84,1)
   p.material.opacity=.23*opacity*Math.sin(pi*u)**.8
  })
 }
}

const actions={
 ...keepsakeActions,...treasureActions,...refinedActions,...heirloomActions,
 flower:['转半圈，让花晒晒背',1660,turnPot],
 cactus:['转一转花盆',1660,turnPot],
 mug:['温一温杯子',3200,steam,.54],
 camera:['轻按快门，拨动卷片杆',2120,body=>{
  const ring=body.getObjectByName('focusRing'),button=body.getObjectByName('shutter')
  const lever=body.getObjectByName('wind'),rest=button.position.y
  return t=>{
   ring.rotation.set(0,-pi/2+1.36*ease(t/.32),0)
   button.position.y=rest-.15*(ease((t-.29)/.09)-ease((t-.46)/.07))
   lever.rotation.set(0,2.48-1.67*(ease((t-.52)/.32)-ease((t-.85)/.15)),0)
  }
 },.82],
 bear:['抱一抱小熊',1880,body=>{
  const neck=body.getObjectByName('neck'),arms=body.getObjectsByProperty('name','paw')
  return t=>{
   const hug=ease(t/.44)-.2*ease((t-.7)/.3)
   neck.rotation.x=.14*ease((t-.27)/.43);neck.rotation.z=-.16*ease(t/.74)
   for(const arm of arms)arm.rotation.set(-1.36*hug,-Math.sign(arm.position.x)*.7*hug,0,'YXZ')
  }
 }],
 mail:['拿起那封手写信',1480,body=>{
  const letter=body.getObjectByName('envelope')
  return t=>{
   const lift=ease(t/.9),turn=ease((t-.12)/.88)
   letter.position.y=.84+7.4*lift
   letter.rotation.set(.79*turn,.186*(1-turn),.05*turn,'YXZ')
  }
 }],
 globe:['转动地球仪',2400,body=>{
  const earth=body.getObjectByName('earth'),start=earth.rotation.y
  return t=>{earth.rotation.y=start+tau*.86*(1-(1-t)**2.4)}
 }],
 radio:['调一调收音机',1910,body=>{
  const needle=body.getObjectByName('needle'),dial=body.getObjectByName('tuning')
  return t=>{
   const u=ease(t/.61)-.24*ease((t-.65)/.35)
   needle.position.x=9.35+4.26*u;dial.rotation.z=-3.7*u
  }
 }],
 player:['轻轻放下唱针',3040,body=>{
  const vinyl=body.getObjectByName('vinyl'),arm=body.getObjectByName('arm')
  return t=>{
   arm.rotation.x=-.105*Math.sin(pi*clamp(t/.4))
   arm.rotation.y=-.39*ease((t-.06)/.28)
   vinyl.rotation.y=-tau*1.5*(t-.075*ease(t/.15))
  }
 }],
 orange:['剥一只橘子',2480,body=>{
  const fruit=body.getObjectByName('orange'),peels=body.getObjectsByProperty('name','peel')
  return t=>{
   fruit.position.y=9+6.4*ease(t/.32)
   peels.forEach((o,i)=>{o.rotation.x=1.08*ease((t-.25-i*.06)/.32)})
  }
 }],
 train:['推一推小火车',2040,(body,m)=>{
  const axles=body.getObjectsByProperty('name','axle'),rod=body.getObjectByName('coupling')
  const origin=body.position.clone(),a=body.rotation.y,s=body.scale.x
  return t=>{
   // The lower coffee-table shelf has a long clear run. Elsewhere, keep
   // the travel short so the wheels stay on the supporting surface.
   const d=(m.slot===10?10:3.4)*Math.sin(pi*t)**2
   const angle=-d/3.92
   body.position.set(origin.x+s*d*Math.cos(a),origin.y,origin.z-s*d*Math.sin(a))
   for(const wheel of axles)wheel.rotation.z=angle
   rod.position.set(1.5*Math.sin(angle),4.1-1.5*Math.cos(angle),0)
  }
 },.5]
}
function turnPot(body){
 const start=body.rotation.y
 return t=>{body.rotation.y=start+pi*ease(t)}
}
const findAction=m=>m?.kind==='item'&&m.slot!=null&&Object.hasOwn(actions,m.key)?actions[m.key]:null
export const gestureLabel=m=>findAction(m)?.[0]||''
// Offsets follow the animated shutter, tonearm and other moving joints.
const cues={
 camera:['camera',.64],flower:['pot',.08],cactus:['pot',.08],mug:['cup'],
 player:['tick',1.1],radio:['dial'],musicbox:['carousel'],cassette:['button'],
 tv:['button'],lantern:['tick'],mail:['fold'],book:['page'],bag:['fold',.44]
}
let current
export function startAction(body,m,now){
 cancelGesture()
 const action=findAction(m)
 if(!body||!action)return false
 const [,duration,setup,still=1]=action
 const tick=setup(body,m),joints=[]
 body.traverse(o=>{if(o.name)joints.push(o)})
 function update(t){
  tick(t)
  for(const node of joints)node.updateMatrix()
  body.updateMatrix()
 }
 current={update,now,duration,done:reduced()}
 update(current.done?still:0)
 const cue=cues[m.key]
 if(cue)current.stopSound=sound(cue[0],current.done?0:cue[1])
 return true
}
export function advanceAction(now){
 if(!current||current.done)return false
 const t=clamp((now-current.now)/current.duration)
 current.update(t)
 current.done=t>=1
 return !current.done
}
export function cancelGesture(){
 current?.stopSound?.()
 current?.update(0)
 current=null
}
