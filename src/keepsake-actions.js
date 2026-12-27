// Animate pivots on the placed clone. Materials and textures are shared by
// every copy of a keepsake, so even the lantern uses transforms for its flame.
import {pi,tau} from './base.js'

function ease(t){
 t=Math.max(0,Math.min(1,t))
 return t*t*(3-2*t)
}
export const keepsakeActions={
 kettle:['揭开壶盖',2040,body=>{
  const lid=body.getObjectByName('teaLid'),rest=lid.position.y
  return t=>{
   const u=ease(t/.58)-ease((t-.73)/.27)
   lid.position.set(1.37*u,rest+3.55*u,0)
   lid.rotation.z=-.22*u
  }
 },.65],
 bento:['提起饭盒的把手',1660,body=>{
  const handle=body.getObjectByName('lunchGrip')
  return t=>{handle.rotation.x=-1.42*(1-ease(t/.82))+.106*Math.sin(t*pi*4)*Math.sin(pi*t)}
 }],
 scarf:['轻拂围巾的流苏',2220,body=>{
  const knots=body.getObjectsByProperty('name','woolFringe')
  return t=>knots.forEach((k,i)=>{
   const u=Math.max(0,Math.min(1,(t-.09*i)/.73))
   k.rotation.x=-(Math.sin(u*pi)**2)*(.6+.14*Math.sin(u*tau*3))
   k.rotation.z=.25*Math.sin(u*tau)*Math.sin(pi*u)
  })
 },.48],
 basket:['掀开野餐篮',1860,body=>{
  const lid=body.getObjectByName('picnicLid')
  return t=>{lid.rotation.x=-1.28*ease(t/.86)}
 }],
 lantern:['把灯芯调亮',2300,body=>{
  const light=body.getObjectByName('lanternFlame'),knob=body.getObjectByName('wickKnob')
  return t=>{
   const turn=ease(t/.48),sway=Math.sin(39*t)*Math.sin(t*pi)
   knob.rotation.z=turn*2.4
   light.scale.set(1+.48*turn,1+1.02*turn+.08*sway,1+.48*turn)
   light.rotation.z=.047*sway
  }
 }],
 sewing:['转动缝纫机的手轮',2720,body=>{
  const wheel=body.getObjectByName('flywheel'),needle=body.getObjectByName('needleBar')
  const spool=body.getObjectByName('spool'),cloth=body.getObjectByName('swatch')
  return t=>{
   const turn=3.25*ease(t),a=turn*tau
   wheel.rotation.x=a
   needle.position.y=-1.58*(1-Math.cos(a))
   spool.rotation.y=-.52*a
   // The feed advances only as the needle returns above the work.
   cloth.position.z=-.68*(Math.floor(turn)+ease((turn%1-.77)/.23))
  }
 }]
}
