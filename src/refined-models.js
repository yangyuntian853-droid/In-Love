// Six familiar objects, drawn at desk scale. Use small maps for printing
// and relief. Only the parts that can move are kept out of static batches.
import {T,pi,tau,mat,group,box,plane,cyl,lathe,ball,tube,surface,texture,noise,mesh} from './base.js'
import {walnut,cream,paper,gold,black,clay,jade,iron,ivory,rod,fabric,leather} from './materials.js'
import {joint} from './gestures.js'

const sides=[-1,1]
const dark=mat('#342221'),wine=mat('#9f342a',.51),green=mat('#526b36')
function trim(p,y,r,t,material,segments=40){
 const o=mesh(p,new T.TorusGeometry(r,t,5,segments),material,0,y,0)
 o.rotation.x=-pi/2
 return o
}
function print(p,x,y,z,w,h,draw,tilt=0){
 const n=384
 const map=surface(n,Math.round(n*h/w),draw)
 return plane(p,x,y,z,w,h,mat('#fff',.65,0,{map,transparent:true,depthWrite:false}),tilt)
}
function bag(p){
 const canvas=fabric('#6c734d'),piping=fabric('#535835'),hide=leather('#884c2c'),edge=leather('#58301f')
 box(p,0,19,0,29,38,15,canvas,5.6)
 box(p,0,4,0,29.3,7.8,15.3,hide,3.56)
 tube(p,[[-5,36,-1],[-4.8,40,-1],[0,41.4,-1],[4.8,40,-1],[5,36,-1]],1.12,hide,19,8)
 for(const s of sides){
  tube(p,[[s*7,35,-5],[s*10,28,-11],[s*12,15,-11],[s*11,5,-5]],1.65,piping,24,8)
  box(p,s*14,12,-.35,5.7,15,10,canvas,2.4)
  box(p,s*14,18,-.35,6.1,2.4,10.4,hide,1.1)
 }
 box(p,0,12,8,24,16.7,7.5,canvas,2.98)
 tube(p,[[-11.6,9.5,9],[-11.36,16.6,9],[-8.5,19.66,9],[0,19.91,9],[8.5,19.66,9],[11.36,16.6,9],[11.6,9.5,9]],.29,edge,32,6)
 const slider=group(p,9.65,18.35,9.75)
 box(slider,0,0,0,1.28,1.63,1.3,gold,.42)
 const pull=box(slider,.49,-1.25,.94,1.05,3.3,.5,hide,.23)
 pull.rotation.z=.34
 joint(pull,'leatherPull')
 joint(slider,'zipper')
 // A little folded note, hidden between the two straps until unzipped.
 const note=group(p,.66,16.25,10.3)
 box(note,0,0,0,7.85,6.2,.14,paper,.06)
 print(note,0,0,.09,7.74,6.1,(c,w,h)=>{
  c.strokeStyle='#b98552';c.lineWidth=4;c.strokeRect(8,8,w-16,h-16)
  c.beginPath();c.moveTo(8,8);c.lineTo(w/2,h*.58);c.lineTo(w-8,8);c.stroke()
  c.fillStyle='#ad372e';c.font='138px serif';c.textAlign='center';c.fillText('♥',w/2,h*.69)
 })
 joint(note,'pocketNote')
 note.visible=false
 box(p,0,29.3,7.1,27.75,14.8,3.9,hide,1.83)
 // Rounded flap, piping, and two buckles with leather showing through.
 tube(p,[[-13.45,31,8],[-12.9,24.2,8],[-10,22.7,8],[0,22.56,8],[10,22.7,8],[12.9,24.2,8],[13.45,31,8]],.29,edge,28,6)
 for(const s of sides){
  const x=s*8
  box(p,x,29.4,9.15,2.84,13.98,.83,edge,.37)
  box(p,x,18.35,10.67,2.8,10.76,.79,hide,.32).rotation.x=-.3
  box(p,x,10.97,11.85,2.81,7.6,.58,hide,.27)
  for(const j of sides){
   box(p,x+1.69*j,21.95,10.21,.42,4.2,.46,gold,.19)
   box(p,x,21.95+j*1.93,10.21,3.72,.42,.46,gold,.19)
  }
  box(p,x,22.88,10.5,.26,2.1,.31,gold,.1)
  for(const yy of [8.9,10.36,11.82])cyl(p,x,yy,12.18,.21,.18,dark,'z',.21,10)
  cyl(p,x,32,9.62,.46,.27,gold,'z',.46,16)
 }
 // Embroidered patch and edge stitches share a single decal.
 print(p,0,11.78,11.78,20,10,(c,w,h)=>{
  c.translate(w/2,h/2)
  c.strokeStyle='#f8d6a5';c.lineWidth=2;c.setLineDash([6,6])
  c.strokeRect(-187,-91,374,182);c.setLineDash([])
  c.fillStyle='#e5c797';c.beginPath();c.arc(0,0,59,0,tau);c.fill()
  c.fillStyle='#21514b';c.beginPath();c.arc(0,0,52,0,tau);c.fill()
  c.fillStyle='#eba151';c.beginPath();c.arc(15,-22,14,0,tau);c.fill()
  c.fillStyle='#ffe6bb';c.beginPath();c.moveTo(-44,21);c.lineTo(-15,-24);c.lineTo(9,8);c.lineTo(20,-3);c.lineTo(43,21);c.closePath();c.fill()
 })
 print(p,0,28.7,9.08,22,10,(c,w,h)=>{
  c.strokeStyle='#f7c489';c.lineWidth=2;c.setLineDash([6,6]);c.strokeRect(4,5,w-8,h-10)
  c.textAlign='center';c.fillStyle='#e9b67b';c.font='italic 42px Georgia';c.fillText('Voyage',w/2,h*.6)
 })
}

