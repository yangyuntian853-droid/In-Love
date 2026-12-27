// Objects in centimetres. Brass fittings, fabric, paper and timber share the room palette.
import {keepsakes} from './keepsakes.js'
import {treasures} from './treasures.js'
import {refinedModels} from './refined-models.js'
import {atlas} from './paperGlobe.js'
import {joint} from './gestures.js'
import {T,noise,pi,tau,V,mat,group,box,plane,cyl,lathe,ring,ball,tube,surface,label,texture,mesh} from './base.js'
import {walnut,oak,light,ebony,cream,paper,gold,black,clay,jade,iron,ivory,rod,fabric} from './materials.js'
const brass=mat('#cd9853',.33,.53),steel=mat('#c7c4b6',.32,.63),enamel=mat('#273b3c',.32,.16),glass=mat('#243338',.12,.34),sage=mat('#485c2c'),brown=mat('#573120'),wine=mat('#7a3428'),yellow=mat('#da9328')
const sides=[-1,1]
function disc(p,x,y,z,r,h,m){return cyl(p,x,y,z,r,h,m,'z')}
function dial(p,r){
 const c=group(p)
 disc(c,0,0,0,r,3,brass);disc(c,0,0,1.54,r*.93,.19,paper)
 ring(c,0,0,1.7,r*.94,.15,brass)
 label(c,0,0,1.7,r*1.82,r*1.82,(ctx)=>{
 ctx.translate(512,512);ctx.font='91px Georgia';ctx.textAlign='center';ctx.textBaseline='middle'
 for(let j=0;j<60;j++){let a=j*pi/30;if(j%5===0)ctx.fillText(j/5||12,383*Math.sin(a),-383*Math.cos(a))
 ctx.save();ctx.rotate(a);ctx.fillRect(-3,-499,6,j%5?19:34);ctx.restore()}
 ctx.font='46px Georgia';ctx.fillText('QUARTZ',0,219)})
 for(let i of sides){let a=group(c,0,0,i>0?1.81:1.93);a.rotation.z=i>0?1.04:-.89;box(a,0,r*.31,0,i>0?.35:.21,r*(i===1?.66:.91),.1,black)}
 const second=group(c,0,0,2.04)
 second.rotation.z=-2.35
 box(second,0,2.19,0,.11,7.29,.07,wine)
 disc(second,0,-1.48,0,.24,.075,wine)
 joint(second,'secondHand')
 disc(c,0,0,2.11,.3,.18,gold)
 disc(c,0,0,-.39,r+.18,2.5,enamel)
 ring(c,0,0,1.49,r-.08,.21,brass)
}
function fabricBear(parent){
 const p=group(parent,0,-1.29,0)
 const pile=texture(512,384,(u,v,i,j)=>199+noise(i*.8,j*.25)*98+noise(i*.08,j*.068)*43+noise(i,j)*62)
 const fur=mat('#bb8856',.99,0,{map:pile,bumpMap:pile,bumpScale:.13}),felt=fabric('#dcb487')
 ball(p,0,11,0,7.8,9.4,6.2,fur,28)
 const neck=group(p,0,17.7,0),head=group(neck,0,-17.7,0)
 ball(head,0,23,0,7.6,7.2,6.45,fur,32)
 for(let s of sides){
 ball(head,s*6,28,0,2.93,3,1.87,fur)
 ball(head,s*6,28,1.18,1.99,1.97,.85,felt)
 ball(head,s*2.98,23.7,5.95,.57,.57,.44,black)
 ball(head,s*2.85,23.88,6.34,.104,.104,.08,ivory,10)
 for(let k=-1;k<=1;k++)ball(p,s*6+k*.89,6.47-k*k*.25,12.65,.28,.39,.1,brown,10)
 tube(head,[[0,21,8],[0,20.32,8],[s*.74,20.03,7.92],[s*1.38,20.31,7.83]],.08,brown,12)
 const arm=group(p,s*6.6,16,1.3)
 ball(arm,s*1.4,-4,0,2.92,6.6,3.34,fur).rotation.z=s*.32
 joint(arm,'paw')
 ball(p,s*5,5,5,3.55,3.71,6.5,fur).rotation.y=s*.2
 ball(p,s*6,5,10.5,2.93,3.55,2.13,fur)
 ball(p,s*6,5,12.14,2.04,2.48,.68,felt)
 }
 ball(head,0,20.86,5.88,4,2.9,2.12,felt);ball(head,0,21.68,7.9,1.25,.74,.65,brown)
 const thread=mat('#8b572e')
 for(let j=0;j<18;j++){
 const seam=a=>[0,23+7.19*Math.sin(a),6.44*Math.cos(a)]
 tube(head,[0,.043,.086].map(step=>seam(step+.14*j)),.071,thread,3,5)
 }
 joint(neck,'neck')
 const scarf=fabric('#6b2d23')
 ball(p,0,16.8,5.81,1.07,1.28,.93,scarf)
 ring(p,0,17.45,0,5.1,1.16,scarf,'y')
 for(let s of sides)ball(p,s*1.82,16.9,5.2,2.47,1.25,.94,scarf).rotation.z=s*.3
}
function set(p,tv=false){
 box(p,0,12,0,36,22,14,walnut,1.35)
 box(p,0,12,7,34,20,.86,brass,.37)
 box(p,0,12,7.42,33,19,.66,enamel,.29)
 if(tv){
 box(p,-3,12,7.7,24,17,2,black,.93)
 box(p,-3,12,8.6,22,15,2,glass,.98)
 const image=surface(640,420,(c,w,h)=>{
  c.beginPath();c.roundRect(0,0,w,h,40);c.clip()
  const sky=c.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,'#22425d');sky.addColorStop(.61,'#e48963');sky.addColorStop(1,'#ffce7a')
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  c.fillStyle='#ffe5ae';c.beginPath();c.arc(493,264,69,0,tau);c.fill()
  for(const j of [0,1]){
   c.beginPath();c.moveTo(0,h)
   for(let x=0;x<=w;x+=5)c.lineTo(x,279+46*j+44*Math.sin(.009*x+j)+11*Math.sin(.026*x+2*j))
   c.lineTo(w,h);c.fillStyle=j?'#223842':'#874b45';c.fill()
  }
  c.strokeStyle='#403a39';c.lineWidth=5;c.lineCap='round'
  for(const [x,y,s] of [[153,161,1],[232,123,.76],[286,156,.49]]){
   c.beginPath();c.moveTo(x-29*s,y-10*s);c.quadraticCurveTo(x-11*s,y-12*s,x,y)
   c.quadraticCurveTo(x+11*s,y-16*s,x+29*s,y-17*s);c.stroke()
  }
  c.fillStyle='#0d131c3a'
  for(let y=0;y<h;y+=6)c.fillRect(0,y,w,2)
 })
 const screen=plane(p,-3,12,9.63,20.05,13.1,new T.MeshBasicMaterial({map:image,alphaTest:.5}))
 joint(screen,'channelImage').visible=false
 cyl(p,0,23.09,0,1.46,.62,iron)
 ball(p,0,23.28,0,1.02,.94,1.02,brass,14)
 for(let s of sides){
  rod(p,[0,23.4,0],[s*14,39,-6],.21,steel,.12)
  ball(p,s*14,39,-6,.42,.42,.42,black,12)
  for(let i=-4;i<=4;i++){
   const a=i*.54
   box(p,12.7+2.36*Math.sin(a),15+s*2.83+2.36*Math.cos(a),7.8,.11,.36,.18,cream).rotation.z=-a
  }
 }
 for(let i=0;i<13;i++)box(p,12.7,5+i*.42,7.9,4.3,.19,.24,iron)
 }else{
 const weave=texture(512,512,(u,v,i,j)=>155+52*Math.sin(u*tau*64)+33*Math.sin(v*tau*80)+50*noise(i,j))
 box(p,-6,12,7.83,19,17,.27,mat('#ba9766',.89,0,{map:weave,bumpMap:weave,bumpScale:.15}))
 for(let i=0;i<15;i++)box(p,-15+1.285*i,12,8.1,.31,17.4,.52,oak,.13)
 for(let sign of sides)box(p,-6,12+8.52*sign,8.11,19,.27,.44,brass,.11)
 box(p,10,15.3,7.9,10,9,.29,brass)
 const tuning=surface(768,640,(c,w,h)=>{
 c.fillStyle='#223133';c.fillRect(0,0,w,h)
 c.textAlign='center';c.font='bold 32px Georgia,serif'
 for(let j=0;j<3;j++){
 const y=95+j*191
 c.fillStyle=j===1?'#e39954':'#ffe4a5'
 c.fillRect(38,y,692,4)
 for(let k=0;k<=50;k++){
 let x=44+k*13.6
 c.fillRect(x,y,3,k%5?-23:-50)
 if(k%10===0)c.fillText([88+k*.4,540+k*20,6+k*.2][j],Math.max(63,Math.min(700,x)),y+45)
 }
 }
 })
 plane(p,10,15.3,8.06,9.4,8.39,mat('#fff',.28,0,{map:tuning}))
 joint(box(p,9.35,15.3,8.12,.15,8.3,.06,mat('#e54d2a',.36,0,{emissive:0x600b01})),'needle')
 label(p,10,6,8.32,8,2,(c)=>{c.font='italic 141px Georgia';c.fillStyle='#fff4c0';c.fillText('Sonora',267,153)})
 tube(p,[[-11,23,0],[-10,26,0],[-7,27,0],[7,27,0],[10,26,0],[11,23,0]],.74,brown,28)
 }
 for(let s of sides){let x=tv?12.7:10+s*2.44,y=tv?15+s*2.83:9
 disc(p,x,y,8.32,2,1.7,iron);disc(p,x,y,9.34,1.81,.56,brass)
 const dial=group(p,x,y,9.64)
 box(dial,0,.98,0,.13,1.21,.06,black)
 if(tv){
  box(dial,0,0,.16,.51,2.14,.42,ebony,.17)
  if(s===1)joint(dial,'channelKnob')
 }
 if(!tv&&s===1)joint(dial,'tuning')
 box(p,s*12,.6,0,5,1.2,9,ebony,.31)}
}
function locomotive(p){
 box(p,0,6,0,39,2,12,walnut,.62)
 cyl(p,5,12,0,5.5,22,enamel,'x')
 for(let x of [-5,0,10,16])ring(p,x,12,0,5.51,.28,brass,'x')
 box(p,-12,10,0,12,7,11,oak,.52)
 for(let s of sides)for(let x of [-17,-7])box(p,x,17,s*4.9,1.45,8,1.36,walnut,.34)
 const coupling=group(p,0,2.6,0)
 for(let x of [-13,-4,6,14]){
 const axle=group(p,x,4.1,0)
 for(let s of sides){
 disc(p,x,4.1,s*6,3.92,1.71,ebony);disc(axle,0,0,s*7,3.12,.42,oak)
 disc(p,x,4.1,s*7.41,.91,.42,brass)
 disc(coupling,x,0,s*7.7,.49,.31,brass)
 }
 joint(axle,'axle')
 }
 for(let s of sides)box(coupling,.5,0,s*7.43,27.9,.78,.36,steel)
 joint(coupling,'coupling')
 box(p,-12,21,0,15,1.46,14,enamel,.63)
 cyl(p,12,19,0,2.35,6,black,'y',1.5);cyl(p,12,22,0,2.65,.68,brass)
 cyl(p,2,18,0,2.16,4,brass)
}
function sail(p){
 const hull=lathe(p,0,0,0,[[0,2],[7,2],[13,4],[17,8],[17,8.5],[0,8.5]],walnut,64);hull.scale.z=.28
 box(p,0,1,0,20,2,6,ebony,.59)
 const stripe=lathe(p,0,0,0,[[15.09,6],[16.08,7]],brass,64);stripe.scale.z=.28
 const rail=lathe(p,0,0,0,[[17.04,7.94],[17.04,8.56],[16.4,8.56],[16.4,8.45]],enamel,64);rail.scale.z=.28
 ball(p,-1,37.58,0,.59,.59,.59,brass)
 cyl(p,-1,22,0,.33,31,oak)
 const flag=group(p,-1,37.28,0)
 const pennant=new T.Shape()
 pennant.moveTo(0,0);pennant.lineTo(6,-1.22);pennant.lineTo(0,-2.83)
 mesh(flag,new T.ExtrudeGeometry(pennant,{depth:.1,bevelEnabled:false}),wine)
 joint(flag,'pennant')
 box(p,0,1.96,0,18,.19,5.14,brass)
 for(let i=-2;i<=2;i++){
  const z=4.64*Math.sqrt(1-(i*4.48/16.65)**2)
  const port=group(p,i*4.48,7.5,z,.084*i)
  disc(port,0,0,.07,.54,.16,brass)
  disc(port,0,0,.16,.39,.07,enamel)
 }
 for(let s of sides){
 let a=s>0?14:11,h=s>0?32:37
 const boom=group(p,-1,0,0)
 const m=fabric('#f1e5c9');m.side=T.DoubleSide
 m.map=surface(256,512,(c,w,h)=>{
  c.fillStyle='#fff6e8';c.fillRect(0,0,w,h)
  c.fillStyle=s>0?'#2f6372':'#b43b2f'
  c.fillRect(0,h-98,w,36);c.fillRect(0,h-52,w,10)
  c.fillStyle='#ad815e88';c.fillRect(8,0,2,h);c.fillRect(w-10,0,2,h)
  for(let i=0;i<8;i++)c.fillRect(0,i*64,w,1)
 })
 const g=new T.PlaneGeometry(1,1,12,16),{uv,position}=g.attributes
 for(let k=0;k<position.count;k++){
 const u=uv.getX(k),v=uv.getY(k)*.9999,x0=-1+s*.49
 position.setXYZ(k,1+x0+(s*a-x0)*u*(1-v),10+(h-10)*v+.6*u*(1-v),1.48*Math.sin(pi*u)*(1-v))
 }
 g.computeVertexNormals();mesh(boom,g,m)
 rod(p,[-1,37,0],[16*s,8.5,0],.074,brown)
 rod(boom,[0,10,0],[1+s*a,10.6,0],.19,oak)
 joint(boom,'sailBoom')
 }}
