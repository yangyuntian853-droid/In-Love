// Travel keepsakes, in centimetres. +Z faces the viewer. Textures are drawn
// once, at model construction; the room shares the batched meshes thereafter.
import {T,pi,tau,mat,group,box,cyl,lathe,ring,ball,tube,surface,mesh,plane} from './base.js'
import {walnut,oak,ebony,cream,ivory,black,gold,iron,leather,rod} from './materials.js'
import {joint} from './gestures.js'
import {batch} from './render.js'

const sides=[-1,1]
const garnet=mat('#a23727',.42,.12),navy=mat('#213448',.36,.24)
const honey=mat('#ed9f32',.35,.12),silver=mat('#c7c3ae',.32,.64)
const pine=mat('#24453b',.79),ink=mat('#181c21',.45,.26)
// Batch each rigid assembly in its own coordinates before the room's static
// pass, so turning one wheel doesn't require rendering each tooth separately.
function attach(p,assembly,name,x=0,y=0,z=0){
 batch(assembly)
 assembly.position.set(x,y,z)
 assembly.updateMatrix()
 p.add(assembly)
 joint(assembly,name)
}
function dial(p,x,y,z,r,h,m,n=32){return cyl(p,x,y,z,r,h,m,'z',r,n)}
function print(p,x,y,z,w,h,paint,tilt=0){
 const map=surface(512,Math.round(512*h/w),paint)
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 const sign=plane(p,x,y,z,w,h,mat('#ffffff',.6,.02,{map,alphaTest:.24}))
 sign.rotation.z=tilt
 return sign
}
function roundStamp(c,w,h){
 c.fillStyle='#f2d8a3';c.beginPath();c.arc(w/2,h/2,w*.49,0,tau);c.fill()
 c.beginPath();c.arc(w/2,h/2,w*.455,0,tau);c.clip()
 c.fillStyle='#327272';c.fillRect(0,0,w,h)
 c.fillStyle='#efa650';c.beginPath();c.arc(325,179,70,0,tau);c.fill()
 c.fillStyle='#f8e5b8';c.beginPath()
 for(const [x,y] of [[9,289],[164,103],[246,211],[287,168],[523,351],[0,394]])c.lineTo(x,y)
 c.fill()
 c.fillStyle='#35444a';c.beginPath()
 for(const [x,y] of [[0,320],[120,183],[146,211],[169,176],[241,274],[299,220],[492,341],[512,512],[0,512]])c.lineTo(x,y)
 c.fill()
 c.fillStyle='#ffeac3';c.font='bold 58px Georgia';c.textAlign='center';c.fillText('ALPINE',256,373)
 c.fillRect(172,400,168,4)
}
function ticket(c,w,h){
 c.fillStyle='#f4deaa';c.fillRect(0,0,w,h)
 c.strokeStyle='#a4492d';c.lineWidth=7;c.strokeRect(12,12,w-24,h-24)
 c.fillStyle='#a4492d';c.fillRect(26,24,w-52,62)
 c.fillStyle='#fae8bf';c.textAlign='center';c.font='bold 42px Georgia';c.fillText('BAGGAGE',w/2,69)
 c.fillStyle='#403f36';c.font='bold 100px Georgia';c.fillText('No. 0520',w/2,h-48)
}
function suitcase(p){
 const hide=leather('#a85932'),strap=leather('#532f26')
 box(p,0,15.6,0,41.8,29.8,13.4,strap,2.4)
 for(const side of sides){
  box(p,0,15.6,side*3.72,42,30,6.9,hide,2.36)
  for(const i of sides){
   const x=12.55*i
   box(p,x,15.6,side*7.14,3.3,26.1,.43,strap,.2)
   box(p,x,15.6+side*14.97,0,3.3,.45,10,strap,.2)
   // Rolled strap ends follow the quarter-circle of the leather shell.
   for(const j of sides){
    const corner=mesh(p,new T.CylinderGeometry(2.61,2.61,3.28,12,1,true,0,pi/2),strap)
    corner.position.set(x,15.6+12.6*j,4.79*side)
    corner.rotation.set((side===j?(j<0?pi:0):side*pi/2),0,pi/2)
    for(const edge of sides)ball(p,x+edge*1.08,15.6+j*11.72,side*7.37,.16,.16,.08,gold,8)
    box(p,18.22*i,15.6+12.32*j,side*6.94,4.15,4.1,.68,strap,.33)
    box(p,18.32*i,15.6+12.42*j,side*7.3,3.1,2.98,.24,gold,.11)
    for(const a of sides)dial(p,18.32*i+.95*a,15.6+12.42*j,side*7.45,.145,.09,iron,10)
   }
  }
 }
 for(const side of sides){
  const x=side*12.55
  box(p,x,22.5,7.41,3.8,4.4,.45,gold,.2)
  box(p,x,22.7,7.72,2.6,2.85,.38,iron,.14)
  box(p,x,22.34,7.99,1.86,2.21,.27,gold,.12)
  dial(p,x,22.4,8.15,.28,.09,ink,12)
  box(p,x,30.87,0,3.48,.57,4.2,gold,.24)
  box(p,x,31.24,.31,2.41,.25,2.77,iron,.12)
  for(const j of sides)cyl(p,side*15,.36,j*3.73,1.14,.74,iron)
  box(p,side*6,30.92,0,2.84,.77,3.3,gold,.32)
  cyl(p,side*6,31.64,0,.69,3.25,gold,'x')
 }
 const handle=group(p,0,31.64,0)
 tube(handle,[[-6,0,0],[-6,2.9,0],[-4.7,4.2,0],[0,4.36,0],[4.7,4.2,0],[6,2.9,0],[6,0,0]],.81,strap,35)
 for(const i of sides)cyl(handle,6*i,1,0,.87,1.5,gold)
 handle.rotation.x=.9
 joint(handle,'caseHandle')
 print(p,-4.43,20.5,7.19,9.8,9.8,roundStamp,.17)
 print(p,4.05,11.68,7.19,10.18,5.1,ticket,-.18)
}
function binoculars(p){
 const green=leather('#395446'),grip=leather('#493029')
 const lens=mat('#144553',.09,.47,{envMapIntensity:1.14})
 const glint=mat('#9bb9b0',.14,.43)
 for(const side of sides){
  const x=side*4.32,b=side*3.28
  box(p,x,3.66,-.7,7.08,6.58,7.92,green,2.22)
  box(p,x,3.66,-3.05,7.15,6.66,1.07,iron,.5)
  dial(p,x,3.66,3.81,3.14,4.73,black)
  dial(p,x,3.66,4.32,3.29,2.62,green)
  for(const z of [3.11,5.58])dial(p,x,3.66,z,3.34,.17,gold)
  dial(p,x,3.66,6.11,3.65,1.02,ink)
  dial(p,x,3.66,6.64,3.3,.18,gold)
  dial(p,x,3.66,6.76,3.14,.22,black)
  ball(p,x,3.66,6.83,2.87,2.87,.39,lens,32)
  const arc=mesh(p,new T.TorusGeometry(2.42,.065,6,26,.99),glint,x,3.66,7.046)
  arc.rotation.z=1.25
  ball(p,x-.64,4.95,7.17,.28,.12,.04,glint,10).rotation.z=.4
  const scope=new T.Group()
  dial(scope,b,4.04,-5.62,1.89,3.67,iron)
  for(const z of [-5.92,-6.37,-6.82])dial(scope,b,4.04,z,1.97,.13,gold)
  dial(scope,b,4.04,-7.53,2.04,1.23,black)
  dial(scope,b,4.04,-8.16,1.54,.23,lens)
  attach(p,scope,'eyeTube')
  box(p,side*4.35,.36,-2.24,3.92,.72,1.24,black,.31)
  ring(p,side*7.85,3.88,-1.38,.67,.13,gold,'x')
  box(p,side*7.75,3.88,-1.38,.53,1,1.26,iron,.13)
 }
 const strap=tube(p,[[-8,3.99,-1.36],[-8.6,.79,-.42],[-8.61,.23,.41],[-8.47,.23,5.96],[-4,.23,8.81],[2,.23,8.04],[8,.23,8.36],[9,.23,1.13],[8.83,.64,-.79],[8,4,-1.38]],.22,grip,72)
 const pos=strap.geometry.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,Math.max(0,pos.getY(i)))
 box(p,0,3.78,-2.73,6.12,1.62,2.42,black,.54)
 dial(p,0,3.78,-.33,1.04,8.39,iron)
 dial(p,0,3.78,3.91,.91,.26,gold)
 dial(p,0,3.78,4.12,.62,.23,black)
 box(p,0,4.73,-1.36,1.75,2.86,2.05,iron,.49)
 const wheel=new T.Group()
 dial(wheel,0,0,0,1.84,2.46,iron)
 for(let i=0;i<18;i++){
  const a=tau*i/18
  dial(wheel,1.83*Math.sin(a),1.83*Math.cos(a),0,.127,2.27,i===0?gold:black,6)
 }
 for(const i of sides)dial(wheel,0,0,i*1.27,1.84,.12,gold)
 attach(p,wheel,'focusWheel',0,5.68,-.59)
 print(p,-4.35,6.97,-.49,3.91,1.23,(c,w,h)=>{
  c.fillStyle='#ecc682';c.font='bold 136px Georgia';c.textAlign='center';c.fillText('8 × 40',w/2,h*.82)
 }).rotation.x=-pi/2
}
function cassette(p){
 // An upright portable deck, with two live reel hubs beneath the clear door.
 const tangerine=mat('#cf5126',.32,.14),metal=mat('#d6d1b6',.4,.45)
 box(p,0,6.35,0,10.47,12.7,4.01,navy,.66)
 box(p,0,6.37,1.81,10.34,12.52,.68,tangerine,.32)
 box(p,0,6.78,2.2,9.92,10.41,.33,metal,.16)
 box(p,0,7.16,2.36,9.43,6.73,.24,ink,.12)
 box(p,0,7.16,2.5,9.11,6.4,.16,cream,.07)
 print(p,0,9.27,2.60,8.61,1.79,(c,w,h)=>{
  c.fillStyle='#214453';c.fillRect(0,0,w,h*.66)
  c.fillStyle='#ffefcc';c.font='italic 48px Georgia';c.fillText('For You',15,50)
  c.font='bold 38px Georgia';c.fillText('C 60',383,48)
  ;['#d55325','#efa029','#216c77'].forEach((color,i)=>{c.fillStyle=color;c.fillRect(0,h*.66+i*12,w,12)})
 })
 box(p,0,6.86,2.64,8.76,2.95,.22,black,.09)
 for(const i of sides){
  const x=i*2.68
  dial(p,x,6.86,2.77,i<0?1.4:1.16,.08,ebony)
  const reel=new T.Group()
  dial(reel,0,0,0,.96,.15,cream)
  dial(reel,0,0,.095,.6,.08,ink)
  for(let k=0;k<6;k++){
   const a=k*pi/3
   box(reel,.5*Math.cos(a),.5*Math.sin(a),.15,.32,.17,.075,cream).rotation.z=a
  }
  attach(p,reel,'spool',x,6.86,2.88)
  dial(p,i*3.98,4.44,2.64,.15,.1,iron,12)
 }
 box(p,0,6.86,2.831,2.06,.8,.14,navy,.06)
 for(let i=-3;i<=3;i++)box(p,.266*i,6.86,2.91,.05,i%3?.29:.56,.025,cream)
 for(let i=0;i<11;i++)box(p,-4.1+i*.4,2.6,2.41,.16,1.19,.11,black,.05).rotation.z=-.38
 print(p,2.77,2.56,2.41,3.48,1.03,(c,w,h)=>{
  c.fillStyle='#192d3a';c.font='bold 113px Georgia';c.fillText('STEREO',0,h*.82,w)
 })
 box(p,0,12.65,0,9.49,.28,2.97,black,.12)
 for(let i=0;i<4;i++){
  const x=-3.71+i*1.57
  const b=box(p,x,13.09,0,1.28,.94,1.92,i===1?tangerine:silver,.12)
  if(i===1)joint(b,'playKey')
 }
 cyl(p,3.49,12.78,0,.76,.33,gold)
 cyl(p,3.49,12.98,0,.52,.12,ink)
 cyl(p,5.28,10.68,0,1.06,.57,black,'x')
 for(let i=0;i<18;i++){
  const a=tau*i/18
  cyl(p,5.37,10.68+.99*Math.cos(a),.99*Math.sin(a),.071,.44,iron,'x',.07,6)
 }
}
function musicbox(p){
 const berry=mat('#732331',.36,.18)
 const velvet=mat('#295450',.96)
 lathe(p,0,0,0,[[0,0],[7.5,0],[8,.5],[8,.9],[7.65,1.2],[7.65,4.7],[8,5],[8,5.5],[0,5.5]],walnut,48)
 for(const y of [.92,4.95,5.44])ring(p,0,y,0,7.97,.11,gold,'y')
 for(let i=0;i<22;i++){
  const a=tau*i/22
  const gem=group(p,7.64*Math.sin(a),3,7.64*Math.cos(a),a)
  box(gem,0,0,0,.74,.74,.12,gold).rotation.z=pi/4
  box(gem,0,0,.09,.42,.42,.09,berry).rotation.z=pi/4
 }
 // The lid rests against the hinge, its underside a tiny hand-painted sky.
 cyl(p,0,5.61,-7.62,.56,5.25,gold,'x')
 const lid=group(p,0,5.6,-7.66)
 lid.rotation.x=-.2
 dial(lid,0,7.86,0,8,1.14,walnut,56)
 ring(lid,0,7.86,.49,7.88,.21,gold)
 dial(lid,0,7.86,.62,7.48,.16,navy,56)
 print(lid,0,7.86,.72,14.98,14.98,(c,w,h)=>{
  c.translate(w/2,h/2);c.strokeStyle=c.fillStyle='#edc981';c.lineWidth=4
  c.beginPath();c.arc(0,0,244,0,tau);c.stroke()
  c.beginPath();c.arc(-79,-96,88,0,tau);c.fill()
  c.fillStyle='#213448';c.beginPath();c.arc(-45,-106,79,0,tau);c.fill()
  c.fillStyle='#f9db8b'
  for(let i=1;i<=43;i++){
   const a=i*2.4,r=32*Math.sqrt(i),x=r*Math.sin(a),y=r*Math.cos(a)
   if(Math.hypot(x+79,y+96)<103)continue
   const s=i%4?5:11
   c.beginPath();c.moveTo(x-s,y);c.lineTo(x,y-s*1.6);c.lineTo(x+s,y);c.lineTo(x,y+s*1.6);c.fill()
  }
 })
 cyl(p,8.15,2.87,0,.48,1.66,gold,'x')
 const key=group(p,8.89,2.87,0)
 cyl(key,.74,0,0,.21,1.86,gold,'x')
 for(const i of sides)ring(key,1.85,i*.77,0,.75,.19,gold)
 joint(key,'windKey')
 cyl(p,0,5.61,0,7.19,.24,velvet)
 cyl(p,0,5.93,0,6.25,.53,gold)
 cyl(p,0,6.21,0,5.97,.16,berry)
 const wheel=group(p,0,6.28,0)
 cyl(wheel,0,.2,0,5.5,.4,cream)
 cyl(wheel,0,5.89,0,.22,11.19,gold)
 ball(wheel,0,11.46,0,.61,.61,.61,gold,12)
 const h=new T.Group()
 ball(h,0,0,0,2.92,1.29,1.04,ivory)
 ball(h,2.05,1.38,0,.98,2.12,.84,ivory).rotation.z=-.43
 ball(h,3.28,2.73,0,1.57,.91,.84,ivory).rotation.z=-.3
 tube(h,[[-2.38,.4,0],[-3.64,.79,0],[-4.25,-.11,0],[-4.72,-1.82,0]],.51,ebony,15)
 tube(h,[[.84,1,0],[1.53,2.67,0],[2.89,3.46,0]],.45,ebony,13)
 ball(h,-.22,.61,0,1.46,.84,1.14,berry)
 for(const s of sides){
  ball(h,2.79,3.71,s*.33,.24,.65,.23,cream,10).rotation.z=.34
  ball(h,3.52,2.93,s*.79,.15,.15,.09,ink,10)
  for(const k of sides){
   const x=k*1.84
   const ankle=[x+k*1.06,s*k<0?-2.85:-2.1,s*.61]
   tube(h,[[x,0,s*.57],[x+.65,-1.36,s*.65],ankle],.34,ivory,11)
   ball(h,...ankle,.49,.35,.39,ebony,12)
  }
  ball(h,-.23,.63,s*1.06,.37,.37,.14,gold,10)
 }
 attach(wheel,h,'pony',0,5.18,0)
 joint(wheel,'carousel')
}

