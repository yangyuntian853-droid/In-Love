// Independent tabletop models in centimetres, viewed from +Z. Only a model's
// own hinges and moving parts are exempted from the room's static batching.
import {T,pi,tau,mat,group,mesh,box,cyl,ring,ball,lathe,tube,plane,surface,texture,noise} from './base.js'
import {oak,walnut,ebony,iron,gold,ivory,rod,fabric,fiber} from './materials.js'
import {batch} from './render.js'
import {joint} from './gestures.js'

const navy=mat('#213e5a',.23,.23),steel=mat('#b8b5a9',.33,.65),coal=mat('#201c1b',.27,.26)
const sides=[-1,1]

// Combine repeated details in local space, before attaching the pivot.
function pivot(parent,name,x,y,z,make){
 const part=new T.Group()
 make(part);batch(part)
 part.position.set(x,y,z);part.updateMatrix()
 parent.add(part)
 return joint(part,name)
}

function kettle(p){
 lathe(p,0,0,0,[[0,0],[7.7,0],[8.6,.26],[9.2,.9],[9.52,2.3],[9.56,4.9],[9.36,8.1],[8.87,10.4],[8.06,12],[6.93,13.07],[5.48,13.73],[5.48,14.35],[5.11,14.35],[5.11,13.21],[7.5,11],[8.4,8],[8.9,4],[8.5,.74],[0,.74]],ivory,64)
 for(const [y,r,w] of [[.58,8.85,.24],[2,9.49,.104],[2.47,9.55,.07],[12.36,7.74,.12],[14.32,5.43,.27]])ring(p,0,y,0,r,w,navy,'y')
 // A curved sprig follows the front enamel rather than a flat sign.
 const sprig=surface(512,288,(c,w,h)=>{
  c.translate(w/2,h/2);c.strokeStyle=c.fillStyle='#274361';c.lineWidth=9
  c.beginPath();c.moveTo(-198,31);c.bezierCurveTo(-123,101,4,86,123,-50);c.stroke()
  for(const [x,y,a] of [[-135,65,-.39],[-89,67,.75],[-51,63,-.14],[6,39,1.05],[43,11,-.16],[91,-26,1.13]]){
   c.save();c.translate(x,y);c.rotate(a)
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-31,-24,-25,-52,0,-87);c.bezierCurveTo(21,-50,23,-32,0,0);c.fill();c.restore()
  }
  c.translate(128,-54)
  for(let i=0;i<5;i++){c.rotate(tau/5);c.beginPath();c.ellipse(0,-30,14,23,0,0,tau);c.fill()}
  c.fillStyle='#bd642e';c.beginPath();c.arc(0,0,12,0,tau);c.fill()
 })
 const decal=mesh(p,new T.CylinderGeometry(9.30,9.94,5.8,24,1,true,-.61,1.22),mat('#fff',.32,0,{map:sprig,transparent:true,depthWrite:false}),0,6.49,0)
 decal.castShadow=false
 const spout=group(p,-7.2,5.2,0);spout.rotation.z=.76
 lathe(spout,0,0,0,[[4.12,0],[3.72,2.27],[2.54,5.2],[1.82,10.37],[1.88,12.9],[2.17,13.7],[1.74,13.7],[1.44,12.9],[1.4,10.3],[1.65,8]],ivory,44)
 ring(spout,0,13.7,0,1.98,.24,navy,'y');cyl(spout,0,10.9,0,1.48,.24,coal)
 for(const s of sides){
  const x=s*8.42
  ball(p,x,11,0,1.24,1.68,1.41,navy)
  cyl(p,x,11.8,0,.62,3.6,steel,'z')
  tube(p,[[x,11.84,0],[s*10.47,18.7,0],[s*9.38,23.8,0],[s*6.12,25.56,0],[s*4.3,25.56,0]],.53,navy,24)
  cyl(p,s*5.27,25.56,0,1.14,.8,gold,'x')
 }
 cyl(p,0,25.56,0,1.38,10,walnut,'x')
 pivot(p,'teaLid',0,14.5,0,lid=>{
  lathe(lid,0,0,0,[[0,-.15],[5.75,-.15],[5.82,.31],[5.04,.91],[3.57,1.66],[1.67,1.96],[0,1.96]],ivory,48)
  ring(lid,0,.14,0,5.74,.19,navy,'y')
  cyl(lid,0,2,0,1.32,.38,navy)
  lathe(lid,0,0,0,[[.86,2],[.86,2.83],[1.57,3.25],[1.7,3.84],[1.47,4.38],[0,4.49]],walnut,32)
  cyl(lid,3.95,1.5,0,.19,.22,coal)
 })
}