function sunflowers(p){
 lathe(p,0,0,0,[[0,0],[5,0],[6,1],[7,12],[5,15],[4,19],[4.4,21],[3.4,21],[3,16],[0,15]],ivory,52)
 for(let [y,r] of [[2,6.09],[3,6.18],[17,4.5],[19,4],[20.8,4.36]])ring(p,0,y,0,r,.146,jade,'y')
 const seeds=texture(128,128,(u,v,i,j)=>168+noise(i*.45,j*.45)*160)
 const core=mat('#673b18',.93,0,{map:seeds,bumpMap:seeds,bumpScale:.13})
 for(let i=0;i<5;i++){
 let x=[-8,7,1,-4,5][i],h=[32,34,39,27,26][i],z=[1,0,-3,6,7][i]
 tube(p,[[0,17,0],[x*.17,21,z*.17],[x,h,z]],.29,sage,16)
 let q=group(p,x,h,z,x*.11);q.rotation.x=-.46
 for(let j=0;j<24;j++){let a=j*pi/12;ball(q,3.42*Math.sin(a),3.42*Math.cos(a),0,.58,2,.28,j%2?yellow:matOchre,10).rotation.z=-a}
 ball(q,0,0,0,2.49,2.46,.98,core,16)
 const a=Math.sign(x)*1.14
 ball(p,x*.17+3.1*Math.sin(a),21+3.1*Math.cos(a),z*.17,1.53,3.43,.37,sage).rotation.z=-a
 }}
