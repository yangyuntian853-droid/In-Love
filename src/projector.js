import {T,V,scene,pi,tau,mat,group,mesh,box,cyl,ring,ball,label,ao} from './base.js'
import {walnut,oak,ebony,cream,iron,gold,black,rod} from './materials.js'

// Positions are shared with picking, navigation and the light cone.
export const screenCenter={x:-7,y:187,z:-203}
// On the door side of the record cabinet, between the speaker and the
// full 54 cm keepsake slot. No cart or additional obstacle on the floor.
export const booth={x:-81,z:258,top:90,scale:.9}

// The reel case raises the bottom of the portrait beam above the flowers.
function reelCase(){
 const p=group(scene,booth.x,74,booth.z,pi)
 ao(p,0,.04,0,29,46,.75,4)
 box(p,0,.8,0,26,1.6,42,walnut,.4)
 box(p,0,8,-20,24,13,1.5,ebony,.2)
 for(const side of [-1,1])box(p,side*12.2,8,0,1.6,13,41,walnut,.3)
 box(p,0,14.1,0,26,.6,42,gold,.16)
 box(p,0,15.2,0,27,1.6,43,oak,.48)
 for(let i=0;i<3;i++){
  const tin=group(p,0,1.6+i*3.7,8.8-i*1.8)
  ao(tin,0,.025,0,23,23,.85)
  cyl(tin,0,1.85,0,10.45,3.7,i===1?iron:cream)
  ring(tin,0,.48,0,10.45,.14,gold,'y')
  ring(tin,0,2.97,0,10.45,.14,gold,'y')
 }
}

// The two pressed flanges of a reel share a spindle, so a hole reveals
// the opposite flange or wound film as the observer walks around it.
function flange(){
 const disc=new T.Shape()
 disc.absarc(0,0,11.62,0,tau,false)
 for(let j=0;j<6;j++){
  const a=j*pi/3,p=new T.Path()
  p.absarc(7.05*Math.cos(a),7.05*Math.sin(a),3.10,0,tau,true)
  disc.holes.push(p)
 }
 return new T.ExtrudeGeometry(disc,{depth:.23,curveSegments:12,steps:1,
  bevelThickness:.105,bevelSize:.11,bevelSegments:2})
}

