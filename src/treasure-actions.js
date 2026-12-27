// Each action drives only the named pivots on the placed clone. Playback,
// interruption, and the reduced-motion pose all use this same time parameter.
import {pi,tau} from './base.js'
const smooth=x=>{
 const u=Math.min(1,Math.max(0,x))
 return u*u*(3-2*u)
}

export const treasureActions={
 case:['提起旅行箱的把手',1740,body=>{
  const handle=body.getObjectByName('caseHandle'),rest=handle.rotation.x
  return t=>{handle.rotation.x=rest*(1-smooth(t/.73))-.16*Math.sin(pi*t)*Math.sin(tau*t)}
 }],
 binoculars:['转动调焦轮',1920,body=>{
  const wheel=body.getObjectByName('focusWheel')
  const tubes=body.getObjectsByProperty('name','eyeTube')
  return t=>{
   const focus=smooth(t/.67)-.23*smooth((t-.68)/.32)
   wheel.rotation.z=-2.1*focus
   for(const p of tubes)p.position.z=-.55*focus
  }
 }],
 cassette:['按下播放键',2780,body=>{
  const key=body.getObjectByName('playKey'),rest=key.position.y
  const reels=body.getObjectsByProperty('name','spool')
  return t=>{
   key.position.y=rest-.44*smooth(t/.12)
   // Different radii on the two reels give slightly different angular speeds.
   const run=Math.max(0,t-.09)
   reels.forEach((o,i)=>o.rotation.z=-run*(i?10.7:8.1))
  }
 },.55],
 musicbox:['拧一拧发条',3180,body=>{
  const key=body.getObjectByName('windKey')
  const wheel=body.getObjectByName('carousel'),horse=body.getObjectByName('pony')
  const rest=horse.position.y
  return t=>{
   key.rotation.x=tau*1.18*smooth(t/.31)
   const phase=tau*1.07*smooth((t-.145)/.855)
   wheel.rotation.y=-phase
   horse.position.y=rest+.54*Math.sin(phase*2)
  }
 },.44],
 kite:['轻轻拨动风筝',2440,body=>{
  const wing=body.getObjectByName('kiteWing')
  const tails=body.getObjectsByProperty('name','silkTail')
  return t=>{
   const a=t*tau,envelope=Math.sin(pi*t)*(1-.6*t)
   wing.rotation.z=.24*envelope*Math.sin(1.67*a)
   wing.rotation.y=.37*envelope*Math.sin(1.59*a+.64)
   tails.forEach((o,i)=>{
    o.rotation.z=.31*envelope*Math.sin(1.67*a-1.8+i*.23)
    o.rotation.x=.22*envelope*Math.sin(1.9*a+i*.5)
   })
  }
 },.41],
 snowglobe:['让雪落下来',3200,body=>{
  const layers=body.getObjectsByProperty('name','snowFlurry')
  return t=>layers.forEach((layer,i)=>{
   const u=t*(1+.08*i)
   // The first swirl lifts the snow. The lower drifts then settle first.
   const lift=smooth(u/.25)*(1-smooth((u-.26)/.74))
   layer.rotation.y=(i%2?-1:1)*(1-(1-t)**3)*(3.5+i*.64)
   layer.position.y=lift*(i===2?.95:1.65)
  })
 },.41]
}