// Pressed tins have broad rounded corners but a very narrow rolled lip.
function tin(p,w,d,y,h,r,m){
 const a=w/2,b=d/2,shape=new T.Shape()
 shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b)
 shape.absarc(a-r,-b+r,r,-pi/2,0);shape.lineTo(a,b-r)
 shape.absarc(a-r,b-r,r,0,pi/2);shape.lineTo(-a+r,b)
 shape.absarc(-a+r,b-r,r,pi/2,pi);shape.lineTo(-a,-b+r)
 shape.absarc(-a+r,-b+r,r,pi,pi*1.5)
 mesh(p,new T.ExtrudeGeometry(shape,{depth:h,curveSegments:6,bevelSize:.11,bevelThickness:.11,bevelSegments:2}),m,0,y,0).rotation.x=-pi/2
}

function bento(p){
 const teal=mat('#397773',.29,.19)
 for(const [y,m] of [[.22,teal],[5.84,ivory]]){
  tin(p,21,14,y,5.06,2.7,m)
  tin(p,21.52,14.52,y+4.99,.32,2.86,steel)
 }
 tin(p,21.42,14.42,11.42,1.37,2.82,teal)
 tin(p,20.6,13.6,12.84,.28,2.69,teal)
 // Recessed clasp, rolled wire buckle and paired rivets.
 for(const s of sides){
  const x=s*10.88
  box(p,x,6.5,0,.41,11.59,3.24,steel,.2)
  box(p,x+s*.38,8.4,0,1.14,4.22,2.88,iron,.29)
  box(p,x+s*.89,8.1,0,.44,4.16,2.6,steel,.2)
  cyl(p,x+s*.82,9.53,0,.44,3.68,steel,'z')
  tube(p,[[x+s*.69,9.4,-1.46],[x+s*.61,12.84,-1.46],[x+s*.37,13.02,0],[x+s*.61,12.84,1.46],[x+s*.69,9.4,1.46]],.14,steel,18)
  cyl(p,x+s*.18,2,0,.39,.45,gold,'x')
  box(p,s*5.32,13.51,0,1.25,.86,2.88,steel,.21)
 }
 const grip=pivot(p,'lunchGrip',0,13.98,0,q=>{
  tube(q,[[-5.28,0,0],[-5.28,3.8,0],[-4.5,4.5,0],[4.5,4.5,0],[5.28,3.8,0],[5.28,0,0]],.31,steel,24)
  cyl(q,0,4.5,0,.72,8,walnut,'x')
 })
 grip.rotation.x=-1.42;grip.updateMatrix()
 box(p,0,8.42,7.23,7.1,2.8,.27,gold,.12)
 box(p,0,8.42,7.39,6.68,2.41,.1,teal)
 for(const s of sides)cyl(p,s*2.85,8.42,7.5,.17,.16,gold,'z',.17,12)
 const tag=surface(384,146,(c,w,h)=>{
  c.fillStyle='#fff2ce';c.textAlign='center';c.font='bold 92px serif'
  c.fillText('回 家',w/2,107)
 })
 plane(p,0,8.42,7.47,5.2,2.03,mat('#fff',.5,0,{map:tag,transparent:true,depthWrite:false}))
}