function phone(p){
 const teal=mat('#174d49',.23,.11),bakelite=mat('#182325',.22,.08)
 const base=lathe(p,0,0,0,[[0,0],[13,0],[14,.54],[14.3,1.2],[14.3,2.1],[13.8,2.9],[12,4.2],[0,4.2]],teal,48)
 base.scale.z=.86
 trim(p,1,14.25,.18,gold).scale.y=.86
 const upright=lathe(p,0,2,-4.9,[[8,0],[6.6,5],[5.4,10],[5.6,11.6],[5.4,12.4],[0,12.4]],teal,36)
 upright.scale.z=.84
 box(p,0,14,-4.9,15,2.1,5.8,teal,1)
 for(const s of sides)for(const t of sides)box(p,s*6.5,15.45,-4.9+t*1.76,1.43,3.5,1.91,teal,.65)
 tube(p,[[-11.2,16.7,-4.9],[-9.5,17.5,-4.9],[-6,17.99,-4.9],[0,18.1,-4.9],[6,17.99,-4.9],[9.5,17.5,-4.9],[11.2,16.7,-4.9]],1.78,bakelite,28,12)
 for(const s of sides){
  const bell=group(p,s*11,16.63,-4.9)
  bell.rotation.z=-s*.26
  lathe(bell,0,0,0,[[0,-4.4],[3.3,-4.4],[3.65,-4],[3.6,-3.1],[2.43,-1.86],[2.17,.86],[1.69,1.67],[0,1.8]],bakelite,32)
  trim(bell,-3.31,3.62,.12,gold,30)
 }
 // A hanging spiral flex runs from the receiver to the side of the unit.
 const cord=[[-13,16,-4.9],[-15.1,15.2,-5.3]]
 for(let j=0;j<=105;j++){
  const t=j/105,a=15*tau*t
  cord.push([-15.63+.71*Math.cos(a)-.9*Math.sin(pi*t),14.6-t*11,-5.3+.71*Math.sin(a)])
 }
 cord.push([-15,2.7,-5],[-13,2,-3])
 tube(p,cord,.237,bakelite,215,5)
 const q=group(p,0,8.25,4.1)
 q.rotation.x=-.95
 cyl(q,0,0,-1.56,8.66,3.32,teal,'z',9,48)
 cyl(q,0,0,.18,8.06,.42,gold,'z',8.25,48)
 const numbers=surface(512,512,(c,w,h)=>{
  c.fillStyle='#fce8c1';c.fillRect(0,0,w,h)
  c.translate(256,256);c.fillStyle='#271c14';c.font='bold 46px Georgia';c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<10;i++){
   const a=.22+.494*i
   c.fillText((i+1)%10,182*Math.cos(a),-182*Math.sin(a))
  }
  c.strokeStyle='#976c3d';c.lineWidth=6
  c.beginPath();c.arc(0,0,95,0,tau);c.stroke()
  c.font='italic 45px Georgia';c.fillStyle='#843623';c.fillText('Home',0,0)
 })
 mesh(q,new T.CircleGeometry(7.7,64),mat('#fff',.58,0,{map:numbers}),0,0,.41)
 // A real perforated wheel turns over a stationary numbered dial.
 const plate=new T.Shape()
 plate.absarc(0,0,7.32,0,tau,false)
 for(let i=-1;i<10;i++){
  const hole=new T.Path(),a=.22+.494*i
  if(i<0)hole.absarc(0,0,3.25,0,tau,true)
  else hole.absarc(5.48*Math.cos(a),5.48*Math.sin(a),1.12,0,tau,true)
  plate.holes.push(hole)
 }
 const wheel=mesh(q,new T.ExtrudeGeometry(plate,{depth:.31,steps:1,bevelSegments:1,bevelSize:.076,bevelThickness:.085,curveSegments:10}),gold,0,0,.56)
 joint(wheel,'rotary')
 mesh(q,new T.TorusGeometry(3.17,.175,6,40),teal,0,0,.7)
 box(q,4.16,-4.86,1.35,.76,4.24,.5,iron,.22).rotation.z=.7
 box(q,5.42,-6.44,.68,1.35,1.35,1.55,iron,.32)
}