const matOchre=mat('#efa925')
export const models={
 ...refinedModels,...keepsakes,...treasures,
 radio:p=>set(p),tv:p=>set(p,true),train:locomotive,bear:fabricBear,boat:sail,flower:sunflowers,
 clock(p){
 const q=group(p,0,9,0);dial(q,7)
 for(let s of sides){
  rod(q,[3*s,-5,0],[4*s,-8.7,.56],.36,brass)
  ball(q,s*4,-8.69,.56,.68,.35,.84,enamel,12)
  rod(q,[s*3.45,5.03,0],[s*4.45,7.4,0],.29,iron)
  const bell=group(q,s*4.62,7.19,0)
  bell.rotation.z=-s*.48
  lathe(bell,0,0,0,[[0,-.71],[2.87,-.71],[2.89,-.49],[2.55,-.27],[2.31,.56],[1.58,1.19],[.66,1.51],[0,1.51]],brass,36)
  ring(bell,0,-.63,0,2.86,.11,enamel,'y')
  cyl(bell,0,1.64,0,.41,.41,iron)
  joint(bell,'alarmBell')
 }
 const hammer=group(q,0,6.5,0)
 cyl(hammer,0,.92,0,.14,2.03,iron)
 cyl(hammer,0,1.94,0,.38,1.79,walnut,'x')
 joint(hammer,'striker')
 tube(q,[[-3.3,5.73,-.84],[-2.29,9.47,-.84],[2.29,9.47,-.84],[3.3,5.73,-.84]],.22,iron,24)
 },
 globe(p){
 lathe(p,0,0,0,[[0,0],[9,0],[8.8,1.3],[6,2],[2,2.4],[1,5],[0,6]],walnut,36)
 let g=group(p,0,17,0);g.rotation.z=-.4
 ring(g,0,0,0,12,.47,brass);cyl(g,0,0,0,.33,26,iron)
 ring(p,0,1.28,0,8.78,.145,brass,'y')
 for(const sign of sides)cyl(g,0,11.9*sign,0,.59,1.86,brass)
 const b=ball(g,0,0,0,11,11,11,mat('#fff',.47,0,{map:atlas()}),56);b.rotation.y=-3.04
 joint(b,'earth')
 },
 house(p){
 box(p,0,8,0,23,16,16,light,.39)
 const warm=mat('#ffcf87',.36,.12,{emissive:0x9a5119})
 const roof=new T.Shape()
 roof.moveTo(-8,15.51);roof.lineTo(0,21.62);roof.lineTo(8,15.51);roof.closePath()
 mesh(p,new T.ExtrudeGeometry(roof,{depth:23,bevelEnabled:false}),oak,-11.5,0,0).rotation.y=pi/2
 cyl(p,0,22.77,0,.69,27.05,walnut,'x')
 for(let sign of sides){
 box(p,0,19,sign*5,27,1.7,14,walnut,.5).rotation.x=sign*.61
 for(let i=-2;i<=2;i++)box(p,0,19.72-1.43*i,sign*(5.5+2.05*i),26.76,.17,.34,clay,.08).rotation.x=sign*.61
 box(p,sign*7,9,8.2,4.69,5.44,.59,walnut,.15)
 box(p,sign*7,9,8.53,4,4.76,.12,warm)
 box(p,sign*7,9,8.7,.38,4.83,.23,paper)
 box(p,sign*7,9,8.68,4,.4,.25,paper)
 box(p,sign*7,6.42,8.61,5,.44,1.48,walnut,.17)
 box(p,sign*7,11.85,8.61,5.17,.51,1.34,walnut,.16)
 box(p,sign*2.79,5.07,8.22,.55,10.14,.86,oak,.11)
 }
 box(p,-7,26,2,3.66,.9,3.66,walnut,.2)
 box(p,-7,22,2,3,8,3,clay)
 box(p,0,10.26,8.31,6.58,.62,1.13,walnut,.16)
 box(p,0,5,8.03,5,10,.09,warm)
 // A letter waits just inside the cottage, behind the moving wooden door.
 box(p,0,4.73,8.13,3.36,2.22,.11,paper)
 for(let s of sides)rod(p,[1.62*s,5.8,8.21],[0,4.55,8.21],.047,brown)
 disc(p,0,4.54,8.25,.32,.08,wine)
 const door=group(p,-2.5,0,8.69)
 box(door,2.5,5,0,4.98,9.92,.7,enamel,.2)
 for(let y of [2.45,7.32])box(door,2.5,y,.34,3.93,3.71,.26,walnut,.1)
 box(door,2.5,5.08,.42,2.23,.45,.23,brass,.1)
 ball(door,4.2,4.42,.57,.36,.36,.36,brass,14)
 joint(door,'cottageDoor')
 },
 mail(p){
 for(let i=0;i<3;i++)box(p,0,i*.28,0,22,.27,14,paper,.1).rotation.y=i*.062
 const top=group(p,0,.84,0,.186)
 box(top,0,0,0,22,.27,14,paper,.1)
 label(top,0,.15,0,22,14,(c,w,h)=>{
  c.strokeStyle='#995733';c.lineWidth=5
  c.beginPath();c.moveTo(0,0);c.lineTo(w/2,h*.54);c.lineTo(w,0);c.stroke()
  c.beginPath();c.moveTo(0,h);c.lineTo(w*.41,h*.45);c.moveTo(w,h);c.lineTo(w*.59,h*.45);c.stroke()
 },-pi/2)
 cyl(top,0,.43,0,1.6,.6,wine)
 label(top,0,.75,0,2.2,2.2,c=>{
  c.fillStyle='#ffdb9b';c.textAlign='center';c.font='820px serif';c.fillText('♥',512,791)
 },-pi/2)
 joint(top,'envelope')
 },
 orange(p){
 lathe(p,0,0,0,[[0,0],[7,0],[15,3],[15,3.6],[7,.8],[0,.8]],ivory,46)
 for(let i=0;i<5;i++){
 let x=7*Math.sin(i*tau/5),z=7*Math.cos(i*tau/5)
 ball(p,x,5.4,z,4.1,3.84,4.1,matOchre,24);cyl(p,x,9.21,z,.5,.62,sage)}
 // Hinged strips of rind around eight individual segments of fruit.
 const fruit=group(p,0,9,0),rind=mat('#e79725',.8,0,{side:T.DoubleSide})
 const flesh=mat('#ffbf54',.53),pith=mat('#fff0b6')
 for(let i=0;i<8;i++){
 const sector=group(fruit,0,0,0,i*pi/4)
 const strip=group(sector,0,-3.84,0)
 mesh(strip,new T.SphereGeometry(4.1,7,16,pi*.375,pi/4),rind,0,3.84,0).scale.y=3.84/4.1
 if(i===0)cyl(strip,0,7.65,0,.5,.62,sage)
 joint(strip,'peel')
 ball(sector,0,0,1.55,1.02,3.45,2.02,flesh,16)
 ball(sector,0,.62,1.44,.16,2.91,1.94,pith,12)
 }
 joint(fruit,'orange')
 }
}
