// Animate the placed clone. At t = 0 each joint returns to its original pose.
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
export const refinedActions={
 bag:['拉开前袋，找出情书',2420,body=>{
  const slider=body.getObjectByName('zipper'),pull=body.getObjectByName('leatherPull')
  const note=body.getObjectByName('pocketNote'),rest=slider.position.clone(),y=note.position.y
  return t=>{
   const unzip=ease((t-.05)/.49),lift=ease((t-.48)/.42)
   const swing=ease(t/.16)-ease((t-.47)/.18)
   slider.position.set(rest.x-15*unzip,rest.y+1.9*ease(unzip*4),rest.z+.65*ease(unzip*4))
   pull.rotation.set(-.62*swing,0,.34-.96*swing)
   pull.position.set(.49-1.26*swing,-1.25+.45*swing,.94+.81*swing)
   note.visible=lift>0
   note.position.y=y+6.7*lift-.36*ease((t-.9)/.1)
   note.rotation.z=-.14*lift+.08*ease((t-.81)/.19)
  }
 }],
 phone:['拨一遍 520',3000,body=>{
  const dial=body.getObjectByName('rotary')
  return t=>{
   // The spring lets the finger wheel run back at an even speed.
   const turn=(start,duration,digit)=>{
    const u=(t-start)/duration
    // Digits run from 1 through 0, with the stop at the lower right.
    const travel=.22+.494*((digit||10)-1)+.82
    return travel*(ease(u/.37)-Math.min(1,Math.max(0,(u-.44)/.56)))
   }
   dial.rotation.z=-turn(0,.34,5)-turn(.37,.19,2)-turn(.59,.41,0)
  }
 },.17],
 jar:['摇一摇星星罐',2250,body=>{
  const rest=body.position.y,scale=body.scale.x
  const stars=body.getObjectsByProperty('name','looseStar').map(o=>({o,y:o.position.y,angle:o.rotation.z}))
  return t=>{
   const fade=t===1?0:Math.sin(Math.PI*t)
   const rock=.139*fade*Math.sin(5*Math.PI*t)
   body.rotation.z=rock
   body.position.y=rest+scale*(1.58*fade+6.9*Math.abs(Math.sin(rock)))
   stars.forEach(({o,y,angle},i)=>{
    const lift=fade*Math.abs(Math.sin(5*Math.PI*t+.71*i))
    o.position.y=y+lift*1.45
    o.rotation.z=angle+lift*(i%2?-.45:.56)
   })
  }
 },.5],
 cake:['吹灭生日蜡烛',1760,body=>{
  const flame=body.getObjectByName('flame')
  return t=>{
   const gust=ease(t/.49)
   flame.rotation.z=-gust*(1.06+.12*Math.sin(t*37))
   const s=1-.9999*ease((t-.41)/.29)
   flame.scale.set(s,s*(1+.26*gust),s)
   flame.visible=t<.7
  }
 }],
 book:['抽出书签',1850,body=>{
  const tab=body.getObjectByName('bookmark'),start=tab.position.x
  return t=>{tab.position.x=start+4.25*ease(t/.77)-.36*ease((t-.77)/.23)}
 }]
}