function scarf(p){
 // Knit V stitches and contrast yarn follow the same UVs over the fold.
 const stitches=texture(512,512,(u,v,x,y)=>{
  const slope=Math.abs((x%16)-8)*.87
  const strand=cosine((y-slope)/13)
  return 177+strand*37+cosine(x/16)*17+noise(x*.8,y*.8)*60
 })
 const ends=surface(512,512,(c,w,h)=>{
  c.fillStyle='#ae3329';c.fillRect(0,0,w,h)
  c.fillStyle='#ffdfab'
  for(const y of [26,43,131,149,459,484])c.fillRect(0,y,w,y===43||y===131?9:4)
  for(let i=0;i<8;i++)for(let j=-3;j<=3;j++){
   const x=i*64+30,dx=8*(3-Math.abs(j))
   for(const s of sides)c.fillRect(x+s*dx-4,88+j*9,8,9)
  }
 })
 function cosine(v){return Math.cos(v*tau)}
 const knit=(color,map)=>mat(color,.98,0,{map,bumpMap:stitches,bumpScale:.4})
 const lower=knit('#8e2924',stitches),red=knit('#c04834',stitches),top=knit('#fff',ends)
 for(let i=0;i<3;i++){
  const fold=group(p,.28*Math.sin(i*3),1.68+3.14*i,-.69+i*.3,[.038,-.049,.021][i])
  const layer=box(fold,0,0,0,22.8,3.32,23.8,i===2?top:i?red:lower,1.6)
  // A slight dip at the middle prevents the folds reading as rigid boards.
  const a=layer.geometry.attributes.position,uv=layer.geometry.attributes.uv
  for(let k=0;k<a.count;k++){
   const x=a.getX(k),y=a.getY(k),z=a.getZ(k)
   a.setY(k,y+(i+1)*(.08*Math.cos(x*.52)+.14*Math.sin(.16*z))+.41)
   if(i===2)uv.setXY(k,x/22.8+.5,.5-z/23.8)
  }
  layer.geometry.computeVertexNormals()
 }
 const yarn=fabric('#b9382c')
 for(let j=0;j<4;j++)pivot(p,'woolFringe',-8.1+5.4*j,8.92,11.49,fringe=>{
  for(let i=0;i<5;i++){
   const x=i*1.08-2.16,slant=.27*Math.sin(i+j*5)
   tube(fringe,[[x,0,-.64],[x,.06,.46],[x,-.53,1.37],[x,-1.55,1.59]],.37,yarn,9,6)
   ball(fringe,x,-1.56,1.57,.48,.53,.46,yarn,9)
   for(const s of [-1,0,1])tube(fringe,[[x,-1.62,1.58],[x+s*.2,-3.3,1.61],[x+slant,-4.47,1.54+s*.1],[x+slant+s*.27,-6.4+.68*slant,1.91+.28*Math.sin(i+s+j)]],.19,yarn,8,5)
  }
 })
}