function book(p){
 const grain=texture(48,128,(u,v,i,j)=>220+noise(i*.03,j)*52+noise(i,j*.16)*27)
 const pages=mat('#f3dbac',.84,0,{map:grain,bumpMap:grain,bumpScale:.08})
 const shades=['#304c54','#a98045','#883d35']
 let top
 for(let i=0;i<3;i++){
  const q=top=group(p,0,3.53*i,0,[.08,-.12,.023][i]),cover=fabric(shades[i])
  box(q,0,1.77,0,24,2.94,15.98,pages,.135)
  for(const y of [.15,3.38])box(q,0,y,0,25,.3,17,cover,.125)
  box(q,0,1.77,8.09,25,3.53,1.27,cover,.58)
  for(const s of sides)for(const x of [9.64,10,11.6])box(q,s*x,1.77,8.75,.12,2.86,.1,gold)
  print(q,0,1.77,8.77,18,2.76,(c,w,h)=>{
   c.fillStyle='#ffe5aa';c.textAlign='center';c.font='600 35px "Songti SC",serif'
   c.fillText(['山　与　海','四　季','昨 日 来 信'][i],w*.5,h*.72)
   for(const sign of sides)c.fillText('✧',w*.5+sign*143,h*.72)
  })
 }
 print(top,0,3.55,0,22,14,(c,w,h)=>{
  c.strokeStyle=c.fillStyle='#eac987';c.lineWidth=3
  c.strokeRect(4,4,w-8,h-8);c.lineWidth=1;c.strokeRect(10,10,w-20,h-20)
  c.textAlign='center';c.font='600 43px "Songti SC",serif';c.fillText('昨日来信',w/2,h*.5)
  c.font='32px serif';c.fillText('♥',w/2,h*.76)
 },-pi/2)
 const tab=group(top,0,1.8,1.9)
 box(tab,9.42,0,0,10.15,.17,2.17,wine,.07)
 for(const s of sides)box(tab,9.42,.099,s*.88,10.1,.035,.106,gold)
 cyl(tab,14.51,.04,0,.84,.39,gold,'y',.84,20)
 joint(tab,'bookmark')
}

// Angular ridges with tiny ochre spines along each rib.
function cactus(p){
 const sand=mat('#865735')
 lathe(p,0,0,0,[[0,0],[5.27,0],[5.27,.65],[6.95,8.55],[7.49,8.55],[7.56,10.7],[7.2,11],[6.52,11],[6.43,9.3],[0,9.3]],clay,40)
 trim(p,9.16,7.51,.14,ivory)
 trim(p,9.83,7.54,.18,jade)
 trim(p,10.47,7.54,.14,ivory)
 cyl(p,0,10.08,0,6.48,.34,sand,'y',6.48,36)
 for(let i=0;i<22;i++){
  const a=2.4*i,r=5.68+.38*Math.sin(i)
  ball(p,r*Math.sin(a),10.29,r*Math.cos(a),.3+.11*Math.cos(i),.18,.22,i%3?cream:walnut,8)
 }
 const rib=mat('#4d794a',.78),tip=mat('#e6b36d')
 function plant(x,y,z,s){
  const q=group(p,x,y,z)
  q.scale.setScalar(s)
  const g=new T.SphereGeometry(1,52,18),v=g.attributes.position
  for(let i=0;i<v.count;i++){
   const a=Math.atan2(v.getX(i),v.getZ(i)),r=4.52+.42*Math.cos(13*a)
   v.setXYZ(i,v.getX(i)*r,v.getY(i)*6.52,v.getZ(i)*r)
  }
  g.computeVertexNormals();mesh(q,g,rib)
  for(let i=0;i<13;i++)for(let j=-2;j<4;j++){
   const a=tau*i/13,b=.314*j+.13
   const x=Math.cos(b)*Math.sin(a),y=Math.sin(b),z=Math.cos(b)*Math.cos(a)
   rod(q,[4.84*x,6.46*y,4.84*z],[5.42*x,7*y+.18,5.42*z],.137,tip,.014,5)
  }
  return q
 }
 const main=plant(-.94,14.57,-.17,1)
 plant(3.96,12.42,1.75,.48)
 const petal=mat('#db5742')
 const flower=group(main,.75,6.36,.75)
 flower.rotation.x=.38
 for(let i=0;i<10;i++){
  const a=i*pi/5,leaf=group(flower,.63*Math.sin(a),.6,.63*Math.cos(a),a)
  ball(leaf,0,0,0,.48,1.31,.26,i%2?petal:wine,9).rotation.x=i%2?.89:.51
 }
 ball(flower,0,1.03,0,.54,.55,.54,tip,10)
}