// Two-sided ribbon with a curved, gently twisting spine, rather than flat
// texture cutouts. The brass post fixes the kite at the central crosspiece.
function ribbon(p,side,m){
 const g=new T.PlaneGeometry(1,1,1,34),pos=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<pos.count;i++){
  const u=uv.getX(i)-.5,t=1-uv.getY(i),a=2.3*pi*t
  pos.setXYZ(i,side*(6.55*t+2.25*Math.sin(a))+.94*u*Math.cos(a),-9*t,.33+1.17*Math.sin(a*.86)+u*Math.sin(a))
 }
 g.computeVertexNormals();mesh(p,g,m)
}
function kite(p){
 const scarlet=mat('#bf4023',.81,0,{side:T.DoubleSide})
 const cobalt=mat('#15566c',.84,0,{side:T.DoubleSide})
 box(p,0,.86,0,20,1.72,8,walnut,.59)
 box(p,0,1.79,0,18.97,.15,7.04,gold)
 cyl(p,0,2.25,-.86,1.81,1.05,gold)
 cyl(p,0,14.1,-.86,.21,23.4,gold)
 const q=group(p,0,25,0)
 const g=new T.PlaneGeometry(1,1,16,24)
 const {uv,position}=g.attributes
 for(let i=0;i<position.count;i++){
  const u=uv.getX(i)*2-1,v=uv.getY(i)
  const x=u*(v<.61?v/.61:(1-v)/.39)*13
  position.setXYZ(i,x,24*v-14.64,-.74*Math.abs(x)/13-.15*Math.sin(u*pi)**2)
 }
 g.computeVertexNormals()
 const silk=surface(512,512,(c,w,h)=>{
  // UVs converge at the two tips; the central fold divides both colours.
  c.fillStyle='#f8e4ac';c.fillRect(0,0,w,h)
  for(let i=0;i<2;i++){
   c.fillStyle=i?'#206177':'#c34327';c.fillRect(i*256+8,6,240,185)
   c.fillStyle=i?'#c34327':'#206177';c.fillRect(i*256+8,208,240,299)
   c.fillStyle='#f3aa43';c.fillRect(i*256+16,302,224,22)
   c.fillRect(i*256+16,334,224,8)
   c.fillStyle='#f6e4b9';c.beginPath();c.arc(i*256+128,111,53,0,tau);c.fill()
   c.fillStyle='#eea93f';c.beginPath();c.arc(i*256+128,111,33,0,tau);c.fill()
  }
 })
 mesh(q,g,mat('#fff',.83,0,{map:silk,side:T.DoubleSide}))
 rod(q,[0,9.47,.081],[0,-14.67,.081],.105,oak)
 for(const s of sides){
  rod(q,[0,0,.12],[13*s,0,-.62],.106,oak)
  const tail=group(q,0,-14.55,0)
  ribbon(tail,s,s>0?scarlet:cobalt)
  joint(tail,'silkTail')
  for(let j=0;j<2;j++){
   const y=-5-j*4
   ball(q,s*1.13,y,.08,1.387,.59,.26,j?cobalt:scarlet,12).rotation.z=s*.17
  }
 }
 ball(q,0,0,0,.5,.49,.68,gold,10)
 joint(q,'kiteWing')
 // Exposed spool on the foot, with a fine thread tied to the post.
 cyl(p,-5,3.6,1.75,1.32,4.42,cream,'x')
 for(const s of sides)cyl(p,-5+s*2.02,3.6,1.75,1.75,.44,oak,'x')
 for(let i=0;i<10;i++)cyl(p,-6.6+.36*i,3.6,1.75,1.39,.165,ivory,'x',1.39,18)
 tube(p,[[-5,4.25,2.79],[-1,4,1],[0,6,-.86]],.055,cream,14)
}