function basket(p){
 const rush=mat('#d6a05e',.8),reed=mat('#b6703b',.71),crust=mat('#bf7233'),apple=mat('#ad3321',.38)
 // Each wicker row alternates in and out of 40 upright canes.
 const oval=(a,y,r=0)=>[(13+y*.22+r)*Math.sin(a),y,(7.6+y*.14+r)*Math.cos(a)]
 for(let i=0;i<40;i++)rod(p,oval(i*tau/40,0),oval(i*tau/40,14),.32,reed,.32,7)
 for(let i=0;i<15;i++){
  const y=.88+i*.85,row=[]
  for(let j=0;j<=80;j++)row.push(oval(j*tau/80,y,.54*Math.cos(j*pi*.5+i*pi)))
  tube(p,row,.47,i%3?rush:reed,120,6)
 }
 for(const y of [.57,13.26,14.22])tube(p,Array.from({length:41},(_,i)=>oval(i*tau/40,y)),.63,reed,64,8)
 cyl(p,0,.55,0,12.8,1,oak).scale.z=.582
 // A checkered liner gathered over the lip.
 const check=surface(256,256,(c,w,h)=>{
  c.fillStyle='#fff3da';c.fillRect(0,0,w,h)
  c.fillStyle='#a3211f99'
  for(let i=0;i<6;i++){const t=i*w/6;c.fillRect(t,0,w/12,h);c.fillRect(0,t,w,h/12)}
 })
 const lining=mat('#fff',.95,0,{map:check,bumpMap:fiber,bumpScale:.16,side:T.DoubleSide})
 const cloth=new T.PlaneGeometry(1,1,72,16),{position:a,uv}=cloth.attributes
 for(let k=0;k<a.count;k++){
  const u=uv.getX(k),v=uv.getY(k),angle=tau*u
  const hang=3.48+3.61*Math.exp(-(((angle-5.5)/.4)**2))
  const y=v<.8?14.7-hang*(1-v/.8)+.26*Math.sin(6*angle):14.7+.5*Math.sin((v-.8)*5*pi)
  a.setXYZ(k,...oval(angle,y,.92+(.27+.42*(1-v))*Math.cos(angle*19)-Math.max(0,v-.8)*12))
  uv.setXY(k,u*4,v*.338)
 }
 cloth.computeVertexNormals();mesh(p,cloth,lining)
 const bow=[[-16.4,10.65,0],[-16.6,19.5,0],[-11.2,28.44,0],[0,31.45,0],[11.2,28.44,0],[16.6,19.5,0],[16.4,10.65,0]]
 for(const s of [-1,0,1])tube(p,bow.map(([x,y])=>[x,y,.91*s]),.55,s?reed:rush,56)
 for(const s of sides)cyl(p,s*16.95,12.53,0,.85,.46,gold,'x')
 // Two D-shaped panels share a central hinge. Fruit sits below the front half.
 function cover(q,sign){
  const shape=new T.Shape()
  shape.absellipse(0,0,15.41,8.9,0,pi)
  shape.closePath()
  const board=mesh(q,new T.ExtrudeGeometry(shape,{depth:.75,bevelSize:.16,bevelThickness:.15,bevelSegments:2}),oak,0,.34*sign,0)
  board.rotation.x=sign*pi/2
  for(let x=-12;x<=12;x+=4){
   const z=8.9*Math.sqrt(1-(x/15.41)**2)
   box(q,x,.545,z*.5*sign,.08,.055,z,walnut)
  }
 }
 const rear=group(p,0,15.7,-.22)
 cover(rear,-1)
 pivot(p,'picnicLid',0,15.7,.22,lid=>{
  cover(lid,1)
  tube(lid,[[-2,.5,6],[-1.5,1.62,6],[1.5,1.62,6],[2,.5,6]],.29,gold,14)
 })
 for(const s of sides)cyl(p,s*7.9,16.24,0,.39,3.2,gold,'x')
 for(const [x,z] of [[5.61,3.32],[0,4.18],[10.3,2]]){
  ball(p,x,11.38,z,2.79,2.6,2.74,apple)
  rod(p,[x,13.56,z],[x+.26,14.61,z],.14,ebony)
  ball(p,x-1.06,14.06,z,1.37,.2,.59,matLeaf,12).rotation.z=-.31
 }
 ball(p,-6.58,11.4,3.1,5.65,3.03,3.08,crust).rotation.y=-.14
 for(let i=0;i<3;i++)ball(p,-9.12+i*2.56,i===1?14.2:13.84,3,.46,.19,1.34,ivory,12).rotation.y=.35
}
const matLeaf=mat('#66773d')