export function buildProjector(){
 const {x:cx,z:cz,top,scale}=booth
 const dx=screenCenter.x-cx,dz=cz-screenCenter.z
 reelCase()
 // In local coordinates +X is the optical axis, +Z is the operator's side.
 const unit=group(scene,cx,top,cz,Math.atan2(dz,dx))
 unit.scale.setScalar(scale)
 const body=mat('#285e58',.34,.22),enamel=mat('#eee2c8',.31,.16)
 const aluminum=mat('#e5d3b0',.29,.66),film=mat('#462921',.37)
 const red=mat('#c22312',.19,.08),glass=mat('#183347',.12,.36)
 ao(unit,0,.07,0,40,23,.91,4)
 for(const x of [-13,13])for(const z of [-6,6])cyl(unit,x,1,z,1.65,2,iron)
 box(unit,0,3,0,34,3.1,17,iron,1.24)
 box(unit,0,6,0,34.2,6,17.4,body,1.19)
 box(unit,0,8.8,0,34.4,.8,17.55,gold,.31)
 box(unit,0,16.23,0,34,14.9,17.25,enamel,1.48)
 box(unit,0,23.3,0,29.6,1.05,14.6,body,.47)
 // Rear cooling vents and a small enamel badge on the lamp housing.
 box(unit,-17,16,0,.59,11,13.7,body,.29)
 for(let j=-3;j<=3;j++)box(unit,-17.3,16+j*1.19,0,.47,.57,10.5,black,.22)
 for(let j=-3;j<=3;j++)box(unit,-10+j*1.16,16,-8.63,.54,8,.42,body,.2)
 box(unit,-9.2,16.1,8.69,12.7,8.4,.53,gold,.22)
 box(unit,-9.2,16.1,8.98,11.96,7.65,.27,body,.12)
 label(unit,-9.2,16.1,9.14,11.6,6.88,(ctx,w,h)=>{
  ctx.fillStyle='#ffdc93';ctx.textAlign='center';ctx.font='bold 242px Georgia,serif'
  ctx.fillText('C I N E',w*.5,h*.51)
  ctx.font='126px Georgia,serif';ctx.fillText('8 mm',w*.5,h*.82)
  for(const x of [.12,.69])ctx.fillRect(w*x,h*.74,w*.19,8)
 })
 cyl(unit,-9.3,5.95,8.73,1.4,.55,gold,'z')
 ball(unit,-9.3,5.95,9.04,1,1,.62,red)
 // Concentric dials, gate rollers, speed selector and pilot light.
 for(const [x,y,r] of [[3,15.85,4.42],[11.7,18.75,2],[11.7,12.46,1.52],[-1.1,5.94,1.55]]){
  cyl(unit,x,y,8.91,r,.77,gold,'z')
  cyl(unit,x,y,9.83,r*.86,1.46,iron,'z')
  cyl(unit,x,y,10.61,r*.69,.37,body,'z')
  ring(unit,x,y,10.8,r*.57,.105,gold)
  box(unit,x,y+r*.39,10.84,.32,r*.78,.17,cream)
 }
 for(let i=0;i<7;i++)box(unit,6.2+i*1.18,5.95,8.7,.64,2.89,.28,black,.12)
 cyl(unit,-17.25,6,0,1.85,.86,gold,'x')
 ball(unit,-17.84,6,0,.9,1.3,1.3,red)
 // Tilt only the barrel so the beam clears the gate and the coffee table.
 const barrel=group(unit,15.4,17,0)
 barrel.rotation.z=Math.atan2(screenCenter.y-(top+17*scale),Math.hypot(dz,dx)-15.4*scale)
 for(const [x,r,d,m] of [[1.6,5.4,3,body],[3.6,4.59,1.7,gold],[6.8,4.25,5.1,iron],[9.5,4.49,1.12,gold],[10,3.88,.42,black]]){
  cyl(barrel,x,0,0,r,d,m,'x')
 }
 for(let i=0;i<5;i++)ring(barrel,5.01+.84*i,0,0,4.28,.12,aluminum,'x')
 ball(barrel,10.17,0,0,.49,3.45,3.45,glass)
 const lens=barrel.localToWorld(V(10.74,0,0))
 const reels=[]
 for(const s of [-1,1]){
  const x=s*12.28,y=35.96
  rod(unit,[s*6,22,-3.8],[x,y,-3.8],1.57,body,s<0?1.15:1.3,18)
  cyl(unit,x,y,-1,1.45,9.7,gold,'z')
  const spool=group(unit,x,y,0)
  // Each flange has real cutouts. Exclude just the moving meshes from
  // the scene-wide static geometry bake, leaving the hub and coils static.
  for(const side of [-1,1]){
   const face=mesh(spool,flange(),aluminum,0,0,side*1.21-.115)
   face.userData.movable=true
   ring(unit,x,y,side*1.35,11.47,.23,gold)
   cyl(unit,x,y,side*1.74,2.91,.68,iron,'z')
   cyl(unit,x,y,side*2.33,2.33,.96,gold,'z')
   cyl(unit,x,y,side*2.99,1.46,.55,body,'z')
  }
  cyl(unit,x,y,0,s<0?6.4:5.4,1.81,film,'z')
  reels.push(spool)
 }
 return {lens,axis:V(1,0,0).transformDirection(barrel.matrixWorld),update(angle,brightness){
  reels[0].rotation.z=angle;reels[1].rotation.z=angle*6.4/5.4+.32
  for(const reel of reels)reel.updateMatrix()
  glass.emissive.setRGB(3*brightness,1.94*brightness,.84*brightness)
  red.emissive.setRGB(.26+1.44*brightness,.017+.055*brightness,.003)
 }}
}