// Folded paper stars have a raised centre on both faces.
function star(parent,x,y,z,angle,size,m){
 const positions=[],uv=[]
 const v=i=>{
  const t=i*pi/5,r=i%2?.53:1
  return [r*Math.sin(t),r*Math.cos(t),0]
 }
 for(let i=0;i<10;i++)for(const sign of sides){
  positions.push(0,0,.37*sign,...v(i+sign),...v(i))
  uv.push(.5,.5,0,0,1,0)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 const o=mesh(parent,g,m,x,y,z)
 o.rotation.set(.28*Math.cos(angle*3),angle,angle*.36,'YXZ')
 o.scale.setScalar(size)
 return o
}
function jar(p){
 const glass=mat('#bddad3',.13,.1,{transparent:true,opacity:.23,depthWrite:false})
 const outer=lathe(p,0,0,0,[[0,.14],[6.26,.14],[6.82,.56],[7,1.18],[7,14.95],[6.83,15.5],[5.73,16.6],[5.7,17.72],[5.95,17.85],[5.97,18.45],[5.62,18.67],[5.13,18.68]],glass,44)
 outer.castShadow=false
 const rim=mat('#7d9589',.24,.21)
 trim(p,.23,6.47,.23,rim)
 trim(p,17.95,5.85,.27,rim)
 lathe(p,0,0,0,[[0,17.73],[5.21,17.73],[5.22,18.5],[6.23,18.77],[6.23,20.46],[5.96,20.74],[0,20.74]],walnut,36)
 trim(p,19.43,6.23,.1,gold)
 for(const y of [16.81,17.22,17.63])trim(p,y,5.9,.229,cream)
 const hues=['#e6aa48','#e7866b','#f1cf7c','#66948e','#fff0c3'].map(c=>mat(c,.65))
 for(let i=0;i<37;i++){
  const a=i*2.4,r=4.9-.29*Math.sin(i*3),y=2.24+i*.328
  const o=star(p,r*Math.sin(a),y,r*Math.cos(a),a,1.36+(i%3)*.105,hues[i%5])
  if(i>=33)joint(o,'looseStar')
 }
 for(let i=0;i<15;i++)star(p,1.92*Math.sin(i*2.4),1.8+i*.86,1.92*Math.cos(i*2.4),i*2.4,1.54,hues[(i+2)%5])
 const tag=group(p,-1.56,16.98,6.1,-.18)
 tube(tag,[[0,.37,-.45],[.41,-1.46,.74],[.45,-2.76,1.07]],.11,cream,9,5)
 const card=group(tag,.54,-4.47,1.08)
 card.rotation.z=-.18
 box(card,0,0,0,4.23,4.64,.17,paper,.06)
 cyl(card,0,1.65,.09,.33,.11,gold,'z',.33,12)
 print(card,0,-.12,.1,3.88,4.16,(c,w,h)=>{
  c.lineWidth=5;c.strokeStyle='#a47e55';c.strokeRect(5,5,w-10,h-10)
  c.fillStyle='#a83c2d';c.font='217px serif';c.textAlign='center';c.fillText('♥',w*.5,h*.75)
 })
}

function cake(p){
 lathe(p,0,0,0,[[0,0],[10,0],[10,.32],[14.8,.83],[15.28,1.3],[15.23,1.54],[14.92,1.6],[12.54,.91],[0,.91]],ivory,52)
 trim(p,1.56,15,.13,gold,52)
 const crumbs=texture(256,64,(u,v,i,j)=>215+noise(i*.9,j*.9)*72+noise(i*.15,j*.41)*64)
 const sponge=mat('#e8ae6d',.86,0,{map:crumbs,bumpMap:crumbs,bumpScale:.22})
 const frosting=mat('#fff1db',.71),jam=mat('#cc4333',.34)
 for(const h of [2.25,5.49,8.73]){
  cyl(p,0,h,0,11.81,2.56,sponge,'y',11.83,56)
  if(h<8){
   cyl(p,0,h+1.41,0,11.92,.33,jam,'y',11.82,56)
   cyl(p,0,h+1.77,0,12,.56,frosting,'y',12,56)
  }
 }
 // A scalloped frosting edge over the top layer.
 const icing=lathe(p,0,0,0,[[11.71,9.6],[12.04,9.49],[12.18,9.77],[12.18,10.17],[12.07,10.48],[11.78,10.68],[0,10.68]],frosting,96)
 const v=icing.geometry.attributes.position
 for(let i=0;i<v.count;i++){
  const a=Math.atan2(v.getX(i),v.getZ(i)),y=v.getY(i)
  if(y<10)v.setY(i,y-(.43+.37*Math.sin(12*a))*(1+.37*Math.cos(7*a)))
 }
 icing.geometry.computeVertexNormals()
 const seeds=surface(128,128,(c,w,h)=>{
  c.fillStyle='#c62220';c.fillRect(0,0,w,h)
  for(let i=0;i<6;i++)for(let j=0;j<10;j++){
   const x=(j+.25+.5*(i%2))*w/10,y=(i+.5)*h/6
   c.fillStyle='#94221e';c.beginPath();c.ellipse(x,y,2.1,3.7,0,0,tau);c.fill()
   c.fillStyle='#ffd581';c.beginPath();c.ellipse(x,y-.6,1.16,2.43,0,0,tau);c.fill()
  }
 })
 const berry=mat('#fff',.36,0,{map:seeds,bumpMap:seeds,bumpScale:.047})
 for(let j=0;j<8;j++){
  const t=j*pi/4,q=group(p,8.94*Math.sin(t),10.57,8.94*Math.cos(t),t)
  q.rotation.x=-.19
  lathe(q,0,0,0,[[0,0],[.83,.15],[1.39,1.06],[1.84,2.37],[1.89,3.13],[1.6,3.78],[.91,4.09],[0,4.2]],berry,16)
  for(let i=0;i<5;i++){
   const a=i*tau/5
   ball(q,.73*Math.sin(a),4.03,.73*Math.cos(a),.37,.15,.9,green,8).rotation.set(.22,a,0,'YXZ')
  }
  const a=t+pi/8
  const swirl=lathe(p,9.53*Math.sin(a),10.63,9.53*Math.cos(a),[[0,0],[1.32,0],[1.61,.75],[1.27,1.54],[.65,2.1],[.25,2.51],[0,2.83]],frosting,24)
  const pos=swirl.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
   const y=pos.getY(i),angle=Math.atan2(pos.getX(i),pos.getZ(i))+.53*y
   const r=Math.hypot(pos.getX(i),pos.getZ(i))*(1+.19*Math.cos(Math.floor(i/7)*pi/2))
   pos.setXYZ(i,r*Math.sin(angle)+.06*y*y,y,r*Math.cos(angle))
  }
  swirl.geometry.computeVertexNormals()
 }
 cyl(p,0,13.52,0,.51,5.86,cream,'y',.51,18)
 const wrap=Array.from({length:65},(_,i)=>[.5*Math.sin(i*pi/8),10.82+5.43*i/64,.5*Math.cos(i*pi/8)])
 tube(p,wrap,.116,wine,92,5)
 cyl(p,0,16.74,0,.084,.68,black,'y',.084,8)
 const flame=group(p,0,16.98,0)
 const fire=mat('#ffd26c',1,0,{emissive:0xff801d,emissiveIntensity:2.46})
 const tip=lathe(flame,0,0,0,[[0,0],[.45,.16],[.62,.76],[.41,1.37],[.12,2],[0,2.63]],fire,14)
 tip.castShadow=false
 joint(flame,'flame')
}

export const refinedModels={bag,phone,book,cactus,jar,cake}