function lantern(p){
 const red=mat('#922e1f',.27,.15),brushed=mat('#8b6b40',.45,.56)
 lathe(p,0,0,0,[[0,0],[6.16,0],[6.55,.4],[6.57,1.3],[6.12,1.7],[5.64,4],[4.8,4.66],[2.72,4.96],[2.41,5.5],[0,5.5]],red,48)
 for(const [y,r] of [[.65,6.51],[1.6,6.31],[4.33,5.29]])ring(p,0,y,0,r,.14,brushed,'y')
 for(const s of sides){
  tube(p,[[s*4.8,2.8,0],[s*7.81,6.45,0],[s*7.47,16.5,0],[s*6.08,19.94,0],[s*3.5,21,0]],.87,red,30)
  ring(p,s*7.56,17,0,1.17,.23,iron)
  for(const d of sides)tube(p,[[s*7.4,16.77,0],[s*4.95,14.03,2.43*d],[s*2.13,11.76,5.03*d],[-s*2.3,9.1,5.58*d],[-s*4.68,6.58,2.49*d],[-s*7.45,6.05,0]],.109,steel,32,6)
 }
 const cap=group(p,3.24,4.31,3.44);cap.rotation.z=-.62;cap.rotation.x=.65
 cyl(cap,0,0,0,1.43,1.03,brushed)
 ring(cap,0,.37,0,1.45,.15,steel,'y')
 pivot(p,'wickKnob',0,5.25,4.25,q=>{
  cyl(q,0,0,0,.34,4.26,iron,'z')
  cyl(q,0,0,2.04,1.12,.65,gold,'z')
  box(q,0,.39,2.4,.14,.95,.09,coal)
 })
 cyl(p,0,5.48,0,4.39,.76,iron)
 cyl(p,0,6.24,0,2.47,1.39,brushed,'y',3.74)
 cyl(p,0,7.21,0,1.05,.82,coal)
 const glass=mat('#ffe5bc',.14,.18,{transparent:true,opacity:.27,depthWrite:false})
 const chimney=lathe(p,0,0,0,[[4,5.79],[5.14,6.81],[5.66,8.26],[5.7,9.61],[5.18,12],[4.04,15.78],[4.06,17.86]],glass,44)
 chimney.castShadow=false
 const halo=surface(96,96,c=>{
  const glow=c.createRadialGradient(48,48,0,48,48,48)
  glow.addColorStop(0,'#ffde6f');glow.addColorStop(.4,'#ff861a85');glow.addColorStop(1,'#ff690000')
  c.fillStyle=glow;c.fillRect(0,0,96,96)
 })
 pivot(p,'lanternFlame',0,7.6,0,q=>{
  const fire=mat('#ffd469',.63,0,{emissive:0xffa528,emissiveIntensity:2.35})
  lathe(q,0,0,0,[[.72,0],[1.16,.74],[1.08,1.71],[.51,3.39],[.05,4.6]],fire,20).castShadow=false
  const aura=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  aura.scale.set(13.5,11,1);aura.position.y=1.85;q.add(aura)
 })
 lathe(p,0,0,0,[[0,17.53],[5.24,17.53],[5.49,18.23],[4.01,18.98],[3.65,21.68],[5.2,21.9],[4.01,23.04],[2.01,23.78],[0,23.78]],red,48)
 for(const y of [17.85,21.93])ring(p,0,y,0,y<20?5.31:5.04,.17,brushed,'y')
 for(let i=0;i<16;i++){
  const q=group(p,0,0,0,i*tau/16)
  box(q,0,20,.04+3.86,.6,1.48,.21,coal,.08).rotation.x=-.13
 }
 ring(p,0,24.27,0,1.36,.29,iron)
 tube(p,[[-7.46,17,.14],[-8.1,23,0],[-6.34,28.04,0],[-2.21,30.65,0],[0,31,0],[2.21,30.65,0],[6.34,28.04,0],[8.1,23,0],[7.46,17,.14]],.204,steel,36,7)
}

