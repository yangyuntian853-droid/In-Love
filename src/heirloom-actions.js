import {pi,tau} from './base.js'
function ease(t){
 const v=Math.max(0,Math.min(1,t))
 return v*v*(3-2*v)
}

export const heirloomActions={
 boat:['让风吹满帆',2860,body=>{
  const sails=body.getObjectsByProperty('name','sailBoom')
  const flag=body.getObjectByName('pennant')
  return t=>{
   const breeze=Math.sin(pi*t),gust=breeze*(.84+.16*Math.sin(3*tau*t))
   sails.forEach((s,i)=>{
    s.rotation.y=(i?-.24:.32)*gust
    s.scale.z=1+.88*gust
   })
   flag.rotation.y=breeze*(.32+.44*Math.sin(5*tau*t))
  }
 },.41],
 clock:['摇一摇闹铃',2180,body=>{
  const bells=body.getObjectsByProperty('name','alarmBell')
  const hammer=body.getObjectByName('striker'),hand=body.getObjectByName('secondHand')
  const rest=hand.rotation.z
  return t=>{
   const strike=Math.sin(9*tau*t)*ease(t/.09)*(1-ease((t-.7)/.3))
   hammer.rotation.z=.86*strike
   bells.forEach((o,i)=>o.rotation.z=(i?-1:1)*.48+.19*strike)
   hand.rotation.z=rest-pi/30*(ease((t-.28)/.036)+ease((t-.74)/.036))
  }
 },.36],
 house:['推开小木屋的门',1840,body=>{
  const door=body.getObjectByName('cottageDoor')
  return t=>{door.rotation.y=-1.32*ease(t/.79)+.08*ease((t-.8)/.2)}
 }],
 tv:['拧开老电视',2320,body=>{
  const dial=body.getObjectByName('channelKnob'),screen=body.getObjectByName('channelImage')
  return t=>{
   dial.rotation.z=-1.38*ease(t/.29)-.62*ease((t-.35)/.17)
   // The picture expands from a horizontal line as the tube warms up.
   screen.visible=t>.24
   screen.scale.y=t===0?1:.014+.986*ease((t-.26)/.37)
  }
 }]
}