// A single geometry for each drift avoids a draw call per flake. Each drift
// is small enough to rotate within the glass without clipping its surface.
function flurry(p,index,m){
 const src=new T.OctahedronGeometry(1).getAttribute('position'),coords=[]
 for(let j=0;j<26;j++){
  const a=j*2.4+index*1.17,y=-3.39+(j%9)*.85+index*.62
  const radius=5.42+.7*Math.sin(j*.81+index)-.097*(Math.abs(y)+1)**2
  const x=radius*Math.cos(a),z=radius*Math.sin(a),size=.066+.12*(.5+.5*Math.cos(j*28+index))
  for(let i=0;i<src.count;i++)coords.push(x+src.getX(i)*size,y+src.getY(i)*size,z+src.getZ(i)*size)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.computeVertexNormals()
 const layer=mesh(p,g,m)
 layer.castShadow=false
 joint(layer,'snowFlurry')
}
function snowglobe(p){
 const snow=mat('#f3fbff',.78,.036),light=mat('#ffd487',.38,.14,{emissive:0xa35412})
 lathe(p,0,0,0,[[0,0],[7.68,0],[7.8,.48],[7.75,.94],[7.24,1.42],[7.3,4.74],[7.82,4.99],[7.82,5.4],[0,5.4]],walnut,56)
 for(const y of [1.54,4.31])ring(p,0,y,0,7.32,.11,gold,'y')
 ring(p,0,5.37,0,7.78,.16,gold,'y')
 for(let i=0;i<18;i++){
  const a=tau*i/18
  ball(p,7.31*Math.sin(a),2.88,7.31*Math.cos(a),.18,.18,.18,gold,8)
 }
 // r=7.5, centre y=10.45, the buried portion is entirely within the plinth.
 const b=group(p,0,10.45,0)
 ball(b,0,-4.63,0,5.62,1.17,5.62,snow,28)
 for(const [x,z,h] of [[-3.38,-.91,7.41],[3.54,-1.24,6.05],[-1.95,2.6,3.35]]){
  const tree=group(b,x,-4.32,z)
  cyl(tree,0,.94,0,.24,1.88,ebony,'y',.29,10)
  for(let i=0;i<3;i++){
   const w=(.23-.039*i)*h,mid=h*(.366+.204*i)
   cyl(tree,0,mid,0,.04,.423*h,pine,'y',w,12)
   cyl(tree,0,mid+.066*h,0,.02,.338*h,snow,'y',w*.86,12)
  }
 }
 const hut=group(b,.21,-4.04,.4,-.23)
 box(hut,0,1.78,0,4.02,3.59,3.7,garnet,.11)
 for(const side of sides){
  box(hut,side*1.03,4.09,0,3.32,.54,4.56,ebony,.15).rotation.z=-side*.695
  box(hut,side*1.19,4.43,0,3.44,.42,4.65,snow,.19).rotation.z=-side*.695
  box(hut,side*1.26,2.02,1.88,.77,.92,.13,light)
  box(hut,side*1.26,2.02,1.96,.083,1,.09,walnut)
  box(hut,side*1.26,2.02,1.96,.86,.083,.09,walnut)
  box(hut,side*2.04,2,0,.12,1.18,.93,light)
 }
 const gable=new T.Shape()
 gable.moveTo(-2,3.44);gable.lineTo(0,5.09);gable.lineTo(2,3.44)
 mesh(hut,new T.ExtrudeGeometry(gable,{depth:3.68,bevelEnabled:false}),garnet,0,0,-1.84)
 box(hut,0,1.2,1.92,1.03,2.4,.17,walnut)
 box(hut,1.14,4,-.84,.62,2.93,.73,garnet)
 box(hut,1.14,5.45,-.84,.8,.32,.92,snow,.15)
 for(let i=0;i<3;i++)flurry(b,i,snow)
 const glass=mat('#bedee7',.13,.42,{transparent:true,depthWrite:false,opacity:.173,envMapIntensity:1.04})
 const shell=ball(b,0,0,0,7.5,7.5,7.5,glass,56)
 shell.receiveShadow=shell.castShadow=false
 const highlight=mat('#f8f5e4',.19,.21,{transparent:true,depthWrite:false,opacity:.62})
 for(const [r,a,len,w] of [[6.52,1.82,.77,.131],[6.11,1.97,.6,.06],[7,5.46,.38,.049]]){
  const arc=mesh(b,new T.TorusGeometry(r,w,6,30,len),highlight,0,0,Math.sqrt(56.25-r*r))
  arc.rotation.z=a;arc.castShadow=arc.receiveShadow=false
 }
 // An opaque cap also ensures that placement accounts for the glass crown.
 cyl(b,0,7.48,0,.42,.15,gold)
}
export const treasures={case:suitcase,binoculars,cassette,musicbox,kite,snowglobe}