function sewing(p){
 const thread=mat('#bc381e',.8)
 box(p,0,1.25,0,40,2.5,17,walnut,.69)
 box(p,0,2.54,0,38,.28,15,oak,.13)
 box(p,0,2.99,0,36,.86,13.6,coal,.36)
 box(p,-11.3,3.49,0,7.85,.14,8.56,steel,.07)
 for(const s of sides){
  box(p,0,3.45,s*6.02,34,.05,.16,gold)
  box(p,s*16.92,3.45,0,.16,.05,12,gold)
 }
 // Continuous cast iron arch, with its open throat and swept foot.
 const arm=new T.Shape()
 arm.moveTo(3.7,4);arm.lineTo(12.8,4)
 arm.bezierCurveTo(11.2,6.4,11.9,14.7,12.1,19.8)
 arm.bezierCurveTo(12.1,21.4,10.5,22,8.7,22)
 arm.lineTo(-11.62,22)
 arm.bezierCurveTo(-14.39,22,-14.57,20.2,-14.35,17)
 arm.lineTo(-13.76,11.84)
 arm.bezierCurveTo(-13.64,10.4,-9.47,10.28,-9.06,11.91)
 arm.bezierCurveTo(-8.49,15.28,-8.26,15.82,-5,15.86)
 arm.lineTo(-1.62,15.86)
 arm.bezierCurveTo(6.84,15.86,6.48,8.39,3.7,4)
 arm.closePath()
 mesh(p,new T.ExtrudeGeometry(arm,{depth:6,bevelSize:.62,bevelThickness:.7,bevelSegments:3,curveSegments:8}),coal,0,0,-3)
 tube(p,[[-8.2,16.65,3.72],[-2.28,16.56,3.72],[2.11,16.07,3.72],[5.45,13.5,3.72],[6.18,9.6,3.72],[5.21,4.76,3.72]],.091,gold,36,6)
 box(p,.68,21.24,3.72,20.47,.17,.12,gold)
 box(p,11.04,12.44,3.72,.15,15.2,.12,gold)
 for(const s of sides)for(let i=0;i<4;i++){
  ball(p,-.5+s*(1.02+i*1.51),18.94,3.74,.29,.83,.067,gold,10).rotation.z=s*(.24+.23*i)
 }
 ring(p,8.52,11.5,3.75,1.82,.2,gold)
 cyl(p,8.52,11.5,3.94,.92,.63,steel,'z')
 box(p,8.52,11.5,4.29,.21,1.4,.11,iron).rotation.z=.63
 // Offset hand crank and six curved spokes rotate about the machine shaft.
 cyl(p,13.4,18,0,1.36,3.71,steel,'x')
 pivot(p,'flywheel',15.85,18,0,q=>{
  ring(q,0,0,0,6.34,.87,coal,'x')
  ring(q,.7,0,0,6.52,.22,gold,'x')
  cyl(q,0,0,0,1.65,2.49,coal,'x')
  cyl(q,1.29,0,0,1.03,.64,gold,'x')
  for(let i=0;i<6;i++){
   const a=i*tau/6
   tube(q,[[0,0,0],[0,3.51*Math.sin(a+.3),3.51*Math.cos(a+.3)],[0,6.3*Math.sin(a),6.3*Math.cos(a)]],.43,gold,10,7)
  }
  cyl(q,1.1,0,6.17,.53,2.72,steel,'x')
  cyl(q,2.7,0,6.17,.91,2.07,walnut,'x')
 })
 pivot(p,'spool',3,22.65,0,q=>{
  for(const y of [.18,4.16])cyl(q,0,y,0,1.87,.38,oak)
  cyl(q,0,2.13,0,1.53,3.79,thread)
  cyl(q,0,4.5,0,.23,1.13,steel)
  rod(q,[0,.39,1.53],[.24,4.01,1.5],.08,ivory)
 })
 cyl(p,-11.6,22.85,0,.23,1.75,steel)
 tube(p,[[3,25.21,1.4],[-11.6,23.54,0],[-12,23,2.51],[-12,19.65,4.14],[-11.28,15.62,4.24],[-11.27,11.48,3.85],[-11,9,1.24]],.071,thread,32,5)
 for(const y of [19.64,15.6])cyl(p,-11.6,y,3.99,.86,.75,steel,'z')
 cyl(p,-12.38,7.7,-.15,.4,7.23,steel)
 box(p,-11.86,3.94,.51,1.52,.42,2.81,steel,.2)
 pivot(p,'needleBar',0,0,0,q=>{
  cyl(q,-11,11.85,1,.36,6.02,steel)
  cyl(q,-11,8.92,1,.59,.6,iron)
  cyl(q,-11,7.73,1,.13,2.19,steel,'y',.047,10)
 })
 pivot(p,'swatch',0,0,0,q=>{
  box(q,-11,3.65,1.48,8,.16,10,fabric('#387a74'))
  for(let i=0;i<9;i++)box(q,-11,3.75,1.49+i*.55,.11,.052,.34,ivory)
 })
}

export const keepsakes={kettle,bento,scarf,basket,lantern,sewing}
